export type PosterCategory = string;

export type PosterSize = 'A4';

export type PosterOrientation = 'Portrait' | 'Landscape' | 'Square';

export type PosterQuality = 'standard' | 'premium';

export type FrameOption =
  | 'studio-frame'
  | 'unframed'
  | 'matte-black'
  | 'natural-oak';

export type DeliveryMethod = 'delivery' | 'pickup';
export type DeliverySpeed = 'normal' | 'express';
export type OrderKind = 'standard' | 'photo_frame' | 'gift';
export type DayOfWeekKey = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';

export type PaymentGatewayMethod =
  | 'cod'
  | 'easypaisa_jazzcash'
  | 'bank_transfer'
  | 'whatsapp'
  | 'card';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface Poster {
  id: string;
  title: string;
  artist: string;
  category: PosterCategory;
  basePricePkr: number;
  premiumPricePkr?: number;
  originalPricePkr?: number;
  sizes: PosterSize[];
  orientation?: PosterOrientation;
  frameAvailable?: boolean;
  stock: number;
  edition: string;
  paperSpec?: string;
  description: string;
  imageUrl: string;
  galleryImages?: string[];
  featured: boolean;
  viewsCount?: number;
  salesCount?: number;
  isSet?: boolean;
  setId?: string;
  createdAt: string;
}

export interface PosterSet {
  id: string;
  title: string;
  description: string;
  posterIds: string[];
  extraImages?: string[];
  setPricePkr: number;
  premiumPricePkr?: number;
  originalPricePkr?: number;
  sizes: PosterSize[];
  stock: number;
  featured: boolean;
  category?: string;
  createdAt: string;
}

export interface ExtraChargeItem {
  id: string;
  label: string;
  amountPkr: number;
  enabled: boolean;
  appliesTo: 'all' | 'delivery';
}

export interface ShippingChargeConfig {
  insuredDeliveryEnabled: boolean;
  insuredDeliveryLabel: string;
  insuredDeliveryPricePkr: number;
  freeDeliveryThresholdEnabled: boolean;
  freeDeliveryThresholdPkr: number;
  extraCharges: ExtraChargeItem[];
}

export const DEFAULT_CHARGES_CONFIG: ShippingChargeConfig = {
  insuredDeliveryEnabled: true,
  insuredDeliveryLabel: 'Normal Delivery',
  insuredDeliveryPricePkr: 49,
  freeDeliveryThresholdEnabled: true,
  freeDeliveryThresholdPkr: 1500,
  extraCharges: [],
};

export interface ExpressDaySchedule {
  enabled: boolean;
  startTime: string; // HH:MM (24-hour Pakistan time)
  endTime: string; // HH:MM (24-hour Pakistan time)
}

export interface ExpressDeliveryConfig {
  enabled: boolean; // Manual master ON/OFF (OFF always overrides schedule)
  temporarilyDisabled: boolean; // Quick temporary pause regardless of schedule
  temporaryMessage: string;
  feePkr: number;
  defaultStartTime: string;
  defaultEndTime: string;
  dispatchWindowLabel: string;
  schedule: Record<DayOfWeekKey, ExpressDaySchedule>;
}

export const DAY_OF_WEEK_LABELS: { key: DayOfWeekKey; label: string; short: string }[] = [
  { key: 'mon', label: 'Monday', short: 'Mon' },
  { key: 'tue', label: 'Tuesday', short: 'Tue' },
  { key: 'wed', label: 'Wednesday', short: 'Wed' },
  { key: 'thu', label: 'Thursday', short: 'Thu' },
  { key: 'fri', label: 'Friday', short: 'Fri' },
  { key: 'sat', label: 'Saturday', short: 'Sat' },
  { key: 'sun', label: 'Sunday', short: 'Sun' },
];

export const DEFAULT_EXPRESS_DELIVERY_CONFIG: ExpressDeliveryConfig = {
  enabled: true,
  temporarilyDisabled: false,
  temporaryMessage: 'Express Delivery Currently Unavailable',
  feePkr: 99,
  defaultStartTime: '10:00',
  defaultEndTime: '20:00',
  dispatchWindowLabel: 'Target preparation & dispatch within 1–2 hours after order acceptance',
  schedule: {
    mon: { enabled: true, startTime: '10:00', endTime: '20:00' },
    tue: { enabled: true, startTime: '10:00', endTime: '20:00' },
    wed: { enabled: true, startTime: '10:00', endTime: '20:00' },
    thu: { enabled: true, startTime: '10:00', endTime: '20:00' },
    fri: { enabled: true, startTime: '10:00', endTime: '20:00' },
    sat: { enabled: true, startTime: '10:00', endTime: '20:00' },
    sun: { enabled: false, startTime: '10:00', endTime: '20:00' },
  },
};

export interface ExpressAvailabilityStatus {
  available: boolean;
  reason: string;
  dayKey: DayOfWeekKey;
  currentTimePkt: string;
  scheduleSummary: string;
}

export interface GiftExperienceConfig {
  enabled: boolean;
  pricePkr: number; // Planned regular price (default 99)
  isFree: boolean; // Admin toggle to make completely free anytime
  wrappingEnabled: boolean;
  personalMessageEnabled: boolean;
  promoActive: boolean;
  promoLabel: string;
  promoEndDate: string; // YYYY-MM-DD (inclusive in PKT) or '' for no expiry
  promoPricePkr: number; // 0 for free intro offer
}

export const DEFAULT_GIFT_EXPERIENCE_CONFIG: GiftExperienceConfig = {
  enabled: true,
  pricePkr: 99,
  isFree: false,
  wrappingEnabled: true,
  personalMessageEnabled: true,
  promoActive: true,
  promoLabel: 'Introductory Offer — FREE Gift Experience',
  promoEndDate: '',
  promoPricePkr: 0,
};

export interface EffectiveGiftPricing {
  enabled: boolean;
  effectivePricePkr: number;
  regularPricePkr: number;
  isFree: boolean;
  isPromoApplied: boolean;
  label: string;
}

export interface OrderGiftDetails {
  isGift: true;
  recipientName: string;
  recipientPhone: string;
  recipientAddress?: ShippingAddress;
  giftMessage?: string;
  includeWrapping: boolean;
  giftPricePkr: number;
  giftPriceLabel: string;
  isPromoApplied: boolean;
}

export const PHOTO_FRAME_STANDARD_PRICE_PKR = 299;
export const PHOTO_FRAME_PREMIUM_PRICE_PKR = 399;

export function getPhotoFrameBasePricePkr(quality: PosterQuality = 'standard'): number {
  return quality === 'premium'
    ? PHOTO_FRAME_PREMIUM_PRICE_PKR
    : PHOTO_FRAME_STANDARD_PRICE_PKR;
}

export function getPakistanTimeParts(now: Date = new Date()): {
  dayKey: DayOfWeekKey;
  hour: number;
  minute: number;
  minutesSinceMidnight: number;
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:MM
} {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = dtf.formatToParts(now);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const wk = (map.weekday || 'Mon').toLowerCase().slice(0, 3);
  const validDays: DayOfWeekKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const dayKey: DayOfWeekKey = validDays.includes(wk as DayOfWeekKey)
    ? (wk as DayOfWeekKey)
    : 'mon';
  const rawHour = Number(map.hour ?? 0);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(map.minute ?? 0);
  const year = map.year || '2026';
  const month = map.month || '01';
  const day = map.day || '01';
  return {
    dayKey,
    hour,
    minute,
    minutesSinceMidnight: hour * 60 + minute,
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

function parseTimeToMinutes(hhmm: string, fallbackMinutes: number): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec((hhmm || '').trim());
  if (!match) return fallbackMinutes;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatTime12Hour(hhmm: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec((hhmm || '').trim());
  if (!match) return hhmm;
  const h = Number(match[1]);
  const m = Number(match[2]);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function evaluateExpressDeliveryAvailability(
  config: ExpressDeliveryConfig = DEFAULT_EXPRESS_DELIVERY_CONFIG,
  now: Date = new Date()
): ExpressAvailabilityStatus {
  const pkt = getPakistanTimeParts(now);
  const daySchedule = config.schedule?.[pkt.dayKey];
  const dayLabel =
    DAY_OF_WEEK_LABELS.find((d) => d.key === pkt.dayKey)?.label || pkt.dayKey;
  const scheduleSummary =
    daySchedule && daySchedule.enabled
      ? `${dayLabel}: ${formatTime12Hour(daySchedule.startTime)} – ${formatTime12Hour(daySchedule.endTime)} PKT`
      : `${dayLabel}: Unavailable`;

  // Manual OFF always overrides automatic schedule
  if (!config.enabled) {
    return {
      available: false,
      reason: config.temporaryMessage?.trim() || 'Express Delivery Currently Unavailable',
      dayKey: pkt.dayKey,
      currentTimePkt: pkt.timeStr,
      scheduleSummary: 'Turned off by studio',
    };
  }

  // Temporary pause always overrides automatic schedule
  if (config.temporarilyDisabled) {
    return {
      available: false,
      reason: config.temporaryMessage?.trim() || 'Express Delivery Currently Unavailable',
      dayKey: pkt.dayKey,
      currentTimePkt: pkt.timeStr,
      scheduleSummary: 'Temporarily paused by studio',
    };
  }

  if (!daySchedule || !daySchedule.enabled) {
    return {
      available: false,
      reason: 'Express Delivery Currently Unavailable',
      dayKey: pkt.dayKey,
      currentTimePkt: pkt.timeStr,
      scheduleSummary,
    };
  }

  const startMin = parseTimeToMinutes(daySchedule.startTime, 10 * 60);
  const endMin = parseTimeToMinutes(daySchedule.endTime, 20 * 60);

  let inWindow = false;
  if (startMin < endMin) {
    inWindow = pkt.minutesSinceMidnight >= startMin && pkt.minutesSinceMidnight < endMin;
  } else if (startMin > endMin) {
    // Overnight window support
    inWindow = pkt.minutesSinceMidnight >= startMin || pkt.minutesSinceMidnight < endMin;
  } else {
    inWindow = false;
  }

  if (!inWindow) {
    return {
      available: false,
      reason: `Express Delivery Currently Unavailable (Available ${formatTime12Hour(daySchedule.startTime)} – ${formatTime12Hour(daySchedule.endTime)} PKT)`,
      dayKey: pkt.dayKey,
      currentTimePkt: pkt.timeStr,
      scheduleSummary,
    };
  }

  return {
    available: true,
    reason: `Available now · ${config.dispatchWindowLabel || '1–2 hrs prep & dispatch after acceptance'}`,
    dayKey: pkt.dayKey,
    currentTimePkt: pkt.timeStr,
    scheduleSummary,
  };
}

export function computeEffectiveGiftPrice(
  config: GiftExperienceConfig = DEFAULT_GIFT_EXPERIENCE_CONFIG,
  now: Date = new Date()
): EffectiveGiftPricing {
  const regularPricePkr = Math.max(0, Math.round(config.pricePkr || 0));
  if (!config.enabled) {
    return {
      enabled: false,
      effectivePricePkr: 0,
      regularPricePkr,
      isFree: true,
      isPromoApplied: false,
      label: 'Gift Experience unavailable',
    };
  }

  if (config.isFree || regularPricePkr === 0) {
    return {
      enabled: true,
      effectivePricePkr: 0,
      regularPricePkr,
      isFree: true,
      isPromoApplied: false,
      label: 'Gift Experience (FREE)',
    };
  }

  const pkt = getPakistanTimeParts(now);
  const endDate = (config.promoEndDate || '').trim();
  const promoDateValid = !endDate || /^\d{4}-\d{2}-\d{2}$/.test(endDate) && pkt.dateStr <= endDate;

  if (config.promoActive && promoDateValid) {
    const promoPrice = Math.max(0, Math.round(config.promoPricePkr || 0));
    const isFree = promoPrice === 0;
    return {
      enabled: true,
      effectivePricePkr: promoPrice,
      regularPricePkr,
      isFree,
      isPromoApplied: true,
      label:
        config.promoLabel?.trim() ||
        (isFree
          ? 'Introductory Offer — FREE Gift Experience'
          : `Promo Offer — ${formatPrice(promoPrice)}`),
    };
  }

  return {
    enabled: true,
    effectivePricePkr: regularPricePkr,
    regularPricePkr,
    isFree: false,
    isPromoApplied: false,
    label: `Gift Experience (${formatPrice(regularPricePkr)})`,
  };
}

export interface DiscountSettings {
  showCompareAtDiscounts: boolean;
  allowPromoCodesAtCheckout: boolean;
  allowDiscountRequests: boolean;
}

export const DEFAULT_DISCOUNT_SETTINGS: DiscountSettings = {
  showCompareAtDiscounts: false,
  allowPromoCodesAtCheckout: false,
  allowDiscountRequests: false,
};

export interface BundleConfig {
  enabled: boolean;
  minPosters: number;
  discountPercent: number;
  label: string;
}

export interface HomepagePromoConfig {
  enabled: boolean;
  eyebrow: string;
  heading: string;
  subtitle: string;
  posterIds: string[];
}

export interface DiscountCode {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderPkr: number;
  active: boolean;
  usageCount: number;
  createdAt: string;
}

export interface DiscountRequest {
  id: string;
  customerName: string;
  customerContact: string;
  itemsSummary: string[];
  totalBasePkr: number;
  requestedOfferPkr?: number;
  message: string;
  status: 'pending' | 'reviewed';
  createdAt: string;
}

export type CustomArtworkType =
  | 'Personalized Portrait'
  | 'Custom Drawing'
  | 'Personalized Poster';

export type CustomRequestStatus =
  | 'pending'
  | 'quoted'
  | 'accepted'
  | 'completed'
  | 'declined';

export interface CustomArtworkRequest {
  id: string;
  artworkType: CustomArtworkType;
  preferredSize: string;
  description: string;
  referenceImages: string[];
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  status: CustomRequestStatus;
  adminQuotePkr?: number;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FaqItem {
  id: string;
  category: string;
  q: string;
  a: string;
  order: number;
}

export interface CustomPolicyPage {
  id: string;
  title: string;
  content: string;
  published: boolean;
}

export interface PolicySettings {
  shipping: string;
  returns: string;
  cancellation: string;
  privacy: string;
  terms: string;
  customPages: CustomPolicyPage[];
}

export interface WebsiteSettings {
  siteName: string;
  businessName: string;
  tagline: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  address: string;
  studioHours: string;
  dispatchLeadTime: string;
  currency: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  headerStyle: 'sticky-minimal' | 'static-minimal' | string;
  showHeaderTagline: boolean;
  showHeaderSearch: boolean;
  footerText: string;
  ordersPaused: boolean;
  ordersPausedMessage: string;
  socialLinks: {
    instagram: string;
    pinterest: string;
    whatsapp: string;
  };
  homepageLayout: {
    heroHeading: string;
    heroDescription: string;
    heroButtonText: string;
    heroButtonUrl: string;
    sectionsOrder: string[];
    sectionVisibility: Record<string, boolean>;
    pinnedHeroPosterIds?: string[];
    pinnedFeaturedPosterIds?: string[];
    feedPosterOrder?: string[];
    hiddenFeedPosterIds?: string[];
    announcementBannerText: string;
    announcementBannerActive: boolean;
    announcementBannerTarget: string;
    announcementBannerBgColor?: string;
    announcementBannerTextColor?: string;
    featuredArtworkCount: number;
    newArrivalsCount: number;
  };
  navigationItems: {
    id: string;
    label: string;
    target: string;
    visible: boolean;
    order: number;
  }[];
  faqs: FaqItem[];
  policies: PolicySettings;
}

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  siteName: 'Vellum & Frame',
  businessName: 'Vellum & Frame Studio',
  tagline: 'Curated Art Gallery',
  description: 'Independent poster and framed print gallery with curated wall sets, custom commissions, and studio order tracking.',
  contactEmail: 'hello@vellumframe.art',
  contactPhone: '+92 329 4428773',
  whatsappNumber: '923294428773',
  whatsappDisplay: '+92 3294428773',
  address: '142 Clifton Studio Block 4, Karachi',
  studioHours: 'Tue–Sat, 11 AM – 7 PM',
  dispatchLeadTime: 'Dispatched in 24–48 hours',
  currency: 'PKR',
  primaryColor: '#173D32',
  secondaryColor: '#A58A61',
  backgroundColor: '#F4F0E8',
  headerStyle: 'sticky-minimal',
  showHeaderTagline: true,
  showHeaderSearch: true,
  footerText: 'An independent poster and wall art house crafting archival museum-grade editions, custom sets, and signature framed pieces.',
  ordersPaused: false,
  ordersPausedMessage: 'Our studio is taking a brief break. Browse the gallery freely — ordering will reopen shortly.',
  socialLinks: {
    instagram: 'https://instagram.com',
    pinterest: 'https://pinterest.com',
    whatsapp: 'https://wa.me/923294428773',
  },
  homepageLayout: {
    heroHeading: 'Curated Art for Living Spaces.',
    heroDescription: 'Archival gallery prints and studio editions, framed to order.',
    heroButtonText: 'Explore the Collection',
    heroButtonUrl: 'featured-artwork',
    sectionsOrder: ['featured', 'collections', 'featuredCollections', 'newArrivals', 'promo'],
    sectionVisibility: {
      hero: true,
      featured: true,
      collections: true,
      featuredCollections: true,
      newArrivals: true,
      promo: true,
      story: false,
    },
    pinnedHeroPosterIds: [],
    pinnedFeaturedPosterIds: [],
    feedPosterOrder: [],
    hiddenFeedPosterIds: [],
    announcementBannerText: 'Complimentary insured nationwide delivery on orders over PKR 1,500',
    announcementBannerActive: false,
    announcementBannerTarget: 'shop',
    announcementBannerBgColor: '#173D32',
    announcementBannerTextColor: '#FAF8F5',
    featuredArtworkCount: 8,
    newArrivalsCount: 6,
  },
  navigationItems: [
    { id: 'shop', label: 'Shop', target: 'shop', visible: true, order: 1 },
    { id: 'explore', label: 'Explore All Art', target: 'explore', visible: true, order: 2 },
    { id: 'collections', label: 'Collections', target: 'collections', visible: true, order: 3 },
    { id: 'custom-studio', label: 'Custom Studio', target: 'custom-studio', visible: true, order: 4 },
    { id: 'help-centre', label: 'Help Centre', target: 'help-centre', visible: true, order: 5 },
    { id: 'track', label: 'Track Order', target: 'track', visible: true, order: 6 },
  ],
  faqs: [
    {
      id: 'faq-1',
      category: 'Prints & Paper',
      q: 'What paper and ink are used for Vellum & Frame editions?',
      a: 'Standard editions are printed on heavyweight 310gsm cotton rag or archival matte stock using pigment inks rated against fading indoors.',
      order: 1,
    },
    {
      id: 'faq-2',
      category: 'Packaging',
      q: 'How are posters packaged for delivery?',
      a: 'Unframed sheets ship rolled inside reinforced kraft mailing tubes with acid-free tissue lining. Framed pieces ship flat in corner-protected archival cartons.',
      order: 2,
    },
    {
      id: 'faq-3',
      category: 'Delivery',
      q: 'How long does delivery or local studio pickup take?',
      a: 'Studio pickup orders in Karachi are normally prepared within 48 hours. Nationwide courier deliveries typically arrive in 3 to 5 working days after confirmation.',
      order: 3,
    },
    {
      id: 'faq-4',
      category: 'Payment',
      q: 'What payment methods are accepted?',
      a: 'We support Cash on Delivery, Pay at Studio Pickup, Easypaisa / JazzCash (with Transaction ID verification), Bank Transfer (IBFT / Raast), and WhatsApp concierge ordering.',
      order: 4,
    },
    {
      id: 'faq-5',
      category: 'Custom Commissions',
      q: 'How do Custom Studio requests get priced?',
      a: 'Every personalized portrait, bespoke custom artwork, or poster brief is reviewed individually by our printmaker before sending a custom quotation and schedule—no automated estimates are issued.',
      order: 5,
    },
  ],
  policies: {
    shipping: 'Flat nationwide delivery is PKR 200, and orders of PKR 1,500 or above qualify for complimentary insured shipping. Local Studio Pickup is available at 142 Clifton Studio Block 4, Karachi.',
    returns: 'If a print or frame arrives creased, scratched, or damaged in transit, send clear photos on WhatsApp within 48 hours of delivery and we will dispatch a complimentary replacement sheet.',
    cancellation: 'Orders may be cancelled within 12 hours of placement prior to print production starting. Contact our studio desk via WhatsApp or phone.',
    privacy: 'Customer data and contact records are securely stored for order processing and studio notifications only. We never share customer information with third parties.',
    terms: 'All artwork editions remain copyright of Vellum & Frame Studio. Purchase of physical prints grants display rights for personal or commercial interior spaces.',
    customPages: [],
  },
};

export interface AdminCustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  orderCount: number;
  totalSpentPkr: number;
  createdAt: string;
}

export interface CustomerReview {
  id: string;
  posterId: string;
  customerName: string;
  city?: string;
  artworkTitle?: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CustomerUserPublic {
  id: string;
  name: string;
  email: string;
  phone: string;
  wishlistIds: string[];
  createdAt: string;
}

export type CartItem =
  | {
      kind: 'poster';
      poster: Poster;
      size: PosterSize;
      quality: PosterQuality;
      frame: FrameOption;
      quantity: number;
    }
  | {
      kind: 'set';
      posterSet: PosterSet;
      includedPosters: Poster[];
      size: PosterSize;
      quality: PosterQuality;
      frame: FrameOption;
      quantity: number;
    }
  | {
      kind: 'custom_bundle';
      bundleId: string;
      title: string;
      posters: Poster[];
      size: PosterSize;
      quality: PosterQuality;
      frame: FrameOption;
      quantity: number;
      discountPercent: number;
    }
  | {
      kind: 'photo_frame';
      photoId: string;
      title: string;
      imageUrl: string; // Empty when sent via WhatsApp (preferred privacy flow)
      photoViaWhatsapp?: boolean;
      size: PosterSize;
      quality: PosterQuality;
      frame: FrameOption;
      quantity: number;
    };

export interface OrderItem {
  itemType: 'poster' | 'set' | 'custom_bundle' | 'photo_frame';
  posterId: string;
  posterIds?: string[];
  title: string;
  artist: string;
  imageUrl: string;
  isUploadedPhoto?: boolean;
  photoViaWhatsapp?: boolean;
  size: PosterSize;
  quality?: PosterQuality;
  frame: FrameOption;
  quantity: number;
  unitPricePkr: number;
  lineTotalPkr: number;
}

export interface ShippingAddress {
  line1: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  label: string;
  timestamp: string;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey?: string;
  orderKind?: OrderKind;
  customerId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliverySpeed?: DeliverySpeed;
  expressDispatchNote?: string;
  shippingAddress: ShippingAddress;
  giftDetails?: OrderGiftDetails;
  giftChargePkr?: number;
  giftChargeLabel?: string;
  items: OrderItem[];
  subtotalPkr: number;
  discountCode?: string;
  discountAmountPkr?: number;
  shippingPkr: number;
  shippingLabel?: string;
  extraCharges?: { id: string; label: string; amountPkr: number }[];
  extraChargesTotalPkr?: number;
  totalPkr: number;
  paymentMethod: string;
  paymentGatewayId: string;
  paymentStatus: 'paid' | 'pending_cod' | 'awaiting_verification';
  status: OrderStatus;
  carrier: string;
  trackingCode: string;
  readyTimelineNote?: string;
  whatsappNotifiedAt?: string;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface TrackedOrderView {
  orderNumber: string;
  orderKind?: OrderKind;
  customerName: string;
  deliveryMethod: DeliveryMethod;
  deliverySpeed?: DeliverySpeed;
  expressDispatchNote?: string;
  destination: string;
  giftDetails?: {
    isGift: true;
    recipientName: string;
    recipientCity?: string;
    giftMessage?: string;
    includeWrapping: boolean;
    giftPricePkr: number;
    giftPriceLabel: string;
    isPromoApplied: boolean;
  };
  giftChargePkr?: number;
  giftChargeLabel?: string;
  items: OrderItem[];
  subtotalPkr: number;
  discountCode?: string;
  discountAmountPkr?: number;
  shippingPkr: number;
  shippingLabel?: string;
  extraCharges?: { id: string; label: string; amountPkr: number }[];
  extraChargesTotalPkr?: number;
  totalPkr: number;
  paymentMethod: string;
  paymentGatewayId: string;
  paymentStatus: 'paid' | 'pending_cod' | 'awaiting_verification';
  status: OrderStatus;
  carrier: string;
  trackingCode: string;
  readyTimelineNote?: string;
  whatsappNotifiedAt?: string;
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminSalesStats {
  totalRevenuePkr: number;
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  customRequestsPending: number;
}

export type AdminNotificationType =
  | 'new_order'
  | 'order_confirmation'
  | 'order_processing'
  | 'order_dispatch'
  | 'custom_request'
  | 'discount_request'
  | 'low_stock'
  | 'system';

export type AdminNotificationTabTarget =
  | 'orders'
  | 'custom'
  | 'discounts'
  | 'catalog';

export interface AdminNotification {
  id: string;
  dedupeKey: string;
  type: AdminNotificationType;
  severity: 'urgent' | 'action' | 'info';
  title: string;
  summary: string;
  actionRequired: string;
  status: 'unread' | 'read';
  actionState: 'pending' | 'completed';
  targetTab: AdminNotificationTabTarget;
  targetId: string;
  orderNumber?: string;
  customerName?: string;
  productSummary?: string;
  amountPkr?: number;
  orderStatus?: string;
  whatsappDelivery: {
    status: 'sent' | 'not_configured' | 'failed' | 'skipped';
    provider?: 'meta_cloud_api' | 'webhook';
    error?: string;
    sentAt?: string;
  };
  createdAt: string;
  updatedAt: string;
  readAt?: string;
  completedAt?: string;
}

export interface AdminActionSummary {
  unreadCount: number;
  pendingActionsCount: number;
  newOrdersCount: number;
  awaitingConfirmationCount: number;
  waitingProcessingCount: number;
  awaitingDispatchCount: number;
  customInquiriesPending: number;
  discountInquiriesPending: number;
  lowStockCount: number;
}

export interface WhatsAppIntegrationStatus {
  cloudApiConfigured: boolean;
  webhookConfigured: boolean;
  recipientConfigured: boolean;
  recipientMasked: string | null;
  phoneNumberIdMasked: string | null;
  appUrlConfigured: boolean;
  apiVersion: string;
}

export const POSTER_CATEGORIES: string[] = [
  'Anime',
  'Superheroes',
  'Movies & Music',
  'Automotive Art',
  'Islamic Calligraphy',
  'Portraits & Sketches',
  'Nature & Sceneries',
  'Modernist',
  'Botanical',
  'Architecture',
  'Typography',
  'Exhibition',
];

export const ALL_POSTER_SIZES: PosterSize[] = ['A4'];
export const ALL_ORIENTATIONS: PosterOrientation[] = [
  'Portrait',
  'Landscape',
  'Square',
];

export const SIZE_LABELS: Record<PosterSize, string> = {
  A4: 'A4 (21 × 29.7 cm)',
};

export const SIZE_UPCHARGE_PKR: Record<PosterSize, number> = {
  A4: 0,
};

export const QUALITY_LABELS: Record<PosterQuality, string> = {
  standard: 'Normal Poster',
  premium: 'Better Poster',
};

export const STANDARD_FRAME: FrameOption = 'studio-frame';

export const FRAME_LABELS: Record<FrameOption, string> = {
  'studio-frame': 'Signature Studio Frame',
  unframed: 'Signature Studio Frame',
  'matte-black': 'Signature Studio Frame',
  'natural-oak': 'Signature Studio Frame',
};

export const FRAME_UPCHARGE_PKR: Record<FrameOption, number> = {
  'studio-frame': 0,
  unframed: 0,
  'matte-black': 0,
  'natural-oak': 0,
};

export const FREE_SHIPPING_THRESHOLD_PKR = 1500;
export const FLAT_SHIPPING_PKR = 200;

export const STUDIO_PICKUP_ADDRESS = '142 Clifton Studio Block 4, Karachi';
export const WHATSAPP_NUMBER = '923294428773';
export const WHATSAPP_DISPLAY = '+92 3294428773';
export const MAX_READY_DAYS_MESSAGE =
  'Museum-grade archival print & handcrafted signature frame. Dispatched nationwide with insured tracking.';

export const ORDER_STATUS_STEPS: {
  key: OrderStatus;
  label: string;
  description: string;
}[] = [
  {
    key: 'pending',
    label: 'Pending',
    description: 'Order received and verified by studio.',
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    description: 'Order verified and archival print scheduled.',
  },
  {
    key: 'processing',
    label: 'Processing',
    description: 'Archival printing and precision framing in progress.',
  },
  {
    key: 'shipped',
    label: 'Shipped',
    description: 'Dispatched via insured courier with tracking.',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    description: 'Delivered or collected by recipient.',
  },
  {
    key: 'cancelled',
    label: 'Cancelled',
    description: 'Order was cancelled and stock restored.',
  },
];

export function getPosterBaseByQuality(
  poster: Pick<Poster, 'basePricePkr' | 'premiumPricePkr'>,
  quality: PosterQuality = 'standard'
): number {
  if (quality === 'premium') {
    if (
      typeof poster.premiumPricePkr === 'number' &&
      poster.premiumPricePkr > 0
    ) {
      return poster.premiumPricePkr;
    }
    return poster.basePricePkr + 150;
  }
  return poster.basePricePkr;
}

export function computeUnitPricePkr(
  basePricePkr: number,
  size: PosterSize,
  frame: FrameOption = STANDARD_FRAME
): number {
  return (
    basePricePkr +
    SIZE_UPCHARGE_PKR[size] +
    (FRAME_UPCHARGE_PKR[frame] ?? 0)
  );
}

export function computeSetUnitPricePkr(
  setBasePricePkr: number,
  posterCount: number,
  size: PosterSize,
  frame: FrameOption = STANDARD_FRAME,
  quality: PosterQuality = 'standard',
  premiumPricePkr?: number
): number {
  const count = Math.max(1, posterCount);
  const base =
    quality === 'premium' && typeof premiumPricePkr === 'number' && premiumPricePkr > 0
      ? premiumPricePkr
      : quality === 'premium'
        ? setBasePricePkr + 200
        : setBasePricePkr;
  return (
    base +
    SIZE_UPCHARGE_PKR[size] * count +
    (FRAME_UPCHARGE_PKR[frame] ?? 0) * count
  );
}

export function computeCustomBundleUnitPricePkr(
  posters: Poster[],
  size: PosterSize,
  frame: FrameOption,
  discountPercent: number,
  quality: PosterQuality = 'standard'
): { rawTotalPkr: number; discountPkr: number; finalPkr: number } {
  const rawTotalPkr = posters.reduce(
    (sum, p) =>
      sum + computeUnitPricePkr(getPosterBaseByQuality(p, quality), size, frame),
    0
  );
  const clampedPct = Math.max(0, Math.min(75, discountPercent));
  const discountPkr = Math.round((rawTotalPkr * clampedPct) / 100);
  return {
    rawTotalPkr,
    discountPkr,
    finalPkr: Math.max(1, rawTotalPkr - discountPkr),
  };
}

export function getCartItemUnitPricePkr(item: CartItem): number {
  if (item.kind === 'photo_frame') {
    const base = getPhotoFrameBasePricePkr(item.quality || 'standard');
    return computeUnitPricePkr(base, item.size, item.frame);
  }
  if (item.kind === 'poster') {
    const base = getPosterBaseByQuality(item.poster, item.quality || 'standard');
    return computeUnitPricePkr(base, item.size, item.frame);
  }
  if (item.kind === 'custom_bundle') {
    return computeCustomBundleUnitPricePkr(
      item.posters,
      item.size,
      item.frame,
      item.discountPercent,
      item.quality || 'standard'
    ).finalPkr;
  }
  const count = Math.max(
    item.posterSet.posterIds.length,
    item.includedPosters.length,
    2
  );
  return computeSetUnitPricePkr(
    item.posterSet.setPricePkr,
    count,
    item.size,
    item.frame,
    item.quality || 'standard',
    item.posterSet.premiumPricePkr
  );
}

export function getCartTotalPosterCount(items: CartItem[]): number {
  return items.reduce((sum, item) => {
    if (item.kind === 'poster' || item.kind === 'photo_frame') return sum + item.quantity;
    if (item.kind === 'custom_bundle') {
      return sum + item.posters.length * item.quantity;
    }
    const countInSet = Math.max(item.posterSet.posterIds.length, 2);
    return sum + countInSet * item.quantity;
  }, 0);
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

export function formatPrice(pkr: number): string {
  return `PKR ${Math.round(pkr).toLocaleString('en-US')}`;
}

export function computeOrderPricingBreakdown(params: {
  subtotalPkr: number;
  discountAmountPkr?: number;
  deliveryMethod: DeliveryMethod;
  deliverySpeed?: DeliverySpeed;
  chargesConfig: ShippingChargeConfig;
  expressDeliveryConfig?: ExpressDeliveryConfig;
  isGift?: boolean;
  giftExperienceConfig?: GiftExperienceConfig;
}): {
  subtotalPkr: number;
  discountAmountPkr: number;
  discountedSubtotalPkr: number;
  shippingPkr: number;
  shippingLabel: string;
  giftChargePkr: number;
  giftChargeLabel: string;
  isGiftPromoApplied: boolean;
  appliedExtraCharges: { id: string; label: string; amountPkr: number }[];
  extraChargesTotalPkr: number;
  totalPkr: number;
} {
  const subtotalPkr = Math.max(0, Math.round(params.subtotalPkr));
  const rawDiscount = Math.max(0, Math.round(params.discountAmountPkr || 0));
  const discountAmountPkr =
    subtotalPkr > 0 ? Math.min(subtotalPkr - 1, rawDiscount) : 0;
  const discountedSubtotalPkr = Math.max(0, subtotalPkr - discountAmountPkr);

  const cfg = params.chargesConfig;
  const deliverySpeed: DeliverySpeed =
    params.deliveryMethod === 'delivery' && params.deliverySpeed === 'express'
      ? 'express'
      : 'normal';

  let shippingPkr = 0;
  let shippingLabel = 'Local Collection';

  if (params.deliveryMethod === 'delivery') {
    if (deliverySpeed === 'express') {
      const expressFee = Math.max(
        0,
        Math.round(
          params.expressDeliveryConfig?.feePkr ??
            DEFAULT_EXPRESS_DELIVERY_CONFIG.feePkr
        )
      );
      shippingPkr = expressFee;
      shippingLabel = 'Express Delivery';
    } else {
      shippingLabel = cfg.insuredDeliveryLabel?.trim() || 'Normal Delivery';
      if (cfg.insuredDeliveryEnabled && cfg.insuredDeliveryPricePkr > 0) {
        if (
          cfg.freeDeliveryThresholdEnabled &&
          cfg.freeDeliveryThresholdPkr > 0 &&
          discountedSubtotalPkr >= cfg.freeDeliveryThresholdPkr
        ) {
          shippingPkr = 0;
        } else {
          shippingPkr = Math.round(cfg.insuredDeliveryPricePkr);
        }
      }
    }
  }

  let giftChargePkr = 0;
  let giftChargeLabel = '';
  let isGiftPromoApplied = false;
  if (params.isGift && params.giftExperienceConfig) {
    const giftPricing = computeEffectiveGiftPrice(params.giftExperienceConfig);
    if (giftPricing.enabled) {
      giftChargePkr = giftPricing.effectivePricePkr;
      giftChargeLabel = giftPricing.label;
      isGiftPromoApplied = giftPricing.isPromoApplied;
    }
  }

  const appliedExtraCharges = (cfg.extraCharges || [])
    .filter(
      (c) =>
        c.enabled &&
        Number.isFinite(c.amountPkr) &&
        c.amountPkr > 0 &&
        (c.appliesTo === 'all' || params.deliveryMethod === 'delivery')
    )
    .map((c) => ({
      id: c.id,
      label: c.label,
      amountPkr: Math.round(c.amountPkr),
    }));

  const extraChargesTotalPkr = appliedExtraCharges.reduce(
    (sum, c) => sum + c.amountPkr,
    0
  );

  const totalPkr =
    discountedSubtotalPkr + shippingPkr + giftChargePkr + extraChargesTotalPkr;

  return {
    subtotalPkr,
    discountAmountPkr,
    discountedSubtotalPkr,
    shippingPkr,
    shippingLabel,
    giftChargePkr,
    giftChargeLabel,
    isGiftPromoApplied,
    appliedExtraCharges,
    extraChargesTotalPkr,
    totalPkr,
  };
}

export function formatDeliverySummary(cfg: ShippingChargeConfig): string {
  if (!cfg.insuredDeliveryEnabled || cfg.insuredDeliveryPricePkr <= 0) {
    return 'Complimentary nationwide home delivery and free local studio pickup at 142 Clifton Studio Block 4, Karachi.';
  }
  const base = `${cfg.insuredDeliveryLabel || 'Insured Delivery'} is ${formatPrice(cfg.insuredDeliveryPricePkr)}`;
  if (cfg.freeDeliveryThresholdEnabled && cfg.freeDeliveryThresholdPkr > 0) {
    return `${base}, and orders of ${formatPrice(cfg.freeDeliveryThresholdPkr)} or above qualify for complimentary insured shipping.`;
  }
  return `${base} for home delivery orders, or pick up free at 142 Clifton Studio Block 4, Karachi.`;
}

export const HOMEPAGE_FEED_PAGE_SIZE = 12;

export function computeOrderedFeedPosters(
  posters: Poster[],
  homepageLayout?: WebsiteSettings['homepageLayout']
): Poster[] {
  const hiddenSet = new Set(homepageLayout?.hiddenFeedPosterIds || []);
  const visiblePosters = posters.filter((p) => !hiddenSet.has(p.id));
  const byId = new Map(visiblePosters.map((p) => [p.id, p]));
  const result: Poster[] = [];
  const added = new Set<string>();

  const explicitOrder = homepageLayout?.feedPosterOrder || [];
  if (explicitOrder.length > 0) {
    for (const id of explicitOrder) {
      const p = byId.get(id);
      if (p && !added.has(id)) {
        result.push(p);
        added.add(id);
      }
    }
  } else {
    const pinnedIds = homepageLayout?.pinnedFeaturedPosterIds || [];
    for (const id of pinnedIds) {
      const p = byId.get(id);
      if (p && !added.has(id)) {
        result.push(p);
        added.add(id);
      }
    }
  }

  // Natural mixture of ALL existing categories round-robin
  const remaining = visiblePosters.filter((p) => !added.has(p.id));
  const categoryBuckets = new Map<string, Poster[]>();
  for (const p of remaining) {
    const cat = p.category?.trim() || 'General';
    if (!categoryBuckets.has(cat)) {
      categoryBuckets.set(cat, []);
    }
    categoryBuckets.get(cat)!.push(p);
  }

  const categoriesList = Array.from(categoryBuckets.keys());
  let maxBucketSize = 0;
  for (const list of categoryBuckets.values()) {
    if (list.length > maxBucketSize) maxBucketSize = list.length;
  }

  for (let i = 0; i < maxBucketSize; i++) {
    for (const cat of categoriesList) {
      const bucket = categoryBuckets.get(cat)!;
      if (i < bucket.length) {
        const item = bucket[i];
        if (!added.has(item.id)) {
          result.push(item);
          added.add(item.id);
        }
      }
    }
  }

  return result;
}

