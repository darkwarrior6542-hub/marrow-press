import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import {
  AdminActionSummary,
  AdminNotification,
  AdminNotificationTabTarget,
  AdminNotificationType,
  AdminSalesStats,
  ALL_ORIENTATIONS,
  ALL_POSTER_SIZES,
  computeCustomBundleUnitPricePkr,
  computeEffectiveGiftPrice,
  computeOrderPricingBreakdown,
  computeSetUnitPricePkr,
  computeUnitPricePkr,
  CustomArtworkRequest,
  CustomArtworkType,
  CustomerReview,
  CustomerUserPublic,
  CustomRequestStatus,
  DAY_OF_WEEK_LABELS,
  DayOfWeekKey,
  DEFAULT_EXPRESS_DELIVERY_CONFIG,
  DEFAULT_GIFT_EXPERIENCE_CONFIG,
  DEFAULT_WEBSITE_SETTINGS,
  DeliveryMethod,
  DeliverySpeed,
  DiscountCode,
  DiscountRequest,
  evaluateExpressDeliveryAvailability,
  ExpressDaySchedule,
  ExtraChargeItem,
  FRAME_UPCHARGE_PKR,
  FrameOption,
  getPhotoFrameBasePricePkr,
  getPosterBaseByQuality,
  MAX_READY_DAYS_MESSAGE,
  normalizePhoneDigits,
  Order,
  ORDER_STATUS_STEPS,
  OrderGiftDetails,
  OrderItem,
  OrderKind,
  OrderStatus,
  Poster,
  PosterOrientation,
  PosterQuality,
  PosterSet,
  PosterSize,
  QUALITY_LABELS,
  SIZE_UPCHARGE_PKR,
  STANDARD_FRAME,
  STUDIO_PICKUP_ADDRESS,
  TrackedOrderView,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
  WhatsAppIntegrationStatus,
  WebsiteSettings,
} from './src/types';
import { CustomerUserRecord, mutateStore, readStore, StoreData } from './server/store';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const VALID_SIZES: PosterSize[] = ALL_POSTER_SIZES;
const VALID_FRAMES: FrameOption[] = [
  'studio-frame',
  'unframed',
  'matte-black',
  'natural-oak',
];
const VALID_QUALITIES: PosterQuality[] = ['standard', 'premium'];
const VALID_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];
const VALID_CUSTOM_TYPES: CustomArtworkType[] = [
  'Personalized Portrait',
  'Custom Drawing',
  'Personalized Poster',
];
const VALID_CUSTOM_STATUSES: CustomRequestStatus[] = [
  'pending',
  'quoted',
  'accepted',
  'completed',
  'declined',
];

function isValidSafeImageUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 4_200_000) return false;
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return /^\/src\/assets\/images\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/i.test(
      trimmed
    );
  }
  if (trimmed.startsWith('/assets/aistudio/') && !trimmed.includes('..')) {
    return /^\/assets\/aistudio\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/i.test(
      trimmed
    );
  }
  if (trimmed.startsWith('/api/uploads/') && !trimmed.includes('..')) {
    return /^\/api\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/i.test(trimmed);
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 7_000_000;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const DATA_UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');

async function persistBase64Upload(rawUrl: string): Promise<string> {
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
    rawUrl.trim()
  );
  if (!match) return rawUrl;
  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 5_000_000) return rawUrl;
  await fs.promises.mkdir(DATA_UPLOADS_DIR, { recursive: true });
  const filename = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  await fs.promises.writeFile(path.join(DATA_UPLOADS_DIR, filename), buffer);
  return `/api/uploads/${filename}`;
}

function cleanTitleFromFilename(filename: string): string {
  const base = String(filename || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return 'Untitled Studio Print';
  return base
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ')
    .slice(0, 80);
}

function isValidTimeHHMM(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(value.trim());
}

function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

function sanitizeHttpUrl(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().slice(0, 260);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return fallback;
}

function luhnCheck(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function isValidFutureExpiry(expiry: string): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

interface AuthTokenPayload {
  role: 'seller' | 'customer';
  userId?: string;
  exp: number;
}

function signToken(payload: AuthTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as AuthTokenPayload;
    if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return null;
    if (parsed.role !== 'seller' && parsed.role !== 'customer') return null;
    return parsed;
  } catch {
    return null;
  }
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function hashSecret(secret: string, salt: string): string {
  return crypto.scryptSync(secret, salt, 64).toString('hex');
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim();
}

function requireSellerAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'seller') {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  next();
}

function requireCustomerAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'customer' || !payload.userId) {
    res.status(401).json({ error: 'Customer sign-in required.' });
    return;
  }
  (req as Request & { customerId: string }).customerId = payload.userId;
  next();
}

function toPublicUser(user: CustomerUserRecord): CustomerUserPublic {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    wishlistIds: user.wishlistIds,
    createdAt: user.createdAt,
  };
}

function generateOrderNumber(): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const year = new Date().getUTCFullYear();
  return `MP-${year}-${rand}`;
}

function toTrackedOrderView(order: Order): TrackedOrderView {
  return {
    orderNumber: order.orderNumber,
    orderKind: order.orderKind || 'standard',
    customerName: order.customerName,
    deliveryMethod: order.deliveryMethod,
    deliverySpeed: order.deliverySpeed || 'normal',
    expressDispatchNote: order.expressDispatchNote,
    destination:
      order.deliveryMethod === 'pickup'
        ? `Local Studio Pickup · ${STUDIO_PICKUP_ADDRESS}`
        : order.giftDetails?.recipientAddress
          ? `${order.giftDetails.recipientAddress.city}, ${order.giftDetails.recipientAddress.country} (Recipient: ${order.giftDetails.recipientName})`
          : `${order.shippingAddress.city}, ${order.shippingAddress.country}`,
    giftDetails: order.giftDetails
      ? {
          isGift: true,
          recipientName: order.giftDetails.recipientName,
          recipientCity: order.giftDetails.recipientAddress?.city,
          giftMessage: order.giftDetails.giftMessage,
          includeWrapping: order.giftDetails.includeWrapping,
          giftPricePkr: order.giftDetails.giftPricePkr,
          giftPriceLabel: order.giftDetails.giftPriceLabel,
          isPromoApplied: order.giftDetails.isPromoApplied,
        }
      : undefined,
    giftChargePkr: order.giftChargePkr,
    giftChargeLabel: order.giftChargeLabel,
    items: order.items,
    subtotalPkr: order.subtotalPkr,
    discountCode: order.discountCode,
    discountAmountPkr: order.discountAmountPkr,
    shippingPkr: order.shippingPkr,
    shippingLabel: order.shippingLabel,
    extraCharges: order.extraCharges,
    extraChargesTotalPkr: order.extraChargesTotalPkr,
    totalPkr: order.totalPkr,
    paymentMethod: order.paymentMethod,
    paymentGatewayId: order.paymentGatewayId,
    paymentStatus: order.paymentStatus,
    status: order.status,
    carrier: order.carrier,
    trackingCode: order.trackingCode,
    readyTimelineNote: order.readyTimelineNote || MAX_READY_DAYS_MESSAGE,
    whatsappNotifiedAt: order.whatsappNotifiedAt,
    timeline: order.timeline,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

function computeDiscountAmount(
  codeRecord: DiscountCode,
  subtotalPkr: number
): number {
  if (!codeRecord.active || subtotalPkr < codeRecord.minOrderPkr) return 0;
  if (codeRecord.type === 'percentage') {
    return Math.min(
      subtotalPkr - 1,
      Math.round((subtotalPkr * Math.min(90, codeRecord.value)) / 100)
    );
  }
  return Math.min(subtotalPkr - 1, Math.round(codeRecord.value));
}

const adminStreamClients = new Set<Response>();

function broadcastAdminEvent(eventName: string, payload: unknown): void {
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of adminStreamClients) {
    try {
      client.write(serialized);
    } catch {
      adminStreamClients.delete(client);
    }
  }
}

function maskPhoneOrId(raw: string | undefined): string | null {
  const val = (raw || '').trim();
  if (!val) return null;
  if (val.length <= 4) return '****';
  return `${val.slice(0, 3)}***${val.slice(-3)}`;
}

function getWhatsAppIntegrationStatus(
  storeWhatsappNumber?: string
): WhatsAppIntegrationStatus {
  const token = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim() || '';
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || '';
  const recipientRaw = (
    process.env.WHATSAPP_ADMIN_RECIPIENT?.trim() ||
    storeWhatsappNumber ||
    WHATSAPP_NUMBER ||
    ''
  ).replace(/\D/g, '');
  const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL?.trim() || '';
  const appUrl = process.env.APP_URL?.trim() || '';
  return {
    cloudApiConfigured: Boolean(token && phoneId && recipientRaw),
    webhookConfigured: Boolean(webhookUrl),
    recipientConfigured: Boolean(recipientRaw),
    recipientMasked: recipientRaw ? maskPhoneOrId(recipientRaw) : null,
    phoneNumberIdMasked: phoneId ? maskPhoneOrId(phoneId) : null,
    appUrlConfigured: Boolean(appUrl && !appUrl.includes('MY_APP_URL')),
    apiVersion: 'v21.0',
  };
}

function buildAdminDeepLink(
  targetTab: AdminNotificationTabTarget,
  targetId?: string,
  orderNumber?: string
): string {
  const rawBase = process.env.APP_URL?.trim();
  if (!rawBase || rawBase.includes('MY_APP_URL')) return '';
  try {
    const url = new URL(rawBase);
    url.searchParams.set('adminTab', targetTab);
    if (orderNumber) {
      url.searchParams.set('order', orderNumber);
    } else if (targetId) {
      url.searchParams.set('targetId', targetId);
    }
    return url.toString();
  } catch {
    return '';
  }
}

async function sendWhatsAppMessage(params: {
  notification: AdminNotification;
  storeWhatsappNumber?: string;
}): Promise<AdminNotification['whatsappDelivery']> {
  const { notification, storeWhatsappNumber } = params;
  const cloudToken = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim() || '';
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || '';
  const recipient = (
    process.env.WHATSAPP_ADMIN_RECIPIENT?.trim() ||
    storeWhatsappNumber ||
    WHATSAPP_NUMBER ||
    ''
  ).replace(/\D/g, '');
  const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL?.trim() || '';
  const deepLink = buildAdminDeepLink(
    notification.targetTab,
    notification.targetId,
    notification.orderNumber
  );

  const lines: string[] = [
    `[Vellum & Frame Admin Alert] ${notification.title}`,
    ...(notification.customerName
      ? [`Customer: ${notification.customerName}`]
      : []),
    ...(notification.orderNumber
      ? [`Order Number: ${notification.orderNumber}`]
      : []),
    ...(notification.productSummary
      ? [`Artwork: ${notification.productSummary}`]
      : []),
    ...(typeof notification.amountPkr === 'number'
      ? [`Amount: PKR ${Math.round(notification.amountPkr).toLocaleString('en-US')}`]
      : []),
    ...(notification.orderStatus
      ? [`Status: ${notification.orderStatus.toUpperCase()}`]
      : []),
    `Action Required: ${notification.actionRequired}`,
    ...(deepLink ? [`Open in Admin: ${deepLink}`] : []),
  ];
  const messageBody = lines.join('\n').slice(0, 3800);

  if (cloudToken && phoneNumberId && recipient) {
    try {
      const response = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cloudToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: recipient,
            type: 'text',
            text: {
              preview_url: Boolean(deepLink),
              body: messageBody,
            },
          }),
        }
      );
      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        return {
          status: 'failed',
          provider: 'meta_cloud_api',
          error: `Meta API HTTP ${response.status}${errText ? `: ${errText.slice(0, 140)}` : ''}`,
        };
      }
      return {
        status: 'sent',
        provider: 'meta_cloud_api',
        sentAt: new Date().toISOString(),
      };
    } catch (err) {
      return {
        status: 'failed',
        provider: 'meta_cloud_api',
        error:
          err instanceof Error
            ? err.message.slice(0, 140)
            : 'Network error reaching Meta WhatsApp API',
      };
    }
  }

  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipient,
          orderNumber: notification.orderNumber,
          type: notification.type,
          message: messageBody,
          deepLink,
        }),
      });
      if (!response.ok) {
        return {
          status: 'failed',
          provider: 'webhook',
          error: `Webhook HTTP ${response.status}`,
        };
      }
      return {
        status: 'sent',
        provider: 'webhook',
        sentAt: new Date().toISOString(),
      };
    } catch (err) {
      return {
        status: 'failed',
        provider: 'webhook',
        error:
          err instanceof Error
            ? err.message.slice(0, 140)
            : 'Webhook delivery failed',
      };
    }
  }

  return { status: 'not_configured' };
}

function summarizeOrderProducts(order: Order): string {
  if (!order.items || order.items.length === 0) return 'Artwork Order';
  const first = order.items[0];
  const restCount = order.items.length - 1;
  const base = `${first.quantity}x ${first.title} (${first.size})`;
  return restCount > 0 ? `${base} + ${restCount} more` : base;
}

function upsertNotificationInStore(
  store: StoreData,
  input: {
    dedupeKey: string;
    type: AdminNotificationType;
    severity: AdminNotification['severity'];
    title: string;
    summary: string;
    actionRequired: string;
    targetTab: AdminNotificationTabTarget;
    targetId: string;
    orderNumber?: string;
    customerName?: string;
    productSummary?: string;
    amountPkr?: number;
    orderStatus?: string;
    actionState?: 'pending' | 'completed';
    whatsappStatus?: AdminNotification['whatsappDelivery']['status'];
    createdAt?: string;
  }
): { notification: AdminNotification; created: boolean } {
  if (!Array.isArray(store.notifications)) {
    store.notifications = [];
  }
  const existing = store.notifications.find((n) => n.dedupeKey === input.dedupeKey);
  if (existing) {
    return { notification: existing, created: false };
  }
  const now = input.createdAt || new Date().toISOString();
  const record: AdminNotification = {
    id: `ntf_${crypto.randomBytes(5).toString('hex')}`,
    dedupeKey: input.dedupeKey,
    type: input.type,
    severity: input.severity,
    title: input.title,
    summary: input.summary,
    actionRequired: input.actionRequired,
    status: 'unread',
    actionState: input.actionState || 'pending',
    targetTab: input.targetTab,
    targetId: input.targetId,
    orderNumber: input.orderNumber,
    customerName: input.customerName,
    productSummary: input.productSummary,
    amountPkr: input.amountPkr,
    orderStatus: input.orderStatus,
    whatsappDelivery: {
      status: input.whatsappStatus || 'not_configured',
    },
    createdAt: now,
    updatedAt: now,
    completedAt: input.actionState === 'completed' ? now : undefined,
  };
  store.notifications.unshift(record);
  if (store.notifications.length > 400) {
    store.notifications = store.notifications.slice(0, 400);
  }
  return { notification: record, created: true };
}

function markNotificationsCompletedInStore(
  store: StoreData,
  predicate: (n: AdminNotification) => boolean
): boolean {
  let changed = false;
  const now = new Date().toISOString();
  for (const n of store.notifications || []) {
    if ((n.actionState === 'pending' || n.status === 'unread') && predicate(n)) {
      if (n.actionState === 'pending') {
        n.actionState = 'completed';
        n.completedAt = now;
      }
      if (n.status === 'unread') {
        n.status = 'read';
        n.readAt = n.readAt || now;
      }
      n.updatedAt = now;
      changed = true;
    }
  }
  return changed;
}

function reconcileStoreNotifications(store: StoreData): boolean {
  let changed = false;
  if (!Array.isArray(store.notifications)) {
    store.notifications = [];
    changed = true;
  }

  for (const order of store.orders) {
    const products = summarizeOrderProducts(order);
    if (order.status === 'pending' || order.paymentStatus === 'awaiting_verification') {
      const res = upsertNotificationInStore(store, {
        dedupeKey: `order:${order.id}:confirm`,
        type: 'order_confirmation',
        severity: 'urgent',
        title: `Order Confirmation Needed · ${order.orderNumber}`,
        summary: `${order.customerName} placed ${products} (${order.paymentMethod})`,
        actionRequired:
          order.paymentStatus === 'awaiting_verification'
            ? `Verify ${order.paymentMethod} payment reference and confirm order.`
            : 'Review and confirm this order to move into production.',
        targetTab: 'orders',
        targetId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        productSummary: products,
        amountPkr: order.totalPkr,
        orderStatus: order.status,
        whatsappStatus: 'skipped',
        createdAt: order.createdAt,
      });
      if (res.created) changed = true;
    } else if (order.status === 'confirmed') {
      if (
        markNotificationsCompletedInStore(
          store,
          (n) => n.targetId === order.id && n.type === 'order_confirmation'
        )
      ) {
        changed = true;
      }
      const res = upsertNotificationInStore(store, {
        dedupeKey: `order:${order.id}:process`,
        type: 'order_processing',
        severity: 'action',
        title: `Waiting for Processing · ${order.orderNumber}`,
        summary: `${order.customerName} · ${products}`,
        actionRequired: 'Begin printing & framing and update status to Processing.',
        targetTab: 'orders',
        targetId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        productSummary: products,
        amountPkr: order.totalPkr,
        orderStatus: order.status,
        whatsappStatus: 'skipped',
        createdAt: order.updatedAt || order.createdAt,
      });
      if (res.created) changed = true;
    } else if (order.status === 'processing') {
      if (
        markNotificationsCompletedInStore(
          store,
          (n) =>
            n.targetId === order.id &&
            (n.type === 'order_confirmation' ||
              n.type === 'new_order' ||
              n.type === 'order_processing')
        )
      ) {
        changed = true;
      }
      const res = upsertNotificationInStore(store, {
        dedupeKey: `order:${order.id}:dispatch`,
        type: 'order_dispatch',
        severity: 'action',
        title: `Prepare for Dispatch · ${order.orderNumber}`,
        summary: `${order.customerName} · ${products}`,
        actionRequired:
          order.deliveryMethod === 'pickup'
            ? 'Finish framing and notify collector when ready for studio pickup.'
            : 'Complete framing check, add tracking code, and mark Shipped.',
        targetTab: 'orders',
        targetId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        productSummary: products,
        amountPkr: order.totalPkr,
        orderStatus: order.status,
        whatsappStatus: 'skipped',
        createdAt: order.updatedAt || order.createdAt,
      });
      if (res.created) changed = true;
    } else if (order.status === 'shipped') {
      if (
        markNotificationsCompletedInStore(
          store,
          (n) =>
            n.targetId === order.id &&
            n.dedupeKey !== `order:${order.id}:delivery`
        )
      ) {
        changed = true;
      }
      const res = upsertNotificationInStore(store, {
        dedupeKey: `order:${order.id}:delivery`,
        type: 'order_dispatch',
        severity: 'info',
        title: `Dispatched / Awaiting Delivery · ${order.orderNumber}`,
        summary: `${order.customerName} · ${order.carrier} (${order.trackingCode})`,
        actionRequired: 'Track shipment until customer receives delivery, then mark Delivered.',
        targetTab: 'orders',
        targetId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        productSummary: products,
        amountPkr: order.totalPkr,
        orderStatus: order.status,
        whatsappStatus: 'skipped',
        createdAt: order.updatedAt || order.createdAt,
      });
      if (res.created) changed = true;
    } else if (order.status === 'delivered' || order.status === 'cancelled') {
      if (
        markNotificationsCompletedInStore(store, (n) => n.targetId === order.id)
      ) {
        changed = true;
      }
    }
  }

  for (const cr of store.customRequests) {
    if (cr.status === 'pending') {
      const res = upsertNotificationInStore(store, {
        dedupeKey: `custom:${cr.id}:pending`,
        type: 'custom_request',
        severity: 'action',
        title: `Custom Studio Request · ${cr.artworkType}`,
        summary: `${cr.customerName} requested ${cr.artworkType} (${cr.preferredSize})`,
        actionRequired: 'Review client brief & reference images and send PKR quotation.',
        targetTab: 'custom',
        targetId: cr.id,
        customerName: cr.customerName,
        productSummary: `${cr.artworkType} (${cr.preferredSize})`,
        orderStatus: cr.status,
        whatsappStatus: 'skipped',
        createdAt: cr.createdAt,
      });
      if (res.created) changed = true;
    } else {
      if (markNotificationsCompletedInStore(store, (n) => n.targetId === cr.id)) {
        changed = true;
      }
    }
  }

  for (const dr of store.discountRequests) {
    if (dr.status === 'pending') {
      const res = upsertNotificationInStore(store, {
        dedupeKey: `discount:${dr.id}:pending`,
        type: 'discount_request',
        severity: 'action',
        title: `Customer Discount Inquiry`,
        summary: `${dr.customerName} (${dr.customerContact}) inquired about ${dr.itemsSummary.length} item(s)`,
        actionRequired: 'Review customer offer/message and mark Reviewed after replying.',
        targetTab: 'discounts',
        targetId: dr.id,
        customerName: dr.customerName,
        productSummary: dr.itemsSummary.slice(0, 2).join(', '),
        amountPkr: dr.totalBasePkr,
        orderStatus: dr.status,
        whatsappStatus: 'skipped',
        createdAt: dr.createdAt,
      });
      if (res.created) changed = true;
    } else {
      if (markNotificationsCompletedInStore(store, (n) => n.targetId === dr.id)) {
        changed = true;
      }
    }
  }

  for (const poster of store.posters) {
    if (poster.stock <= 3) {
      const res = upsertNotificationInStore(store, {
        dedupeKey: `stock:${poster.id}:low:${poster.stock}`,
        type: 'low_stock',
        severity: poster.stock === 0 ? 'urgent' : 'action',
        title:
          poster.stock === 0
            ? `Sold Out Alert · ${poster.title}`
            : `Low Stock (${poster.stock} left) · ${poster.title}`,
        summary: `${poster.title} (${poster.category}) currently has ${poster.stock} edition(s) left.`,
        actionRequired: 'Restock artwork inventory in Artworks & Add tab.',
        targetTab: 'catalog',
        targetId: poster.id,
        productSummary: poster.title,
        orderStatus: poster.stock === 0 ? 'out_of_stock' : 'low_stock',
        whatsappStatus: 'skipped',
        createdAt: poster.createdAt,
      });
      if (res.created) changed = true;
    } else {
      if (
        markNotificationsCompletedInStore(
          store,
          (n) => n.type === 'low_stock' && n.targetId === poster.id
        )
      ) {
        changed = true;
      }
    }
  }

  return changed;
}

function computeAdminActionSummary(store: StoreData): AdminActionSummary {
  const notifications = store.notifications || [];
  const unreadCount = notifications.filter((n) => n.status === 'unread').length;
  const pendingActionsCount = notifications.filter(
    (n) => n.actionState === 'pending'
  ).length;
  const newOrdersCount = store.orders.filter((o) => o.status === 'pending').length;
  const awaitingConfirmationCount = store.orders.filter(
    (o) =>
      o.status === 'pending' || o.paymentStatus === 'awaiting_verification'
  ).length;
  const waitingProcessingCount = store.orders.filter(
    (o) => o.status === 'confirmed' || o.status === 'processing'
  ).length;
  const awaitingDispatchCount = store.orders.filter(
    (o) =>
      o.status === 'processing' ||
      (o.status === 'confirmed' && o.deliveryMethod === 'delivery') ||
      (o.status === 'shipped' && o.deliveryMethod === 'delivery')
  ).length;
  const customInquiriesPending = store.customRequests.filter(
    (r) => r.status === 'pending'
  ).length;
  const discountInquiriesPending = store.discountRequests.filter(
    (r) => r.status === 'pending'
  ).length;
  const lowStockCount = store.posters.filter((p) => p.stock <= 3).length;

  return {
    unreadCount,
    pendingActionsCount,
    newOrdersCount,
    awaitingConfirmationCount,
    waitingProcessingCount,
    awaitingDispatchCount,
    customInquiriesPending,
    discountInquiriesPending,
    lowStockCount,
  };
}

function dispatchNotificationDeliveryAsync(
  notificationsToDeliver: AdminNotification[],
  storeWhatsappNumber?: string
): void {
  if (notificationsToDeliver.length === 0) return;
  void (async () => {
    for (const notif of notificationsToDeliver) {
      const delivery = await sendWhatsAppMessage({
        notification: notif,
        storeWhatsappNumber,
      });
      await mutateStore((store) => {
        const target = (store.notifications || []).find((n) => n.id === notif.id);
        if (target) {
          target.whatsappDelivery = delivery;
          target.updatedAt = new Date().toISOString();
        }
        return computeAdminActionSummary(store);
      })
        .then((summary) => {
          broadcastAdminEvent('notification:updated', {
            notificationId: notif.id,
            whatsappDelivery: delivery,
            actionSummary: summary,
          });
        })
        .catch(() => {});
    }
  })();
}

async function createApp() {
  const app = express();

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  const api = express.Router();

  // Serve validated customer-uploaded photographs safely (path-traversal protected)
  api.get('/uploads/:filename', async (req, res) => {
    try {
      const filename = String(req.params.filename || '').trim();
      if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/i.test(filename)) {
        res.status(400).json({ error: 'Invalid file name.' });
        return;
      }
      const resolved = path.resolve(DATA_UPLOADS_DIR, filename);
      if (!resolved.startsWith(DATA_UPLOADS_DIR + path.sep)) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
      if (!fs.existsSync(resolved)) {
        res.status(404).json({ error: 'Photo not found.' });
        return;
      }
      const ext = path.extname(filename).toLowerCase();
      const mime =
        ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      res.setHeader('Content-Type', mime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.sendFile(resolved);
    } catch {
      res.status(500).json({ error: 'Failed to serve uploaded photo.' });
    }
  });

  // Live service availability (Express Delivery PKT status & Gift Experience effective price)
  api.get('/service-status', async (_req, res) => {
    try {
      const store = await readStore();
      const now = new Date();
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        chargesConfig: store.chargesConfig,
        expressDeliveryConfig: store.expressDeliveryConfig,
        expressAvailability: evaluateExpressDeliveryAvailability(
          store.expressDeliveryConfig,
          now
        ),
        giftExperienceConfig: store.giftExperienceConfig,
        effectiveGiftPricing: computeEffectiveGiftPrice(
          store.giftExperienceConfig,
          now
        ),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load service availability.' });
    }
  });

  api.get('/payments/config', async (_req, res) => {
    try {
      const store = await readStore();
      const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
      const now = new Date();
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        cardGatewayConfigured: hasStripe,
        currency: 'PKR',
        supportedMethods: hasStripe
          ? ['cod', 'easypaisa_jazzcash', 'bank_transfer', 'whatsapp', 'card']
          : ['cod', 'easypaisa_jazzcash', 'bank_transfer', 'whatsapp'],
        chargesConfig: store.chargesConfig,
        expressDeliveryConfig: store.expressDeliveryConfig,
        expressAvailability: evaluateExpressDeliveryAvailability(
          store.expressDeliveryConfig,
          now
        ),
        giftExperienceConfig: store.giftExperienceConfig,
        effectiveGiftPricing: computeEffectiveGiftPrice(
          store.giftExperienceConfig,
          now
        ),
        discountSettings: store.discountSettings,
        freeShippingThresholdPkr: store.chargesConfig.freeDeliveryThresholdEnabled
          ? store.chargesConfig.freeDeliveryThresholdPkr
          : 0,
        flatShippingPkr: store.chargesConfig.insuredDeliveryEnabled
          ? store.chargesConfig.insuredDeliveryPricePkr
          : 0,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load payment configuration.' });
    }
  });

  // Public website settings
  api.get('/settings', async (_req, res) => {
    try {
      const store = await readStore();
      res.json({ settings: store.settings });
    } catch {
      res.status(500).json({ error: 'Failed to load website settings.' });
    }
  });

  // Public catalog: posters, poster sets, managed categories, bundle config, charges & discount settings
  api.get('/posters', async (_req, res) => {
    try {
      const store = await readStore();
      const now = new Date();
      const posters = [...store.posters].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      const sets = [...store.sets].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      res.json({
        posters,
        sets,
        categories: store.categories,
        bundleConfig: store.bundleConfig,
        chargesConfig: store.chargesConfig,
        expressDeliveryConfig: store.expressDeliveryConfig,
        expressAvailability: evaluateExpressDeliveryAvailability(
          store.expressDeliveryConfig,
          now
        ),
        giftExperienceConfig: store.giftExperienceConfig,
        effectiveGiftPricing: computeEffectiveGiftPrice(
          store.giftExperienceConfig,
          now
        ),
        discountSettings: store.discountSettings,
        homepagePromo: store.homepagePromo,
        settings: store.settings,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load catalog.' });
    }
  });

  // Increment real view counter for popularity sorting
  api.post('/posters/:id/view', async (req, res) => {
    try {
      const id = req.params.id;
      await mutateStore((store) => {
        const poster = store.posters.find((p) => p.id === id);
        if (poster) {
          poster.viewsCount = (poster.viewsCount ?? 0) + 1;
        }
      });
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to record view.' });
    }
  });

  // Storefront-wide genuine customer reviews
  api.get('/reviews', async (_req, res) => {
    try {
      const store = await readStore();
      const posterTitleMap = new Map(store.posters.map((p) => [p.id, p.title]));
      const reviews = [...store.reviews]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 40)
        .map((r) => ({
          ...r,
          artworkTitle:
            r.artworkTitle ||
            (r.posterId && r.posterId !== 'studio-general'
              ? posterTitleMap.get(r.posterId)
              : undefined),
        }));
      res.json({ reviews });
    } catch {
      res.status(500).json({ error: 'Failed to load reviews.' });
    }
  });

  api.post('/reviews', async (req, res) => {
    try {
      const body = req.body as {
        customerName?: unknown;
        customerEmail?: unknown;
        city?: unknown;
        posterId?: unknown;
        rating?: unknown;
        comment?: unknown;
      };
      const customerName =
        typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerEmail =
        typeof body.customerEmail === 'string'
          ? body.customerEmail.trim().toLowerCase()
          : '';
      const city = typeof body.city === 'string' ? body.city.trim().slice(0, 60) : '';
      const rawPosterId =
        typeof body.posterId === 'string' ? body.posterId.trim() : '';
      const rating = Number(body.rating);
      const comment = typeof body.comment === 'string' ? body.comment.trim() : '';

      if (
        customerName.length < 2 ||
        customerName.length > 80 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        comment.length < 6 ||
        comment.length > 600
      ) {
        res.status(400).json({
          error: 'Please enter your name, a rating (1–5), and a short review (6–600 characters).',
        });
        return;
      }

      const created = await mutateStore((store) => {
        const matchedPoster = rawPosterId
          ? store.posters.find((p) => p.id === rawPosterId)
          : undefined;
        const posterId = matchedPoster ? matchedPoster.id : 'studio-general';
        const verifiedPurchase = Boolean(
          customerEmail &&
            store.orders.some(
              (o) =>
                o.status !== 'cancelled' &&
                o.customerEmail.toLowerCase() === customerEmail &&
                (posterId === 'studio-general' ||
                  o.items.some(
                    (i) =>
                      i.posterId === posterId ||
                      (Array.isArray(i.posterIds) && i.posterIds.includes(posterId))
                  ))
            )
        );

        const review: CustomerReview = {
          id: `rev_${crypto.randomBytes(4).toString('hex')}`,
          posterId,
          customerName,
          ...(city ? { city } : {}),
          ...(matchedPoster ? { artworkTitle: matchedPoster.title } : {}),
          rating,
          comment,
          verifiedPurchase,
          createdAt: new Date().toISOString(),
        };
        store.reviews.unshift(review);
        return review;
      });

      res.status(201).json({ review: created });
    } catch {
      res.status(500).json({ error: 'Failed to save review.' });
    }
  });

  // Genuine customer reviews (no fake reviews)
  api.get('/posters/:id/reviews', async (req, res) => {
    try {
      const id = req.params.id;
      const store = await readStore();
      const reviews = store.reviews
        .filter((r) => r.posterId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      res.json({ reviews });
    } catch {
      res.status(500).json({ error: 'Failed to load reviews.' });
    }
  });

  api.post('/posters/:id/reviews', async (req, res) => {
    try {
      const posterId = req.params.id;
      const body = req.body as {
        customerName?: unknown;
        customerEmail?: unknown;
        rating?: unknown;
        comment?: unknown;
      };
      const customerName =
        typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerEmail =
        typeof body.customerEmail === 'string'
          ? body.customerEmail.trim().toLowerCase()
          : '';
      const rating = Number(body.rating);
      const comment = typeof body.comment === 'string' ? body.comment.trim() : '';

      if (
        customerName.length < 2 ||
        customerName.length > 80 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        comment.length < 6 ||
        comment.length > 600
      ) {
        res.status(400).json({
          error: 'Provide your name, a rating (1–5), and a review (6–600 characters).',
        });
        return;
      }

      const created = await mutateStore((store) => {
        const exists = store.posters.some((p) => p.id === posterId);
        if (!exists) return null;

        const verifiedPurchase = Boolean(
          customerEmail &&
            store.orders.some(
              (o) =>
                o.status !== 'cancelled' &&
                o.customerEmail.toLowerCase() === customerEmail &&
                o.items.some(
                  (i) =>
                    i.posterId === posterId ||
                    (Array.isArray(i.posterIds) && i.posterIds.includes(posterId))
                )
            )
        );

        const review: CustomerReview = {
          id: `rev_${crypto.randomBytes(4).toString('hex')}`,
          posterId,
          customerName,
          rating,
          comment,
          verifiedPurchase,
          createdAt: new Date().toISOString(),
        };
        store.reviews.unshift(review);
        return review;
      });

      if (!created) {
        res.status(404).json({ error: 'Artwork not found.' });
        return;
      }
      res.status(201).json({ review: created });
    } catch {
      res.status(500).json({ error: 'Failed to save review.' });
    }
  });

  // Custom Studio Request submission
  api.post('/custom-requests', async (req, res) => {
    try {
      const body = req.body as {
        artworkType?: unknown;
        preferredSize?: unknown;
        description?: unknown;
        referenceImages?: unknown;
        customerName?: unknown;
        customerPhone?: unknown;
        customerEmail?: unknown;
      };

      const artworkType = body.artworkType as CustomArtworkType;
      const preferredSize =
        typeof body.preferredSize === 'string' ? body.preferredSize.trim() : '';
      const description =
        typeof body.description === 'string' ? body.description.trim() : '';
      const customerName =
        typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerPhone =
        typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
      const customerEmail =
        typeof body.customerEmail === 'string'
          ? body.customerEmail.trim().toLowerCase()
          : '';
      const referenceImages = Array.isArray(body.referenceImages)
        ? body.referenceImages
            .filter((img): img is string => typeof img === 'string' && isValidSafeImageUrl(img))
            .slice(0, 3)
        : [];

      if (
        !VALID_CUSTOM_TYPES.includes(artworkType) ||
        preferredSize.length < 2 ||
        preferredSize.length > 60 ||
        description.length < 15 ||
        description.length > 1500 ||
        customerName.length < 2 ||
        customerName.length > 100 ||
        customerPhone.length < 6 ||
        customerPhone.length > 32 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
      ) {
        res.status(400).json({
          error:
            'Please complete artwork type, preferred size, detailed brief (15+ chars), and valid contact information.',
        });
        return;
      }

      const now = new Date().toISOString();
      const record: CustomArtworkRequest = {
        id: `crq_${crypto.randomBytes(4).toString('hex')}`,
        artworkType,
        preferredSize,
        description,
        referenceImages,
        customerName,
        customerPhone,
        customerEmail,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };

      const emittedNotifications = await mutateStore((store) => {
        store.customRequests.unshift(record);
        const createdList: AdminNotification[] = [];
        const notifRes = upsertNotificationInStore(store, {
          dedupeKey: `custom:${record.id}:pending`,
          type: 'custom_request',
          severity: 'action',
          title: `New Custom Studio Inquiry · ${record.artworkType}`,
          summary: `${record.customerName} (${record.customerPhone}) submitted a brief for ${record.artworkType} (${record.preferredSize}).`,
          actionRequired: 'Review custom brief & reference images and send a PKR quote.',
          targetTab: 'custom',
          targetId: record.id,
          customerName: record.customerName,
          productSummary: `${record.artworkType} (${record.preferredSize})`,
          orderStatus: record.status,
        });
        if (notifRes.created) createdList.push(notifRes.notification);
        return {
          notifications: createdList,
          actionSummary: computeAdminActionSummary(store),
          waNum: store.settings.whatsappNumber,
        };
      });

      for (const n of emittedNotifications.notifications) {
        broadcastAdminEvent('notification:new', {
          notification: n,
          actionSummary: emittedNotifications.actionSummary,
        });
      }
      dispatchNotificationDeliveryAsync(
        emittedNotifications.notifications,
        emittedNotifications.waNum
      );

      res.status(201).json({ customRequest: record });
    } catch {
      res.status(500).json({ error: 'Failed to submit custom request.' });
    }
  });

  // Public discount inquiry submission for multi-poster sets
  api.post('/discount-requests', async (req, res) => {
    try {
      const body = req.body as {
        customerName?: unknown;
        customerContact?: unknown;
        itemsSummary?: unknown;
        totalBasePkr?: unknown;
        requestedOfferPkr?: unknown;
        message?: unknown;
      };

      const customerName =
        typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerContact =
        typeof body.customerContact === 'string' ? body.customerContact.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      const totalBasePkr = Math.round(Number(body.totalBasePkr));
      const requestedOfferPkr =
        body.requestedOfferPkr !== undefined && body.requestedOfferPkr !== ''
          ? Math.round(Number(body.requestedOfferPkr))
          : undefined;
      const itemsSummary = Array.isArray(body.itemsSummary)
        ? body.itemsSummary
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .slice(0, 20)
        : [];

      if (
        customerName.length < 2 ||
        customerName.length > 100 ||
        customerContact.length < 5 ||
        customerContact.length > 120 ||
        itemsSummary.length === 0 ||
        !Number.isFinite(totalBasePkr) ||
        totalBasePkr < 100 ||
        message.length < 4 ||
        message.length > 600
      ) {
        res.status(400).json({
          error: 'Please fill in your name, WhatsApp/email contact, and discount request note.',
        });
        return;
      }

      const record: DiscountRequest = {
        id: `drq_${crypto.randomBytes(4).toString('hex')}`,
        customerName,
        customerContact,
        itemsSummary,
        totalBasePkr,
        requestedOfferPkr:
          requestedOfferPkr && Number.isFinite(requestedOfferPkr) && requestedOfferPkr > 0
            ? requestedOfferPkr
            : undefined,
        message,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      const emitted = await mutateStore((store) => {
        store.discountRequests.unshift(record);
        const createdList: AdminNotification[] = [];
        const notifRes = upsertNotificationInStore(store, {
          dedupeKey: `discount:${record.id}:pending`,
          type: 'discount_request',
          severity: 'action',
          title: `New Discount Inquiry from ${record.customerName}`,
          summary: `${record.customerName} (${record.customerContact}) requested bundle pricing on ${record.itemsSummary.length} item(s).`,
          actionRequired: 'Review discount inquiry and reply to customer.',
          targetTab: 'discounts',
          targetId: record.id,
          customerName: record.customerName,
          productSummary: record.itemsSummary.slice(0, 2).join(', '),
          amountPkr: record.totalBasePkr,
          orderStatus: record.status,
        });
        if (notifRes.created) createdList.push(notifRes.notification);
        return {
          notifications: createdList,
          actionSummary: computeAdminActionSummary(store),
          waNum: store.settings.whatsappNumber,
        };
      });

      for (const n of emitted.notifications) {
        broadcastAdminEvent('notification:new', {
          notification: n,
          actionSummary: emitted.actionSummary,
        });
      }
      dispatchNotificationDeliveryAsync(emitted.notifications, emitted.waNum);

      res.status(201).json({ discountRequest: record });
    } catch {
      res.status(500).json({ error: 'Unable to submit discount request.' });
    }
  });

  // Validate Promo Discount Code
  api.post('/checkout/validate-discount', async (req, res) => {
    try {
      const body = req.body as { code?: unknown; subtotalPkr?: unknown };
      const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
      const subtotalPkr = Math.round(Number(body.subtotalPkr));

      if (!code || !Number.isFinite(subtotalPkr) || subtotalPkr <= 0) {
        res.status(400).json({ error: 'Enter a valid discount code.' });
        return;
      }

      const store = await readStore();
      if (!store.discountSettings.allowPromoCodesAtCheckout) {
        res.status(400).json({
          error: 'Promo codes are currently turned off by the studio.',
        });
        return;
      }

      const matched = store.discountCodes.find(
        (d) => d.code.toUpperCase() === code && d.active
      );
      if (!matched) {
        res.status(404).json({ error: 'Discount code is invalid or inactive.' });
        return;
      }
      if (subtotalPkr < matched.minOrderPkr) {
        res.status(400).json({
          error: `Code ${matched.code} requires a minimum subtotal of PKR ${matched.minOrderPkr}.`,
        });
        return;
      }

      const discountAmountPkr = computeDiscountAmount(matched, subtotalPkr);
      res.json({
        code: matched.code,
        type: matched.type,
        value: matched.value,
        discountAmountPkr,
      });
    } catch {
      res.status(500).json({ error: 'Failed to validate discount code.' });
    }
  });

  // Checkout supporting posters, curated sets, custom wall bundles, promo codes, and idempotency
  api.post('/checkout/process', async (req, res) => {
    try {
      const body = req.body as {
        idempotencyKey?: unknown;
        discountCode?: unknown;
        items?: Array<{
          itemType?: unknown;
          posterId?: unknown;
          setId?: unknown;
          posterIds?: unknown;
          photoDataUrl?: unknown;
          photoTitle?: unknown;
          size?: unknown;
          quality?: unknown;
          frame?: unknown;
          quantity?: unknown;
        }>;
        customerName?: unknown;
        customerEmail?: unknown;
        customerPhone?: unknown;
        deliveryMethod?: unknown;
        deliverySpeed?: unknown;
        gift?: {
          isGift?: unknown;
          recipientName?: unknown;
          recipientPhone?: unknown;
          recipientAddress?: {
            line1?: unknown;
            city?: unknown;
            postalCode?: unknown;
            country?: unknown;
          };
          giftMessage?: unknown;
          includeWrapping?: unknown;
        };
        shippingAddress?: {
          line1?: unknown;
          city?: unknown;
          postalCode?: unknown;
          country?: unknown;
        };
        payment?: {
          method?: unknown;
          transactionRef?: unknown;
          cardNumber?: unknown;
          expiry?: unknown;
          cvc?: unknown;
          cardholderName?: unknown;
        };
      };

      const token = extractBearerToken(req);
      const tokenPayload = token ? verifyToken(token) : null;
      const customerId =
        tokenPayload?.role === 'customer' ? tokenPayload.userId : undefined;

      const idempotencyKey =
        typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim().length >= 8
          ? body.idempotencyKey.trim().slice(0, 80)
          : undefined;

      const customerName =
        typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const customerEmail =
        typeof body.customerEmail === 'string'
          ? body.customerEmail.trim().toLowerCase()
          : '';
      const customerPhone =
        typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
      const deliveryMethod: DeliveryMethod =
        body.deliveryMethod === 'pickup' ? 'pickup' : 'delivery';
      const deliverySpeed: DeliverySpeed =
        deliveryMethod === 'delivery' && body.deliverySpeed === 'express'
          ? 'express'
          : 'normal';
      const rawDiscountCode =
        typeof body.discountCode === 'string' ? body.discountCode.trim().toUpperCase() : '';

      const isGift = Boolean(body.gift?.isGift);
      const recipientName =
        typeof body.gift?.recipientName === 'string'
          ? body.gift.recipientName.trim().slice(0, 120)
          : '';
      const recipientPhone =
        typeof body.gift?.recipientPhone === 'string'
          ? body.gift.recipientPhone.trim().slice(0, 32)
          : '';
      const recLine1 =
        typeof body.gift?.recipientAddress?.line1 === 'string'
          ? body.gift.recipientAddress.line1.trim().slice(0, 200)
          : '';
      const recCity =
        typeof body.gift?.recipientAddress?.city === 'string'
          ? body.gift.recipientAddress.city.trim().slice(0, 100)
          : '';
      const recPostalCode =
        typeof body.gift?.recipientAddress?.postalCode === 'string'
          ? body.gift.recipientAddress.postalCode.trim().slice(0, 32)
          : '';
      const recCountry =
        typeof body.gift?.recipientAddress?.country === 'string'
          ? body.gift.recipientAddress.country.trim().slice(0, 100)
          : 'Pakistan';
      const rawGiftMessage =
        typeof body.gift?.giftMessage === 'string'
          ? body.gift.giftMessage.trim().slice(0, 300)
          : '';
      const requestedWrapping =
        typeof body.gift?.includeWrapping === 'boolean'
          ? body.gift.includeWrapping
          : true;

      const line1 =
        typeof body.shippingAddress?.line1 === 'string'
          ? body.shippingAddress.line1.trim()
          : '';
      const city =
        typeof body.shippingAddress?.city === 'string'
          ? body.shippingAddress.city.trim()
          : '';
      const postalCode =
        typeof body.shippingAddress?.postalCode === 'string'
          ? body.shippingAddress.postalCode.trim()
          : '';
      const country =
        typeof body.shippingAddress?.country === 'string'
          ? body.shippingAddress.country.trim()
          : '';

      if (
        customerName.length < 2 ||
        customerName.length > 120 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
        customerEmail.length > 160 ||
        customerPhone.length < 6 ||
        customerPhone.length > 32
      ) {
        res.status(400).json({
          error: 'Please complete your name, email, and phone number.',
        });
        return;
      }

      if (isGift) {
        if (recipientName.length < 2 || recipientPhone.length < 6) {
          res.status(400).json({
            error: "Please enter the gift recipient's full name and phone number.",
          });
          return;
        }
        if (
          deliveryMethod === 'delivery' &&
          (recLine1.length < 4 || recCity.length < 2 || recPostalCode.length < 2 || recCountry.length < 2)
        ) {
          res.status(400).json({
            error: "Please enter the gift recipient's complete delivery address, city, postal code, and country.",
          });
          return;
        }
      } else if (
        deliveryMethod === 'delivery' &&
        (line1.length < 4 ||
          line1.length > 200 ||
          city.length < 2 ||
          city.length > 100 ||
          postalCode.length < 2 ||
          postalCode.length > 32 ||
          country.length < 2 ||
          country.length > 100)
      ) {
        res.status(400).json({
          error: 'Please enter a complete delivery street address, city, postal code, and country.',
        });
        return;
      }

      if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 25) {
        res.status(400).json({ error: 'Your bag must contain at least one item.' });
        return;
      }

      const paymentMethod = body.payment?.method;
      const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
      let maskedMethodLabel = '';
      let paymentStatus: 'paid' | 'pending_cod' | 'awaiting_verification' = 'pending_cod';
      let initialOrderStatus: OrderStatus = 'pending';

      if (paymentMethod === 'card') {
        if (!stripeKey) {
          res.status(400).json({
            error:
              'Online card payments require STRIPE_SECRET_KEY to be configured on the server. Please select Cash on Delivery, Easypaisa / JazzCash, Bank Transfer, or WhatsApp.',
          });
          return;
        }
        const rawDigits =
          typeof body.payment?.cardNumber === 'string'
            ? body.payment.cardNumber.replace(/\D/g, '')
            : '';
        const expiry =
          typeof body.payment?.expiry === 'string' ? body.payment.expiry.trim() : '';
        const cvc = typeof body.payment?.cvc === 'string' ? body.payment.cvc.trim() : '';
        const cardholderName =
          typeof body.payment?.cardholderName === 'string'
            ? body.payment.cardholderName.trim()
            : '';

        if (!luhnCheck(rawDigits)) {
          res.status(400).json({ error: 'Please enter a valid card number.' });
          return;
        }
        if (!isValidFutureExpiry(expiry)) {
          res.status(400).json({ error: 'Please enter a valid future expiry (MM/YY).' });
          return;
        }
        if (!/^\d{3,4}$/.test(cvc)) {
          res.status(400).json({ error: 'Please enter a valid 3 or 4 digit security code.' });
          return;
        }
        if (cardholderName.length < 2 || cardholderName.length > 120) {
          res.status(400).json({ error: 'Please enter the cardholder name.' });
          return;
        }
        maskedMethodLabel = `Card •••• ${rawDigits.slice(-4)}`;
        paymentStatus = 'paid';
        initialOrderStatus = 'confirmed';
      } else if (paymentMethod === 'easypaisa_jazzcash') {
        const txRef =
          typeof body.payment?.transactionRef === 'string'
            ? body.payment.transactionRef.trim()
            : '';
        if (txRef.length < 4 || txRef.length > 60) {
          res.status(400).json({
            error: 'Enter your Easypaisa / JazzCash Transaction ID (TID) for studio verification.',
          });
          return;
        }
        maskedMethodLabel = `Easypaisa / JazzCash (TID: ${txRef})`;
        paymentStatus = 'awaiting_verification';
        initialOrderStatus = 'pending';
      } else if (paymentMethod === 'bank_transfer') {
        const txRef =
          typeof body.payment?.transactionRef === 'string'
            ? body.payment.transactionRef.trim()
            : '';
        if (txRef.length < 4 || txRef.length > 60) {
          res.status(400).json({
            error: 'Enter your Bank Transfer Reference ID for studio verification.',
          });
          return;
        }
        maskedMethodLabel = `Bank Transfer (Ref: ${txRef})`;
        paymentStatus = 'awaiting_verification';
        initialOrderStatus = 'pending';
      } else if (paymentMethod === 'cod') {
        maskedMethodLabel =
          deliveryMethod === 'pickup' ? 'Pay at Studio Collection' : 'Cash on Delivery';
        paymentStatus = 'pending_cod';
        initialOrderStatus = 'pending';
      } else if (paymentMethod === 'whatsapp') {
        maskedMethodLabel = 'WhatsApp Concierge Order';
        paymentStatus = 'pending_cod';
        initialOrderStatus = 'pending';
      } else {
        res.status(400).json({ error: 'Unsupported payment method selected.' });
        return;
      }

      const result = await mutateStore(async (store) => {
        if (store.settings.ordersPaused) {
          throw new Error(
            `PAUSED:${
              store.settings.ordersPausedMessage ||
              'Checkout is temporarily paused by the studio. Please check back soon.'
            }`
          );
        }

        if (idempotencyKey) {
          const duplicate = store.orders.find(
            (o) => o.idempotencyKey === idempotencyKey
          );
          if (duplicate) {
            return { order: duplicate, duplicate: true };
          }
        }

        // Authoritative server-side Express Delivery check (manual OFF / temp pause / PKT schedule)
        let expressDispatchNote: string | undefined;
        if (deliveryMethod === 'delivery' && deliverySpeed === 'express') {
          const expressCheck = evaluateExpressDeliveryAvailability(
            store.expressDeliveryConfig,
            new Date()
          );
          if (!expressCheck.available) {
            throw new Error(
              `EXPRESS_UNAVAILABLE:${expressCheck.reason || 'Express Delivery Currently Unavailable'}. Please select Normal Delivery.`
            );
          }
          expressDispatchNote =
            store.expressDeliveryConfig.dispatchWindowLabel ||
            'Target preparation & dispatch within 1–2 hours after order acceptance';
        }

        // Authoritative server-side Gift Experience check
        let validatedGiftDetails: OrderGiftDetails | undefined;
        if (isGift) {
          const giftCfg = store.giftExperienceConfig;
          if (!giftCfg.enabled) {
            throw new Error(
              'VALIDATION:The Gift Experience service is currently turned off by the studio.'
            );
          }
          const giftPricing = computeEffectiveGiftPrice(giftCfg, new Date());
          validatedGiftDetails = {
            isGift: true,
            recipientName,
            recipientPhone,
            recipientAddress:
              deliveryMethod === 'delivery'
                ? {
                    line1: recLine1,
                    city: recCity,
                    postalCode: recPostalCode,
                    country: recCountry,
                  }
                : undefined,
            giftMessage:
              giftCfg.personalMessageEnabled && rawGiftMessage
                ? rawGiftMessage
                : undefined,
            includeWrapping: giftCfg.wrappingEnabled ? requestedWrapping : false,
            giftPricePkr: giftPricing.effectivePricePkr,
            giftPriceLabel: giftPricing.label,
            isPromoApplied: giftPricing.isPromoApplied,
          };
        }

        const posterMap = new Map(store.posters.map((p) => [p.id, p]));
        const setMap = new Map(store.sets.map((s) => [s.id, s]));
        const posterCounts = new Map<string, number>();
        const setCounts = new Map<string, number>();
        const orderItems: OrderItem[] = [];
        let hasPhotoFrameItem = false;

        for (const rawItem of body.items!) {
          const itemType =
            rawItem.itemType === 'photo_frame'
              ? 'photo_frame'
              : rawItem.itemType === 'set'
                ? 'set'
                : rawItem.itemType === 'custom_bundle'
                  ? 'custom_bundle'
                  : 'poster';
          const size = rawItem.size as PosterSize;
          const quality: PosterQuality = VALID_QUALITIES.includes(
            rawItem.quality as PosterQuality
          )
            ? (rawItem.quality as PosterQuality)
            : 'standard';
          const frame: FrameOption = VALID_FRAMES.includes(
            rawItem.frame as FrameOption
          )
            ? (rawItem.frame as FrameOption)
            : STANDARD_FRAME;
          const quantity = Number(rawItem.quantity);

          if (
            !VALID_SIZES.includes(size) ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 20
          ) {
            throw new Error('VALIDATION:Invalid print size or quantity.');
          }

          if (
            SIZE_UPCHARGE_PKR[size] === undefined ||
            FRAME_UPCHARGE_PKR[frame] === undefined
          ) {
            throw new Error('VALIDATION:Invalid pricing tier.');
          }

          if (itemType === 'photo_frame') {
            hasPhotoFrameItem = true;
            const photoTitle =
              typeof rawItem.photoTitle === 'string' && rawItem.photoTitle.trim()
                ? rawItem.photoTitle.trim().slice(0, 80)
                : 'Personal Photo Frame';
            const qualityBasePkr = getPhotoFrameBasePricePkr(quality);
            const unitPricePkr = computeUnitPricePkr(qualityBasePkr, size, frame);

            orderItems.push({
              itemType: 'photo_frame',
              posterId: `photo_${crypto.randomBytes(4).toString('hex')}`,
              title: photoTitle,
              artist: 'Original Colour Photo (Sent via WhatsApp)',
              imageUrl: '',
              isUploadedPhoto: false,
              photoViaWhatsapp: true,
              size,
              quality,
              frame,
              quantity,
              unitPricePkr,
              lineTotalPkr: unitPricePkr * quantity,
            });
          } else if (itemType === 'custom_bundle') {
            const ids = Array.isArray(rawItem.posterIds)
              ? Array.from(
                  new Set(
                    rawItem.posterIds.filter(
                      (id): id is string => typeof id === 'string' && id.length > 0
                    )
                  )
                )
              : [];
            if (ids.length < 2) {
              throw new Error('VALIDATION:Custom wall bundle requires at least 2 posters.');
            }
            const bundlePosters: Poster[] = [];
            for (const pid of ids) {
              const p = posterMap.get(pid);
              if (!p) {
                throw new Error(
                  'VALIDATION:One or more artworks in your custom bundle are unavailable.'
                );
              }
              if (p.basePricePkr <= 0) {
                throw new Error(
                  `VALIDATION:Pricing is not yet finalized for "${p.title}".`
                );
              }
              const totalReq = (posterCounts.get(pid) ?? 0) + quantity;
              if (p.stock < totalReq) {
                throw new Error(
                  `STOCK:Only ${p.stock} print(s) of "${p.title}" remain in stock.`
                );
              }
              posterCounts.set(pid, totalReq);
              bundlePosters.push(p);
            }

            const discountPct =
              store.bundleConfig.enabled &&
              bundlePosters.length >= store.bundleConfig.minPosters
                ? store.bundleConfig.discountPercent
                : 0;
            const { finalPkr } = computeCustomBundleUnitPricePkr(
              bundlePosters,
              size,
              frame,
              discountPct,
              quality
            );

            orderItems.push({
              itemType: 'custom_bundle',
              posterId: bundlePosters[0].id,
              posterIds: ids,
              title: `Custom Wall Set (${bundlePosters.length} Artworks)`,
              artist: bundlePosters.map((b) => b.title).join(', '),
              imageUrl: bundlePosters[0].imageUrl,
              size,
              quality,
              frame,
              quantity,
              unitPricePkr: finalPkr,
              lineTotalPkr: finalPkr * quantity,
            });
          } else if (itemType === 'set') {
            const setId = typeof rawItem.setId === 'string' ? rawItem.setId : '';
            const posterSet = setMap.get(setId);
            if (!posterSet) {
              throw new Error('VALIDATION:One or more selected poster sets are no longer available.');
            }
            if (posterSet.setPricePkr <= 0) {
              throw new Error(
                `VALIDATION:Pricing is not yet finalized for "${posterSet.title}".`
              );
            }
            if (!posterSet.sizes.includes(size)) {
              throw new Error(`VALIDATION:Size ${size} is unavailable for ${posterSet.title}.`);
            }
            const totalRequested = (setCounts.get(setId) ?? 0) + quantity;
            if (posterSet.stock < totalRequested) {
              throw new Error(
                `STOCK:Only ${posterSet.stock} set(s) of "${posterSet.title}" remain in stock.`
              );
            }
            setCounts.set(setId, totalRequested);

            const includedCount = Math.max(posterSet.posterIds.length, 2);
            const firstPoster = posterMap.get(posterSet.posterIds[0]);
            const previewImage =
              posterSet.extraImages?.[0] || firstPoster?.imageUrl || '';
            const unitPricePkr = computeSetUnitPricePkr(
              posterSet.setPricePkr,
              includedCount,
              size,
              frame,
              quality
            );

            orderItems.push({
              itemType: 'set',
              posterId: posterSet.id,
              posterIds: posterSet.posterIds,
              title: posterSet.title,
              artist: `${includedCount}-Poster Curated Set`,
              imageUrl: previewImage,
              size,
              quality,
              frame,
              quantity,
              unitPricePkr,
              lineTotalPkr: unitPricePkr * quantity,
            });
          } else {
            const posterId = typeof rawItem.posterId === 'string' ? rawItem.posterId : '';
            const poster = posterMap.get(posterId);
            if (!poster) {
              throw new Error('VALIDATION:One or more selected posters are no longer available.');
            }
            if (poster.basePricePkr <= 0) {
              throw new Error(
                `VALIDATION:Pricing is not yet finalized for "${poster.title}".`
              );
            }
            if (!poster.sizes.includes(size)) {
              throw new Error(`VALIDATION:Size ${size} is unavailable for ${poster.title}.`);
            }
            const totalRequested = (posterCounts.get(posterId) ?? 0) + quantity;
            if (poster.stock < totalRequested) {
              throw new Error(
                `STOCK:Only ${poster.stock} print(s) of "${poster.title}" remain in stock.`
              );
            }
            posterCounts.set(posterId, totalRequested);

            const qualityBasePkr = getPosterBaseByQuality(poster, quality);
            const unitPricePkr = computeUnitPricePkr(qualityBasePkr, size, frame);

            orderItems.push({
              itemType: 'poster',
              posterId: poster.id,
              title: poster.title,
              artist: poster.artist,
              imageUrl: poster.imageUrl,
              size,
              quality,
              frame,
              quantity,
              unitPricePkr,
              lineTotalPkr: unitPricePkr * quantity,
            });
          }
        }

        const subtotalPkr = orderItems.reduce((sum, item) => sum + item.lineTotalPkr, 0);

        let appliedDiscountCode: string | undefined;
        let discountAmountPkr = 0;
        if (rawDiscountCode) {
          if (!store.discountSettings.allowPromoCodesAtCheckout) {
            throw new Error(
              'VALIDATION:Promo codes are currently turned off by the studio.'
            );
          }
          const codeRec = store.discountCodes.find(
            (d) => d.code.toUpperCase() === rawDiscountCode && d.active
          );
          if (!codeRec) {
            throw new Error('VALIDATION:The applied discount code is invalid or expired.');
          }
          if (subtotalPkr < codeRec.minOrderPkr) {
            throw new Error(
              `VALIDATION:Discount code ${codeRec.code} requires at least PKR ${codeRec.minOrderPkr}.`
            );
          }
          discountAmountPkr = computeDiscountAmount(codeRec, subtotalPkr);
          appliedDiscountCode = codeRec.code;
          codeRec.usageCount += 1;
        }

        const breakdown = computeOrderPricingBreakdown({
          subtotalPkr,
          discountAmountPkr,
          deliveryMethod,
          deliverySpeed,
          chargesConfig: store.chargesConfig,
          expressDeliveryConfig: store.expressDeliveryConfig,
          isGift,
          giftExperienceConfig: store.giftExperienceConfig,
        });
        const {
          shippingPkr,
          shippingLabel,
          giftChargePkr,
          giftChargeLabel,
          appliedExtraCharges,
          extraChargesTotalPkr,
          totalPkr,
        } = breakdown;

        let paymentGatewayId = `mp_ref_${crypto.randomBytes(6).toString('hex')}`;

        if (stripeKey && paymentMethod === 'card') {
          const params = new URLSearchParams({
            amount: String(totalPkr * 100),
            currency: 'pkr',
            'metadata[customer_email]': customerEmail,
          });
          const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${stripeKey}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          });
          if (!stripeRes.ok) {
            throw new Error('PAYMENT:Payment gateway authorization declined.');
          }
          const stripeJson = (await stripeRes.json()) as { id?: string };
          if (stripeJson.id) {
            paymentGatewayId = stripeJson.id;
          }
        }

        for (const [posterId, qty] of posterCounts.entries()) {
          const poster = posterMap.get(posterId);
          if (poster) {
            poster.stock -= qty;
            poster.salesCount = (poster.salesCount ?? 0) + qty;
          }
        }
        for (const [setId, qty] of setCounts.entries()) {
          const posterSet = setMap.get(setId);
          if (posterSet) posterSet.stock -= qty;
        }

        const now = new Date().toISOString();
        const orderNumber = generateOrderNumber();
        const orderKind: OrderKind = isGift
          ? 'gift'
          : hasPhotoFrameItem
            ? 'photo_frame'
            : 'standard';
        const effectiveShippingAddress =
          deliveryMethod === 'pickup'
            ? {
                line1: '142 Clifton Studio Block 4',
                city: 'Karachi',
                postalCode: '75600',
                country: 'Pakistan',
              }
            : isGift && validatedGiftDetails?.recipientAddress
              ? validatedGiftDetails.recipientAddress
              : { line1, city, postalCode, country };
        const readyTimelineNote =
          deliveryMethod === 'delivery' && deliverySpeed === 'express'
            ? `EXPRESS: ${expressDispatchNote || 'Target preparation & dispatch within 1–2 hours after order acceptance'}. Delivery arrival time depends on courier & area.`
            : MAX_READY_DAYS_MESSAGE;

        const newOrder: Order = {
          id: `ord_${crypto.randomUUID()}`,
          orderNumber,
          idempotencyKey,
          orderKind,
          customerId,
          customerName,
          customerEmail,
          customerPhone,
          deliveryMethod,
          deliverySpeed,
          expressDispatchNote,
          shippingAddress: effectiveShippingAddress,
          giftDetails: validatedGiftDetails,
          giftChargePkr: isGift ? giftChargePkr : undefined,
          giftChargeLabel: isGift ? giftChargeLabel : undefined,
          items: orderItems,
          subtotalPkr,
          discountCode: appliedDiscountCode,
          discountAmountPkr: discountAmountPkr > 0 ? discountAmountPkr : undefined,
          shippingPkr,
          shippingLabel,
          extraCharges:
            appliedExtraCharges.length > 0 ? appliedExtraCharges : undefined,
          extraChargesTotalPkr:
            extraChargesTotalPkr > 0 ? extraChargesTotalPkr : undefined,
          totalPkr,
          paymentMethod: maskedMethodLabel,
          paymentGatewayId,
          paymentStatus,
          status: initialOrderStatus,
          carrier:
            deliveryMethod === 'pickup'
              ? 'Local Studio Collection'
              : deliverySpeed === 'express'
                ? 'Express Dispatch (Pending Courier)'
                : 'Pending Courier Assignment',
          trackingCode:
            deliveryMethod === 'pickup' ? 'PICKUP-STUDIO-4' : 'Pending dispatch',
          readyTimelineNote,
          timeline: [
            {
              status: initialOrderStatus,
              label: initialOrderStatus === 'confirmed' ? 'Confirmed' : 'Pending',
              timestamp: now,
              note: `${
                paymentStatus === 'paid'
                  ? `Payment confirmed (${maskedMethodLabel}, Ref: ${paymentGatewayId}).`
                  : `Order received (${maskedMethodLabel}, Ref: ${paymentGatewayId}).`
              }${
                orderKind === 'gift'
                  ? ' [GIFT ORDER]'
                  : orderKind === 'photo_frame'
                    ? ' [FRAME MY PHOTO — PHOTO VIA WHATSAPP]'
                    : ''
              }${
                deliverySpeed === 'express' ? ' [EXPRESS DISPATCH]' : ''
              } WhatsApp seller notification pending customer confirmation (${WHATSAPP_DISPLAY}). ${readyTimelineNote}`,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };

        store.orders.unshift(newOrder);

        const createdNotifications: AdminNotification[] = [];
        const productsSummary = summarizeOrderProducts(newOrder);
        const needsConfirmation =
          newOrder.status === 'pending' ||
          newOrder.paymentStatus === 'awaiting_verification';

        const kindTag =
          orderKind === 'gift'
            ? ' [GIFT]'
            : orderKind === 'photo_frame'
              ? ' [PHOTO FRAME]'
              : '';
        const speedTag = deliverySpeed === 'express' ? ' [EXPRESS]' : '';

        const orderNotif = upsertNotificationInStore(store, {
          dedupeKey: needsConfirmation
            ? `order:${newOrder.id}:confirm`
            : `order:${newOrder.id}:new`,
          type: needsConfirmation ? 'order_confirmation' : 'new_order',
          severity:
            needsConfirmation || deliverySpeed === 'express' ? 'urgent' : 'action',
          title: needsConfirmation
            ? `New Order${kindTag}${speedTag} · ${newOrder.orderNumber}`
            : `New Order Received${kindTag}${speedTag} · ${newOrder.orderNumber}`,
          summary: `${newOrder.customerName} ordered ${productsSummary} (${newOrder.paymentMethod})${
            validatedGiftDetails
              ? ` · Gift for ${validatedGiftDetails.recipientName}`
              : ''
          }`,
          actionRequired: needsConfirmation
            ? newOrder.paymentStatus === 'awaiting_verification'
              ? `Verify payment reference (${newOrder.paymentMethod}) & confirm order ${newOrder.orderNumber}.`
              : `Confirm order ${newOrder.orderNumber} to schedule archival printing.`
            : `Process order ${newOrder.orderNumber} for printing & framing.`,
          targetTab: 'orders',
          targetId: newOrder.id,
          orderNumber: newOrder.orderNumber,
          customerName: newOrder.customerName,
          productSummary: productsSummary,
          amountPkr: newOrder.totalPkr,
          orderStatus: newOrder.status,
        });
        if (orderNotif.created) {
          createdNotifications.push(orderNotif.notification);
        }

        for (const [posterId] of posterCounts.entries()) {
          const poster = posterMap.get(posterId);
          if (poster && poster.stock <= 3) {
            const stockNotif = upsertNotificationInStore(store, {
              dedupeKey: `stock:${poster.id}:low:${poster.stock}`,
              type: 'low_stock',
              severity: poster.stock === 0 ? 'urgent' : 'action',
              title:
                poster.stock === 0
                  ? `Artwork Sold Out · ${poster.title}`
                  : `Low Stock (${poster.stock} left) · ${poster.title}`,
              summary: `${poster.title} inventory dropped to ${poster.stock} unit(s) after order ${newOrder.orderNumber}.`,
              actionRequired: 'Update stock count in Artworks & Add catalog.',
              targetTab: 'catalog',
              targetId: poster.id,
              productSummary: poster.title,
              orderStatus: poster.stock === 0 ? 'out_of_stock' : 'low_stock',
            });
            if (stockNotif.created) {
              createdNotifications.push(stockNotif.notification);
            }
          }
        }

        return {
          order: newOrder,
          duplicate: false,
          createdNotifications,
          actionSummary: computeAdminActionSummary(store),
          waNum: store.settings.whatsappNumber,
        };
      });

      const ordTypeLabel =
        result.order.orderKind === 'gift'
          ? 'Gift Order'
          : result.order.orderKind === 'photo_frame'
            ? 'Frame My Photo Order'
            : 'Artwork Order';

      const waSummary = [
        `New ${ordTypeLabel} - Vellum & Frame`,
        `Order Tracking ID: ${result.order.orderNumber}`,
        `Customer: ${result.order.customerName} (${result.order.customerPhone})`,
        ...(result.order.giftDetails
          ? [
              `--- GIFT RECIPIENT ---`,
              `Recipient: ${result.order.giftDetails.recipientName} (${result.order.giftDetails.recipientPhone})`,
              ...(result.order.giftDetails.recipientAddress
                ? [
                    `Recipient Address: ${result.order.giftDetails.recipientAddress.line1}, ${result.order.giftDetails.recipientAddress.city}, ${result.order.giftDetails.recipientAddress.country}`,
                  ]
                : []),
              `Gift Wrapping: ${
                result.order.giftDetails.includeWrapping ? 'Yes (Studio Wrapping & Ribbon)' : 'No'
              }`,
              ...(result.order.giftDetails.giftMessage
                ? [`Gift Message: "${result.order.giftDetails.giftMessage}"`]
                : []),
            ]
          : []),
        `--- ITEMS ---`,
        ...result.order.items.map(
          (it) =>
            `- ${it.quantity}x ${it.title}${
              it.isUploadedPhoto
                ? ' [ORIGINAL COLOUR PHOTO ATTACHED IN ADMIN]'
                : it.itemType === 'photo_frame'
                  ? ' [SEND ORIGINAL COLOUR PHOTO IN THIS WHATSAPP CHAT]'
                  : ''
            } [${QUALITY_LABELS[it.quality || 'standard']}, ${it.size}] = PKR ${it.lineTotalPkr}`
        ),
        `--- PRICE BREAKDOWN ---`,
        `Subtotal: PKR ${result.order.subtotalPkr}`,
        ...(result.order.discountAmountPkr
          ? [
              `Discount (${result.order.discountCode}): -PKR ${result.order.discountAmountPkr}`,
            ]
          : []),
        ...(result.order.giftDetails
          ? [
              `Gift Experience: ${
                (result.order.giftChargePkr || 0) === 0
                  ? 'FREE'
                  : `PKR ${result.order.giftChargePkr}`
              }`,
            ]
          : []),
        `Delivery Option: ${
          result.order.deliveryMethod === 'pickup'
            ? 'Studio Pickup (Free)'
            : `${result.order.shippingLabel || 'Normal Delivery'}: ${
                result.order.shippingPkr === 0
                  ? 'Free'
                  : `PKR ${result.order.shippingPkr}`
              }`
        }`,
        ...((result.order.extraCharges || []).map(
          (ch) => `${ch.label}: PKR ${ch.amountPkr}`
        )),
        `Final Total: PKR ${result.order.totalPkr} (${result.order.paymentMethod})`,
        ...(result.order.deliveryMethod !== 'pickup' && !result.order.giftDetails
          ? [
              `Delivery Address: ${result.order.shippingAddress.line1}, ${result.order.shippingAddress.city}, ${result.order.shippingAddress.country}`,
            ]
          : []),
        ...(result.order.items.some(
          (it) => it.photoViaWhatsapp || (it.itemType === 'photo_frame' && !it.isUploadedPhoto)
        )
          ? [
              `--- PHOTO SUBMISSION ---`,
              `Please attach your photo in this WhatsApp chat for order ${result.order.orderNumber}. Only share photos you have the right and permission to use; photos are handled privately and used only to fulfill your framing order.`,
            ]
          : []),
        ...(result.order.deliverySpeed === 'express'
          ? [
              `Express Note: ${result.order.expressDispatchNote || 'Target preparation & dispatch within 1–2 hours after order acceptance'}.`,
            ]
          : [MAX_READY_DAYS_MESSAGE]),
      ].join('\n');

      if (
        !result.duplicate &&
        'createdNotifications' in result &&
        Array.isArray(result.createdNotifications)
      ) {
        for (const notif of result.createdNotifications) {
          broadcastAdminEvent('notification:new', {
            notification: notif,
            actionSummary: result.actionSummary,
          });
        }
        dispatchNotificationDeliveryAsync(
          result.createdNotifications,
          result.waNum
        );
      }

      const studioWaNumber = (result.waNum || WHATSAPP_NUMBER).replace(/\D/g, '') || WHATSAPP_NUMBER;
      const whatsappNotifyUrl = `https://wa.me/${studioWaNumber}?text=${encodeURIComponent(
        waSummary
      )}`;

      res
        .status(result.duplicate ? 200 : 201)
        .json({ order: toTrackedOrderView(result.order), whatsappNotifyUrl });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout failed.';
      if (msg.startsWith('EXPRESS_UNAVAILABLE:')) {
        res.status(400).json({
          error: msg.split(':').slice(1).join(':'),
          expressUnavailable: true,
        });
        return;
      }
      if (
        msg.startsWith('VALIDATION:') ||
        msg.startsWith('STOCK:') ||
        msg.startsWith('PAUSED:')
      ) {
        res.status(400).json({ error: msg.split(':').slice(1).join(':') });
        return;
      }
      if (msg.startsWith('PAYMENT:')) {
        res.status(402).json({ error: msg.split(':').slice(1).join(':') });
        return;
      }
      res.status(500).json({ error: 'Unable to complete order at this time.' });
    }
  });

  // Per-IP rate limiter for public order tracking (max 30 lookups per minute)
  const trackRateWindowMs = 60_000;
  const trackRateMax = 30;
  const trackRequestsByIp = new Map<string, number[]>();

  // Easy Order Tracking: supports single-field (Phone OR Email OR Order ID) or Order ID + Contact
  api.post('/orders/track', async (req, res) => {
    try {
      const clientIp =
        (typeof req.headers['x-forwarded-for'] === 'string'
          ? req.headers['x-forwarded-for'].split(',')[0].trim()
          : '') ||
        req.ip ||
        'unknown';
      const nowMs = Date.now();
      const recentHits = (trackRequestsByIp.get(clientIp) || []).filter(
        (ts) => nowMs - ts < trackRateWindowMs
      );
      if (recentHits.length >= trackRateMax) {
        res.status(429).json({
          error: 'Too many tracking requests. Please wait a minute and try again.',
        });
        return;
      }
      recentHits.push(nowMs);
      trackRequestsByIp.set(clientIp, recentHits);

      const body = req.body as {
        query?: unknown;
        orderNumber?: unknown;
        contact?: unknown;
        email?: unknown;
        phone?: unknown;
      };

      const singleQuery = typeof body.query === 'string' ? body.query.trim() : '';
      let orderNumber =
        typeof body.orderNumber === 'string'
          ? body.orderNumber.trim().toUpperCase()
          : '';
      let rawContact =
        typeof body.contact === 'string'
          ? body.contact.trim()
          : typeof body.phone === 'string'
            ? body.phone.trim()
            : typeof body.email === 'string'
              ? body.email.trim()
              : '';

      if (singleQuery && !orderNumber && !rawContact) {
        if (/^MP-\d{4}-[A-Z0-9]{4,8}$/i.test(singleQuery)) {
          orderNumber = singleQuery.toUpperCase();
        } else {
          rawContact = singleQuery;
        }
      }

      if (!orderNumber && !rawContact) {
        res.status(400).json({
          error: 'Enter your phone number, email address, or Order ID (e.g. MP-2026-DEMO).',
        });
        return;
      }

      const contactLower = rawContact.toLowerCase();
      const contactDigits = normalizePhoneDigits(rawContact);
      const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactLower);
      const isValidOrderCode = /^MP-\d{4}-[A-Z0-9]{4,8}$/.test(orderNumber);

      if (!orderNumber && !isValidEmail && contactDigits.length < 10) {
        res.status(400).json({
          error:
            'Enter a complete 10+ digit phone number (e.g. 0300 1234567), a valid email address, or an Order ID (MP-2026-...).',
        });
        return;
      }

      if (orderNumber && !rawContact && !isValidOrderCode) {
        res.status(400).json({
          error: 'Order ID format should look like MP-2026-XXXXXX.',
        });
        return;
      }

      const store = await readStore();
      const matchedOrders = store.orders
        .filter((o) => {
          if (orderNumber && rawContact) {
            if (o.orderNumber.toUpperCase() !== orderNumber) return false;
            if (o.customerEmail.toLowerCase() === contactLower) return true;
            if (contactDigits.length >= 6) {
              return normalizePhoneDigits(o.customerPhone) === contactDigits;
            }
            return false;
          }
          if (orderNumber) {
            return o.orderNumber.toUpperCase() === orderNumber;
          }
          if (isValidEmail && o.customerEmail.toLowerCase() === contactLower) {
            return true;
          }
          if (contactDigits.length >= 10) {
            return normalizePhoneDigits(o.customerPhone) === contactDigits;
          }
          return false;
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      if (matchedOrders.length === 0) {
        res.status(404).json({
          error:
            'No matching order found. Check your phone number, email, or Order ID, or contact us on WhatsApp (+92 3294428773).',
        });
        return;
      }

      const trackedViews = matchedOrders.map(toTrackedOrderView);
      res.json({ order: trackedViews[0], orders: trackedViews });
    } catch {
      res.status(500).json({ error: 'Failed to look up order status.' });
    }
  });

  // Confirm that the customer sent their mandatory WhatsApp order notification
  api.post('/orders/confirm-whatsapp', async (req, res) => {
    try {
      const body = req.body as {
        orderNumber?: unknown;
        contact?: unknown;
      };
      const orderNumber =
        typeof body.orderNumber === 'string' ? body.orderNumber.trim().toUpperCase() : '';
      const contact =
        typeof body.contact === 'string' ? body.contact.trim() : '';

      if (!orderNumber || !contact) {
        res.status(400).json({ error: 'Order number and contact are required.' });
        return;
      }

      const contactLower = contact.toLowerCase();
      const contactDigits = normalizePhoneDigits(contact);

      const updatedOrder = await mutateStore((store) => {
        const order = store.orders.find(
          (o) => o.orderNumber.trim().toUpperCase() === orderNumber
        );
        if (!order) return null;

        const emailMatch =
          Boolean(order.customerEmail) &&
          order.customerEmail.trim().toLowerCase() === contactLower;
        const phoneDigits = normalizePhoneDigits(order.customerPhone);
        const phoneMatch =
          contactDigits.length >= 6 &&
          phoneDigits.length >= 6 &&
          (phoneDigits === contactDigits ||
            phoneDigits.endsWith(contactDigits) ||
            contactDigits.endsWith(phoneDigits));

        if (!emailMatch && !phoneMatch) {
          return 'unauthorized' as const;
        }

        if (!order.whatsappNotifiedAt) {
          const now = new Date().toISOString();
          order.whatsappNotifiedAt = now;
          order.updatedAt = now;
          order.timeline.push({
            status: order.status,
            label: 'WhatsApp Notified',
            timestamp: now,
            note: 'Customer confirmed sending the order notification on WhatsApp.',
          });
        }

        return order;
      });

      if (!updatedOrder) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      if (updatedOrder === 'unauthorized') {
        res.status(403).json({ error: 'Contact details do not match this order.' });
        return;
      }

      res.json({ order: toTrackedOrderView(updatedOrder) });
    } catch {
      res.status(500).json({ error: 'Failed to confirm WhatsApp notification.' });
    }
  });

  // Customer Accounts & Order History / Wishlist Sync
  api.post('/account/register', async (req, res) => {
    try {
      const body = req.body as {
        name?: unknown;
        email?: unknown;
        phone?: unknown;
        password?: unknown;
      };
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email =
        typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (
        name.length < 2 ||
        name.length > 100 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        phone.length < 6 ||
        phone.length > 32 ||
        password.length < 6 ||
        password.length > 128
      ) {
        res.status(400).json({
          error:
            'Enter your name, valid email, phone number, and a password (6+ characters).',
        });
        return;
      }

      const created = await mutateStore((store) => {
        if (store.users.some((u) => u.email.toLowerCase() === email)) {
          return null;
        }
        const salt = crypto.randomBytes(16).toString('hex');
        const user: CustomerUserRecord = {
          id: `usr_${crypto.randomBytes(5).toString('hex')}`,
          name,
          email,
          phone,
          passwordSalt: salt,
          passwordHash: hashSecret(password, salt),
          wishlistIds: [],
          createdAt: new Date().toISOString(),
        };
        store.users.push(user);
        return user;
      });

      if (!created) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const token = signToken({
        role: 'customer',
        userId: created.id,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
      });
      res.status(201).json({ token, user: toPublicUser(created) });
    } catch {
      res.status(500).json({ error: 'Failed to create account.' });
    }
  });

  api.post('/account/login', async (req, res) => {
    try {
      const body = req.body as { email?: unknown; password?: unknown };
      const email =
        typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Enter your email and password.' });
        return;
      }

      const store = await readStore();
      const user = store.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const candidateHash = hashSecret(password, user.passwordSalt);
      const a = Buffer.from(candidateHash, 'hex');
      const b = Buffer.from(user.passwordHash, 'hex');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const token = signToken({
        role: 'customer',
        userId: user.id,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
      });
      res.json({ token, user: toPublicUser(user) });
    } catch {
      res.status(500).json({ error: 'Unable to sign in.' });
    }
  });

  api.get('/account/me', requireCustomerAuth, async (req, res) => {
    try {
      const customerId = (req as Request & { customerId: string }).customerId;
      const store = await readStore();
      const user = store.users.find((u) => u.id === customerId);
      if (!user) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      const userDigits = normalizePhoneDigits(user.phone);
      const orders = store.orders
        .filter(
          (o) =>
            o.customerId === user.id ||
            o.customerEmail.toLowerCase() === user.email.toLowerCase() ||
            (userDigits.length >= 6 &&
              normalizePhoneDigits(o.customerPhone) === userDigits)
        )
        .map(toTrackedOrderView);

      res.json({ user: toPublicUser(user), orders });
    } catch {
      res.status(500).json({ error: 'Failed to load account.' });
    }
  });

  api.put('/account/wishlist', requireCustomerAuth, async (req, res) => {
    try {
      const customerId = (req as Request & { customerId: string }).customerId;
      const rawWishlist: unknown[] = Array.isArray(req.body?.wishlistIds)
        ? req.body.wishlistIds
        : [];
      const wishlistIds: string[] = Array.from(
        new Set<string>(
          rawWishlist.filter(
            (id): id is string => typeof id === 'string' && id.length > 0
          )
        )
      ).slice(0, 100);

      const updated = await mutateStore((store) => {
        const user = store.users.find((u) => u.id === customerId);
        if (!user) return null;
        user.wishlistIds = wishlistIds;
        return toPublicUser(user);
      });

      if (!updated) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }
      res.json({ user: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update wishlist.' });
    }
  });

  // Seller / Admin Auth
  api.get('/admin/auth/status', async (req, res) => {
    try {
      const envPasscode = process.env.SELLER_ADMIN_PASSCODE?.trim();
      const envEmail = process.env.SELLER_ADMIN_EMAIL?.trim().toLowerCase();
      const store = await readStore();
      const token = extractBearerToken(req);
      const payload = token ? verifyToken(token) : null;
      const authenticated = Boolean(payload && payload.role === 'seller');

      if (envPasscode) {
        res.json({
          configured: true,
          mode: 'env',
          requiresEmail: Boolean(envEmail),
          authenticated,
          ...(authenticated && envEmail ? { email: envEmail } : {}),
        });
        return;
      }
      if (store.adminCredential) {
        const storedEmail = store.adminCredential.email?.trim().toLowerCase();
        res.json({
          configured: true,
          mode: 'claimed',
          requiresEmail: Boolean(storedEmail),
          authenticated,
          ...(authenticated && storedEmail ? { email: storedEmail } : {}),
        });
        return;
      }
      res.json({
        configured: false,
        mode: 'unclaimed',
        requiresEmail: true,
        authenticated: false,
      });
    } catch {
      res.status(500).json({ error: 'Failed to inspect seller auth status.' });
    }
  });

  api.post('/admin/auth/setup', async (req, res) => {
    try {
      if (process.env.SELLER_ADMIN_PASSCODE?.trim()) {
        res.status(403).json({
          error: 'Administrator passcode is already configured via environment secrets.',
        });
        return;
      }

      const rawEmail =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
        res.status(400).json({ error: 'Please enter a valid admin email address.' });
        return;
      }

      const passcode =
        typeof req.body?.passcode === 'string' ? req.body.passcode : '';
      if (passcode.length < 8 || passcode.length > 128) {
        res.status(400).json({
          error: 'Password must be between 8 and 128 characters.',
        });
        return;
      }

      const claimed = await mutateStore((store) => {
        if (store.adminCredential) return false;
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = hashSecret(passcode, salt);
        store.adminCredential = {
          ...(rawEmail ? { email: rawEmail } : {}),
          salt,
          hash,
          updatedAt: new Date().toISOString(),
        };
        return true;
      });

      if (!claimed) {
        res.status(409).json({
          error: 'Administrator account has already been claimed. Please sign in.',
        });
        return;
      }

      const token = signToken({
        role: 'seller',
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.status(201).json({ token });
    } catch {
      res.status(500).json({ error: 'Failed to set up administrator account.' });
    }
  });

  api.post('/admin/auth/login', async (req, res) => {
    try {
      const email =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const passcode =
        typeof req.body?.passcode === 'string' ? req.body.passcode : '';
      if (!passcode || passcode.length > 128 || email.length > 254) {
        res.status(400).json({ error: 'Please enter your email and password.' });
        return;
      }

      const envPasscode = process.env.SELLER_ADMIN_PASSCODE?.trim();
      const envEmail = process.env.SELLER_ADMIN_EMAIL?.trim().toLowerCase();
      if (envPasscode) {
        const passcodeOk = timingSafeStringEqual(passcode, envPasscode);
        const emailOk = envEmail ? timingSafeStringEqual(email, envEmail) : true;
        if (!passcodeOk || !emailOk) {
          res.status(401).json({
            error: envEmail
              ? 'Incorrect admin email or password.'
              : 'Incorrect administrator password.',
          });
          return;
        }
      } else {
        const store = await readStore();
        if (!store.adminCredential) {
          res.status(400).json({
            error: 'No administrator account configured yet. Create one first.',
          });
          return;
        }
        const storedEmail = store.adminCredential.email?.trim().toLowerCase();
        const emailOk = storedEmail ? timingSafeStringEqual(email, storedEmail) : true;
        const candidateHash = hashSecret(passcode, store.adminCredential.salt);
        const a = Buffer.from(candidateHash, 'hex');
        const b = Buffer.from(store.adminCredential.hash, 'hex');
        const passcodeOk = a.length === b.length && crypto.timingSafeEqual(a, b);
        if (!emailOk || !passcodeOk) {
          res.status(401).json({
            error: storedEmail
              ? 'Incorrect admin email or password.'
              : 'Incorrect administrator password.',
          });
          return;
        }
      }

      const token = signToken({
        role: 'seller',
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.json({ token });
    } catch {
      res.status(500).json({ error: 'Unable to sign in.' });
    }
  });

  // Seller Poster CRUD (with Normal & Better quality pricing, optional discount, simplified specs)
  api.post('/posters/bulk-describe', requireSellerAuth, async (req, res) => {
    try {
      const body = req.body as {
        imageUrl?: unknown;
        filename?: unknown;
        categories?: unknown;
        defaultCategory?: unknown;
        defaultArtist?: unknown;
      };
      const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
      const filename = typeof body.filename === 'string' ? body.filename : '';
      const categories = Array.isArray(body.categories)
        ? body.categories.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
        : ['Modernist', 'Botanical', 'Minimal'];
      const defaultCategory =
        typeof body.defaultCategory === 'string' && body.defaultCategory.trim()
          ? body.defaultCategory.trim()
          : categories[0] || 'Modernist';
      const defaultArtist =
        typeof body.defaultArtist === 'string' && body.defaultArtist.trim()
          ? body.defaultArtist.trim()
          : 'Studio Archive';

      const fallbackTitle = cleanTitleFromFilename(filename);
      const fallbackResult = {
        title: fallbackTitle,
        artist: defaultArtist,
        category: defaultCategory,
        orientation: 'Portrait' as PosterOrientation,
        description: `Curated archival print "${fallbackTitle}" printed on heavyweight matte cotton paper.`,
        aiGenerated: false,
      };

      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(
        imageUrl
      );
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || !match) {
        res.json(fallbackResult);
        return;
      }

      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey });
      const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
      const base64Data = match[2];

      const prompt = [
        'You are a curator for an independent poster & wall art store.',
        'Look at this poster/artwork image and respond with ONLY valid JSON (no markdown fences) matching:',
        '{"title":"2 to 5 poetic gallery words","category":"one exact match from categories list","orientation":"Portrait|Landscape|Square","description":"1 concise editorial sentence, 15 to 30 words"}',
        `Allowed categories: ${categories.join(', ')}.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          { text: prompt },
        ],
      });

      const rawText = (response.text || '').trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
      const parsed = JSON.parse(rawText) as {
        title?: string;
        category?: string;
        orientation?: string;
        description?: string;
      };

      const pickedCategory =
        parsed.category && categories.includes(parsed.category.trim())
          ? parsed.category.trim()
          : defaultCategory;
      const pickedOrientation: PosterOrientation = ALL_ORIENTATIONS.includes(
        parsed.orientation as PosterOrientation
      )
        ? (parsed.orientation as PosterOrientation)
        : 'Portrait';

      res.json({
        title:
          typeof parsed.title === 'string' && parsed.title.trim().length >= 2
            ? parsed.title.trim().slice(0, 90)
            : fallbackTitle,
        artist: defaultArtist,
        category: pickedCategory,
        orientation: pickedOrientation,
        description:
          typeof parsed.description === 'string' && parsed.description.trim().length >= 10
            ? parsed.description.trim().slice(0, 500)
            : fallbackResult.description,
        aiGenerated: true,
      });
    } catch {
      const body = req.body as {
        filename?: unknown;
        defaultCategory?: unknown;
        defaultArtist?: unknown;
      };
      const fallbackTitle = cleanTitleFromFilename(
        typeof body?.filename === 'string' ? body.filename : ''
      );
      res.json({
        title: fallbackTitle,
        artist:
          typeof body?.defaultArtist === 'string' && body.defaultArtist.trim()
            ? body.defaultArtist.trim()
            : 'Studio Archive',
        category:
          typeof body?.defaultCategory === 'string' && body.defaultCategory.trim()
            ? body.defaultCategory.trim()
            : 'Modernist',
        orientation: 'Portrait',
        description: `Curated archival print "${fallbackTitle}" printed on heavyweight matte cotton paper.`,
        aiGenerated: false,
      });
    }
  });

  api.post('/posters', requireSellerAuth, async (req, res) => {
    try {
      const body = req.body as {
        title?: unknown;
        artist?: unknown;
        category?: unknown;
        basePricePkr?: unknown;
        premiumPricePkr?: unknown;
        originalPricePkr?: unknown;
        sizes?: unknown;
        orientation?: unknown;
        frameAvailable?: unknown;
        stock?: unknown;
        edition?: unknown;
        paperSpec?: unknown;
        description?: unknown;
        imageUrl?: unknown;
        galleryImages?: unknown;
        featured?: unknown;
      };

      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const artist = typeof body.artist === 'string' ? body.artist.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '';
      const basePricePkr = Math.round(Number(body.basePricePkr));
      const rawPremium =
        body.premiumPricePkr !== undefined &&
        body.premiumPricePkr !== '' &&
        body.premiumPricePkr !== null
          ? Math.round(Number(body.premiumPricePkr))
          : undefined;
      const rawOriginal =
        body.originalPricePkr !== undefined &&
        body.originalPricePkr !== '' &&
        body.originalPricePkr !== null
          ? Math.round(Number(body.originalPricePkr))
          : undefined;
      const stock = Number(body.stock);
      const edition =
        typeof body.edition === 'string' && body.edition.trim().length >= 2
          ? body.edition.trim()
          : 'Open Studio Edition';
      const paperSpec =
        typeof body.paperSpec === 'string' ? body.paperSpec.trim() : '';
      const description =
        typeof body.description === 'string' ? body.description.trim() : '';
      const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
      const galleryImages = Array.isArray(body.galleryImages)
        ? body.galleryImages
            .filter((g): g is string => typeof g === 'string' && isValidSafeImageUrl(g))
            .slice(0, 4)
        : [];
      const orientation: PosterOrientation = ALL_ORIENTATIONS.includes(
        body.orientation as PosterOrientation
      )
        ? (body.orientation as PosterOrientation)
        : 'Portrait';
      const frameAvailable =
        body.frameAvailable === undefined ? true : Boolean(body.frameAvailable);
      const featured = Boolean(body.featured);

      const sizes = Array.isArray(body.sizes)
        ? body.sizes.filter((s): s is PosterSize => VALID_SIZES.includes(s as PosterSize))
        : [];

      if (
        title.length < 2 ||
        title.length > 100 ||
        artist.length < 2 ||
        artist.length > 80 ||
        category.length < 2 ||
        category.length > 60 ||
        !Number.isFinite(basePricePkr) ||
        basePricePkr < 50 ||
        basePricePkr > 500000 ||
        (rawPremium !== undefined &&
          (!Number.isFinite(rawPremium) ||
            rawPremium < basePricePkr ||
            rawPremium > 500000)) ||
        (rawOriginal !== undefined &&
          (!Number.isFinite(rawOriginal) ||
            rawOriginal < basePricePkr ||
            rawOriginal > 500000)) ||
        !Number.isInteger(stock) ||
        stock < 0 ||
        stock > 10000 ||
        sizes.length === 0 ||
        edition.length > 60 ||
        description.length < 10 ||
        description.length > 600 ||
        !isValidSafeImageUrl(imageUrl)
      ) {
        res.status(400).json({
          error:
            'Please provide valid artwork details, Normal & Better poster PKR prices (50–500,000), sizes, stock, and a valid image.',
        });
        return;
      }

      const storedImageUrl = imageUrl.startsWith('data:image/')
        ? await persistBase64Upload(imageUrl)
        : imageUrl;

      const newPoster: Poster = {
        id: `pst-${crypto.randomBytes(4).toString('hex')}`,
        title,
        artist,
        category,
        basePricePkr,
        premiumPricePkr:
          rawPremium && rawPremium >= basePricePkr ? rawPremium : basePricePkr + 150,
        originalPricePkr:
          rawOriginal && rawOriginal > basePricePkr ? rawOriginal : undefined,
        sizes: Array.from(new Set(sizes)),
        orientation,
        frameAvailable,
        stock,
        edition,
        ...(paperSpec ? { paperSpec } : {}),
        description,
        imageUrl: storedImageUrl,
        galleryImages: galleryImages.length > 0 ? galleryImages : undefined,
        featured,
        viewsCount: 0,
        salesCount: 0,
        createdAt: new Date().toISOString(),
      };

      await mutateStore((store) => {
        if (!store.categories.includes(category)) {
          store.categories.push(category);
        }
        store.posters.unshift(newPoster);
      });

      res.status(201).json({ poster: newPoster });
    } catch {
      res.status(500).json({ error: 'Failed to create artwork.' });
    }
  });

  api.patch('/posters/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const body = req.body as {
        title?: unknown;
        artist?: unknown;
        category?: unknown;
        description?: unknown;
        stock?: unknown;
        basePricePkr?: unknown;
        premiumPricePkr?: unknown;
        originalPricePkr?: unknown;
        sizes?: unknown;
        orientation?: unknown;
        frameAvailable?: unknown;
        featured?: unknown;
        imageUrl?: unknown;
        galleryImages?: unknown;
      };

      const updated = await mutateStore((store) => {
        const poster = store.posters.find((p) => p.id === id);
        if (!poster) return null;

        if (body.title !== undefined) {
          const t = typeof body.title === 'string' ? body.title.trim() : '';
          if (t.length < 2 || t.length > 100) {
            throw new Error('VALIDATION:Title must be 2–100 characters.');
          }
          poster.title = t;
        }
        if (body.artist !== undefined) {
          const a = typeof body.artist === 'string' ? body.artist.trim() : '';
          if (a.length < 2 || a.length > 80) {
            throw new Error('VALIDATION:Artist name must be 2–80 characters.');
          }
          poster.artist = a;
        }
        if (body.category !== undefined) {
          const c = typeof body.category === 'string' ? body.category.trim() : '';
          if (c.length < 2 || c.length > 60) {
            throw new Error('VALIDATION:Invalid category.');
          }
          poster.category = c;
          if (!store.categories.includes(c)) {
            store.categories.push(c);
          }
        }
        if (body.description !== undefined) {
          const d = typeof body.description === 'string' ? body.description.trim() : '';
          if (d.length < 10 || d.length > 600) {
            throw new Error('VALIDATION:Description must be 10–600 characters.');
          }
          poster.description = d;
        }
        if (body.imageUrl !== undefined) {
          const img = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
          if (!isValidSafeImageUrl(img)) {
            throw new Error('VALIDATION:Invalid image URL or upload.');
          }
          poster.imageUrl = img;
        }
        if (body.galleryImages !== undefined && Array.isArray(body.galleryImages)) {
          const imgs = body.galleryImages
            .filter((g): g is string => typeof g === 'string' && isValidSafeImageUrl(g))
            .slice(0, 4);
          poster.galleryImages = imgs.length > 0 ? imgs : undefined;
        }
        if (body.sizes !== undefined && Array.isArray(body.sizes)) {
          const valid = body.sizes.filter((s): s is PosterSize =>
            VALID_SIZES.includes(s as PosterSize)
          );
          if (valid.length === 0) {
            throw new Error('VALIDATION:Select at least one valid size.');
          }
          poster.sizes = Array.from(new Set(valid));
        }
        if (
          body.orientation !== undefined &&
          ALL_ORIENTATIONS.includes(body.orientation as PosterOrientation)
        ) {
          poster.orientation = body.orientation as PosterOrientation;
        }
        if (body.frameAvailable !== undefined) {
          poster.frameAvailable = Boolean(body.frameAvailable);
        }
        if (body.stock !== undefined) {
          const stock = Number(body.stock);
          if (!Number.isInteger(stock) || stock < 0 || stock > 10000) {
            throw new Error('VALIDATION:Stock must be an integer between 0 and 10,000.');
          }
          poster.stock = stock;
        }
        if (body.basePricePkr !== undefined) {
          const price = Math.round(Number(body.basePricePkr));
          if (!Number.isFinite(price) || (price !== 0 && (price < 50 || price > 500000))) {
            throw new Error('VALIDATION:Normal price must be between PKR 50 and PKR 500,000.');
          }
          poster.basePricePkr = price;
        }
        if (body.premiumPricePkr !== undefined) {
          if (body.premiumPricePkr === '' || body.premiumPricePkr === null) {
            poster.premiumPricePkr = poster.basePricePkr > 0 ? poster.basePricePkr + 150 : 0;
          } else {
            const prem = Math.round(Number(body.premiumPricePkr));
            if (
              !Number.isFinite(prem) ||
              (prem !== 0 && (prem < poster.basePricePkr || prem > 500000))
            ) {
              throw new Error(
                'VALIDATION:Better poster price must be at least the Normal poster price.'
              );
            }
            poster.premiumPricePkr = prem;
          }
        }
        if (body.originalPricePkr !== undefined) {
          if (body.originalPricePkr === '' || body.originalPricePkr === null) {
            poster.originalPricePkr = undefined;
          } else {
            const orig = Math.round(Number(body.originalPricePkr));
            if (!Number.isFinite(orig) || orig < poster.basePricePkr || orig > 500000) {
              throw new Error(
                'VALIDATION:Original price must be greater than or equal to sale price.'
              );
            }
            poster.originalPricePkr = orig > poster.basePricePkr ? orig : undefined;
          }
        }
        if (body.featured !== undefined) {
          poster.featured = Boolean(body.featured);
        }

        const emitted: AdminNotification[] = [];
        if (poster.stock <= 3) {
          const stockNotif = upsertNotificationInStore(store, {
            dedupeKey: `stock:${poster.id}:low:${poster.stock}`,
            type: 'low_stock',
            severity: poster.stock === 0 ? 'urgent' : 'action',
            title:
              poster.stock === 0
                ? `Artwork Sold Out · ${poster.title}`
                : `Low Stock (${poster.stock} left) · ${poster.title}`,
            summary: `${poster.title} inventory is now ${poster.stock} unit(s).`,
            actionRequired: 'Restock edition count in Artworks & Add tab.',
            targetTab: 'catalog',
            targetId: poster.id,
            productSummary: poster.title,
            orderStatus: poster.stock === 0 ? 'out_of_stock' : 'low_stock',
          });
          if (stockNotif.created) emitted.push(stockNotif.notification);
        } else {
          markNotificationsCompletedInStore(
            store,
            (n) => n.type === 'low_stock' && n.targetId === poster.id
          );
        }

        return {
          poster,
          emitted,
          actionSummary: computeAdminActionSummary(store),
          waNum: store.settings.whatsappNumber,
        };
      });

      if (!updated) {
        res.status(404).json({ error: 'Artwork not found.' });
        return;
      }
      for (const n of updated.emitted) {
        broadcastAdminEvent('notification:new', {
          notification: n,
          actionSummary: updated.actionSummary,
        });
      }
      if (updated.emitted.length === 0) {
        broadcastAdminEvent('notification:sync', {
          actionSummary: updated.actionSummary,
        });
      }
      dispatchNotificationDeliveryAsync(updated.emitted, updated.waNum);
      res.json({ poster: updated.poster });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.startsWith('VALIDATION:')) {
        res.status(400).json({ error: msg.split(':').slice(1).join(':') });
        return;
      }
      res.status(500).json({ error: 'Failed to update artwork.' });
    }
  });

  api.delete('/posters/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const removed = await mutateStore((store) => {
        const idx = store.posters.findIndex((p) => p.id === id);
        if (idx === -1) return false;
        store.posters.splice(idx, 1);
        store.homepagePromo.posterIds = store.homepagePromo.posterIds.filter(
          (pid) => pid !== id
        );
        return true;
      });
      if (!removed) {
        res.status(404).json({ error: 'Artwork not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete artwork.' });
    }
  });

  // Seller Poster Sets CRUD
  api.post('/sets', requireSellerAuth, async (req, res) => {
    try {
      const body = req.body as {
        title?: unknown;
        description?: unknown;
        posterIds?: unknown;
        extraImages?: unknown;
        setPricePkr?: unknown;
        originalPricePkr?: unknown;
        sizes?: unknown;
        stock?: unknown;
        featured?: unknown;
      };

      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const description =
        typeof body.description === 'string' ? body.description.trim() : '';
      const setPricePkr = Math.round(Number(body.setPricePkr));
      const hasOptionalOriginal =
        body.originalPricePkr !== undefined &&
        body.originalPricePkr !== '' &&
        body.originalPricePkr !== null;
      const originalPricePkr = hasOptionalOriginal
        ? Math.round(Number(body.originalPricePkr))
        : undefined;
      const stock = Number(body.stock);
      const featured = Boolean(body.featured);

      const posterIds = Array.isArray(body.posterIds)
        ? Array.from(
            new Set(
              body.posterIds.filter(
                (id): id is string => typeof id === 'string' && id.length > 0
              )
            )
          )
        : [];
      const extraImages = Array.isArray(body.extraImages)
        ? body.extraImages
            .filter((u): u is string => typeof u === 'string' && isValidSafeImageUrl(u))
            .slice(0, 6)
        : [];
      const sizes = Array.isArray(body.sizes)
        ? body.sizes.filter((s): s is PosterSize => VALID_SIZES.includes(s as PosterSize))
        : [];

      if (
        title.length < 2 ||
        title.length > 100 ||
        description.length < 10 ||
        description.length > 600 ||
        posterIds.length < 2 ||
        !Number.isFinite(setPricePkr) ||
        setPricePkr < 100 ||
        (originalPricePkr !== undefined &&
          (!Number.isFinite(originalPricePkr) ||
            originalPricePkr < setPricePkr ||
            originalPricePkr > 500000)) ||
        !Number.isInteger(stock) ||
        stock < 0 ||
        sizes.length === 0
      ) {
        res.status(400).json({
          error:
            'A poster set needs a title, description, at least 2 selected posters, valid PKR pricing, sizes, and stock.',
        });
        return;
      }

      const createdSet = await mutateStore((store) => {
        const validIds = new Set(store.posters.map((p) => p.id));
        const verifiedIds = posterIds.filter((id) => validIds.has(id));
        if (verifiedIds.length < 2) {
          throw new Error('VALIDATION:Select at least 2 existing posters for this set.');
        }

        const newSet: PosterSet = {
          id: `set-${crypto.randomBytes(4).toString('hex')}`,
          title,
          description,
          posterIds: verifiedIds,
          extraImages: extraImages.length > 0 ? extraImages : undefined,
          setPricePkr,
          ...(originalPricePkr && originalPricePkr > setPricePkr
            ? { originalPricePkr }
            : {}),
          sizes: Array.from(new Set(sizes)),
          stock,
          featured,
          createdAt: new Date().toISOString(),
        };

        store.sets.unshift(newSet);
        return newSet;
      });

      res.status(201).json({ set: createdSet });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.startsWith('VALIDATION:')) {
        res.status(400).json({ error: msg.split(':').slice(1).join(':') });
        return;
      }
      res.status(500).json({ error: 'Failed to create poster set.' });
    }
  });

  api.patch('/sets/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const body = req.body as {
        title?: unknown;
        description?: unknown;
        setPricePkr?: unknown;
        originalPricePkr?: unknown;
        stock?: unknown;
        sizes?: unknown;
        featured?: unknown;
      };

      const updatedSet = await mutateStore((store) => {
        const posterSet = store.sets.find((s) => s.id === id);
        if (!posterSet) return null;

        if (body.title !== undefined) {
          const t = typeof body.title === 'string' ? body.title.trim() : '';
          if (t.length < 2 || t.length > 100) {
            throw new Error('VALIDATION:Set title must be 2–100 characters.');
          }
          posterSet.title = t;
        }
        if (body.description !== undefined) {
          const d = typeof body.description === 'string' ? body.description.trim() : '';
          if (d.length < 10 || d.length > 600) {
            throw new Error('VALIDATION:Description must be 10–600 characters.');
          }
          posterSet.description = d;
        }
        if (body.setPricePkr !== undefined) {
          const price = Math.round(Number(body.setPricePkr));
          if (!Number.isFinite(price) || (price !== 0 && (price < 50 || price > 500000))) {
            throw new Error('VALIDATION:Set price must be between PKR 50 and PKR 500,000.');
          }
          posterSet.setPricePkr = price;
        }
        if (body.originalPricePkr !== undefined) {
          if (body.originalPricePkr === '' || body.originalPricePkr === null) {
            posterSet.originalPricePkr = undefined;
          } else {
            const orig = Math.round(Number(body.originalPricePkr));
            if (!Number.isFinite(orig) || orig < posterSet.setPricePkr || orig > 500000) {
              throw new Error(
                'VALIDATION:Compare-at price must be greater than or equal to set price.'
              );
            }
            posterSet.originalPricePkr = orig > posterSet.setPricePkr ? orig : undefined;
          }
        }
        if (body.stock !== undefined) {
          const stock = Number(body.stock);
          if (!Number.isInteger(stock) || stock < 0 || stock > 10000) {
            throw new Error('VALIDATION:Stock must be an integer between 0 and 10,000.');
          }
          posterSet.stock = stock;
        }
        if (body.sizes !== undefined && Array.isArray(body.sizes)) {
          const valid = body.sizes.filter((s): s is PosterSize =>
            VALID_SIZES.includes(s as PosterSize)
          );
          if (valid.length === 0) {
            throw new Error('VALIDATION:Select at least one valid print size.');
          }
          posterSet.sizes = Array.from(new Set(valid));
        }
        if (body.featured !== undefined) {
          posterSet.featured = Boolean(body.featured);
        }

        return posterSet;
      });

      if (!updatedSet) {
        res.status(404).json({ error: 'Poster set not found.' });
        return;
      }
      res.json({ set: updatedSet });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.startsWith('VALIDATION:')) {
        res.status(400).json({ error: msg.split(':').slice(1).join(':') });
        return;
      }
      res.status(500).json({ error: 'Failed to update poster set.' });
    }
  });

  api.delete('/sets/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const removed = await mutateStore((store) => {
        const idx = store.sets.findIndex((s) => s.id === id);
        if (idx === -1) return false;
        store.sets.splice(idx, 1);
        return true;
      });
      if (!removed) {
        res.status(404).json({ error: 'Poster set not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete poster set.' });
    }
  });

  // Admin Overview (orders, custom requests, discount codes, bundle config, notifications, real sales stats)
  api.get('/admin/orders', requireSellerAuth, async (_req, res) => {
    try {
      const store = await mutateStore((draft) => {
        reconcileStoreNotifications(draft);
        return draft;
      });
      const nonCancelled = store.orders.filter((o) => o.status !== 'cancelled');
      const stats: AdminSalesStats = {
        totalRevenuePkr: nonCancelled.reduce((sum, o) => sum + o.totalPkr, 0),
        totalOrders: store.orders.length,
        pendingOrders: store.orders.filter((o) => o.status === 'pending').length,
        processingOrders: store.orders.filter(
          (o) => o.status === 'confirmed' || o.status === 'processing' || o.status === 'shipped'
        ).length,
        completedOrders: store.orders.filter((o) => o.status === 'delivered').length,
        cancelledOrders: store.orders.filter((o) => o.status === 'cancelled').length,
        customRequestsPending: store.customRequests.filter(
          (r) => r.status === 'pending'
        ).length,
      };

      res.json({
        orders: store.orders,
        discountRequests: store.discountRequests,
        customRequests: store.customRequests,
        discountCodes: store.discountCodes,
        categories: store.categories,
        bundleConfig: store.bundleConfig,
        chargesConfig: store.chargesConfig,
        expressDeliveryConfig: store.expressDeliveryConfig,
        expressAvailability: evaluateExpressDeliveryAvailability(
          store.expressDeliveryConfig
        ),
        giftExperienceConfig: store.giftExperienceConfig,
        effectiveGiftPricing: computeEffectiveGiftPrice(
          store.giftExperienceConfig
        ),
        discountSettings: store.discountSettings,
        homepagePromo: store.homepagePromo,
        settings: store.settings,
        stats,
        notifications: store.notifications,
        actionSummary: computeAdminActionSummary(store),
        whatsappStatus: getWhatsAppIntegrationStatus(store.settings.whatsappNumber),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load admin overview.' });
    }
  });

  // Admin Notifications Centre & Real-Time SSE Stream
  api.get('/admin/notifications', requireSellerAuth, async (_req, res) => {
    try {
      const store = await mutateStore((draft) => {
        reconcileStoreNotifications(draft);
        return draft;
      });
      res.json({
        notifications: store.notifications,
        actionSummary: computeAdminActionSummary(store),
        whatsappStatus: getWhatsAppIntegrationStatus(store.settings.whatsappNumber),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load notifications.' });
    }
  });

  api.get('/admin/notifications/stream', requireSellerAuth, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(
      `event: connected\ndata: ${JSON.stringify({
        ok: true,
        serverTime: new Date().toISOString(),
      })}\n\n`
    );

    adminStreamClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        adminStreamClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      adminStreamClients.delete(res);
    });
  });

  api.patch('/admin/notifications/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const body = req.body as {
        status?: unknown;
        actionState?: unknown;
      };

      if (
        body.status !== undefined &&
        body.status !== 'read' &&
        body.status !== 'unread'
      ) {
        res.status(400).json({ error: 'Invalid notification status.' });
        return;
      }
      if (
        body.actionState !== undefined &&
        body.actionState !== 'pending' &&
        body.actionState !== 'completed'
      ) {
        res.status(400).json({ error: 'Invalid action state.' });
        return;
      }

      const updated = await mutateStore((store) => {
        const item = (store.notifications || []).find((n) => n.id === id);
        if (!item) return null;
        const now = new Date().toISOString();
        if (body.status === 'read' || body.status === 'unread') {
          item.status = body.status;
          item.readAt = body.status === 'read' ? now : undefined;
        }
        if (body.actionState === 'pending' || body.actionState === 'completed') {
          item.actionState = body.actionState;
          item.completedAt = body.actionState === 'completed' ? now : undefined;
          if (body.actionState === 'completed' && body.status === undefined && item.status === 'unread') {
            item.status = 'read';
            item.readAt = item.readAt || now;
          }
        }
        item.updatedAt = now;
        return {
          notification: item,
          actionSummary: computeAdminActionSummary(store),
        };
      });

      if (!updated) {
        res.status(404).json({ error: 'Notification not found.' });
        return;
      }
      broadcastAdminEvent('notification:sync', {
        actionSummary: updated.actionSummary,
      });
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update notification.' });
    }
  });

  api.post('/admin/notifications/mark-all-read', requireSellerAuth, async (_req, res) => {
    try {
      const result = await mutateStore((store) => {
        const now = new Date().toISOString();
        let updatedCount = 0;
        for (const n of store.notifications || []) {
          if (n.status === 'unread') {
            n.status = 'read';
            n.readAt = now;
            n.updatedAt = now;
            updatedCount += 1;
          }
        }
        return {
          updatedCount,
          notifications: store.notifications || [],
          actionSummary: computeAdminActionSummary(store),
        };
      });
      broadcastAdminEvent('notification:sync', {
        actionSummary: result.actionSummary,
      });
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to mark notifications as read.' });
    }
  });

  api.delete('/admin/notifications/clear', requireSellerAuth, async (req, res) => {
    try {
      const modeParam =
        typeof req.query.mode === 'string' ? req.query.mode : 'read';
      const mode =
        modeParam === 'completed' || modeParam === 'all' ? modeParam : 'read';

      const result = await mutateStore((store) => {
        const before = (store.notifications || []).length;
        if (mode === 'all') {
          store.notifications = [];
        } else if (mode === 'completed') {
          store.notifications = (store.notifications || []).filter(
            (n) => n.actionState !== 'completed'
          );
        } else {
          store.notifications = (store.notifications || []).filter(
            (n) => n.status !== 'read'
          );
        }
        return {
          removedCount: before - store.notifications.length,
          notifications: store.notifications,
          actionSummary: computeAdminActionSummary(store),
        };
      });
      broadcastAdminEvent('notification:sync', {
        actionSummary: result.actionSummary,
      });
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to clear notifications.' });
    }
  });

  api.post('/admin/notifications/test-whatsapp', requireSellerAuth, async (_req, res) => {
    try {
      const store = await readStore();
      const testNotification: AdminNotification = {
        id: `ntf_test_${crypto.randomBytes(3).toString('hex')}`,
        dedupeKey: `test:${Date.now()}`,
        type: 'system',
        severity: 'info',
        title: 'Test Order Alert Integration',
        summary: 'Test WhatsApp notification from Vellum & Frame Admin Control Center.',
        actionRequired: 'No action needed — WhatsApp alert routing verification succeeded.',
        status: 'read',
        actionState: 'completed',
        targetTab: 'orders',
        targetId: store.orders[0]?.id || '',
        orderNumber: store.orders[0]?.orderNumber || 'MP-TEST-001',
        customerName: 'Admin Verification Test',
        productSummary: 'Archival Studio Test Alert',
        amountPkr: 299,
        orderStatus: 'confirmed',
        whatsappDelivery: { status: 'not_configured' },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const delivery = await sendWhatsAppMessage({
        notification: testNotification,
        storeWhatsappNumber: store.settings.whatsappNumber,
      });

      res.json({
        delivery,
        whatsappStatus: getWhatsAppIntegrationStatus(store.settings.whatsappNumber),
      });
    } catch {
      res.status(500).json({ error: 'Failed to run WhatsApp test alert.' });
    }
  });

  // Admin Website Settings Management
  api.patch('/admin/settings', requireSellerAuth, async (req, res) => {
    try {
      const body = req.body as Partial<WebsiteSettings>;
      const allowedSectionKeys = [
        'hero',
        'featured',
        'collections',
        'featuredCollections',
        'newArrivals',
        'promo',
        'story',
      ];
      const allowedHeroTargets = [
        'featured-artwork',
        'shop',
        'explore',
        'collections',
        'custom-studio',
      ];
      const allowedNavTargets = [
        'home',
        'shop',
        'explore',
        'collections',
        'custom-studio',
        'help-centre',
        'track',
        'account',
        'policies',
      ];

      const settings = await mutateStore((store) => {
        const current = store.settings;
        if (typeof body.siteName === 'string' && body.siteName.trim()) {
          current.siteName = body.siteName.trim().slice(0, 60);
        }
        if (typeof body.businessName === 'string' && body.businessName.trim()) {
          current.businessName = body.businessName.trim().slice(0, 80);
        }
        if (typeof body.tagline === 'string') {
          current.tagline = body.tagline.trim().slice(0, 120);
        }
        if (typeof body.description === 'string') {
          current.description = body.description.trim().slice(0, 300);
        }
        if (typeof body.contactEmail === 'string' && body.contactEmail.trim()) {
          current.contactEmail = body.contactEmail.trim().slice(0, 100);
        }
        if (typeof body.contactPhone === 'string' && body.contactPhone.trim()) {
          current.contactPhone = body.contactPhone.trim().slice(0, 40);
        }
        if (typeof body.whatsappNumber === 'string' && body.whatsappNumber.trim()) {
          const digits = body.whatsappNumber.replace(/[^\d]/g, '').slice(0, 20);
          if (digits.length >= 7) {
            current.whatsappNumber = digits;
            if (typeof body.whatsappDisplay !== 'string' || !body.whatsappDisplay.trim()) {
              current.whatsappDisplay = `+${digits}`;
            }
          }
        }
        if (typeof body.whatsappDisplay === 'string' && body.whatsappDisplay.trim()) {
          current.whatsappDisplay = body.whatsappDisplay.trim().slice(0, 30);
        }
        if (typeof body.address === 'string' && body.address.trim()) {
          current.address = body.address.trim().slice(0, 200);
        }
        if (typeof body.studioHours === 'string' && body.studioHours.trim()) {
          current.studioHours = body.studioHours.trim().slice(0, 80);
        }
        if (typeof body.dispatchLeadTime === 'string' && body.dispatchLeadTime.trim()) {
          current.dispatchLeadTime = body.dispatchLeadTime.trim().slice(0, 80);
        }
        if (typeof body.currency === 'string' && body.currency.trim()) {
          current.currency = body.currency.trim().toUpperCase().slice(0, 6);
        }
        if (isValidHexColor(body.primaryColor)) {
          current.primaryColor = body.primaryColor.trim().toUpperCase();
        }
        if (isValidHexColor(body.secondaryColor)) {
          current.secondaryColor = body.secondaryColor.trim().toUpperCase();
        }
        if (isValidHexColor(body.backgroundColor)) {
          current.backgroundColor = body.backgroundColor.trim().toUpperCase();
        }
        if (
          body.headerStyle === 'sticky-minimal' ||
          body.headerStyle === 'static-minimal'
        ) {
          current.headerStyle = body.headerStyle;
        }
        if (typeof body.showHeaderTagline === 'boolean') {
          current.showHeaderTagline = body.showHeaderTagline;
        }
        if (typeof body.showHeaderSearch === 'boolean') {
          current.showHeaderSearch = body.showHeaderSearch;
        }
        if (typeof body.footerText === 'string') {
          current.footerText = body.footerText.trim().slice(0, 300);
        }
        if (typeof body.ordersPaused === 'boolean') {
          current.ordersPaused = body.ordersPaused;
        }
        if (typeof body.ordersPausedMessage === 'string') {
          current.ordersPausedMessage = body.ordersPausedMessage.trim().slice(0, 240);
        }
        if (body.socialLinks && typeof body.socialLinks === 'object') {
          current.socialLinks = {
            instagram: sanitizeHttpUrl(
              body.socialLinks.instagram,
              current.socialLinks.instagram
            ),
            pinterest: sanitizeHttpUrl(
              body.socialLinks.pinterest,
              current.socialLinks.pinterest
            ),
            whatsapp: sanitizeHttpUrl(
              body.socialLinks.whatsapp,
              `https://wa.me/${current.whatsappNumber}`
            ),
          };
        }
        if (body.homepageLayout && typeof body.homepageLayout === 'object') {
          const hl = body.homepageLayout;
          const nextVisibility = { ...current.homepageLayout.sectionVisibility };
          if (hl.sectionVisibility && typeof hl.sectionVisibility === 'object') {
            for (const key of allowedSectionKeys) {
              if (typeof hl.sectionVisibility[key] === 'boolean') {
                nextVisibility[key] = hl.sectionVisibility[key];
              }
            }
          }
          const orderableKeys = allowedSectionKeys.filter((k) => k !== 'hero');
          const nextOrder = Array.isArray(hl.sectionsOrder)
            ? Array.from(
                new Set([
                  ...hl.sectionsOrder.filter((k) => orderableKeys.includes(k)),
                  ...orderableKeys,
                ])
              )
            : current.homepageLayout.sectionsOrder;

          current.homepageLayout = {
            heroHeading:
              typeof hl.heroHeading === 'string' && hl.heroHeading.trim()
                ? hl.heroHeading.trim().slice(0, 120)
                : current.homepageLayout.heroHeading,
            heroDescription:
              typeof hl.heroDescription === 'string'
                ? hl.heroDescription.trim().slice(0, 280)
                : current.homepageLayout.heroDescription,
            heroButtonText:
              typeof hl.heroButtonText === 'string' && hl.heroButtonText.trim()
                ? hl.heroButtonText.trim().slice(0, 50)
                : current.homepageLayout.heroButtonText,
            heroButtonUrl:
              typeof hl.heroButtonUrl === 'string' &&
              allowedHeroTargets.includes(hl.heroButtonUrl)
                ? hl.heroButtonUrl
                : current.homepageLayout.heroButtonUrl,
            sectionsOrder: nextOrder,
            sectionVisibility: nextVisibility,
            pinnedHeroPosterIds: Array.isArray(hl.pinnedHeroPosterIds)
              ? Array.from(
                  new Set(
                    hl.pinnedHeroPosterIds.filter(
                      (id): id is string => typeof id === 'string' && id.length > 0
                    )
                  )
                ).slice(0, 8)
              : current.homepageLayout.pinnedHeroPosterIds || [],
            pinnedFeaturedPosterIds: Array.isArray(hl.pinnedFeaturedPosterIds)
              ? Array.from(
                  new Set(
                    hl.pinnedFeaturedPosterIds.filter(
                      (id): id is string => typeof id === 'string' && id.length > 0
                    )
                  )
                ).slice(0, 16)
              : current.homepageLayout.pinnedFeaturedPosterIds || [],
            feedPosterOrder: Array.isArray(hl.feedPosterOrder)
              ? Array.from(
                  new Set(
                    hl.feedPosterOrder.filter(
                      (id): id is string => typeof id === 'string' && id.length > 0
                    )
                  )
                ).slice(0, 500)
              : current.homepageLayout.feedPosterOrder || [],
            hiddenFeedPosterIds: Array.isArray(hl.hiddenFeedPosterIds)
              ? Array.from(
                  new Set(
                    hl.hiddenFeedPosterIds.filter(
                      (id): id is string => typeof id === 'string' && id.length > 0
                    )
                  )
                ).slice(0, 500)
              : current.homepageLayout.hiddenFeedPosterIds || [],
            announcementBannerText:
              typeof hl.announcementBannerText === 'string'
                ? hl.announcementBannerText.trim().slice(0, 220)
                : current.homepageLayout.announcementBannerText,
            announcementBannerActive:
              typeof hl.announcementBannerActive === 'boolean'
                ? hl.announcementBannerActive
                : current.homepageLayout.announcementBannerActive,
            announcementBannerTarget:
              typeof hl.announcementBannerTarget === 'string' &&
              ['none', ...allowedNavTargets].includes(hl.announcementBannerTarget)
                ? hl.announcementBannerTarget
                : current.homepageLayout.announcementBannerTarget,
            announcementBannerBgColor:
              isValidHexColor(hl.announcementBannerBgColor)
                ? hl.announcementBannerBgColor.trim()
                : current.homepageLayout.announcementBannerBgColor || '#173D32',
            announcementBannerTextColor:
              isValidHexColor(hl.announcementBannerTextColor)
                ? hl.announcementBannerTextColor.trim()
                : current.homepageLayout.announcementBannerTextColor || '#FAF8F5',
            featuredArtworkCount:
              hl.featuredArtworkCount === 4 ||
              hl.featuredArtworkCount === 6 ||
              hl.featuredArtworkCount === 8
                ? hl.featuredArtworkCount
                : current.homepageLayout.featuredArtworkCount,
            newArrivalsCount:
              hl.newArrivalsCount === 4 || hl.newArrivalsCount === 6
                ? hl.newArrivalsCount
                : current.homepageLayout.newArrivalsCount,
          };
        }
        if (Array.isArray(body.navigationItems)) {
          const sanitizedNav = body.navigationItems
            .filter(
              (item) =>
                item &&
                typeof item.id === 'string' &&
                typeof item.label === 'string' &&
                typeof item.target === 'string' &&
                allowedNavTargets.includes(item.target)
            )
            .slice(0, 8)
            .map((item, idx) => ({
              id: item.id.trim().slice(0, 32),
              label: item.label.trim().slice(0, 32) || item.target,
              target: item.target,
              visible: Boolean(item.visible),
              order: Number.isFinite(Number(item.order)) ? Number(item.order) : idx + 1,
            }));
          if (sanitizedNav.length > 0) {
            current.navigationItems = sanitizedNav;
          }
        }
        if (Array.isArray(body.faqs)) {
          current.faqs = body.faqs
            .filter(
              (f) =>
                f &&
                typeof f.q === 'string' &&
                typeof f.a === 'string' &&
                f.q.trim().length > 0 &&
                f.a.trim().length > 0
            )
            .slice(0, 30)
            .map((f, idx) => ({
              id:
                typeof f.id === 'string' && f.id.trim()
                  ? f.id.trim().slice(0, 40)
                  : `faq-${idx + 1}`,
              category:
                typeof f.category === 'string' && f.category.trim()
                  ? f.category.trim().slice(0, 40)
                  : 'General',
              q: f.q.trim().slice(0, 220),
              a: f.a.trim().slice(0, 1200),
              order: Number.isFinite(Number(f.order)) ? Number(f.order) : idx + 1,
            }));
        }
        if (body.policies && typeof body.policies === 'object') {
          current.policies = {
            ...current.policies,
            shipping:
              typeof body.policies.shipping === 'string'
                ? body.policies.shipping.trim().slice(0, 1500)
                : current.policies.shipping,
            returns:
              typeof body.policies.returns === 'string'
                ? body.policies.returns.trim().slice(0, 1500)
                : current.policies.returns,
            cancellation:
              typeof body.policies.cancellation === 'string'
                ? body.policies.cancellation.trim().slice(0, 1500)
                : current.policies.cancellation,
            privacy:
              typeof body.policies.privacy === 'string'
                ? body.policies.privacy.trim().slice(0, 1500)
                : current.policies.privacy,
            terms:
              typeof body.policies.terms === 'string'
                ? body.policies.terms.trim().slice(0, 1500)
                : current.policies.terms,
          };
        }
        return current;
      });
      res.json({ settings });
    } catch {
      res.status(500).json({ error: 'Failed to update website settings.' });
    }
  });

  api.post('/admin/settings/reset', requireSellerAuth, async (_req, res) => {
    try {
      const settings = await mutateStore((store) => {
        store.settings = JSON.parse(JSON.stringify(DEFAULT_WEBSITE_SETTINGS)) as WebsiteSettings;
        return store.settings;
      });
      res.json({ settings });
    } catch {
      res.status(500).json({ error: 'Failed to reset website settings.' });
    }
  });

  // Admin Customer Database
  api.get('/admin/customers', requireSellerAuth, async (_req, res) => {
    try {
      const store = await readStore();
      const customerMap = new Map<string, { id: string; name: string; email: string; phone: string; orderCount: number; totalSpentPkr: number; createdAt: string }>();

      for (const u of store.users) {
        customerMap.set(u.email.toLowerCase(), {
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          orderCount: 0,
          totalSpentPkr: 0,
          createdAt: u.createdAt,
        });
      }

      for (const o of store.orders) {
        if (o.status === 'cancelled') continue;
        const key = o.customerEmail.toLowerCase();
        let existing = customerMap.get(key);
        if (!existing) {
          existing = {
            id: o.customerId || `cust_${crypto.randomBytes(4).toString('hex')}`,
            name: o.customerName,
            email: o.customerEmail,
            phone: o.customerPhone,
            orderCount: 0,
            totalSpentPkr: 0,
            createdAt: o.createdAt,
          };
          customerMap.set(key, existing);
        }
        existing.orderCount += 1;
        existing.totalSpentPkr += o.totalPkr;
      }

      const customers = Array.from(customerMap.values()).sort((a, b) => b.totalSpentPkr - a.totalSpentPkr);
      res.json({ customers });
    } catch {
      res.status(500).json({ error: 'Failed to load customer database.' });
    }
  });

  // Admin Categories Management
  api.post('/admin/categories', requireSellerAuth, async (req, res) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      if (name.length < 2 || name.length > 50) {
        res.status(400).json({ error: 'Category name must be 2–50 characters.' });
        return;
      }
      const categories = await mutateStore((store) => {
        if (!store.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
          store.categories.push(name);
        }
        return store.categories;
      });
      res.status(201).json({ categories });
    } catch {
      res.status(500).json({ error: 'Failed to add category.' });
    }
  });

  api.delete('/admin/categories/:name', requireSellerAuth, async (req, res) => {
    try {
      const name = decodeURIComponent(req.params.name);
      const categories = await mutateStore((store) => {
        store.categories = store.categories.filter((c) => c !== name);
        return store.categories;
      });
      res.json({ categories });
    } catch {
      res.status(500).json({ error: 'Failed to delete category.' });
    }
  });

  // Admin Bundle Discount Configuration
  api.patch('/admin/bundle-config', requireSellerAuth, async (req, res) => {
    try {
      const enabled = Boolean(req.body?.enabled);
      const minPosters = Math.max(2, Math.min(10, Math.round(Number(req.body?.minPosters ?? 2))));
      const discountPercent = Math.max(
        0,
        Math.min(75, Math.round(Number(req.body?.discountPercent ?? 0)))
      );
      const label =
        typeof req.body?.label === 'string' && req.body.label.trim().length > 2
          ? req.body.label.trim().slice(0, 80)
          : `${discountPercent}% Studio Wall Set Savings (${minPosters}+ Posters)`;

      const bundleConfig = await mutateStore((store) => {
        store.bundleConfig = { enabled, minPosters, discountPercent, label };
        return store.bundleConfig;
      });
      res.json({ bundleConfig });
    } catch {
      res.status(500).json({ error: 'Failed to update bundle configuration.' });
    }
  });

  // Admin Delivery Price & Custom Extra Charges Configuration
  api.patch('/admin/charges-config', requireSellerAuth, async (req, res) => {
    try {
      const body = req.body as {
        insuredDeliveryEnabled?: unknown;
        insuredDeliveryLabel?: unknown;
        insuredDeliveryPricePkr?: unknown;
        freeDeliveryThresholdEnabled?: unknown;
        freeDeliveryThresholdPkr?: unknown;
        extraCharges?: unknown;
      };

      const insuredDeliveryEnabled = Boolean(body.insuredDeliveryEnabled);
      const insuredDeliveryLabel =
        typeof body.insuredDeliveryLabel === 'string' &&
        body.insuredDeliveryLabel.trim().length >= 2
          ? body.insuredDeliveryLabel.trim().slice(0, 60)
          : 'Insured Delivery';

      const insuredDeliveryPricePkr = Math.round(Number(body.insuredDeliveryPricePkr ?? 0));
      if (
        !Number.isFinite(insuredDeliveryPricePkr) ||
        insuredDeliveryPricePkr < 0 ||
        insuredDeliveryPricePkr > 50000
      ) {
        res.status(400).json({
          error: 'Insured delivery price must be between PKR 0 and PKR 50,000.',
        });
        return;
      }

      const freeDeliveryThresholdEnabled = Boolean(body.freeDeliveryThresholdEnabled);
      const freeDeliveryThresholdPkr = Math.round(
        Number(body.freeDeliveryThresholdPkr ?? 0)
      );
      if (
        !Number.isFinite(freeDeliveryThresholdPkr) ||
        freeDeliveryThresholdPkr < 0 ||
        freeDeliveryThresholdPkr > 500000
      ) {
        res.status(400).json({
          error: 'Free delivery threshold must be between PKR 0 and PKR 500,000.',
        });
        return;
      }

      const rawCharges = Array.isArray(body.extraCharges) ? body.extraCharges : [];
      if (rawCharges.length > 20) {
        res.status(400).json({ error: 'You can add up to 20 custom charges.' });
        return;
      }

      const sanitizedCharges: ExtraChargeItem[] = [];
      for (const item of rawCharges) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as Record<string, unknown>;
        const label = typeof rec.label === 'string' ? rec.label.trim().slice(0, 60) : '';
        const amountPkr = Math.round(Number(rec.amountPkr));
        if (label.length < 2) {
          res.status(400).json({
            error: 'Each extra charge needs a label of at least 2 characters.',
          });
          return;
        }
        if (!Number.isFinite(amountPkr) || amountPkr < 0 || amountPkr > 100000) {
          res.status(400).json({
            error: `Invalid amount for "${label}". Must be between PKR 0 and PKR 100,000.`,
          });
          return;
        }
        const id =
          typeof rec.id === 'string' && /^[a-zA-Z0-9_-]{3,40}$/.test(rec.id)
            ? rec.id
            : `chg_${crypto.randomBytes(4).toString('hex')}`;
        sanitizedCharges.push({
          id,
          label,
          amountPkr,
          enabled: Boolean(rec.enabled),
          appliesTo: rec.appliesTo === 'delivery' ? 'delivery' : 'all',
        });
      }

      const chargesConfig = await mutateStore((store) => {
        store.chargesConfig = {
          insuredDeliveryEnabled,
          insuredDeliveryLabel,
          insuredDeliveryPricePkr,
          freeDeliveryThresholdEnabled,
          freeDeliveryThresholdPkr,
          extraCharges: sanitizedCharges,
        };
        return store.chargesConfig;
      });

      res.json({ chargesConfig });
    } catch {
      res.status(500).json({ error: 'Failed to update delivery & extra charges.' });
    }
  });

  // Admin Express Delivery Management Configuration
  api.patch('/admin/express-delivery-config', requireSellerAuth, async (req, res) => {
    try {
      const body = req.body as {
        enabled?: unknown;
        temporarilyDisabled?: unknown;
        temporaryMessage?: unknown;
        feePkr?: unknown;
        defaultStartTime?: unknown;
        defaultEndTime?: unknown;
        dispatchWindowLabel?: unknown;
        schedule?: Partial<Record<DayOfWeekKey, Partial<ExpressDaySchedule>>>;
      };

      const feePkr = Math.round(Number(body.feePkr ?? DEFAULT_EXPRESS_DELIVERY_CONFIG.feePkr));
      if (!Number.isFinite(feePkr) || feePkr < 0 || feePkr > 50000) {
        res.status(400).json({
          error: 'Express delivery fee must be between PKR 0 and PKR 50,000.',
        });
        return;
      }

      const defaultStartTime = isValidTimeHHMM(body.defaultStartTime)
        ? body.defaultStartTime.trim()
        : DEFAULT_EXPRESS_DELIVERY_CONFIG.defaultStartTime;
      const defaultEndTime = isValidTimeHHMM(body.defaultEndTime)
        ? body.defaultEndTime.trim()
        : DEFAULT_EXPRESS_DELIVERY_CONFIG.defaultEndTime;

      const schedule = {} as Record<DayOfWeekKey, ExpressDaySchedule>;
      for (const day of DAY_OF_WEEK_LABELS) {
        const raw = body.schedule?.[day.key];
        const fallback = DEFAULT_EXPRESS_DELIVERY_CONFIG.schedule[day.key];
        schedule[day.key] = {
          enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : fallback.enabled,
          startTime: isValidTimeHHMM(raw?.startTime) ? raw.startTime.trim() : defaultStartTime,
          endTime: isValidTimeHHMM(raw?.endTime) ? raw.endTime.trim() : defaultEndTime,
        };
      }

      const expressDeliveryConfig = await mutateStore((store) => {
        store.expressDeliveryConfig = {
          enabled: Boolean(body.enabled),
          temporarilyDisabled: Boolean(body.temporarilyDisabled),
          temporaryMessage:
            typeof body.temporaryMessage === 'string' && body.temporaryMessage.trim()
              ? body.temporaryMessage.trim().slice(0, 140)
              : 'Express Delivery Currently Unavailable',
          feePkr,
          defaultStartTime,
          defaultEndTime,
          dispatchWindowLabel:
            typeof body.dispatchWindowLabel === 'string' &&
            body.dispatchWindowLabel.trim()
              ? body.dispatchWindowLabel.trim().slice(0, 140)
              : DEFAULT_EXPRESS_DELIVERY_CONFIG.dispatchWindowLabel,
          schedule,
        };
        return store.expressDeliveryConfig;
      });

      const expressAvailability = evaluateExpressDeliveryAvailability(
        expressDeliveryConfig,
        new Date()
      );
      res.json({ expressDeliveryConfig, expressAvailability });
    } catch {
      res.status(500).json({ error: 'Failed to update express delivery settings.' });
    }
  });

  // Admin Gift Experience Management Configuration
  api.patch('/admin/gift-experience-config', requireSellerAuth, async (req, res) => {
    try {
      const body = req.body as {
        enabled?: unknown;
        pricePkr?: unknown;
        isFree?: unknown;
        wrappingEnabled?: unknown;
        personalMessageEnabled?: unknown;
        promoActive?: unknown;
        promoLabel?: unknown;
        promoEndDate?: unknown;
        promoPricePkr?: unknown;
      };

      const pricePkr = Math.round(Number(body.pricePkr ?? DEFAULT_GIFT_EXPERIENCE_CONFIG.pricePkr));
      if (!Number.isFinite(pricePkr) || pricePkr < 0 || pricePkr > 50000) {
        res.status(400).json({
          error: 'Gift Experience price must be between PKR 0 and PKR 50,000.',
        });
        return;
      }

      const promoPricePkr = Math.round(Number(body.promoPricePkr ?? 0));
      if (!Number.isFinite(promoPricePkr) || promoPricePkr < 0 || promoPricePkr > 50000) {
        res.status(400).json({
          error: 'Promotional gift price must be between PKR 0 and PKR 50,000.',
        });
        return;
      }

      const rawEndDate =
        typeof body.promoEndDate === 'string' ? body.promoEndDate.trim() : '';
      if (rawEndDate && !/^\d{4}-\d{2}-\d{2}$/.test(rawEndDate)) {
        res.status(400).json({
          error: 'Promotion end date must use YYYY-MM-DD format.',
        });
        return;
      }

      const giftExperienceConfig = await mutateStore((store) => {
        store.giftExperienceConfig = {
          enabled: Boolean(body.enabled),
          pricePkr,
          isFree: Boolean(body.isFree),
          wrappingEnabled: Boolean(body.wrappingEnabled),
          personalMessageEnabled: Boolean(body.personalMessageEnabled),
          promoActive: Boolean(body.promoActive),
          promoLabel:
            typeof body.promoLabel === 'string' && body.promoLabel.trim()
              ? body.promoLabel.trim().slice(0, 100)
              : 'Introductory Offer — FREE Gift Experience',
          promoEndDate: rawEndDate,
          promoPricePkr,
        };
        return store.giftExperienceConfig;
      });

      const effectiveGiftPricing = computeEffectiveGiftPrice(
        giftExperienceConfig,
        new Date()
      );
      res.json({ giftExperienceConfig, effectiveGiftPricing });
    } catch {
      res.status(500).json({ error: 'Failed to update Gift Experience settings.' });
    }
  });

  // Admin Optional / Secondary Discount Features Settings
  api.patch('/admin/discount-settings', requireSellerAuth, async (req, res) => {
    try {
      const body = req.body as {
        showCompareAtDiscounts?: unknown;
        allowPromoCodesAtCheckout?: unknown;
        allowDiscountRequests?: unknown;
      };
      const discountSettings = await mutateStore((store) => {
        if (body.showCompareAtDiscounts !== undefined) {
          store.discountSettings.showCompareAtDiscounts = Boolean(
            body.showCompareAtDiscounts
          );
        }
        if (body.allowPromoCodesAtCheckout !== undefined) {
          store.discountSettings.allowPromoCodesAtCheckout = Boolean(
            body.allowPromoCodesAtCheckout
          );
        }
        if (body.allowDiscountRequests !== undefined) {
          store.discountSettings.allowDiscountRequests = Boolean(
            body.allowDiscountRequests
          );
        }
        return store.discountSettings;
      });
      res.json({ discountSettings });
    } catch {
      res.status(500).json({ error: 'Failed to update discount preferences.' });
    }
  });

  // Admin Homepage Promotional Collection Configuration
  api.patch('/admin/homepage-promo', requireSellerAuth, async (req, res) => {
    try {
      const enabled = Boolean(req.body?.enabled);
      const eyebrow =
        typeof req.body?.eyebrow === 'string' && req.body.eyebrow.trim().length > 0
          ? req.body.eyebrow.trim().slice(0, 40)
          : 'Studio Spotlight';
      const heading =
        typeof req.body?.heading === 'string' ? req.body.heading.trim().slice(0, 80) : '';
      const subtitle =
        typeof req.body?.subtitle === 'string'
          ? req.body.subtitle.trim().slice(0, 180)
          : '';
      const rawPosterIds: string[] = Array.isArray(req.body?.posterIds)
        ? (req.body.posterIds as unknown[]).filter(
            (id): id is string => typeof id === 'string'
          )
        : [];

      if (heading.length < 2) {
        res.status(400).json({
          error: 'Please provide a section heading (at least 2 characters).',
        });
        return;
      }

      const homepagePromo = await mutateStore((store) => {
        const validIds = new Set(store.posters.map((p) => p.id));
        const posterIds: string[] = Array.from(new Set<string>(rawPosterIds))
          .filter((id) => validIds.has(id))
          .slice(0, 8);
        store.homepagePromo = {
          enabled,
          eyebrow,
          heading,
          subtitle,
          posterIds,
        };
        return store.homepagePromo;
      });

      res.json({ homepagePromo });
    } catch {
      res.status(500).json({ error: 'Failed to update homepage promotional section.' });
    }
  });

  // Admin Discount Codes CRUD
  api.post('/admin/discount-codes', requireSellerAuth, async (req, res) => {
    try {
      const code =
        typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
      const type = req.body?.type === 'fixed' ? 'fixed' : 'percentage';
      const value = Math.round(Number(req.body?.value));
      const minOrderPkr = Math.max(0, Math.round(Number(req.body?.minOrderPkr ?? 0)));

      if (
        !/^[A-Z0-9_-]{3,24}$/.test(code) ||
        !Number.isFinite(value) ||
        value <= 0 ||
        (type === 'percentage' && value > 90)
      ) {
        res.status(400).json({
          error: 'Enter an alphanumeric code (3–24 chars) and valid discount value.',
        });
        return;
      }

      const created = await mutateStore((store) => {
        if (store.discountCodes.some((d) => d.code.toUpperCase() === code)) {
          return null;
        }
        const record: DiscountCode = {
          id: `disc_${crypto.randomBytes(4).toString('hex')}`,
          code,
          type,
          value,
          minOrderPkr,
          active: true,
          usageCount: 0,
          createdAt: new Date().toISOString(),
        };
        store.discountCodes.unshift(record);
        return record;
      });

      if (!created) {
        res.status(409).json({ error: 'A discount code with that name already exists.' });
        return;
      }
      res.status(201).json({ discountCode: created });
    } catch {
      res.status(500).json({ error: 'Failed to create discount code.' });
    }
  });

  api.patch('/admin/discount-codes/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const updated = await mutateStore((store) => {
        const item = store.discountCodes.find((d) => d.id === id);
        if (!item) return null;
        item.active = !item.active;
        return item;
      });
      if (!updated) {
        res.status(404).json({ error: 'Discount code not found.' });
        return;
      }
      res.json({ discountCode: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update discount code.' });
    }
  });

  api.delete('/admin/discount-codes/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const deleted = await mutateStore((store) => {
        const idx = store.discountCodes.findIndex((d) => d.id === id);
        if (idx === -1) return false;
        store.discountCodes.splice(idx, 1);
        return true;
      });
      if (!deleted) {
        res.status(404).json({ error: 'Discount code not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete discount code.' });
    }
  });

  // Admin Custom Studio Request Review & Quotation
  api.patch('/admin/custom-requests/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const status = req.body?.status as CustomRequestStatus;
      const adminQuotePkr =
        req.body?.adminQuotePkr !== undefined && req.body?.adminQuotePkr !== ''
          ? Math.round(Number(req.body.adminQuotePkr))
          : undefined;
      const adminNote =
        typeof req.body?.adminNote === 'string'
          ? req.body.adminNote.trim().slice(0, 500)
          : undefined;

      if (!VALID_CUSTOM_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid custom request status.' });
        return;
      }

      const updated = await mutateStore((store) => {
        const item = store.customRequests.find((r) => r.id === id);
        if (!item) return null;
        item.status = status;
        if (adminQuotePkr && Number.isFinite(adminQuotePkr) && adminQuotePkr > 0) {
          item.adminQuotePkr = adminQuotePkr;
        }
        if (adminNote !== undefined) {
          item.adminNote = adminNote;
        }
        item.updatedAt = new Date().toISOString();
        if (status !== 'pending') {
          markNotificationsCompletedInStore(store, (n) => n.targetId === item.id);
        }
        return {
          customRequest: item,
          actionSummary: computeAdminActionSummary(store),
        };
      });

      if (!updated) {
        res.status(404).json({ error: 'Custom request not found.' });
        return;
      }
      broadcastAdminEvent('notification:sync', {
        actionSummary: updated.actionSummary,
      });
      res.json({ customRequest: updated.customRequest });
    } catch {
      res.status(500).json({ error: 'Failed to update custom request.' });
    }
  });

  api.patch('/admin/discount-requests/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const updated = await mutateStore((store) => {
        const dr = store.discountRequests.find((r) => r.id === id);
        if (!dr) return null;
        dr.status = 'reviewed';
        markNotificationsCompletedInStore(store, (n) => n.targetId === dr.id);
        return {
          discountRequest: dr,
          actionSummary: computeAdminActionSummary(store),
        };
      });
      if (!updated) {
        res.status(404).json({ error: 'Discount request not found.' });
        return;
      }
      broadcastAdminEvent('notification:sync', {
        actionSummary: updated.actionSummary,
      });
      res.json({ discountRequest: updated.discountRequest });
    } catch {
      res.status(500).json({ error: 'Failed to update discount request.' });
    }
  });

  api.patch('/admin/orders/:id', requireSellerAuth, async (req, res) => {
    try {
      const id = req.params.id;
      const body = req.body as {
        status?: unknown;
        carrier?: unknown;
        trackingCode?: unknown;
        paymentStatus?: unknown;
        note?: unknown;
      };

      const status = body.status as OrderStatus;
      if (!VALID_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid order status.' });
        return;
      }

      const carrier =
        typeof body.carrier === 'string' ? body.carrier.trim().slice(0, 80) : undefined;
      const trackingCode =
        typeof body.trackingCode === 'string'
          ? body.trackingCode.trim().slice(0, 80)
          : undefined;
      const customNote =
        typeof body.note === 'string' ? body.note.trim().slice(0, 240) : '';

      const updated = await mutateStore((store) => {
        const order = store.orders.find((o) => o.id === id);
        if (!order) return null;

        const previousStatus = order.status;
        const now = new Date().toISOString();

        // Restore stock if cancelling a previously active order
        if (previousStatus !== 'cancelled' && status === 'cancelled') {
          const posterMap = new Map(store.posters.map((p) => [p.id, p]));
          const setMap = new Map(store.sets.map((s) => [s.id, s]));
          for (const item of order.items) {
            if (item.itemType === 'set') {
              const s = setMap.get(item.posterId);
              if (s) s.stock += item.quantity;
            } else if (item.itemType === 'custom_bundle' && Array.isArray(item.posterIds)) {
              for (const pid of item.posterIds) {
                const p = posterMap.get(pid);
                if (p) p.stock += item.quantity;
              }
            } else {
              const p = posterMap.get(item.posterId);
              if (p) p.stock += item.quantity;
            }
          }
        }

        if (carrier !== undefined && carrier.length > 0) {
          order.carrier = carrier;
        }
        if (trackingCode !== undefined && trackingCode.length > 0) {
          order.trackingCode = trackingCode;
        }
        if (
          body.paymentStatus === 'paid' ||
          body.paymentStatus === 'pending_cod' ||
          body.paymentStatus === 'awaiting_verification'
        ) {
          order.paymentStatus = body.paymentStatus;
        }

        const stepInfo = ORDER_STATUS_STEPS.find((s) => s.key === status);
        if (previousStatus !== status || customNote) {
          order.timeline.push({
            status,
            label: stepInfo ? stepInfo.label : status,
            timestamp: now,
            note:
              customNote ||
              (status === 'shipped' && order.trackingCode
                ? `Dispatched via ${order.carrier} (Tracking: ${order.trackingCode}).`
                : stepInfo?.description || 'Order status updated by studio.'),
          });
        }
        order.status = status;
        order.updatedAt = now;

        const emitted: AdminNotification[] = [];
        const productsSummary = summarizeOrderProducts(order);

        if (previousStatus !== status) {
          if (status === 'confirmed') {
            markNotificationsCompletedInStore(
              store,
              (n) =>
                n.targetId === order.id &&
                (n.type === 'order_confirmation' || n.type === 'new_order')
            );
            const procNotif = upsertNotificationInStore(store, {
              dedupeKey: `order:${order.id}:process`,
              type: 'order_processing',
              severity: 'action',
              title: `Order Waiting for Processing · ${order.orderNumber}`,
              summary: `${order.customerName} · ${productsSummary}`,
              actionRequired: `Start archival print & framing for ${order.orderNumber}.`,
              targetTab: 'orders',
              targetId: order.id,
              orderNumber: order.orderNumber,
              customerName: order.customerName,
              productSummary: productsSummary,
              amountPkr: order.totalPkr,
              orderStatus: status,
            });
            if (procNotif.created) emitted.push(procNotif.notification);
          } else if (status === 'processing') {
            markNotificationsCompletedInStore(
              store,
              (n) =>
                n.targetId === order.id &&
                (n.type === 'order_confirmation' ||
                  n.type === 'new_order' ||
                  n.type === 'order_processing')
            );
            const dispNotif = upsertNotificationInStore(store, {
              dedupeKey: `order:${order.id}:dispatch`,
              type: 'order_dispatch',
              severity: 'action',
              title: `Order Ready for Dispatch Prep · ${order.orderNumber}`,
              summary: `${order.customerName} · ${productsSummary}`,
              actionRequired:
                order.deliveryMethod === 'pickup'
                  ? `Complete framing and mark ${order.orderNumber} ready for Studio Pickup.`
                  : `Pack print, set courier tracking code, and mark ${order.orderNumber} Shipped.`,
              targetTab: 'orders',
              targetId: order.id,
              orderNumber: order.orderNumber,
              customerName: order.customerName,
              productSummary: productsSummary,
              amountPkr: order.totalPkr,
              orderStatus: status,
            });
            if (dispNotif.created) emitted.push(dispNotif.notification);
          } else if (status === 'shipped') {
            markNotificationsCompletedInStore(store, (n) => n.targetId === order.id);
            const shipNotif = upsertNotificationInStore(store, {
              dedupeKey: `order:${order.id}:delivery`,
              type: 'order_dispatch',
              severity: 'info',
              title: `Order Dispatched · ${order.orderNumber}`,
              summary: `${order.customerName} · ${order.carrier} (${order.trackingCode})`,
              actionRequired: `Follow delivery tracking until ${order.orderNumber} is delivered.`,
              targetTab: 'orders',
              targetId: order.id,
              orderNumber: order.orderNumber,
              customerName: order.customerName,
              productSummary: productsSummary,
              amountPkr: order.totalPkr,
              orderStatus: status,
            });
            if (shipNotif.created) emitted.push(shipNotif.notification);
          } else if (status === 'delivered' || status === 'cancelled') {
            markNotificationsCompletedInStore(store, (n) => n.targetId === order.id);
          }
        }

        return {
          order,
          emitted,
          actionSummary: computeAdminActionSummary(store),
          waNum: store.settings.whatsappNumber,
        };
      });

      if (!updated) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      for (const n of updated.emitted) {
        broadcastAdminEvent('notification:new', {
          notification: n,
          actionSummary: updated.actionSummary,
        });
      }
      if (updated.emitted.length === 0) {
        broadcastAdminEvent('notification:sync', {
          actionSummary: updated.actionSummary,
        });
      }
      dispatchNotificationDeliveryAsync(updated.emitted, updated.waNum);

      res.json({ order: updated.order });
    } catch {
      res.status(500).json({ error: 'Failed to update order status.' });
    }
  });

  app.use('/api', api);

  const publicAssetsDir = path.resolve(process.cwd(), 'public', 'assets');
  if (fs.existsSync(publicAssetsDir)) {
    app.use('/assets', express.static(publicAssetsDir));
  }

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vellum & Frame running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
