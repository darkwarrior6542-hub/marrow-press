import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { BulkUploadPostersModal } from './BulkUploadPostersModal';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Check,
  Clock,
  Eye,
  EyeOff,
  ExternalLink,
  FolderKanban,
  Gift,
  ImagePlus,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  MessageCircle,
  Palette,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Receipt,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Truck,
  Upload,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  AdminActionSummary,
  AdminNotification,
  AdminSalesStats,
  ALL_ORIENTATIONS,
  ALL_POSTER_SIZES,
  BundleConfig,
  computeOrderedFeedPosters,
  CustomArtworkRequest,
  CustomRequestStatus,
  DEFAULT_CHARGES_CONFIG,
  DEFAULT_DISCOUNT_SETTINGS,
  DEFAULT_EXPRESS_DELIVERY_CONFIG,
  DEFAULT_GIFT_EXPERIENCE_CONFIG,
  DEFAULT_WEBSITE_SETTINGS,
  DiscountCode,
  DiscountRequest,
  DiscountSettings,
  ExpressDeliveryConfig,
  ExtraChargeItem,
  formatDeliverySummary,
  formatPrice,
  getPosterBaseByQuality,
  GiftExperienceConfig,
  HOMEPAGE_FEED_PAGE_SIZE,
  HomepagePromoConfig,
  MAX_READY_DAYS_MESSAGE,
  Order,
  ORDER_STATUS_STEPS,
  OrderStatus,
  Poster,
  POSTER_CATEGORIES,
  PosterCategory,
  PosterOrientation,
  PosterSet,
  PosterSize,
  QUALITY_LABELS,
  ShippingChargeConfig,
  WebsiteSettings,
  WhatsAppIntegrationStatus,
} from '../types';
import { AdminLoginAlertsModal } from './AdminLoginAlertsModal';
import { ExpressDeliveryManagementTab } from './ExpressDeliveryManagementTab';
import { GiftExperienceManagementTab } from './GiftExperienceManagementTab';
import { NotificationCentreTab } from './NotificationCentreTab';
import { PosterArtwork } from './PosterArtwork';

interface SellerStudioProps {
  posters: Poster[];
  sets: PosterSet[];
  adminToken?: string;
  onAdminTokenChange?: (token: string) => void;
  initialTarget?: {
    tab: 'orders' | 'custom' | 'discounts' | 'catalog' | 'notifications' | 'dashboard';
    orderNumber?: string;
    targetId?: string;
  } | null;
  onConsumeInitialTarget?: () => void;
  onCatalogChange: () => Promise<void>;
  onSettingsChange?: (settings: WebsiteSettings) => void;
}

interface AuthStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
  requiresEmail?: boolean;
  email?: string;
  authenticated: boolean;
}

const CUSTOM_STATUS_OPTIONS: CustomRequestStatus[] = [
  'pending',
  'quoted',
  'accepted',
  'completed',
  'declined',
];

export function SellerStudio({
  posters,
  sets,
  adminToken,
  onAdminTokenChange,
  initialTarget,
  onConsumeInitialTarget,
  onCatalogChange,
  onSettingsChange,
}: SellerStudioProps) {
  const [internalToken, setInternalToken] = useState<string>('');
  const token = adminToken !== undefined ? adminToken : internalToken;
  const setToken = useCallback(
    (next: string) => {
      setInternalToken(next);
      onAdminTokenChange?.(next);
    },
    [onAdminTokenChange]
  );
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<
    | 'dashboard'
    | 'notifications'
    | 'feed'
    | 'orders'
    | 'catalog'
    | 'sets'
    | 'charges'
    | 'express'
    | 'gift'
    | 'custom'
    | 'discounts'
    | 'customers'
    | 'settings'
  >('dashboard');
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [actionSummary, setActionSummary] = useState<AdminActionSummary | null>(null);
  const [whatsappStatus, setWhatsappStatus] = useState<WhatsAppIntegrationStatus | null>(null);
  const [loginPopupOpen, setLoginPopupOpen] = useState(false);
  const loginPopupShownRef = useRef(false);
  const [highlightedTargetId, setHighlightedTargetId] = useState<string | null>(null);
  const [streamConnected, setStreamConnected] = useState(false);
  const [liveAlertToast, setLiveAlertToast] = useState<AdminNotification | null>(null);
  const liveToastTimerRef = useRef<number | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [discountRequests, setDiscountRequests] = useState<DiscountRequest[]>([]);
  const [customRequests, setCustomRequests] = useState<CustomArtworkRequest[]>([]);
  const [discountCodes, setDiscountCodes] = useState<DiscountCode[]>([]);
  const [customers, setCustomers] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      phone: string;
      orderCount: number;
      totalSpentPkr: number;
      createdAt: string;
    }>
  >([]);
  const [settingsForm, setSettingsForm] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [resettingSettings, setResettingSettings] = useState(false);
  const [confirmResetSettings, setConfirmResetSettings] = useState(false);
  const [settingsSubTab, setSettingsSubTab] = useState<
    'identity' | 'header' | 'homepage' | 'appearance' | 'policies' | 'operations'
  >('identity');
  const [newFaqCategory, setNewFaqCategory] = useState('Prints & Framing');
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [categories, setCategories] = useState<string[]>(POSTER_CATEGORIES);
  const [stats, setStats] = useState<AdminSalesStats | null>(null);
  const [bundleConfig, setBundleConfig] = useState<BundleConfig>({
    enabled: false,
    minPosters: 2,
    discountPercent: 10,
    label: '10% Studio Wall Set Savings (2+ Posters)',
  });
  const [chargesConfig, setChargesConfig] = useState<ShippingChargeConfig>(
    DEFAULT_CHARGES_CONFIG
  );
  const [expressDeliveryConfig, setExpressDeliveryConfig] = useState<ExpressDeliveryConfig>(
    DEFAULT_EXPRESS_DELIVERY_CONFIG
  );
  const [giftExperienceConfig, setGiftExperienceConfig] = useState<GiftExperienceConfig>(
    DEFAULT_GIFT_EXPERIENCE_CONFIG
  );
  const [orderKindFilter, setOrderKindFilter] = useState<
    'all' | 'standard' | 'photo_frame' | 'gift' | 'express'
  >('all');
  const [savingCharges, setSavingCharges] = useState(false);
  const [newChargeLabel, setNewChargeLabel] = useState('');
  const [newChargeAmount, setNewChargeAmount] = useState('');
  const [newChargeAppliesTo, setNewChargeAppliesTo] = useState<'all' | 'delivery'>('all');

  const [discountSettings, setDiscountSettings] = useState<DiscountSettings>(
    DEFAULT_DISCOUNT_SETTINGS
  );
  const [savingDiscountSettings, setSavingDiscountSettings] = useState(false);

  const [homepagePromo, setHomepagePromo] = useState<HomepagePromoConfig>({
    enabled: true,
    eyebrow: 'Studio Spotlight',
    heading: 'New Studio Editions.',
    subtitle: 'Recently added prints curated by Vellum & Frame.',
    posterIds: [],
  });
  const [savingPromo, setSavingPromo] = useState(false);

  const [statusMessage, setStatusMessage] = useState('');
  const [formError, setFormError] = useState('');

  // Selected poster IDs for adding to pinned hero / featured lists
  const [selectedAddHeroPosterId, setSelectedAddHeroPosterId] = useState('');
  const [selectedAddFeaturedPosterId, setSelectedAddFeaturedPosterId] = useState('');

  // Inline category creator
  const [newCategoryName, setNewCategoryName] = useState('');

  // Add / Edit Poster State
  const [editingPosterId, setEditingPosterId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [category, setCategory] = useState<PosterCategory>('Automotive Art');
  const [basePricePkr, setBasePricePkr] = useState('299');
  const [premiumPricePkr, setPremiumPricePkr] = useState('449');
  const [originalPricePkr, setOriginalPricePkr] = useState('');
  const [stock, setStock] = useState('25');
  const [edition, setEdition] = useState('Open Studio Edition');
  const [orientation, setOrientation] = useState<PosterOrientation>('Portrait');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [sizes, setSizes] = useState<PosterSize[]>(['A4']);
  const [featured, setFeatured] = useState(true);
  const [savingPoster, setSavingPoster] = useState(false);

  // Add Poster Set State
  const [bundleTitle, setBundleTitle] = useState('');
  const [bundleDescription, setBundleDescription] = useState('');
  const [selectedSetPosterIds, setSelectedSetPosterIds] = useState<string[]>([]);
  const [extraSetImages, setExtraSetImages] = useState<string[]>([]);
  const [bundlePricePkr, setBundlePricePkr] = useState('549');
  const [bundleOriginalPricePkr, setBundleOriginalPricePkr] = useState('');
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [bundleStock, setBundleStock] = useState('15');
  const [bundleSizes, setBundleSizes] = useState<PosterSize[]>(['A4']);
  const [bundleFeatured, setBundleFeatured] = useState(true);
  const [savingSet, setSavingSet] = useState(false);
  const [setError, setSetError] = useState('');

  // Order Update Drafts
  const [orderDrafts, setOrderDrafts] = useState<
    Record<
      string,
      {
        status: OrderStatus;
        carrier: string;
        trackingCode: string;
        paymentStatus: Order['paymentStatus'];
      }
    >
  >({});

  // Custom Request Drafts
  const [customDrafts, setCustomDrafts] = useState<
    Record<
      string,
      { status: CustomRequestStatus; adminQuotePkr: string; adminNote: string }
    >
  >({});

  // Promo Code Form
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percentage' | 'fixed'>('percentage');
  const [promoValue, setPromoValue] = useState('10');
  const [promoMinOrder, setPromoMinOrder] = useState('500');
  const [promoError, setPromoError] = useState('');

  const checkAuthStatus = async (bearer?: string) => {
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: bearer ? { Authorization: `Bearer ${bearer}` } : undefined,
      });
      const data = (await res.json()) as AuthStatus;
      setAuthStatus(data);
    } catch {
      setAuthError('Unable to reach server authentication.');
    }
  };

  useEffect(() => {
    void checkAuthStatus(token || undefined);
  }, [token]);

  const fetchAdminOverview = useCallback(async (bearer: string) => {
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${bearer}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        orders: Order[];
        discountRequests?: DiscountRequest[];
        customRequests?: CustomArtworkRequest[];
        discountCodes?: DiscountCode[];
        categories?: string[];
        bundleConfig?: BundleConfig;
        homepagePromo?: HomepagePromoConfig;
        chargesConfig?: ShippingChargeConfig;
        expressDeliveryConfig?: ExpressDeliveryConfig;
        giftExperienceConfig?: GiftExperienceConfig;
        discountSettings?: DiscountSettings;
        settings?: WebsiteSettings;
        stats?: AdminSalesStats;
        notifications?: AdminNotification[];
        actionSummary?: AdminActionSummary;
        whatsappStatus?: WhatsAppIntegrationStatus;
      };
      setOrders(data.orders);
      setDiscountRequests(data.discountRequests || []);
      setCustomRequests(data.customRequests || []);
      setDiscountCodes(data.discountCodes || []);
      if (data.categories) setCategories(data.categories);
      if (data.bundleConfig) setBundleConfig(data.bundleConfig);
      if (data.homepagePromo) setHomepagePromo(data.homepagePromo);
      if (data.chargesConfig) setChargesConfig(data.chargesConfig);
      if (data.expressDeliveryConfig) setExpressDeliveryConfig(data.expressDeliveryConfig);
      if (data.giftExperienceConfig) setGiftExperienceConfig(data.giftExperienceConfig);
      if (data.discountSettings) setDiscountSettings(data.discountSettings);
      if (data.settings) setSettingsForm(data.settings);
      if (data.stats) setStats(data.stats);
      if (data.notifications) setNotifications(data.notifications);
      if (data.actionSummary) setActionSummary(data.actionSummary);
      if (data.whatsappStatus) setWhatsappStatus(data.whatsappStatus);

      if (!loginPopupShownRef.current) {
        loginPopupShownRef.current = true;
        if (initialTarget) {
          setTab(initialTarget.tab);
          const matchedOrder = initialTarget.orderNumber
            ? data.orders.find((o) => o.orderNumber === initialTarget.orderNumber)
            : undefined;
          const target = matchedOrder?.id || initialTarget.targetId || null;
          if (target) setHighlightedTargetId(target);
          onConsumeInitialTarget?.();
        } else if (
          (data.actionSummary?.unreadCount ?? 0) > 0 ||
          (data.actionSummary?.pendingActionsCount ?? 0) > 0
        ) {
          setLoginPopupOpen(true);
        }
      }

      const custRes = await fetch('/api/admin/customers', {
        headers: { Authorization: `Bearer ${bearer}` },
      });
      if (custRes.ok) {
        const custData = (await custRes.json()) as { customers?: typeof customers };
        if (custData.customers) setCustomers(custData.customers);
      }

      const drafts: typeof orderDrafts = {};
      for (const o of data.orders) {
        drafts[o.id] = {
          status: o.status,
          carrier: o.carrier,
          trackingCode: o.trackingCode,
          paymentStatus: o.paymentStatus,
        };
      }
      setOrderDrafts(drafts);

      const cDrafts: typeof customDrafts = {};
      for (const cr of data.customRequests || []) {
        cDrafts[cr.id] = {
          status: cr.status,
          adminQuotePkr: cr.adminQuotePkr ? String(cr.adminQuotePkr) : '',
          adminNote: cr.adminNote || '',
        };
      }
      setCustomDrafts(cDrafts);
    } catch {
      // silent
    }
  }, [initialTarget, onConsumeInitialTarget]);

  const fetchNotificationsOnly = useCallback(async (bearer: string) => {
    try {
      const res = await fetch('/api/admin/notifications', {
        headers: { Authorization: `Bearer ${bearer}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: AdminNotification[];
        actionSummary: AdminActionSummary;
        whatsappStatus: WhatsAppIntegrationStatus;
      };
      setNotifications(data.notifications);
      setActionSummary(data.actionSummary);
      setWhatsappStatus(data.whatsappStatus);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (token) {
      void fetchAdminOverview(token);
    }
  }, [token, fetchAdminOverview]);

  // Authenticated SSE real-time stream (uses fetch Bearer header; never tokens in URLs)
  useEffect(() => {
    if (!token) {
      setStreamConnected(false);
      return;
    }

    let cancelled = false;
    let reconnectTimer: number | null = null;
    let activeController: AbortController | null = null;
    let backoffMs = 1500;

    const connectStream = async () => {
      if (cancelled) return;
      activeController = new AbortController();
      try {
        const res = await fetch('/api/admin/notifications/stream', {
          headers: { Authorization: `Bearer ${token}` },
          signal: activeController.signal,
        });
        if (!res.ok || !res.body) {
          throw new Error('Stream unavailable');
        }
        setStreamConnected(true);
        backoffMs = 1500;

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';

          for (const frame of frames) {
            if (!frame.trim() || frame.startsWith(':')) continue;
            let eventName = 'message';
            let dataLine = '';
            for (const line of frame.split('\n')) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLine += line.slice(5).trim();
              }
            }
            if (!dataLine) continue;
            try {
              const payload = JSON.parse(dataLine) as {
                notification?: AdminNotification;
                notificationId?: string;
                whatsappDelivery?: AdminNotification['whatsappDelivery'];
                actionSummary?: AdminActionSummary;
              };
              if (eventName === 'notification:new' && payload.notification) {
                const incoming = payload.notification;
                setNotifications((prev) => {
                  const withoutDup = prev.filter((n) => n.id !== incoming.id);
                  return [incoming, ...withoutDup];
                });
                if (payload.actionSummary) {
                  setActionSummary(payload.actionSummary);
                }
                setLiveAlertToast(incoming);
                if (liveToastTimerRef.current !== null) {
                  window.clearTimeout(liveToastTimerRef.current);
                }
                liveToastTimerRef.current = window.setTimeout(() => {
                  setLiveAlertToast(null);
                  liveToastTimerRef.current = null;
                }, 7000);
                void fetchAdminOverview(token);
              } else if (eventName === 'notification:updated') {
                if (payload.notificationId && payload.whatsappDelivery) {
                  setNotifications((prev) =>
                    prev.map((n) =>
                      n.id === payload.notificationId
                        ? { ...n, whatsappDelivery: payload.whatsappDelivery! }
                        : n
                    )
                  );
                }
                if (payload.actionSummary) {
                  setActionSummary(payload.actionSummary);
                }
              } else if (eventName === 'notification:sync') {
                if (payload.actionSummary) {
                  setActionSummary(payload.actionSummary);
                }
                void fetchNotificationsOnly(token);
              }
            } catch {
              // ignore malformed SSE JSON
            }
          }
        }
      } catch {
        // Reconnect with exponential backoff
      } finally {
        setStreamConnected(false);
        if (!cancelled) {
          const wait = backoffMs;
          backoffMs = Math.min(15000, backoffMs * 2);
          reconnectTimer = window.setTimeout(() => {
            void fetchNotificationsOnly(token);
            void connectStream();
          }, wait);
        }
      }
    };

    void connectStream();

    return () => {
      cancelled = true;
      setStreamConnected(false);
      activeController?.abort();
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
    };
  }, [token, fetchAdminOverview, fetchNotificationsOnly]);

  // Smooth scroll & clear target highlight when opening from a notification or deep link
  useEffect(() => {
    if (!highlightedTargetId) return;
    const scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(`admin-target-${highlightedTargetId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 90);
    const clearTimer = window.setTimeout(() => {
      setHighlightedTargetId(null);
    }, 6500);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [highlightedTargetId, tab]);

  const unreadAlertCount = notifications.filter(
    (n) => n.status === 'unread'
  ).length;
  const hasAttentionAlerts = unreadAlertCount > 0;
  const displayAttentionCount = unreadAlertCount;

  useEffect(() => {
    const storefrontTitle = `${settingsForm.siteName || 'Vellum & Frame'}${
      settingsForm.tagline?.trim() ? ` — ${settingsForm.tagline.trim()}` : ''
    }`;
    const adminTitle = `${settingsForm.siteName || 'Vellum & Frame'} — Admin Control Center`;
    if (!token || !hasAttentionAlerts) {
      document.title = token ? adminTitle : storefrontTitle;
      return () => {
        document.title = storefrontTitle;
      };
    }
    let showAlertTitle = true;
    document.title = `(${displayAttentionCount} Alert${displayAttentionCount === 1 ? '' : 's'}!) ${adminTitle}`;
    const intervalId = window.setInterval(() => {
      showAlertTitle = !showAlertTitle;
      document.title = showAlertTitle
        ? `(${displayAttentionCount} Alert${displayAttentionCount === 1 ? '' : 's'}!) ${adminTitle}`
        : `● Action Required — ${adminTitle}`;
    }, 1200);
    return () => {
      window.clearInterval(intervalId);
      document.title = storefrontTitle;
    };
  }, [token, hasAttentionAlerts, displayAttentionCount, settingsForm.siteName, settingsForm.tagline]);

  const handleUpdateNotification = async (
    id: string,
    patch: { status?: 'read' | 'unread'; actionState?: 'pending' | 'completed' }
  ) => {
    if (!token) return;
    const now = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const nextStatus =
          patch.status !== undefined
            ? patch.status
            : patch.actionState === 'completed'
              ? 'read'
              : n.status;
        return {
          ...n,
          status: nextStatus,
          readAt: nextStatus === 'read' ? n.readAt || now : undefined,
          actionState: patch.actionState ?? n.actionState,
          completedAt:
            patch.actionState === 'completed'
              ? now
              : patch.actionState === 'pending'
                ? undefined
                : n.completedAt,
        };
      })
    );
    try {
      const res = await fetch(`/api/admin/notifications/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notification: AdminNotification;
        actionSummary: AdminActionSummary;
      };
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? data.notification : n))
      );
      setActionSummary(data.actionSummary);
    } catch {
      // ignore
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!token) return;
    const now = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) =>
        n.status === 'unread'
          ? { ...n, status: 'read', readAt: n.readAt || now, updatedAt: now }
          : n
      )
    );
    setActionSummary((prev) => (prev ? { ...prev, unreadCount: 0 } : prev));
    try {
      const res = await fetch('/api/admin/notifications/mark-all-read', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: AdminNotification[];
        actionSummary: AdminActionSummary;
      };
      setNotifications(data.notifications);
      setActionSummary(data.actionSummary);
    } catch {
      // ignore
    }
  };

  const handleDismissAlertsModal = async () => {
    setLoginPopupOpen(false);
    if (unreadAlertCount > 0) {
      await handleMarkAllNotificationsRead();
    }
  };

  const handleDismissLiveToast = () => {
    const target = liveAlertToast;
    setLiveAlertToast(null);
    if (target && target.status === 'unread') {
      void handleUpdateNotification(target.id, { status: 'read' });
    }
  };

  const handleClearNotifications = async (mode: 'read' | 'completed') => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/notifications/clear?mode=${mode}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: AdminNotification[];
        actionSummary: AdminActionSummary;
      };
      setNotifications(data.notifications);
      setActionSummary(data.actionSummary);
    } catch {
      // ignore
    }
  };

  const handleTestWhatsApp = async () => {
    if (!token) return null;
    try {
      const res = await fetch('/api/admin/notifications/test-whatsapp', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        delivery: AdminNotification['whatsappDelivery'];
        whatsappStatus: WhatsAppIntegrationStatus;
      };
      setWhatsappStatus(data.whatsappStatus);
      return data;
    } catch {
      return null;
    }
  };

  const handleOpenNotification = (notif: AdminNotification) => {
    if (notif.status === 'unread') {
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notif.id
            ? { ...n, status: 'read', readAt: new Date().toISOString() }
            : n
        )
      );
      void handleUpdateNotification(notif.id, { status: 'read' });
    }
    setLoginPopupOpen(false);
    setLiveAlertToast(null);
    setTab(notif.targetTab);
    if (notif.targetId) {
      setHighlightedTargetId(notif.targetId);
    }
  };

  const handleSetupPasscode = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcode.length < 8) {
      setAuthError('Passcode must be at least 8 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: adminEmail.trim().toLowerCase(),
          passcode,
        }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Setup failed.');
        return;
      }
      setToken(data.token);
      setPasscode('');
      setConfirmPasscode('');
      await checkAuthStatus(data.token);
    } catch {
      setAuthError('Network error during setup.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: adminEmail.trim().toLowerCase(),
          passcode,
        }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect admin email or password.');
        return;
      }
      setToken(data.token);
      setPasscode('');
      await checkAuthStatus(data.token);
    } catch {
      setAuthError('Network error during sign-in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleImageFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFormError('Please upload a PNG, JPG, or WebP artwork image.');
      return;
    }
    if (file.size > 2_500_000) {
      setFormError('Please upload an image under 2.5 MB.');
      return;
    }
    setFormError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGalleryUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - galleryImages.length);
    for (const file of files) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) continue;
      if (file.size > 2_000_000) continue;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setGalleryImages((prev) => [...prev, reader.result as string].slice(0, 4));
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleSetExtraImagesUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    for (const file of files) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) continue;
      if (file.size > 2_000_000) continue;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setExtraSetImages((prev) => [...prev, reader.result as string].slice(0, 4));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleSize = (size: PosterSize) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const toggleSetSize = (size: PosterSize) => {
    setBundleSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const togglePosterInSet = (posterId: string) => {
    setSelectedSetPosterIds((prev) => {
      const next = prev.includes(posterId)
        ? prev.filter((id) => id !== posterId)
        : [...prev, posterId];
      if (next.length >= 2) {
        const sumRegular = next.reduce((acc, id) => {
          const found = posters.find((p) => p.id === id);
          return acc + (found?.basePricePkr || 299);
        }, 0);
        setBundleOriginalPricePkr('');
        setBundlePricePkr(String(Math.max(100, sumRegular)));
      }
      return next;
    });
  };

  const resetPosterForm = () => {
    setEditingPosterId(null);
    setTitle('');
    setArtist('');
    setCategory(categories[0] || 'Automotive Art');
    setBasePricePkr('299');
    setPremiumPricePkr('449');
    setOriginalPricePkr('');
    setStock('25');
    setEdition('Open Studio Edition');
    setOrientation('Portrait');
    setDescription('');
    setImageUrl('');
    setGalleryImages([]);
    setSizes(["A4"]);
    setFeatured(true);
  };

  const startEditingPoster = (p: Poster) => {
    setEditingPosterId(p.id);
    setTitle(p.title);
    setArtist(p.artist);
    setCategory(p.category);
    setBasePricePkr(String(p.basePricePkr));
    setPremiumPricePkr(String(p.basePricePkr > 0 ? getPosterBaseByQuality(p, 'premium') : 0));
    setOriginalPricePkr(p.originalPricePkr ? String(p.originalPricePkr) : '');
    setStock(String(p.stock));
    setEdition(p.edition);
    setOrientation(p.orientation || 'Portrait');
    setDescription(p.description);
    setImageUrl(p.imageUrl);
    setGalleryImages(p.galleryImages || []);
    setSizes(p.sizes);
    setFeatured(p.featured);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSavePoster = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setStatusMessage('');
    if (sizes.length === 0) {
      setFormError('Select at least one available print size.');
      return;
    }
    setSavingPoster(true);
    try {
      const endpoint = editingPosterId
        ? `/api/posters/${editingPosterId}`
        : '/api/posters';
      const method = editingPosterId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          artist,
          category,
          basePricePkr: Number(basePricePkr),
          premiumPricePkr: Number(premiumPricePkr),
          originalPricePkr: originalPricePkr.trim() ? Number(originalPricePkr) : '',
          stock: Number(stock),
          edition,
          orientation,
          frameAvailable: true,
          description,
          imageUrl,
          galleryImages,
          sizes,
          featured,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error || 'Could not save poster.');
        return;
      }
      await onCatalogChange();
      setStatusMessage(
        editingPosterId
          ? `"${title}" updated in catalog.`
          : `"${title}" added to storefront.`
      );
      resetPosterForm();
    } catch {
      setFormError('Network error saving poster.');
    } finally {
      setSavingPoster(false);
    }
  };

  const handleDeletePoster = async (id: string, posterTitle: string) => {
    setFormError('');
    setStatusMessage('');
    try {
      const res = await fetch(`/api/posters/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setFormError('Could not delete poster.');
        return;
      }
      await onCatalogChange();
      setStatusMessage(`Removed "${posterTitle}" from catalog.`);
    } catch {
      setFormError('Network error removing poster.');
    }
  };

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: trimmed }),
    });
    if (res.ok) {
      const data = (await res.json()) as { categories: string[] };
      setCategories(data.categories);
      setCategory(trimmed);
      setNewCategoryName('');
      await onCatalogChange();
      setStatusMessage(`Category "${trimmed}" added.`);
    }
  };

  const handleDeleteCategory = async (name: string) => {
    const res = await fetch(`/api/admin/categories/${encodeURIComponent(name)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { categories: string[] };
      setCategories(data.categories);
      await onCatalogChange();
    }
  };

  const handleSaveBundleConfig = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/bundle-config', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(bundleConfig),
    });
    if (res.ok) {
      await onCatalogChange();
      setStatusMessage('Build-Your-Own Wall Set bundle discount updated.');
    }
  };

  const togglePosterInHomepagePromo = (posterId: string) => {
    setHomepagePromo((prev) => {
      const exists = prev.posterIds.includes(posterId);
      if (exists) {
        return {
          ...prev,
          posterIds: prev.posterIds.filter((id) => id !== posterId),
        };
      }
      if (prev.posterIds.length >= 8) {
        return prev;
      }
      return {
        ...prev,
        posterIds: [...prev.posterIds, posterId],
      };
    });
  };

  const handleSaveHomepagePromo = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage('');
    setSavingPromo(true);
    try {
      const res = await fetch('/api/admin/homepage-promo', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(homepagePromo),
      });
      const data = (await res.json()) as {
        homepagePromo?: HomepagePromoConfig;
        error?: string;
      };
      if (!res.ok) {
        setStatusMessage(data.error || 'Could not update homepage collection.');
        return;
      }
      if (data.homepagePromo) {
        setHomepagePromo(data.homepagePromo);
      }
      await onCatalogChange();
      setStatusMessage('Homepage promotional collection updated.');
    } finally {
      setSavingPromo(false);
    }
  };

  const persistChargesConfig = async (
    nextConfig: ShippingChargeConfig,
    message = 'Delivery & extra charges saved.'
  ) => {
    setSavingCharges(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/admin/charges-config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextConfig),
      });
      const data = (await res.json()) as {
        chargesConfig?: ShippingChargeConfig;
        error?: string;
      };
      if (!res.ok || !data.chargesConfig) {
        setStatusMessage(data.error || 'Could not update delivery & extra charges.');
        return;
      }
      setChargesConfig(data.chargesConfig);
      await onCatalogChange();
      setStatusMessage(message);
    } catch {
      setStatusMessage('Network error saving charges configuration.');
    } finally {
      setSavingCharges(false);
    }
  };

  const handleSaveChargesForm = async (e: FormEvent) => {
    e.preventDefault();
    await persistChargesConfig(chargesConfig, 'Delivery & extra charges saved and live across checkout.');
  };

  const handleAddExtraCharge = async (e: FormEvent) => {
    e.preventDefault();
    const label = newChargeLabel.trim();
    const amountPkr = Math.round(Number(newChargeAmount));
    if (label.length < 2 || !Number.isFinite(amountPkr) || amountPkr < 0) {
      setStatusMessage('Enter a valid charge name and amount (PKR 0 or more).');
      return;
    }
    const newItem: ExtraChargeItem = {
      id: `chg-${Date.now().toString(36)}`,
      label,
      amountPkr,
      enabled: true,
      appliesTo: newChargeAppliesTo,
    };
    const nextConfig: ShippingChargeConfig = {
      ...chargesConfig,
      extraCharges: [...chargesConfig.extraCharges, newItem],
    };
    setChargesConfig(nextConfig);
    setNewChargeLabel('');
    setNewChargeAmount('');
    setNewChargeAppliesTo('all');
    await persistChargesConfig(nextConfig, `Added extra charge "${label}" (${formatPrice(amountPkr)}).`);
  };

  const handleRemoveExtraCharge = async (id: string, label: string) => {
    const nextConfig: ShippingChargeConfig = {
      ...chargesConfig,
      extraCharges: chargesConfig.extraCharges.filter((c) => c.id !== id),
    };
    setChargesConfig(nextConfig);
    await persistChargesConfig(nextConfig, `Removed charge "${label}".`);
  };

  const handleSaveDiscountSettings = async (nextSettings: DiscountSettings) => {
    setSavingDiscountSettings(true);
    setStatusMessage('');
    setDiscountSettings(nextSettings);
    try {
      const res = await fetch('/api/admin/discount-settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextSettings),
      });
      const data = (await res.json()) as {
        discountSettings?: DiscountSettings;
        error?: string;
      };
      if (!res.ok || !data.discountSettings) {
        setStatusMessage(data.error || 'Could not update optional discount settings.');
        return;
      }
      setDiscountSettings(data.discountSettings);
      await onCatalogChange();
      setStatusMessage('Optional discount preferences updated across storefront.');
    } catch {
      setStatusMessage('Network error updating discount settings.');
    } finally {
      setSavingDiscountSettings(false);
    }
  };

  const resetSetForm = () => {
    setEditingSetId(null);
    setBundleTitle('');
    setBundleDescription('');
    setSelectedSetPosterIds([]);
    setExtraSetImages([]);
    setBundlePricePkr('699');
    setBundleOriginalPricePkr('');
    setBundleStock('15');
    setBundleSizes(["A4"]);
    setBundleFeatured(true);
    setSetError('');
  };

  const startEditingSet = (s: PosterSet) => {
    setEditingSetId(s.id);
    setBundleTitle(s.title);
    setBundleDescription(s.description);
    setSelectedSetPosterIds(s.posterIds || []);
    setExtraSetImages(s.extraImages || []);
    setBundlePricePkr(String(s.setPricePkr));
    setBundleOriginalPricePkr(s.originalPricePkr ? String(s.originalPricePkr) : '');
    setBundleStock(String(s.stock));
    setBundleSizes(s.sizes || ['A4', 'A3', '18x24']);
    setBundleFeatured(s.featured);
    setSetError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateSet = async (e: FormEvent) => {
    e.preventDefault();
    setSetError('');
    setStatusMessage('');
    if (!editingSetId && selectedSetPosterIds.length < 2) {
      setSetError('Please select at least 2 posters from your catalog for this set.');
      return;
    }
    if (bundleSizes.length === 0) {
      setSetError('Please select at least one available print size.');
      return;
    }
    setSavingSet(true);
    try {
      const endpoint = editingSetId ? `/api/sets/${editingSetId}` : '/api/sets';
      const method = editingSetId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: bundleTitle,
          description: bundleDescription,
          posterIds: selectedSetPosterIds,
          extraImages: extraSetImages,
          setPricePkr: Number(bundlePricePkr),
          originalPricePkr: bundleOriginalPricePkr.trim()
            ? Number(bundleOriginalPricePkr)
            : '',
          sizes: bundleSizes,
          stock: Number(bundleStock),
          featured: bundleFeatured,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSetError(data.error || 'Could not save poster set.');
        return;
      }
      await onCatalogChange();
      setStatusMessage(
        editingSetId
          ? `Poster set "${bundleTitle}" updated.`
          : `Poster set "${bundleTitle}" published to store.`
      );
      resetSetForm();
    } catch {
      setSetError('Network error saving poster set.');
    } finally {
      setSavingSet(false);
    }
  };

  const handleDeleteSet = async (id: string, titleToRemove: string) => {
    try {
      const res = await fetch(`/api/sets/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      await onCatalogChange();
      setStatusMessage(`Removed set "${titleToRemove}".`);
    } catch {
      // ignore
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    overrideStatus?: OrderStatus
  ) => {
    const draft = orderDrafts[orderId];
    if (!draft) return;
    setStatusMessage('');
    const payload = overrideStatus ? { ...draft, status: overrideStatus } : draft;
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return;
      await fetchAdminOverview(token);
      await onCatalogChange();
      setStatusMessage('Order status updated.');
    } catch {
      // ignore
    }
  };

  const handleUpdateCustomRequest = async (id: string) => {
    const draft = customDrafts[id];
    if (!draft) return;
    const res = await fetch(`/api/admin/custom-requests/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        status: draft.status,
        adminQuotePkr: draft.adminQuotePkr ? Number(draft.adminQuotePkr) : '',
        adminNote: draft.adminNote,
      }),
    });
    if (res.ok) {
      await fetchAdminOverview(token);
      setStatusMessage('Custom Studio commission updated.');
    }
  };

  const handleCreatePromoCode = async (e: FormEvent) => {
    e.preventDefault();
    setPromoError('');
    const res = await fetch('/api/admin/discount-codes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        code: promoCode.trim().toUpperCase(),
        type: promoType,
        value: Number(promoValue),
        minOrderPkr: Number(promoMinOrder),
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setPromoError(data.error || 'Could not create promo code.');
      return;
    }
    setPromoCode('');
    await fetchAdminOverview(token);
    setStatusMessage('Discount code created.');
  };

  const handleTogglePromoCode = async (id: string) => {
    await fetch(`/api/admin/discount-codes/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    await fetchAdminOverview(token);
  };

  const handleDeletePromoCode = async (id: string) => {
    await fetch(`/api/admin/discount-codes/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await fetchAdminOverview(token);
  };

  const handleMarkDiscountReviewed = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/discount-requests/${id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      await fetchAdminOverview(token);
    } catch {
      // ignore
    }
  };

  const persistWebsiteSettings = async (
    nextSettings: WebsiteSettings,
    successMsg = 'Website settings saved and applied live across the store.'
  ) => {
    setSavingSettings(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextSettings),
      });
      const data = (await res.json()) as { settings?: WebsiteSettings; error?: string };
      if (!res.ok) {
        setStatusMessage(data.error || 'Failed to update website settings.');
        return;
      }
      if (data.settings) {
        setSettingsForm(data.settings);
        onSettingsChange?.(data.settings);
      }
      await onCatalogChange();
      setStatusMessage(successMsg);
    } catch {
      setStatusMessage('Network error saving website settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    await persistWebsiteSettings(settingsForm);
  };

  const handleResetSettings = async () => {
    setResettingSettings(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/admin/settings/reset', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await res.json()) as { settings?: WebsiteSettings; error?: string };
      if (!res.ok || !data.settings) {
        setStatusMessage(data.error || 'Failed to reset website settings.');
        return;
      }
      setSettingsForm(data.settings);
      onSettingsChange?.(data.settings);
      await onCatalogChange();
      setConfirmResetSettings(false);
      setStatusMessage('Website settings restored to gallery defaults and applied live.');
    } catch {
      setStatusMessage('Network error resetting website settings.');
    } finally {
      setResettingSettings(false);
    }
  };

  const moveHomepageSection = (index: number, direction: -1 | 1) => {
    const order = [...(settingsForm.homepageLayout.sectionsOrder || [])];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= order.length) return;
    [order[index], order[targetIdx]] = [order[targetIdx], order[index]];
    setSettingsForm({
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        sectionsOrder: order,
      },
    });
  };

  const handleTogglePinHero = async (posterId: string) => {
    const current = settingsForm.homepageLayout.pinnedHeroPosterIds || [];
    const exists = current.includes(posterId);
    const updated = exists
      ? current.filter((id) => id !== posterId)
      : [...current, posterId].slice(0, 8);
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        pinnedHeroPosterIds: updated,
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(
      nextSettings,
      exists
        ? 'Artwork unpinned from Hero Wall.'
        : 'Artwork pinned to Hero Wall! It will now appear in the opening showcase.'
    );
  };

  const handleTogglePinFeatured = async (posterId: string) => {
    const current = settingsForm.homepageLayout.pinnedFeaturedPosterIds || [];
    const exists = current.includes(posterId);
    const updated = exists
      ? current.filter((id) => id !== posterId)
      : [...current, posterId].slice(0, 16);
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        pinnedFeaturedPosterIds: updated,
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(
      nextSettings,
      exists
        ? 'Artwork unpinned from Featured gallery feed.'
        : 'Artwork pinned to top of Featured gallery feed!'
    );
  };

  const handleMovePinnedHero = async (index: number, direction: -1 | 1) => {
    const current = [...(settingsForm.homepageLayout.pinnedHeroPosterIds || [])];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= current.length) return;
    [current[index], current[targetIdx]] = [current[targetIdx], current[index]];
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        pinnedHeroPosterIds: current,
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(nextSettings, 'Hero Wall poster arrangement updated.');
  };

  const handleMovePinnedFeatured = async (index: number, direction: -1 | 1) => {
    const current = [...(settingsForm.homepageLayout.pinnedFeaturedPosterIds || [])];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= current.length) return;
    [current[index], current[targetIdx]] = [current[targetIdx], current[index]];
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        pinnedFeaturedPosterIds: current,
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(nextSettings, 'Featured gallery feed order updated.');
  };

  const liveFeedPosters = computeOrderedFeedPosters(
    posters,
    settingsForm.homepageLayout
  );
  const hiddenFeedIds = settingsForm.homepageLayout.hiddenFeedPosterIds || [];
  const hiddenFeedPosters = posters.filter((p) => hiddenFeedIds.includes(p.id));
  const totalFeedPages = Math.max(
    1,
    Math.ceil(liveFeedPosters.length / HOMEPAGE_FEED_PAGE_SIZE)
  );

  const handleMoveFeedPoster = async (posterId: string, direction: -1 | 1) => {
    const ids = liveFeedPosters.map((p) => p.id);
    const idx = ids.indexOf(posterId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= ids.length) return;
    [ids[idx], ids[targetIdx]] = [ids[targetIdx], ids[idx]];
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        feedPosterOrder: ids,
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(nextSettings, 'Homepage feed drawing position updated.');
  };

  const handleMoveFeedPosterToPage = async (posterId: string, targetPage: number) => {
    const ids = liveFeedPosters.map((p) => p.id).filter((id) => id !== posterId);
    const clampedPage = Math.max(1, Math.min(totalFeedPages, targetPage));
    const insertAt = Math.min(ids.length, (clampedPage - 1) * HOMEPAGE_FEED_PAGE_SIZE);
    ids.splice(insertAt, 0, posterId);
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        feedPosterOrder: ids,
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(
      nextSettings,
      `Drawing moved to Page ${clampedPage} of the homepage feed.`
    );
  };

  const handleSendFeedPosterToTop = async (posterId: string) => {
    const ids = [posterId, ...liveFeedPosters.map((p) => p.id).filter((id) => id !== posterId)];
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        feedPosterOrder: ids,
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(nextSettings, 'Drawing moved to #1 on Page 1.');
  };

  const handleToggleHideFromFeed = async (posterId: string) => {
    const currentlyHidden = hiddenFeedIds.includes(posterId);
    const nextHidden = currentlyHidden
      ? hiddenFeedIds.filter((id) => id !== posterId)
      : [...hiddenFeedIds, posterId];
    const nextOrder = currentlyHidden
      ? [...liveFeedPosters.map((p) => p.id), posterId]
      : liveFeedPosters.map((p) => p.id).filter((id) => id !== posterId);
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        hiddenFeedPosterIds: nextHidden,
        feedPosterOrder: nextOrder,
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(
      nextSettings,
      currentlyHidden
        ? 'Drawing restored to the homepage feed.'
        : 'Drawing removed from the homepage feed (still kept in catalog).'
    );
  };

  const handleResetFeedOrder = async () => {
    const nextSettings: WebsiteSettings = {
      ...settingsForm,
      homepageLayout: {
        ...settingsForm.homepageLayout,
        feedPosterOrder: [],
        hiddenFeedPosterIds: [],
      },
    };
    setSettingsForm(nextSettings);
    await persistWebsiteSettings(
      nextSettings,
      'Homepage feed restored to default studio order with all drawings visible.'
    );
  };

  const moveNavItem = (index: number, direction: -1 | 1) => {
    const sorted = [...(settingsForm.navigationItems || [])].sort(
      (a, b) => a.order - b.order
    );
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    [sorted[index], sorted[targetIdx]] = [sorted[targetIdx], sorted[index]];
    const reindexed = sorted.map((item, i) => ({ ...item, order: i + 1 }));
    setSettingsForm({
      ...settingsForm,
      navigationItems: reindexed,
    });
  };

  const moveFaqItem = (index: number, direction: -1 | 1) => {
    const sorted = [...(settingsForm.faqs || [])].sort((a, b) => a.order - b.order);
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    [sorted[index], sorted[targetIdx]] = [sorted[targetIdx], sorted[index]];
    setSettingsForm({
      ...settingsForm,
      faqs: sorted.map((f, i) => ({ ...f, order: i + 1 })),
    });
  };

  if (!token) {
    const isUnclaimed = authStatus?.mode === 'unclaimed';
    const showEmailField = isUnclaimed || Boolean(authStatus?.requiresEmail);
    return (
      <section className="py-16 bg-[#F6F4EF] min-h-[75vh]">
        <div className="max-w-md mx-auto px-6">
          <div className="bg-white border border-[#141413]/10 rounded-lg p-7 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2.5 text-[#1C3D34]">
              <Lock className="w-4 h-4" strokeWidth={1.75} />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Admin Dashboard Access
              </span>
            </div>

            <h1 className="mt-3 font-editorial text-2xl font-medium text-[#141413]">
              {isUnclaimed ? 'Claim Admin Account' : 'Sign In to Seller Studio'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#57554F]">
              {isUnclaimed
                ? 'Set your admin email and secret passcode (8+ characters) to manage artworks, custom requests, discount codes, and orders.'
                : showEmailField
                  ? 'Enter your admin email and password to manage artworks, categories, orders, custom commissions, and promo codes.'
                  : 'Enter your secret passcode to manage artworks, categories, orders, custom commissions, and promo codes.'}
            </p>

            {authError && (
              <div className="mt-4 p-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md">
                {authError}
              </div>
            )}

            <form
              onSubmit={isUnclaimed ? handleSetupPasscode : handleLogin}
              className="mt-6 space-y-4"
            >
              {showEmailField && (
                <div>
                  <label
                    htmlFor="admin-email-input"
                    className="block text-xs font-medium text-[#57554F] mb-1"
                  >
                    Admin Email
                  </label>
                  <input
                    id="admin-email-input"
                    type="email"
                    autoComplete="username"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-medium text-[#57554F] mb-1"
                >
                  {showEmailField ? 'Password' : 'Secret Passcode'}
                </label>
                <input
                  id="admin-password-input"
                  type="password"
                  autoComplete={isUnclaimed ? 'new-password' : 'current-password'}
                  required
                  minLength={8}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                />
              </div>

              {isUnclaimed && (
                <div>
                  <label
                    htmlFor="admin-confirm-password-input"
                    className="block text-xs font-medium text-[#57554F] mb-1"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-confirm-password-input"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 px-4 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
              >
                {authLoading
                  ? 'Verifying…'
                  : isUnclaimed
                    ? 'Set Credentials & Enter Studio'
                    : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  const totalOrdersCount = stats?.totalOrders ?? orders.length;
  const deliveredCount = stats?.completedOrders ?? 0;
  const activeOrdersDenominator = Math.max(
    1,
    totalOrdersCount - (stats?.cancelledOrders ?? 0)
  );
  const deliveryProgressPct =
    totalOrdersCount === 0
      ? 0
      : Math.min(100, Math.round((deliveredCount / activeOrdersDenominator) * 100));

  return (
    <section className="py-10 sm:py-14 lg:py-16 bg-[#F4F0E8] atelier-paper-texture min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-[#141413]/10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#8C5E2A]">
              Vellum &amp; Frame Control Center
              {authStatus?.email ? ` · ${authStatus.email}` : ''}
            </p>
            <h1 className="mt-1 font-editorial text-3xl font-medium text-[#141413]">
              Admin Control Center
            </h1>
            <p className="mt-1 text-xs text-[#57554F]">
              Add &amp; edit artworks, fulfill orders, create wall sets &amp; coupons, and manage website branding.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLoginPopupOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hasAttentionAlerts
                  ? 'admin-alert-blink text-white border'
                  : 'bg-white border border-[#141413]/15 text-[#141413] hover:bg-[#FAF8F4]'
              }`}
            >
              <span className="relative inline-flex items-center">
                <Bell className="w-3.5 h-3.5" />
                {hasAttentionAlerts && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-white animate-ping"
                  />
                )}
              </span>
              <span>{hasAttentionAlerts ? 'Alerts Need Action' : 'Action Briefing'}</span>
              {hasAttentionAlerts && (
                <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded bg-white text-[#991B1B] tabular-nums">
                  {displayAttentionCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setToken('');
                loginPopupShownRef.current = false;
                setLoginPopupOpen(false);
                setLiveAlertToast(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#141413]/15 rounded-md text-[#57554F] hover:text-[#141413] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Full Navigation Tab Bar */}
        <div className="mt-6 border-b border-[#141413]/12 pb-2">
          <nav aria-label="Admin Navigation Tabs" className="flex items-center gap-2 overflow-x-auto py-1">
            {[
              { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
              {
                id: 'notifications' as const,
                label: hasAttentionAlerts
                  ? `Alerts (${displayAttentionCount} unread)`
                  : `Alerts (${notifications.length})`,
                icon: Bell,
              },
              { id: 'feed' as const, label: `Feed & Pages (${liveFeedPosters.length})`, icon: LayoutGrid },
              { id: 'catalog' as const, label: `Artworks & Add (${posters.length})`, icon: Palette },
              { id: 'orders' as const, label: `Orders (${orders.length})`, icon: ShoppingBag },
              { id: 'express' as const, label: 'Express Delivery', icon: Zap },
              { id: 'gift' as const, label: 'Gift Experience', icon: Gift },
              { id: 'charges' as const, label: 'Delivery & Charges', icon: Truck },
              { id: 'sets' as const, label: `Sets & Bundles (${sets.length})`, icon: Layers },
              { id: 'custom' as const, label: `Custom Studio (${customRequests.length})`, icon: Sparkles },
              { id: 'discounts' as const, label: `Discounts (Optional)`, icon: Tag },
              { id: 'customers' as const, label: `Customers (${customers.length})`, icon: Users },
              { id: 'settings' as const, label: 'Website Settings', icon: Settings },
            ].map((t) => {
              const Icon = t.icon;
              const isActive = tab === t.id;
              const isUrgentAlertTab = t.id === 'notifications' && hasAttentionAlerts;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    isUrgentAlertTab
                      ? `admin-alert-blink text-white border ${
                          isActive ? 'ring-2 ring-[#141413]/40' : ''
                        }`
                      : isActive
                        ? 'bg-[#1C3D34] text-white shadow-xs'
                        : 'bg-white text-[#57554F] hover:text-[#141413] border border-[#141413]/10 hover:border-[#141413]/25'
                  }`}
                >
                  <span className="relative inline-flex items-center">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {isUrgentAlertTab && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-white animate-ping"
                      />
                    )}
                  </span>
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Real Sales Statistics Overview */}
        {stats && (
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#141413]/10 rounded-lg p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
                Active Sales Revenue
              </p>
              <p className="mt-1 font-editorial text-2xl font-medium text-[#141413] tabular-nums">
                {formatPrice(stats.totalRevenuePkr)}
              </p>
            </div>
            <div className="bg-white border border-[#141413]/10 rounded-lg p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
                Orders Came vs Delivered
              </p>
              <p className="mt-1 font-editorial text-2xl font-medium text-[#141413] tabular-nums">
                {stats.totalOrders}{' '}
                <span className="text-xs font-sans text-[#1C3D34] font-semibold">
                  · {stats.completedOrders} delivered
                </span>
              </p>
            </div>
            <div className="bg-white border border-[#141413]/10 rounded-lg p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
                Pending / In Progress
              </p>
              <p className="mt-1 font-editorial text-2xl font-medium text-[#1C3D34] tabular-nums">
                {stats.pendingOrders + stats.processingOrders}
              </p>
            </div>
            <div className="bg-white border border-[#141413]/10 rounded-lg p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
                Custom Studio Queue
              </p>
              <p className="mt-1 font-editorial text-2xl font-medium text-[#8C5E2A] tabular-nums">
                {stats.customRequestsPending} pending
              </p>
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="mt-6 p-3.5 text-xs font-medium text-[#141413] bg-white border border-[#141413]/12 rounded-md">
            {statusMessage}
          </div>
        )}

        {tab === 'dashboard' ? (
          <div className="mt-8 space-y-8">
            {/* Quick Management Shortcuts */}
            <div className="bg-white border-2 border-[#1C3D34]/20 rounded-lg p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-editorial text-xl font-medium text-[#141413]">
                    Quick Management Actions
                  </h3>
                  <p className="text-xs text-[#57554F]">
                    Click any shortcut to directly add artwork, update pricing, or edit website settings.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetPosterForm();
                    setTab('catalog');
                  }}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-md bg-[#1C3D34] text-white hover:bg-[#142D26] transition-colors cursor-pointer group"
                >
                  <Plus className="w-5 h-5 text-white/90 group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-semibold text-center">+ Add New Artwork</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('feed')}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/12 text-[#141413] hover:border-[#1C3D34] hover:bg-white transition-colors cursor-pointer group"
                >
                  <LayoutGrid className="w-5 h-5 text-[#1C3D34] group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-medium text-center">Manage Feed &amp; Pages ({totalFeedPages})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('catalog')}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/12 text-[#141413] hover:border-[#1C3D34] hover:bg-white transition-colors cursor-pointer group"
                >
                  <Palette className="w-5 h-5 text-[#1C3D34] group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-medium text-center">Edit Artworks & Prices ({posters.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('charges')}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/12 text-[#141413] hover:border-[#1C3D34] hover:bg-white transition-colors cursor-pointer group"
                >
                  <Truck className="w-5 h-5 text-[#1C3D34] group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-medium text-center">Delivery & Extra Charges</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/12 text-[#141413] hover:border-[#1C3D34] hover:bg-white transition-colors cursor-pointer group"
                >
                  <Settings className="w-5 h-5 text-[#8C5E2A] group-hover:scale-110 transition-transform" />
                  <span className="text-xs font-medium text-center">Website Settings & Branding</span>
                </button>
              </div>
            </div>
            {/* Order Delivery Progress Tracker */}
            <div className="bg-white border border-[#141413]/10 rounded-lg p-6 sm:p-7 space-y-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#1C3D34]">
                    <LayoutDashboard className="w-4 h-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">
                      Order Fulfillment Progress
                    </span>
                  </div>
                  <h2 className="mt-1 font-editorial text-2xl font-medium text-[#141413]">
                    {deliveredCount} of {totalOrdersCount} Orders Delivered ({deliveryProgressPct}%)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="px-4 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer"
                >
                  Manage All Orders
                </button>
              </div>

              <div className="w-full h-3 bg-[#ECE9E2] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1C3D34] transition-all duration-500 rounded-full"
                  style={{ width: `${deliveryProgressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="p-3.5 rounded-md bg-[#F6F4EF] border border-[#141413]/8">
                  <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
                    Orders Received
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#141413] tabular-nums">
                    {totalOrdersCount}
                  </p>
                </div>
                <div className="p-3.5 rounded-md bg-[#F6F4EF] border border-[#141413]/8">
                  <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
                    New / Pending
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#8C5E2A] tabular-nums">
                    {stats?.pendingOrders ?? 0}
                  </p>
                </div>
                <div className="p-3.5 rounded-md bg-[#F6F4EF] border border-[#141413]/8">
                  <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
                    Preparing &amp; Shipped
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#1C3D34] tabular-nums">
                    {stats?.processingOrders ?? 0}
                  </p>
                </div>
                <div className="p-3.5 rounded-md bg-[#F6F4EF] border border-[#141413]/8">
                  <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
                    Delivered
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#1C3D34] tabular-nums">
                    {deliveredCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Full Studio Quick Access */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  target: 'catalog' as const,
                  title: 'Artworks & Homepage Promo',
                  desc: `Manage ${posters.length} posters, Normal vs Better prices, and homepage spotlight picks (${homepagePromo.posterIds.length} pinned).`,
                  cta: 'Open Artworks',
                },
                {
                  target: 'orders' as const,
                  title: 'Orders & Dispatch',
                  desc: 'Confirm orders, assign courier tracking, and mark orders delivered.',
                  cta: 'Open Orders',
                },
                {
                  target: 'sets' as const,
                  title: 'Sets & Wall Bundles',
                  desc: `Publish curated poster sets (${sets.length}) and set bundle rules.`,
                  cta: 'Open Sets',
                },
                {
                  target: 'custom' as const,
                  title: 'Custom Studio Requests',
                  desc: `Review ${customRequests.length} personalized art and custom poster commissions.`,
                  cta: 'Open Commissions',
                },
              ].map((card) => (
                <div
                  key={card.target}
                  className="bg-white border border-[#141413]/10 rounded-lg p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <h3 className="font-editorial text-lg font-medium text-[#141413]">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#57554F] leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab(card.target)}
                    className="w-full py-2 px-3 text-xs font-medium border border-[#1C3D34] text-[#1C3D34] rounded-md hover:bg-[#1C3D34] hover:text-white transition-colors cursor-pointer"
                  >
                    {card.cta}
                  </button>
                </div>
              ))}
            </div>

            {/* Latest Orders Snapshot */}
            <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-xl font-medium text-[#141413]">
                  Latest Customer Orders
                </h3>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="text-xs font-medium text-[#1C3D34] underline underline-offset-4 cursor-pointer"
                >
                  View all ({orders.length})
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="text-xs text-[#57554F]">No orders received yet.</p>
              ) : (
                <div className="divide-y divide-[#141413]/10">
                  {orders.slice(0, 5).map((ord) => (
                    <div
                      key={ord.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-[#141413]">
                          {ord.orderNumber}
                        </span>
                        <span className="mx-2 text-[#78756E]">·</span>
                        <span className="text-[#57554F]">
                          {ord.customerName} ({ord.customerPhone})
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="uppercase tracking-wider font-medium text-[#8C5E2A]">
                          {ord.status}
                        </span>
                        <span className="font-semibold text-[#141413] tabular-nums">
                          {formatPrice(ord.totalPkr)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : tab === 'feed' ? (
          <div className="mt-8 space-y-6">
            {/* Feed & Pages Control Header */}
            <div className="bg-white border border-[#141413]/10 rounded-lg p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
              <div>
                <h2 className="font-editorial text-xl sm:text-2xl font-medium text-[#141413]">
                  Homepage Feed &amp; Pages Manager
                </h2>
                <p className="mt-1 text-xs text-[#57554F]">
                  Reorder any drawing, move artworks between Page 1, Page 2, Page 3 (12 drawings per page), edit details, or remove drawings from the homepage feed.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetPosterForm();
                    setTab('catalog');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Drawing</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleResetFeedOrder()}
                  disabled={savingSettings}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#141413]/15 text-[#57554F] hover:text-[#141413] bg-[#F6F4EF] rounded-md cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default Order</span>
                </button>
              </div>
            </div>

            {/* Grouped By Actual Live Pages (12 items per page) */}
            {Array.from({ length: totalFeedPages }, (_, pageIdx) => {
              const pageNumber = pageIdx + 1;
              const startSlot = pageIdx * HOMEPAGE_FEED_PAGE_SIZE;
              const pageItems = liveFeedPosters.slice(
                startSlot,
                startSlot + HOMEPAGE_FEED_PAGE_SIZE
              );

              return (
                <div
                  key={`admin-page-${pageNumber}`}
                  className="bg-white border border-[#141413]/12 rounded-lg overflow-hidden shadow-xs"
                >
                  <div className="px-5 py-3.5 bg-[#FAF8F3] border-b border-[#141413]/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-1 text-xs font-mono font-semibold bg-[#1C3D34] text-white rounded-xs">
                        Page {pageNumber}
                      </span>
                      <span className="text-xs font-medium text-[#57554F] tabular-nums">
                        Slots #{startSlot + 1}–#{startSlot + pageItems.length} ({pageItems.length} {pageItems.length === 1 ? 'drawing' : 'drawings'})
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-[#141413]/8">
                    {pageItems.map((poster, idxInPage) => {
                      const globalIndex = startSlot + idxInPage;
                      return (
                        <div
                          key={`feed-mgr-${poster.id}`}
                          className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F3]/60 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 text-xs font-mono font-semibold text-[#8C5E2A] tabular-nums shrink-0">
                              #{globalIndex + 1}
                            </span>
                            <div className="w-11 aspect-[3/4] rounded-xs overflow-hidden bg-[#ECE9E2] shrink-0 border border-[#141413]/10">
                              <PosterArtwork
                                imageUrl={poster.imageUrl}
                                title={poster.title}
                                fit="contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-semibold text-[#141413] truncate">
                                {poster.title}
                              </p>
                              <p className="text-[11px] text-[#78756E] truncate tabular-nums">
                                {poster.category} ·{' '}
                                {poster.basePricePkr > 0
                                  ? formatPrice(poster.basePricePkr)
                                  : 'Price Pending'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={globalIndex === 0 || savingSettings}
                              onClick={() => void handleMoveFeedPoster(poster.id, -1)}
                              title="Move Up"
                              aria-label={`Move ${poster.title} up`}
                              className="p-1.5 bg-[#F6F4EF] border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              disabled={
                                globalIndex === liveFeedPosters.length - 1 || savingSettings
                              }
                              onClick={() => void handleMoveFeedPoster(poster.id, 1)}
                              title="Move Down"
                              aria-label={`Move ${poster.title} down`}
                              className="p-1.5 bg-[#F6F4EF] border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>

                            {globalIndex > 0 && (
                              <button
                                type="button"
                                disabled={savingSettings}
                                onClick={() => void handleSendFeedPosterToTop(poster.id)}
                                className="px-2.5 py-1.5 text-[11px] font-medium bg-[#F6F4EF] border border-[#141413]/15 text-[#141413] rounded hover:bg-[#EAE6DC] cursor-pointer whitespace-nowrap"
                              >
                                Send to #1
                              </button>
                            )}

                            <select
                              aria-label={`Move ${poster.title} to page`}
                              disabled={savingSettings}
                              value={pageNumber}
                              onChange={(e) =>
                                void handleMoveFeedPosterToPage(
                                  poster.id,
                                  Number(e.target.value)
                                )
                              }
                              className="px-2.5 py-1.5 text-[11px] font-medium bg-white border border-[#141413]/20 rounded text-[#141413] cursor-pointer"
                            >
                              {Array.from({ length: totalFeedPages }, (_, p) => p + 1).map(
                                (pNum) => (
                                  <option key={pNum} value={pNum}>
                                    {pNum === pageNumber
                                      ? `On Page ${pNum}`
                                      : `Move to Page ${pNum}`}
                                  </option>
                                )
                              )}
                            </select>

                            <button
                              type="button"
                              onClick={() => {
                                startEditingPoster(poster);
                                setTab('catalog');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#F6F4EF] border border-[#141413]/15 text-[#141413] rounded hover:bg-[#EAE6DC] cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              disabled={savingSettings}
                              onClick={() => void handleToggleHideFromFeed(poster.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#991B1B] bg-red-50 border border-red-200 rounded hover:bg-red-100 cursor-pointer"
                            >
                              <EyeOff className="w-3 h-3" />
                              <span>Remove from Feed</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Hidden / Removed from Homepage Feed Tray */}
            {hiddenFeedPosters.length > 0 && (
              <div className="bg-white border border-[#141413]/12 rounded-lg overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 bg-[#FEF2F2] border-b border-[#FECACA] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#991B1B]">
                    Removed from Homepage Feed ({hiddenFeedPosters.length})
                  </span>
                </div>
                <div className="divide-y divide-[#141413]/8">
                  {hiddenFeedPosters.map((poster) => (
                    <div
                      key={`hidden-feed-${poster.id}`}
                      className="p-3.5 sm:px-5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 aspect-[3/4] rounded-xs overflow-hidden bg-[#ECE9E2] shrink-0 opacity-70">
                          <PosterArtwork
                            imageUrl={poster.imageUrl}
                            title={poster.title}
                            fit="contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#141413] truncate">
                            {poster.title}
                          </p>
                          <p className="text-[11px] text-[#78756E] truncate">
                            {poster.category} · Hidden from homepage feed
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={savingSettings}
                        onClick={() => void handleToggleHideFromFeed(poster.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1C3D34] text-white rounded hover:bg-[#142D26] cursor-pointer shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Restore to Feed</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : tab === 'catalog' ? (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Add / Edit Poster Form + Category Manager */}
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleSavePoster}
                className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-medium text-[#141413]">
                    {editingPosterId ? 'Edit Artwork' : 'Add New Artwork'}
                  </h2>
                  {editingPosterId ? (
                    <button
                      type="button"
                      onClick={resetPosterForm}
                      className="text-xs text-[#57554F] underline cursor-pointer"
                    >
                      Cancel edit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowBulkUpload(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1C3D34]/10 text-[#1C3D34] border border-[#1C3D34]/20 rounded-md hover:bg-[#1C3D34]/15 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Bulk Upload
                    </button>
                  )}
                </div>

                {formError && (
                  <div className="p-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Artwork Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Nordic Horizon No. 02"
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Artist / Studio
                    </label>
                    <input
                      type="text"
                      required
                      value={artist}
                      onChange={(e) => setArtist(e.target.value)}
                      placeholder="Studio Edition"
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Normal Poster Price (PKR)
                    </label>
                    <input
                      type="number"
                      min={editingPosterId ? '0' : '50'}
                      max="500000"
                      step="1"
                      required
                      value={basePricePkr}
                      onChange={(e) => setBasePricePkr(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Better Poster Price (PKR)
                    </label>
                    <input
                      type="number"
                      min={editingPosterId ? '0' : Number(basePricePkr) || 50}
                      max="500000"
                      step="1"
                      required
                      value={premiumPricePkr}
                      onChange={(e) => setPremiumPricePkr(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums border border-[#141413]/15 rounded-md"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Discount Compare-At (Optional)
                    </label>
                    <input
                      type="number"
                      min="50"
                      max="500000"
                      step="1"
                      value={originalPricePkr}
                      onChange={(e) => setOriginalPricePkr(e.target.value)}
                      placeholder="None (optional)"
                      className="w-full px-3 py-2 text-xs tabular-nums border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Stock
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      required
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Orientation
                    </label>
                    <select
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value as PosterOrientation)}
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md bg-white"
                    >
                      {ALL_ORIENTATIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#57554F] mb-1.5">
                    Available Sizes
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ALL_POSTER_SIZES.map((sz) => {
                      const selected = sizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => toggleSize(sz)}
                          className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                            selected
                              ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                              : 'border-[#141413]/15 bg-white text-[#57554F]'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Primary Artwork Image (Upload or URL)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://... or upload image"
                      className="flex-1 px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#141413]/15 rounded-md hover:bg-black/5 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageFileUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-[#57554F]">
                      Extra Preview Images ({galleryImages.length}/4)
                    </span>
                    <label className="inline-flex items-center gap-1 text-xs font-medium text-[#1C3D34] cursor-pointer hover:underline">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Add Angle</span>
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleGalleryUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  {galleryImages.length > 0 && (
                    <div className="flex gap-2">
                      {galleryImages.map((g, i) => (
                        <div
                          key={i}
                          className="relative w-12 aspect-[3/4] rounded overflow-hidden border border-[#141413]/10"
                        >
                          <img src={g} alt="Preview angle" className="w-full h-full object-contain bg-[#FAF8F5]" />
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryImages((prev) => prev.filter((_, idx) => idx !== i))
                            }
                            aria-label="Remove angle"
                            className="absolute top-0.5 right-0.5 bg-white/90 rounded p-0.5 text-[#141413] cursor-pointer"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    minLength={10}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the print artwork, palette, and framing recommendations..."
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] text-[#78756E]">
                    Framing is standardized to 1 single Signature Studio Frame across all posters.
                  </p>
                  <label className="flex items-center gap-2 text-xs text-[#141413] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="rounded border-[#141413]/25 accent-[#1C3D34]"
                    />
                    <span>Show in Homepage Featured Artwork</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingPoster}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {savingPoster
                      ? 'Saving…'
                      : editingPosterId
                        ? 'Save Artwork Changes'
                        : 'Publish Artwork to Store'}
                  </span>
                </button>
              </form>

              {/* Category Manager */}
              <div className="bg-white border border-[#141413]/10 rounded-lg p-5 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                  Manage Categories
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name..."
                    className="flex-1 px-3 py-1.5 text-xs border border-[#141413]/15 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddCategory()}
                    className="px-3 py-1.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {categories.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] bg-[#F6F4EF] border border-[#141413]/10 rounded"
                    >
                      <span>{cat}</span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCategory(cat)}
                        aria-label={`Remove ${cat}`}
                        className="text-[#78756E] hover:text-[#991B1B] cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Existing Catalog List + Homepage Promotional Collection Editor */}
            <div className="lg:col-span-7 space-y-6">
              <form
                onSubmit={handleSaveHomepagePromo}
                className="bg-white border border-[#141413]/10 rounded-lg p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#8C5E2A]">
                      Homepage Section Control
                    </p>
                    <h2 className="font-editorial text-xl font-medium text-[#141413]">
                      Promotional Collection
                    </h2>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-[#141413] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={homepagePromo.enabled}
                      onChange={(e) =>
                        setHomepagePromo((prev) => ({
                          ...prev,
                          enabled: e.target.checked,
                        }))
                      }
                      className="accent-[#1C3D34]"
                    />
                    <span>Show on Homepage</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    'New Studio Editions.',
                    'Selected Artwork.',
                    'Collector Favorites.',
                    'Best Sellers.',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setHomepagePromo((prev) => ({ ...prev, heading: preset }))
                      }
                      className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                        homepagePromo.heading === preset
                          ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                          : 'border-[#141413]/15 bg-[#FBF9F5] text-[#57554F] hover:text-[#141413]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                      Eyebrow Label
                    </label>
                    <input
                      type="text"
                      value={homepagePromo.eyebrow}
                      onChange={(e) =>
                        setHomepagePromo((prev) => ({
                          ...prev,
                          eyebrow: e.target.value,
                        }))
                      }
                      placeholder="Studio Spotlight"
                      className="w-full px-3 py-1.5 text-xs border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                      Section Heading
                    </label>
                    <input
                      type="text"
                      required
                      value={homepagePromo.heading}
                      onChange={(e) =>
                        setHomepagePromo((prev) => ({
                          ...prev,
                          heading: e.target.value,
                        }))
                      }
                      placeholder="New Studio Editions."
                      className="w-full px-3 py-1.5 text-xs border border-[#141413]/15 rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={homepagePromo.subtitle}
                    onChange={(e) =>
                      setHomepagePromo((prev) => ({
                        ...prev,
                        subtitle: e.target.value,
                      }))
                    }
                    placeholder="Recently added prints curated by Vellum & Frame."
                    className="w-full px-3 py-1.5 text-xs border border-[#141413]/15 rounded-md"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-medium text-[#57554F]">
                      Choose Artworks to Display ({homepagePromo.posterIds.length} selected · max 8)
                    </span>
                    {homepagePromo.posterIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setHomepagePromo((prev) => ({ ...prev, posterIds: [] }))
                        }
                        className="text-[11px] text-[#78756E] hover:text-[#141413] underline cursor-pointer"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto p-0.5">
                    {posters.map((p) => {
                      const picked = homepagePromo.posterIds.includes(p.id);
                      return (
                        <button
                          key={`promo-pick-${p.id}`}
                          type="button"
                          onClick={() => togglePosterInHomepagePromo(p.id)}
                          className={`text-left p-2 rounded-md border flex items-center gap-2 transition-colors cursor-pointer ${
                            picked
                              ? 'border-[#1C3D34] bg-[#F6F4EF] ring-1 ring-[#1C3D34]'
                              : 'border-[#141413]/12 bg-white hover:border-[#141413]/30'
                          }`}
                        >
                          <div className="w-9 aspect-[3/4] rounded-xs overflow-hidden bg-[#ECE9E2] shrink-0">
                            <PosterArtwork imageUrl={p.imageUrl} title={p.title} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium text-[#141413] truncate">
                              {p.title}
                            </p>
                            <p className="text-[10px] text-[#78756E] tabular-nums">
                              {formatPrice(p.basePricePkr)}
                            </p>
                          </div>
                          {picked && (
                            <Check className="w-3.5 h-3.5 text-[#1C3D34] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingPromo}
                  className="px-4 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
                >
                  {savingPromo ? 'Saving…' : 'Save Promotional Collection'}
                </button>
              </form>

              <div className="space-y-3">
                {posters.map((poster) => {
                  const inPromo = homepagePromo.posterIds.includes(poster.id);
                  const isPinnedHero =
                    settingsForm.homepageLayout.pinnedHeroPosterIds?.includes(poster.id);
                  const isPinnedFeatured =
                    settingsForm.homepageLayout.pinnedFeaturedPosterIds?.includes(poster.id);
                  const heroIdx = isPinnedHero
                    ? (settingsForm.homepageLayout.pinnedHeroPosterIds?.indexOf(poster.id) ?? -1) + 1
                    : null;
                  const featIdx = isPinnedFeatured
                    ? (settingsForm.homepageLayout.pinnedFeaturedPosterIds?.indexOf(poster.id) ?? -1) + 1
                    : null;

                  return (
                    <div
                      key={poster.id}
                      id={`admin-target-${poster.id}`}
                      className={`bg-white rounded-lg p-4 flex flex-col sm:flex-row sm:items-center gap-4 transition-all ${
                        highlightedTargetId === poster.id
                          ? 'border-2 border-[#1C3D34] ring-4 ring-[#1C3D34]/15'
                          : 'border border-[#141413]/10'
                      }`}
                    >
                      <div className="w-16 aspect-[3/4] rounded overflow-hidden bg-[#ECE9E2] shrink-0">
                        <PosterArtwork imageUrl={poster.imageUrl} title={poster.title} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wider text-[#78756E]">
                          <span>{poster.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{poster.orientation || 'Portrait'}</span>
                          {poster.featured && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#1C3D34] font-medium">Featured</span>
                            </>
                          )}
                          {isPinnedHero && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#1C3D34] text-white">
                              <Pin className="w-2.5 h-2.5" />
                              <span>Hero #{heroIdx}</span>
                            </span>
                          )}
                          {isPinnedFeatured && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#8C5E2A] text-white">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>Feed #{featIdx}</span>
                            </span>
                          )}
                          {inPromo && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#8C5E2A] font-medium">Promo</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-[#141413] truncate mt-0.5">
                          {poster.title}
                        </h3>
                        <p className="text-xs text-[#57554F] mt-1 tabular-nums">
                          {poster.basePricePkr <= 0 ? (
                            <span className="font-semibold text-[#8C5E2A]">
                              Price Pending (Click edit to set price)
                            </span>
                          ) : (
                            <>
                              Normal: {formatPrice(poster.basePricePkr)} · Better:{' '}
                              {formatPrice(getPosterBaseByQuality(poster, 'premium'))}
                              {poster.originalPricePkr ? (
                                <span className="line-through text-[#78756E] ml-1.5">
                                  {formatPrice(poster.originalPricePkr)}
                                </span>
                              ) : null}
                            </>
                          )}{' '}
                          · Stock: {poster.stock} · Sales: {poster.salesCount ?? 0}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {(() => {
                          const feedIndex = liveFeedPosters.findIndex((p) => p.id === poster.id);
                          const isHidden = feedIndex === -1;
                          const feedPage = isHidden
                            ? null
                            : Math.floor(feedIndex / HOMEPAGE_FEED_PAGE_SIZE) + 1;
                          return (
                            <>
                              {feedPage !== null && (
                                <span className="px-2 py-1 text-[10px] font-mono bg-[#F6F4EF] border border-[#141413]/12 rounded text-[#57554F]">
                                  Page {feedPage} · #{feedIndex + 1}
                                </span>
                              )}
                              <button
                                type="button"
                                disabled={savingSettings}
                                onClick={() => void handleToggleHideFromFeed(poster.id)}
                                title={isHidden ? 'Restore to Homepage Feed' : 'Hide from Homepage Feed'}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                                  isHidden
                                    ? 'bg-[#991B1B] text-white hover:bg-[#7F1D1D]'
                                    : 'bg-[#F6F4EF] text-[#57554F] hover:text-[#141413] hover:bg-[#EAE6DC] border border-[#141413]/10'
                                }`}
                              >
                                {isHidden ? (
                                  <>
                                    <Eye className="w-3.5 h-3.5" />
                                    <span className="text-[11px]">Show in Feed</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" />
                                    <span className="text-[11px]">Hide from Feed</span>
                                  </>
                                )}
                              </button>
                            </>
                          );
                        })()}

                        <button
                          type="button"
                          onClick={() => void handleTogglePinHero(poster.id)}
                          title={isPinnedHero ? 'Unpin from Hero Gallery Wall' : 'Pin to Hero Gallery Wall'}
                          aria-label={isPinnedHero ? `Unpin ${poster.title} from Hero Wall` : `Pin ${poster.title} to Hero Wall`}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                            isPinnedHero
                              ? 'bg-[#1C3D34] text-white hover:bg-[#142D26]'
                              : 'bg-[#F6F4EF] text-[#57554F] hover:text-[#141413] hover:bg-[#EAE6DC] border border-[#141413]/10'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                          <span className="text-[11px]">{isPinnedHero ? 'Hero Pinned' : 'Pin to Hero'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startEditingPoster(poster)}
                          aria-label={`Edit ${poster.title}`}
                          className="p-2 text-[#57554F] hover:text-[#141413] hover:bg-black/5 rounded-md cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePoster(poster.id, poster.title)}
                          aria-label={`Delete ${poster.title}`}
                          className="p-2 text-[#57554F] hover:text-[#991B1B] hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : tab === 'sets' ? (
          <div className="mt-8 space-y-8">
            {/* Build Your Own Wall Set Discount Configurator */}
            <form
              onSubmit={handleSaveBundleConfig}
              className="bg-white border border-[#141413]/10 rounded-lg p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end shadow-xs"
            >
              <div className="sm:col-span-12">
                <h2 className="font-editorial text-lg font-medium text-[#141413]">
                  Build-Your-Own Wall Set Automatic Bundle Discount
                </h2>
              </div>

              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[#141413] cursor-pointer py-2">
                  <input
                    type="checkbox"
                    checked={bundleConfig.enabled}
                    onChange={(e) =>
                      setBundleConfig((prev) => ({
                        ...prev,
                        enabled: e.target.checked,
                      }))
                    }
                    className="accent-[#1C3D34]"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Min Posters
                </label>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={bundleConfig.minPosters}
                  onChange={(e) =>
                    setBundleConfig((prev) => ({
                      ...prev,
                      minPosters: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Discount %
                </label>
                <input
                  type="number"
                  min={0}
                  max={75}
                  value={bundleConfig.discountPercent}
                  onChange={(e) =>
                    setBundleConfig((prev) => ({
                      ...prev,
                      discountPercent: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Offer Headline
                </label>
                <input
                  type="text"
                  value={bundleConfig.label}
                  onChange={(e) =>
                    setBundleConfig((prev) => ({ ...prev, label: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2 px-3 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer"
                >
                  Save Rule
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Create Poster Set Form */}
              <form
                onSubmit={handleCreateSet}
                className="lg:col-span-6 bg-white border border-[#141413]/10 rounded-lg p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#1C3D34]" />
                    <h2 className="font-editorial text-xl font-medium text-[#141413]">
                      {editingSetId ? 'Edit Poster Set & Price' : 'Create a Curated Poster Set'}
                    </h2>
                  </div>
                  {editingSetId && (
                    <button
                      type="button"
                      onClick={resetSetForm}
                      className="text-xs text-[#57554F] hover:text-[#141413] underline cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                {setError && (
                  <div className="p-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md">
                    {setError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Set Title
                  </label>
                  <input
                    type="text"
                    required
                    value={bundleTitle}
                    onChange={(e) => setBundleTitle(e.target.value)}
                    placeholder="Minimalist Living Room Trio (3 Posters)"
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#57554F] mb-2">
                    Select Posters Included in Set ({selectedSetPosterIds.length} selected)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto p-1">
                    {posters.map((p) => {
                      const selected = selectedSetPosterIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePosterInSet(p.id)}
                          className={`text-left p-2 rounded-md border transition-all cursor-pointer ${
                            selected
                              ? 'border-[#1C3D34] bg-[#F6F4EF] ring-1 ring-[#1C3D34]'
                              : 'border-[#141413]/12 bg-white hover:border-[#141413]/30'
                          }`}
                        >
                          <div className="relative aspect-[3/4] rounded overflow-hidden bg-[#ECE9E2]">
                            <PosterArtwork imageUrl={p.imageUrl} title={p.title} />
                            {selected && (
                              <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#1C3D34] text-white flex items-center justify-center">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-[11px] font-medium text-[#141413] truncate">
                            {p.title}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Optional Extra Set Mockup Images ({extraSetImages.length}/4)
                  </label>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#141413]/15 rounded-md hover:bg-black/5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Set Images</span>
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleSetExtraImagesUpload}
                      className="sr-only"
                    />
                  </label>
                  {extraSetImages.length > 0 && (
                    <div className="mt-2 flex gap-2">
                      {extraSetImages.map((img, i) => (
                        <div
                          key={i}
                          className="w-12 aspect-square rounded overflow-hidden border border-[#141413]/10"
                        >
                          <img src={img} alt="Set preview" className="w-full h-full object-contain bg-[#FAF8F5]" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Set Price (PKR)
                    </label>
                    <input
                      type="number"
                      min={editingSetId ? '0' : '100'}
                      required
                      value={bundlePricePkr}
                      onChange={(e) => setBundlePricePkr(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Compare-At (Optional)
                    </label>
                    <input
                      type="number"
                      min="100"
                      value={bundleOriginalPricePkr}
                      onChange={(e) => setBundleOriginalPricePkr(e.target.value)}
                      placeholder="None (optional)"
                      className="w-full px-3 py-2 text-sm tabular-nums border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Set Stock
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={bundleStock}
                      onChange={(e) => setBundleStock(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums border border-[#141413]/15 rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#57554F] mb-1.5">
                    Available Print Sizes
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ALL_POSTER_SIZES.map((sz) => {
                      const selected = bundleSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => toggleSetSize(sz)}
                          className={`px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                            selected
                              ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                              : 'border-[#141413]/15 bg-white text-[#57554F]'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Set Description
                  </label>
                  <textarea
                    required
                    rows={2}
                    minLength={10}
                    value={bundleDescription}
                    onChange={(e) => setBundleDescription(e.target.value)}
                    placeholder="Describe how these posters pair together on a wall..."
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#141413] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundleFeatured}
                    onChange={(e) => setBundleFeatured(e.target.checked)}
                    className="rounded border-[#141413]/25 accent-[#1C3D34]"
                  />
                  <span>Feature this set on Homepage</span>
                </label>

                <button
                  type="submit"
                  disabled={savingSet}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {savingSet
                      ? 'Saving Set…'
                      : editingSetId
                        ? 'Save Set Changes'
                        : 'Publish Poster Set'}
                  </span>
                </button>
              </form>

              {/* Existing Sets */}
              <div className="lg:col-span-6 space-y-3">
                {sets.map((s) => (
                  <div
                    key={s.id}
                    className="bg-white border border-[#141413]/10 rounded-lg p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {s.extraImages && s.extraImages[0] && (
                        <div className="w-14 h-12 rounded overflow-hidden bg-[#ECE9E2] shrink-0 border border-[#141413]/10">
                          <img
                            src={s.extraImages[0]}
                            alt={s.title}
                            className="w-full h-full object-contain bg-[#FAF8F5]"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-[#8C5E2A] font-medium">
                          {s.posterIds.length > 0
                            ? `${s.posterIds.length}-Poster Set`
                            : 'Multi-Frame Set'}{' '}
                          · Stock {s.stock}
                        </p>
                        <h3 className="text-sm font-semibold text-[#141413] truncate mt-0.5">
                          {s.title}
                        </h3>
                        <p className="text-xs text-[#57554F] mt-1 tabular-nums">
                          {s.setPricePkr <= 0 ? (
                            <span className="font-semibold text-[#8C5E2A]">
                              Price Pending (Click edit to set price)
                            </span>
                          ) : (
                            <>
                              {formatPrice(s.setPricePkr)}{' '}
                              {s.originalPricePkr && s.originalPricePkr > s.setPricePkr ? (
                                <span className="line-through text-[#78756E]">
                                  {formatPrice(s.originalPricePkr)}
                                </span>
                              ) : null}
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditingSet(s)}
                        aria-label={`Edit ${s.title}`}
                        className="p-2 text-[#57554F] hover:text-[#141413] hover:bg-black/5 rounded-md cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSet(s.id, s.title)}
                        aria-label={`Delete ${s.title}`}
                        className="p-2 text-[#57554F] hover:text-[#991B1B] hover:bg-red-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : tab === 'express' ? (
          <div className="mt-8">
            <ExpressDeliveryManagementTab
              token={token}
              config={expressDeliveryConfig}
              onSaved={(next) => {
                setExpressDeliveryConfig(next);
                void onCatalogChange();
              }}
            />
          </div>
        ) : tab === 'gift' ? (
          <div className="mt-8">
            <GiftExperienceManagementTab
              token={token}
              config={giftExperienceConfig}
              onSaved={(next) => {
                setGiftExperienceConfig(next);
                void onCatalogChange();
              }}
            />
          </div>
        ) : tab === 'charges' ? (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Insured Delivery Pricing Control */}
            <form
              onSubmit={handleSaveChargesForm}
              className="lg:col-span-6 bg-white border border-[#141413]/10 rounded-lg p-6 space-y-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[#1C3D34]">
                    <Truck className="w-4 h-4" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Delivery Fee Control
                    </span>
                  </div>
                  <h2 className="mt-1 font-editorial text-xl font-medium text-[#141413]">
                    Insured Delivery Price
                  </h2>
                  <p className="mt-1 text-xs text-[#57554F]">
                    Add, edit, or completely turn off insured delivery fees across Cart, Checkout, and store policies.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#141413]/15 bg-[#F6F4EF] text-xs font-medium text-[#141413] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={chargesConfig.insuredDeliveryEnabled}
                    onChange={(e) =>
                      setChargesConfig((prev) => ({
                        ...prev,
                        insuredDeliveryEnabled: e.target.checked,
                      }))
                    }
                    className="accent-[#1C3D34]"
                  />
                  <span>{chargesConfig.insuredDeliveryEnabled ? 'Active' : 'Removed / Off'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Delivery Fee Name
                  </label>
                  <input
                    type="text"
                    required
                    value={chargesConfig.insuredDeliveryLabel}
                    onChange={(e) =>
                      setChargesConfig((prev) => ({
                        ...prev,
                        insuredDeliveryLabel: e.target.value,
                      }))
                    }
                    placeholder="Insured Delivery"
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Price (PKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50000"
                    step="1"
                    disabled={!chargesConfig.insuredDeliveryEnabled}
                    value={chargesConfig.insuredDeliveryPricePkr}
                    onChange={(e) =>
                      setChargesConfig((prev) => ({
                        ...prev,
                        insuredDeliveryPricePkr: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm tabular-nums border border-[#141413]/15 rounded-md disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/10 space-y-3">
                <label className="flex items-center justify-between gap-2 text-xs font-medium text-[#141413] cursor-pointer">
                  <span>Enable Free Delivery Above Threshold</span>
                  <input
                    type="checkbox"
                    checked={chargesConfig.freeDeliveryThresholdEnabled}
                    onChange={(e) =>
                      setChargesConfig((prev) => ({
                        ...prev,
                        freeDeliveryThresholdEnabled: e.target.checked,
                      }))
                    }
                    className="accent-[#1C3D34]"
                  />
                </label>

                {chargesConfig.freeDeliveryThresholdEnabled && (
                  <div>
                    <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                      Complimentary Delivery Threshold (PKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="500000"
                      step="1"
                      value={chargesConfig.freeDeliveryThresholdPkr}
                      onChange={(e) =>
                        setChargesConfig((prev) => ({
                          ...prev,
                          freeDeliveryThresholdPkr: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-3 py-2 text-xs tabular-nums bg-white border border-[#141413]/15 rounded-md"
                    />
                  </div>
                )}
              </div>

              <div className="p-3 rounded-md bg-[#FAF8F3] border border-[#1C3D34]/20 text-xs text-[#1C3D34]">
                <span className="font-semibold">Customer Policy Preview: </span>
                <span className="text-[#45433E]">{formatDeliverySummary(chargesConfig)}</span>
              </div>

              <button
                type="submit"
                disabled={savingCharges}
                className="w-full py-2.5 px-4 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
              >
                {savingCharges ? 'Saving Delivery & Charges…' : 'Save Delivery & Charges Settings'}
              </button>
            </form>

            {/* Custom Extra Charges Builder */}
            <div className="lg:col-span-6 space-y-5">
              <form
                onSubmit={handleAddExtraCharge}
                className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center gap-2 text-[#1C3D34]">
                  <Receipt className="w-4 h-4" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider">
                    Custom Fee Builder
                  </span>
                </div>
                <h2 className="font-editorial text-xl font-medium text-[#141413]">
                  Add Custom Extra Charges
                </h2>
                <p className="text-xs text-[#57554F]">
                  Add packaging, tube reinforcement, tax, or handling fees of your choice. Every enabled charge appears itemized in Cart, Checkout, and Order invoices.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                      Charge Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newChargeLabel}
                      onChange={(e) => setNewChargeLabel(e.target.value)}
                      placeholder="e.g. Protective Kraft Tube"
                      className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                      Amount (PKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100000"
                      required
                      value={newChargeAmount}
                      onChange={(e) => setNewChargeAmount(e.target.value)}
                      placeholder="150"
                      className="w-full px-3 py-2 text-xs tabular-nums border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                      Applies To
                    </label>
                    <select
                      value={newChargeAppliesTo}
                      onChange={(e) =>
                        setNewChargeAppliesTo(e.target.value as 'all' | 'delivery')
                      }
                      className="w-full px-2.5 py-2 text-xs border border-[#141413]/15 rounded-md bg-white"
                    >
                      <option value="all">All Orders</option>
                      <option value="delivery">Delivery Only</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingCharges}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Charge</span>
                </button>
              </form>

              <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                    Configured Extra Charges ({chargesConfig.extraCharges.length})
                  </h3>
                  {chargesConfig.extraCharges.length > 0 && (
                    <button
                      type="button"
                      disabled={savingCharges}
                      onClick={() =>
                        void persistChargesConfig(
                          chargesConfig,
                          'Updated custom extra charges.'
                        )
                      }
                      className="px-3 py-1.5 text-[11px] font-medium border border-[#1C3D34] text-[#1C3D34] rounded hover:bg-[#1C3D34]/5 cursor-pointer"
                    >
                      Save List
                    </button>
                  )}
                </div>

                {chargesConfig.extraCharges.length === 0 ? (
                  <p className="text-xs text-[#78756E] py-3">
                    No custom extra charges added yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {chargesConfig.extraCharges.map((chg) => (
                      <div
                        key={chg.id}
                        className="p-3 rounded-md bg-[#F6F4EF] border border-[#141413]/10 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                      >
                        <div className="sm:col-span-4">
                          <input
                            type="text"
                            value={chg.label}
                            onChange={(e) =>
                              setChargesConfig((prev) => ({
                                ...prev,
                                extraCharges: prev.extraCharges.map((item) =>
                                  item.id === chg.id ? { ...item, label: e.target.value } : item
                                ),
                              }))
                            }
                            aria-label="Extra charge name"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#141413]/15 rounded"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="number"
                            min="0"
                            max="100000"
                            value={chg.amountPkr}
                            onChange={(e) =>
                              setChargesConfig((prev) => ({
                                ...prev,
                                extraCharges: prev.extraCharges.map((item) =>
                                  item.id === chg.id
                                    ? {
                                        ...item,
                                        amountPkr: Math.max(0, Number(e.target.value) || 0),
                                      }
                                    : item
                                ),
                              }))
                            }
                            aria-label="Extra charge amount PKR"
                            className="w-full px-2.5 py-1.5 text-xs tabular-nums bg-white border border-[#141413]/15 rounded"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <select
                            value={chg.appliesTo}
                            onChange={(e) =>
                              setChargesConfig((prev) => ({
                                ...prev,
                                extraCharges: prev.extraCharges.map((item) =>
                                  item.id === chg.id
                                    ? {
                                        ...item,
                                        appliesTo: e.target.value as 'all' | 'delivery',
                                      }
                                    : item
                                ),
                              }))
                            }
                            className="w-full px-2 py-1.5 text-[11px] bg-white border border-[#141413]/15 rounded"
                          >
                            <option value="all">All Orders</option>
                            <option value="delivery">Delivery Only</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2 flex items-center justify-end gap-2">
                          <input
                            type="checkbox"
                            checked={chg.enabled}
                            onChange={(e) => {
                              const nextConfig: ShippingChargeConfig = {
                                ...chargesConfig,
                                extraCharges: chargesConfig.extraCharges.map((item) =>
                                  item.id === chg.id
                                    ? { ...item, enabled: e.target.checked }
                                    : item
                                ),
                              };
                              setChargesConfig(nextConfig);
                              void persistChargesConfig(
                                nextConfig,
                                `${chg.label} ${e.target.checked ? 'enabled' : 'disabled'}.`
                              );
                            }}
                            aria-label={`Toggle ${chg.label}`}
                            className="accent-[#1C3D34] cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() => void handleRemoveExtraCharge(chg.id, chg.label)}
                            aria-label={`Delete ${chg.label}`}
                            className="p-1 text-[#57554F] hover:text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : tab === 'custom' ? (
          <div className="mt-8 space-y-4">
            {customRequests.length === 0 ? (
              <div className="bg-white border border-[#141413]/10 rounded-lg p-8 text-center text-sm text-[#57554F]">
                No Custom Studio commissions submitted yet.
              </div>
            ) : (
              customRequests.map((cr) => {
                const draft = customDrafts[cr.id] || {
                  status: cr.status,
                  adminQuotePkr: cr.adminQuotePkr ? String(cr.adminQuotePkr) : '',
                  adminNote: cr.adminNote || '',
                };
                return (
                  <div
                    key={cr.id}
                    id={`admin-target-${cr.id}`}
                    className={`bg-white rounded-lg p-6 space-y-4 transition-all ${
                      highlightedTargetId === cr.id
                        ? 'border-2 border-[#1C3D34] ring-4 ring-[#1C3D34]/15'
                        : 'border border-[#141413]/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <Palette className="w-3.5 h-3.5 text-[#1C3D34]" />
                          <span className="font-mono text-[#78756E]">{cr.id}</span>
                          <span className="font-semibold text-[#141413]">
                            {cr.artworkType}
                          </span>
                          <span className="text-[#78756E]">·</span>
                          <span className="text-[#8C5E2A] font-medium">
                            {cr.preferredSize}
                          </span>
                        </div>
                        <p className="text-xs text-[#57554F] mt-1">
                          {cr.customerName} · {cr.customerPhone} · {cr.customerEmail}
                        </p>
                      </div>
                      <span className="text-xs text-[#78756E]">
                        {new Date(cr.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-sm text-[#141413] leading-relaxed bg-[#F6F4EF] p-3.5 rounded-md">
                      {cr.description}
                    </p>

                    {cr.referenceImages.length > 0 && (
                      <div className="flex flex-wrap gap-3">
                        {cr.referenceImages.map((img, i) => (
                          <div
                            key={i}
                            className="w-20 aspect-[3/4] rounded overflow-hidden border border-[#141413]/12 bg-[#EFECE4]"
                          >
                            <img
                              src={img}
                              alt={`Client reference ${i + 1}`}
                              className="w-full h-full object-contain bg-[#FAF8F5]"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#141413]/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                          Status
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setCustomDrafts((prev) => ({
                              ...prev,
                              [cr.id]: {
                                ...draft,
                                status: e.target.value as CustomRequestStatus,
                              },
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md bg-white capitalize"
                        >
                          {CUSTOM_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                          Quotation (PKR)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={draft.adminQuotePkr}
                          onChange={(e) =>
                            setCustomDrafts((prev) => ({
                              ...prev,
                              [cr.id]: { ...draft, adminQuotePkr: e.target.value },
                            }))
                          }
                          placeholder="e.g. 2500"
                          className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                          Studio Quote / Notes
                        </label>
                        <input
                          type="text"
                          value={draft.adminNote}
                          onChange={(e) =>
                            setCustomDrafts((prev) => ({
                              ...prev,
                              [cr.id]: { ...draft, adminNote: e.target.value },
                            }))
                          }
                          placeholder="Quoted via WhatsApp, 5 days lead time..."
                          className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => void handleUpdateCustomRequest(cr.id)}
                          className="w-full py-2 px-3 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer"
                        >
                          Save Quote
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : tab === 'discounts' ? (
          <div className="mt-8 space-y-6">
            {/* Optional Discount Controls (Secondary) */}
            <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C5E2A]">
                    Optional Secondary Features
                  </p>
                  <h2 className="font-editorial text-xl font-medium text-[#141413]">
                    Storefront Discount Visibility
                  </h2>
                  <p className="mt-1 text-xs text-[#57554F]">
                    Artworks default to clean original prices with no mandatory discounts. Toggle any optional discount feature below whenever you wish to run a promotion.
                  </p>
                </div>
                {savingDiscountSettings && (
                  <span className="text-xs text-[#1C3D34] font-medium">Saving…</span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                {[
                  {
                    key: 'showCompareAtDiscounts' as const,
                    title: 'Compare-At & Sale Badges',
                    desc: 'Show crossed-out compare prices and % off badges on artworks & sets that have a compare-at value.',
                  },
                  {
                    key: 'allowPromoCodesAtCheckout' as const,
                    title: 'Checkout Promo Code Box',
                    desc: 'Allow customers to optionally expand and apply promo codes during checkout.',
                  },
                  {
                    key: 'allowDiscountRequests' as const,
                    title: 'Bulk / Set Discount Inquiries',
                    desc: 'Show optional custom quote request links inside the Cart and Wall Set pages.',
                  },
                ].map((opt) => {
                  const active = discountSettings[opt.key];
                  return (
                    <label
                      key={opt.key}
                      className={`p-4 rounded-md border flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                        active
                          ? 'border-[#1C3D34] bg-[#F6F4EF]'
                          : 'border-[#141413]/12 bg-white hover:border-[#141413]/25'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#141413]">{opt.title}</p>
                        <p className="text-[11px] text-[#57554F] leading-snug">{opt.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={active}
                        disabled={savingDiscountSettings}
                        onChange={(e) =>
                          void handleSaveDiscountSettings({
                            ...discountSettings,
                            [opt.key]: e.target.checked,
                          })
                        }
                        className="mt-0.5 accent-[#1C3D34] shrink-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Discount Codes Manager */}
            <div className="lg:col-span-5 space-y-5">
              <form
                onSubmit={handleCreatePromoCode}
                className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-4 shadow-xs"
              >
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#1C3D34]" />
                  <h2 className="font-editorial text-xl font-medium text-[#141413]">
                    Create Discount Code
                  </h2>
                </div>
                {promoError && (
                  <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] p-2.5 rounded">
                    {promoError}
                  </p>
                )}
                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Code
                  </label>
                  <input
                    type="text"
                    required
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="MARROW15"
                    className="w-full px-3 py-2 text-xs font-mono uppercase border border-[#141413]/15 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Type
                    </label>
                    <select
                      value={promoType}
                      onChange={(e) =>
                        setPromoType(e.target.value as 'percentage' | 'fixed')
                      }
                      className="w-full px-2.5 py-2 text-xs border border-[#141413]/15 rounded-md bg-white"
                    >
                      <option value="percentage">% Off</option>
                      <option value="fixed">PKR Off</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Value
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={promoValue}
                      onChange={(e) => setPromoValue(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-[#141413]/15 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Min PKR
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={promoMinOrder}
                      onChange={(e) => setPromoMinOrder(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-[#141413]/15 rounded-md"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer"
                >
                  Create Promo Code
                </button>
              </form>

              <div className="space-y-2.5">
                {discountCodes.map((dc) => (
                  <div
                    key={dc.id}
                    className="bg-white border border-[#141413]/10 rounded-lg p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#141413]">
                        {dc.code}{' '}
                        <span className="text-[11px] font-sans font-normal text-[#78756E]">
                          ({dc.active ? 'Active' : 'Paused'} · {dc.usageCount} uses)
                        </span>
                      </p>
                      <p className="text-xs text-[#57554F]">
                        {dc.type === 'percentage'
                          ? `${dc.value}% off`
                          : `${formatPrice(dc.value)} off`}{' '}
                        · Min order {formatPrice(dc.minOrderPkr)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleTogglePromoCode(dc.id)}
                        className="px-2.5 py-1 text-[11px] border border-[#141413]/15 rounded hover:bg-black/5 cursor-pointer"
                      >
                        {dc.active ? 'Pause' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeletePromoCode(dc.id)}
                        aria-label={`Delete ${dc.code}`}
                        className="p-1.5 text-[#57554F] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Customer Multi-Poster Discount Requests */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-editorial text-xl font-medium text-[#141413]">
                Customer Bulk / Set Discount Inquiries
              </h2>
              {discountRequests.length === 0 ? (
                <div className="bg-white border border-[#141413]/10 rounded-lg p-8 text-center text-sm text-[#57554F]">
                  No custom set discount requests yet.
                </div>
              ) : (
                discountRequests.map((req) => (
                  <div
                    key={req.id}
                    id={`admin-target-${req.id}`}
                    className={`bg-white rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                      highlightedTargetId === req.id
                        ? 'border-2 border-[#1C3D34] ring-4 ring-[#1C3D34]/15'
                        : 'border border-[#141413]/10'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[#141413]">
                          {req.customerName}
                        </span>
                        <span className="text-[#78756E]">·</span>
                        <span className="font-mono text-[#57554F]">
                          {req.customerContact}
                        </span>
                        <span className="text-[#78756E]">·</span>
                        <span
                          className={
                            req.status === 'reviewed'
                              ? 'text-[#1C3D34] font-medium'
                              : 'text-[#8C5E2A] font-medium'
                          }
                        >
                          {req.status === 'reviewed' ? 'Reviewed' : 'Pending'}
                        </span>
                      </div>
                      <p className="text-xs text-[#57554F]">{req.message}</p>
                      <p className="text-xs text-[#78756E] tabular-nums">
                        Base Total: {formatPrice(req.totalBasePkr)}
                        {req.requestedOfferPkr
                          ? ` · Offered: ${formatPrice(req.requestedOfferPkr)}`
                          : ''}
                      </p>
                      <ul className="text-[11px] text-[#57554F] pt-1">
                        {req.itemsSummary.map((line, i) => (
                          <li key={i}>• {line}</li>
                        ))}
                      </ul>
                    </div>

                    {req.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void handleMarkDiscountReviewed(req.id)}
                        className="px-4 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] shrink-0 cursor-pointer"
                      >
                        Mark Reviewed
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
            </div>
          </div>
        ) : tab === 'orders' ? (
          /* Orders Management Tab */
          <div className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `All Orders (${orders.length})` },
                  {
                    id: 'standard',
                    label: `Normal (${orders.filter((o) => !o.orderKind || o.orderKind === 'standard').length})`,
                  },
                  {
                    id: 'photo_frame',
                    label: `Frame My Photo (${orders.filter((o) => o.orderKind === 'photo_frame').length})`,
                  },
                  {
                    id: 'gift',
                    label: `Gift Orders (${orders.filter((o) => o.orderKind === 'gift' || o.giftDetails?.isGift).length})`,
                  },
                  {
                    id: 'express',
                    label: `Express (${orders.filter((o) => o.deliverySpeed === 'express').length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderKindFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    orderKindFilter === f.id
                      ? 'bg-[#1C3D34] text-white border-[#1C3D34]'
                      : 'bg-white text-[#57554F] border-[#141413]/12 hover:border-[#1C3D34]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {orders.length === 0 ? (
              <div className="bg-white border border-[#141413]/10 rounded-lg p-8 text-center text-sm text-[#57554F]">
                No customer orders have been placed yet.
              </div>
            ) : (
              orders
                .filter((ord) => {
                  if (orderKindFilter === 'all') return true;
                  if (orderKindFilter === 'express') return ord.deliverySpeed === 'express';
                  if (orderKindFilter === 'gift')
                    return ord.orderKind === 'gift' || Boolean(ord.giftDetails?.isGift);
                  if (orderKindFilter === 'photo_frame')
                    return ord.orderKind === 'photo_frame';
                  return !ord.orderKind || ord.orderKind === 'standard';
                })
                .map((ord) => {
                  const draft = orderDrafts[ord.id] || {
                    status: ord.status,
                    carrier: ord.carrier,
                    trackingCode: ord.trackingCode,
                    paymentStatus: ord.paymentStatus,
                  };
                  const isGift = ord.orderKind === 'gift' || Boolean(ord.giftDetails?.isGift);
                  const isPhotoOrder =
                    ord.orderKind === 'photo_frame' ||
                    ord.items.some(
                      (it) =>
                        it.isUploadedPhoto ||
                        it.photoViaWhatsapp ||
                        it.itemType === 'photo_frame'
                    );
                  const isExpress = ord.deliverySpeed === 'express';
                  return (
                    <div
                      key={ord.id}
                      id={`admin-target-${ord.id}`}
                      className={`bg-white rounded-lg p-6 space-y-4 transition-all ${
                        highlightedTargetId === ord.id
                          ? 'border-2 border-[#1C3D34] ring-4 ring-[#1C3D34]/15'
                          : 'border border-[#141413]/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-mono text-sm font-semibold text-[#141413]">
                              {ord.orderNumber}
                            </p>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded border ${
                                isGift
                                  ? 'bg-[#1C3D34]/10 text-[#1C3D34] border-[#1C3D34]/20'
                                  : isPhotoOrder
                                    ? 'bg-[#8C5E2A]/10 text-[#8C5E2A] border-[#8C5E2A]/20'
                                    : 'bg-[#F6F4EF] text-[#57554F] border-[#141413]/10'
                              }`}
                            >
                              {isGift ? (
                                <>
                                  <Gift className="w-3 h-3" />
                                  Gift Order
                                </>
                              ) : isPhotoOrder ? (
                                <>
                                  <ImagePlus className="w-3 h-3" />
                                  Frame My Photo
                                </>
                              ) : (
                                'Normal Order'
                              )}
                            </span>
                            {isExpress && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded bg-[#9A3412]/10 text-[#9A3412] border border-[#9A3412]/25">
                                <Zap className="w-3 h-3" />
                                Express
                              </span>
                            )}
                            <span className="text-[11px] uppercase tracking-wider font-medium text-[#8C5E2A]">
                              {ord.status}
                            </span>
                            <span className="text-[11px] text-[#78756E]">
                              {new Date(ord.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-xs text-[#57554F] mt-1">
                            Buyer: <strong className="text-[#141413]">{ord.customerName}</strong> ·{' '}
                            {ord.customerEmail} · {ord.customerPhone}
                          </p>
                          <p className="text-xs text-[#78756E] mt-0.5">
                            {ord.deliveryMethod === 'pickup'
                              ? 'Local Studio Collection'
                              : `${isGift ? 'Recipient Address' : 'Delivery Address'}: ${ord.shippingAddress.line1}, ${ord.shippingAddress.city}, ${ord.shippingAddress.country}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-[#141413] tabular-nums">
                            {formatPrice(ord.totalPkr)}
                          </p>
                          <p className="text-xs text-[#78756E]">
                            {ord.paymentMethod} ·{' '}
                            {ord.paymentStatus === 'paid'
                              ? 'Paid'
                              : ord.paymentStatus === 'awaiting_verification'
                                ? 'Verify Ref'
                                : 'Due on Delivery/Pickup'}
                          </p>
                        </div>
                      </div>

                      {ord.giftDetails?.isGift && (
                        <div className="bg-[#FAF6EE] border border-[#8C5E2A]/25 rounded-md p-3.5 text-xs space-y-1">
                          <p className="font-semibold text-[#1C3D34] inline-flex items-center gap-1.5">
                            <Gift className="w-3.5 h-3.5" />
                            <span>
                              Gift Recipient &amp; Packaging Details
                              {ord.giftDetails.includeWrapping
                                ? ' · Wrapping & Ribbon Included'
                                : ''}
                            </span>
                          </p>
                          <p className="text-[#45433E]">
                            <strong>Recipient:</strong> {ord.giftDetails.recipientName} ·{' '}
                            <strong>Phone:</strong> {ord.giftDetails.recipientPhone}
                          </p>
                          {ord.giftDetails.recipientAddress && (
                            <p className="text-[#45433E]">
                              <strong>Address:</strong>{' '}
                              {[
                                ord.giftDetails.recipientAddress.line1,
                                ord.giftDetails.recipientAddress.city,
                                ord.giftDetails.recipientAddress.postalCode,
                                ord.giftDetails.recipientAddress.country,
                              ]
                                .filter(Boolean)
                                .join(', ')}
                            </p>
                          )}
                          {ord.giftDetails.giftMessage && (
                            <p className="text-[#141413] italic pt-1 border-t border-[#8C5E2A]/15">
                              Message Card: &ldquo;{ord.giftDetails.giftMessage}&rdquo;
                            </p>
                          )}
                        </div>
                      )}

                      {/* Itemized Products & Charges in Order */}
                      <div className="bg-[#F6F4EF] border border-[#141413]/8 rounded p-3 text-xs text-[#57554F] space-y-2">
                        {ord.items.map((it, i) => (
                          <div
                            key={i}
                            className="flex items-start justify-between gap-3"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              {it.isUploadedPhoto && it.imageUrl && (
                                <a
                                  href={it.imageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-12 aspect-[3/4] rounded overflow-hidden border border-[#141413]/15 bg-white shrink-0 block"
                                  title="Open full-resolution uploaded photo"
                                >
                                  <img
                                    src={it.imageUrl}
                                    alt={it.title}
                                    className="w-full h-full object-cover"
                                  />
                                </a>
                              )}
                              <div className="min-w-0">
                                <span className="text-[#141413] font-medium">
                                  {it.quantity}× {it.title} ({QUALITY_LABELS[it.quality || 'standard']},{' '}
                                  {it.size})
                                </span>
                                {it.isUploadedPhoto && it.imageUrl ? (
                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                                    <span className="text-[#8C5E2A] font-medium">
                                      Original Colour Photo
                                    </span>
                                    <a
                                      href={it.imageUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[#1C3D34] font-medium underline underline-offset-2"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>Open / Download Photo</span>
                                    </a>
                                  </div>
                                ) : it.itemType === 'photo_frame' ? (
                                  <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#ECF5F1] border border-[#1C3D34]/20 text-[11px] font-medium text-[#1C3D34]">
                                    <MessageCircle className="w-3 h-3" />
                                    <span>Photo via WhatsApp (check customer chat)</span>
                                  </div>
                                ) : null}
                              </div>
                            </div>
                            <span className="tabular-nums font-medium text-[#141413] shrink-0">
                              {formatPrice(it.lineTotalPkr)}
                            </span>
                          </div>
                        ))}
                        {(ord.deliveryMethod === 'delivery' ||
                          ord.giftDetails?.isGift ||
                          (ord.extraCharges && ord.extraCharges.length > 0) ||
                          ord.discountAmountPkr) && (
                          <div className="pt-1.5 mt-1 border-t border-[#141413]/10 space-y-1 text-[11px]">
                            {ord.discountAmountPkr ? (
                              <div className="flex justify-between text-[#1C3D34]">
                                <span>Discount ({ord.discountCode})</span>
                                <span className="tabular-nums">
                                  −{formatPrice(ord.discountAmountPkr)}
                                </span>
                              </div>
                            ) : null}
                            {ord.giftDetails?.isGift && (
                              <div className="flex justify-between text-[#1C3D34]">
                                <span>{ord.giftChargeLabel || 'Gift Experience'}</span>
                                <span className="tabular-nums font-medium">
                                  {!ord.giftChargePkr || ord.giftChargePkr === 0
                                    ? 'FREE'
                                    : formatPrice(ord.giftChargePkr)}
                                </span>
                              </div>
                            )}
                            {ord.deliveryMethod === 'delivery' && (
                              <div className="flex justify-between">
                                <span>
                                  {ord.shippingLabel || 'Normal Delivery'}
                                  {isExpress ? ' (1–2 hr prep & dispatch)' : ''}
                                </span>
                                <span className="tabular-nums">
                                  {ord.shippingPkr === 0
                                    ? 'Free'
                                    : formatPrice(ord.shippingPkr)}
                                </span>
                              </div>
                            )}
                            {(ord.extraCharges || []).map((chg) => (
                              <div key={chg.id} className="flex justify-between">
                                <span>{chg.label}</span>
                                <span className="tabular-nums">
                                  {formatPrice(chg.amountPkr)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      <div className="pt-1.5 mt-1 border-t border-[#141413]/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#1C3D34]">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Clock className="w-3 h-3" />
                          <span>{ord.readyTimelineNote || MAX_READY_DAYS_MESSAGE}</span>
                        </span>
                        {ord.customerPhone && (
                          <a
                            href={`https://wa.me/${ord.customerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                              `Hello ${ord.customerName}, thank you for your Vellum & Frame order ${ord.orderNumber}. Your museum-grade archival print & frame order is confirmed and being prepared for nationwide dispatch.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium underline underline-offset-2"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>WhatsApp Buyer</span>
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#141413]/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                          Order Status
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: {
                                ...draft,
                                status: e.target.value as OrderStatus,
                              },
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md bg-white"
                        >
                          {ORDER_STATUS_STEPS.map((st) => (
                            <option key={st.key} value={st.key}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                          Payment
                        </label>
                        <select
                          value={draft.paymentStatus}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: {
                                ...draft,
                                paymentStatus: e.target.value as Order['paymentStatus'],
                              },
                            }))
                          }
                          className="w-full px-2.5 py-2 text-xs border border-[#141413]/15 rounded-md bg-white"
                        >
                          <option value="pending_cod">Pending COD</option>
                          <option value="awaiting_verification">Verify Ref</option>
                          <option value="paid">Paid</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                          Carrier
                        </label>
                        <input
                          type="text"
                          value={draft.carrier}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: { ...draft, carrier: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                          Tracking Code
                        </label>
                        <input
                          type="text"
                          value={draft.trackingCode}
                          onChange={(e) =>
                            setOrderDrafts((prev) => ({
                              ...prev,
                              [ord.id]: { ...draft, trackingCode: e.target.value },
                            }))
                          }
                          className="w-full px-3 py-2 text-xs font-mono border border-[#141413]/15 rounded-md"
                        />
                      </div>

                      <div className="sm:col-span-3 flex gap-2">
                        {ord.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateOrder(ord.id, 'confirmed')}
                            className="flex-1 py-2 px-2.5 text-xs font-medium border border-[#1C3D34] text-[#1C3D34] rounded-md hover:bg-[#1C3D34]/5 cursor-pointer"
                          >
                            Confirm
                          </button>
                        )}
                        {ord.status !== 'cancelled' && ord.status !== 'delivered' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateOrder(ord.id, 'cancelled')}
                            className="py-2 px-2.5 text-xs font-medium border border-[#991B1B]/30 text-[#991B1B] rounded-md hover:bg-red-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleUpdateOrder(ord.id)}
                          className="flex-1 py-2 px-3 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : tab === 'customers' ? (
          <div className="mt-8 bg-white border border-[#141413]/10 rounded-lg p-6 space-y-6">
            <h2 className="font-editorial text-2xl font-medium text-[#141413]">
              Customer Database ({customers.length})
            </h2>
            <p className="text-xs text-[#57554F]">
              Registered accounts and customer checkout history.
            </p>
            {customers.length === 0 ? (
              <p className="text-xs text-[#57554F]">No customers recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#141413]/17 text-[#78756E]">
                      <th className="pb-3 font-medium">Customer Name</th>
                      <th className="pb-3 font-medium">Email</th>
                      <th className="pb-3 font-medium">Phone</th>
                      <th className="pb-3 font-medium">Orders</th>
                      <th className="pb-3 font-medium">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141413]/10">
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-black/5">
                        <td className="py-3 font-medium text-[#141413]">{c.name}</td>
                        <td className="py-3 text-[#57554F]">{c.email}</td>
                        <td className="py-3 font-mono text-[#57554F]">{c.phone}</td>
                        <td className="py-3 tabular-nums">{c.orderCount}</td>
                        <td className="py-3 tabular-nums font-semibold text-[#141413]">
                          {formatPrice(c.totalSpentPkr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : tab === 'settings' ? (
          <form
            onSubmit={handleSaveSettings}
            className="mt-8 bg-white border border-[#141413]/10 rounded-lg p-6 sm:p-8 space-y-7"
          >
            {/* Header & Save / Reset Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#141413]/10">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#141413]">
                  Website Settings &amp; Storefront Control
                </h2>
                <p className="mt-1 text-xs text-[#57554F]">
                  Every change saved here updates the live website immediately — navigation, hero, sections, colors, policies, FAQs, and studio hours.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!confirmResetSettings ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetSettings(true)}
                    className="inline-flex items-center gap-1.5 py-2.5 px-3.5 text-xs font-medium border border-[#141413]/15 text-[#57554F] rounded-md hover:bg-[#F6F4EF] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Defaults</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1.5 rounded-md">
                    <span className="text-[11px] font-medium text-[#991B1B]">
                      Restore defaults?
                    </span>
                    <button
                      type="button"
                      disabled={resettingSettings}
                      onClick={handleResetSettings}
                      className="px-2 py-1 text-[11px] font-semibold bg-[#991B1B] text-white rounded cursor-pointer disabled:opacity-50"
                    >
                      {resettingSettings ? 'Resetting...' : 'Yes, Reset'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetSettings(false)}
                      className="px-2 py-1 text-[11px] text-[#57554F] hover:text-[#141413] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="py-2.5 px-5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
                >
                  {savingSettings ? 'Publishing Live...' : 'Save & Apply Live'}
                </button>
              </div>
            </div>

            {/* Clean Sub-Section Selector */}
            <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#F6F4EF] rounded-md border border-[#141413]/10">
              {[
                { id: 'identity' as const, label: 'Identity & Contact' },
                { id: 'header' as const, label: 'Header, Banner & Menu' },
                { id: 'homepage' as const, label: 'Homepage & Sections' },
                { id: 'appearance' as const, label: 'Colors & Theme' },
                { id: 'policies' as const, label: 'Policies & FAQs' },
                { id: 'operations' as const, label: 'Store Operations' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSettingsSubTab(sub.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    settingsSubTab === sub.id
                      ? 'bg-[#1C3D34] text-white shadow-xs'
                      : 'text-[#524F47] hover:text-[#141413] hover:bg-white/70'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {/* 1. IDENTITY, CONTACT, SOCIAL & FOOTER */}
            {settingsSubTab === 'identity' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Website Name (Navbar, Title &amp; WhatsApp Messages)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.siteName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, siteName: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Legal / Studio Business Name (Footer Copyright)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.businessName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, businessName: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Header &amp; Title Tagline
                    </label>
                    <input
                      type="text"
                      value={settingsForm.tagline}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, tagline: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={settingsForm.contactEmail}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, contactEmail: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      WhatsApp Digits (Country code + number, e.g. 923294428773)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.whatsappNumber}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const digits = raw.replace(/[^\d]/g, '');
                        setSettingsForm({
                          ...settingsForm,
                          whatsappNumber: raw,
                          whatsappDisplay: digits ? `+${digits}` : settingsForm.whatsappDisplay,
                        });
                      }}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#141413]/15 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      WhatsApp &amp; Phone Display Label
                    </label>
                    <input
                      type="text"
                      value={settingsForm.whatsappDisplay}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          whatsappDisplay: e.target.value,
                          contactPhone: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-[#141413]/15 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Studio Address (Pickup Location &amp; Footer)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.address}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, address: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Studio Operating Hours
                    </label>
                    <input
                      type="text"
                      value={settingsForm.studioHours || ''}
                      placeholder="Tue–Sat, 11 AM – 7 PM"
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, studioHours: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    SEO Site Description (Search Meta Tag)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.description}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Footer About Description
                  </label>
                  <textarea
                    rows={2}
                    value={settingsForm.footerText}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, footerText: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                  />
                </div>

                {/* Social Links */}
                <div className="pt-4 border-t border-[#141413]/10 space-y-3">
                  <h3 className="font-editorial text-lg font-medium text-[#141413]">
                    Social Links (Leave blank to hide in Footer)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Instagram URL
                      </label>
                      <input
                        type="url"
                        placeholder="https://instagram.com/yourhandle"
                        value={settingsForm.socialLinks?.instagram || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            socialLinks: {
                              ...settingsForm.socialLinks,
                              instagram: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Pinterest URL
                      </label>
                      <input
                        type="url"
                        placeholder="https://pinterest.com/yourhandle"
                        value={settingsForm.socialLinks?.pinterest || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            socialLinks: {
                              ...settingsForm.socialLinks,
                              pinterest: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Custom WhatsApp Link (optional)
                      </label>
                      <input
                        type="url"
                        placeholder={`https://wa.me/${settingsForm.whatsappNumber}`}
                        value={settingsForm.socialLinks?.whatsapp || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            socialLinks: {
                              ...settingsForm.socialLinks,
                              whatsapp: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. HEADER, TOP ANNOUNCEMENT BANNER & NAVIGATION */}
            {settingsSubTab === 'header' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/10 space-y-2">
                    <label className="block text-xs font-semibold text-[#141413]">
                      Header Scroll Behavior
                    </label>
                    <select
                      value={settingsForm.headerStyle || 'sticky-minimal'}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, headerStyle: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded-md"
                    >
                      <option value="sticky-minimal">Sticky (Stays pinned on scroll)</option>
                      <option value="static-minimal">Static (Scrolls with page)</option>
                    </select>
                  </div>

                  <label className="p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/10 flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <p className="text-xs font-semibold text-[#141413]">
                        Show Tagline in Header
                      </p>
                      <p className="text-[11px] text-[#57554F]">
                        Displays subtitle beside logo
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settingsForm.showHeaderTagline !== false}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          showHeaderTagline: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[#1C3D34]"
                    />
                  </label>

                  <label className="p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/10 flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <p className="text-xs font-semibold text-[#141413]">
                        Show Search Button
                      </p>
                      <p className="text-[11px] text-[#57554F]">
                        Quick catalog search icon
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settingsForm.showHeaderSearch !== false}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          showHeaderSearch: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[#1C3D34]"
                    />
                  </label>
                </div>

                {/* Top Announcement Banner */}
                <div className="p-5 rounded-lg bg-[#F6F4EF] border border-[#141413]/10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-editorial text-lg font-medium text-[#141413]">
                        Top Announcement Ribbon
                      </h3>
                      <p className="text-xs text-[#57554F]">
                        Show a slim promotional or delivery notice bar at the very top of every page.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C3D34] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(settingsForm.homepageLayout.announcementBannerActive)}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            homepageLayout: {
                              ...settingsForm.homepageLayout,
                              announcementBannerActive: e.target.checked,
                            },
                          })
                        }
                        className="w-4 h-4 accent-[#1C3D34]"
                      />
                      <span>
                        {settingsForm.homepageLayout.announcementBannerActive
                          ? 'Visible Live'
                          : 'Hidden'}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Announcement Text
                      </label>
                      <input
                        type="text"
                        value={settingsForm.homepageLayout.announcementBannerText}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            homepageLayout: {
                              ...settingsForm.homepageLayout,
                              announcementBannerText: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[#141413]/15 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Click Destination
                      </label>
                      <select
                        value={settingsForm.homepageLayout.announcementBannerTarget || 'shop'}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            homepageLayout: {
                              ...settingsForm.homepageLayout,
                              announcementBannerTarget: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[#141413]/15 rounded-md"
                      >
                        <option value="none">Text only (No link)</option>
                        <option value="shop">Shop All Prints</option>
                        <option value="collections">Categories</option>
                        <option value="custom-studio">Custom Studio</option>
                        <option value="help-centre">Help Centre</option>
                        <option value="track">Track Order</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Primary Navigation Links Manager */}
                <div className="space-y-3">
                  <div>
                    <h3 className="font-editorial text-lg font-medium text-[#141413]">
                      Navigation Menu Links
                    </h3>
                    <p className="text-xs text-[#57554F]">
                      Rename, hide, or reorder top navbar &amp; mobile drawer links.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {[...(settingsForm.navigationItems || [])]
                      .sort((a, b) => a.order - b.order)
                      .map((nav, idx, arr) => (
                        <div
                          key={nav.id}
                          className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-md bg-[#F6F4EF] border border-[#141413]/10"
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                            <button
                              type="button"
                              onClick={() => {
                                const updated = settingsForm.navigationItems.map((n) =>
                                  n.id === nav.id ? { ...n, visible: !n.visible } : n
                                );
                                setSettingsForm({ ...settingsForm, navigationItems: updated });
                              }}
                              aria-label={nav.visible ? `Hide ${nav.label}` : `Show ${nav.label}`}
                              className={`p-2 rounded border text-xs cursor-pointer ${
                                nav.visible
                                  ? 'bg-[#1C3D34] text-white border-[#1C3D34]'
                                  : 'bg-white text-[#78756E] border-[#141413]/15'
                              }`}
                            >
                              {nav.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <input
                              type="text"
                              value={nav.label}
                              onChange={(e) => {
                                const updated = settingsForm.navigationItems.map((n) =>
                                  n.id === nav.id ? { ...n, label: e.target.value } : n
                                );
                                setSettingsForm({ ...settingsForm, navigationItems: updated });
                              }}
                              className="px-3 py-1.5 text-sm bg-white border border-[#141413]/15 rounded-md w-full max-w-xs"
                            />
                            <span className="text-[11px] font-mono text-[#78756E]">
                              /{nav.target}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveNavItem(idx, -1)}
                              aria-label={`Move ${nav.label} up`}
                              className="p-1.5 bg-white border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => moveNavItem(idx, 1)}
                              aria-label={`Move ${nav.label} down`}
                              className="p-1.5 bg-white border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. HOMEPAGE HERO, PRODUCT COUNTS & SECTION ORDER */}
            {settingsSubTab === 'homepage' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="font-editorial text-lg font-medium text-[#141413]">
                    Homepage Hero Content
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Hero Headline
                      </label>
                      <input
                        type="text"
                        value={settingsForm.homepageLayout.heroHeading}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            homepageLayout: {
                              ...settingsForm.homepageLayout,
                              heroHeading: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Hero Primary Button Text
                      </label>
                      <input
                        type="text"
                        value={settingsForm.homepageLayout.heroButtonText}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            homepageLayout: {
                              ...settingsForm.homepageLayout,
                              heroButtonText: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Hero Subtitle Description
                      </label>
                      <input
                        type="text"
                        value={settingsForm.homepageLayout.heroDescription}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            homepageLayout: {
                              ...settingsForm.homepageLayout,
                              heroDescription: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Hero Button Destination
                      </label>
                      <select
                        value={settingsForm.homepageLayout.heroButtonUrl || 'featured-artwork'}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            homepageLayout: {
                              ...settingsForm.homepageLayout,
                              heroButtonUrl: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[#141413]/15 rounded-md"
                      >
                        <option value="featured-artwork">Scroll to Featured Artwork</option>
                        <option value="shop">Open Shop All Prints</option>
                        <option value="explore">Open Explore All Artwork Feed</option>
                        <option value="collections">Open Categories View</option>
                        <option value="custom-studio">Open Custom Studio</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Homepage Grid Counts */}
                <div className="pt-5 border-t border-[#141413]/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/10">
                    <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                      Featured Artwork Grid Count
                    </label>
                    <select
                      value={settingsForm.homepageLayout.featuredArtworkCount || 8}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          homepageLayout: {
                            ...settingsForm.homepageLayout,
                            featuredArtworkCount: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded-md"
                    >
                      <option value={4}>4 Prints (1 desktop row / 2 mobile rows)</option>
                      <option value={6}>6 Prints</option>
                      <option value={8}>8 Prints (Recommended gallery grid)</option>
                    </select>
                  </div>

                  <div className="p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/10">
                    <label className="block text-xs font-semibold text-[#141413] mb-1.5">
                      New Arrivals Grid Count
                    </label>
                    <select
                      value={settingsForm.homepageLayout.newArrivalsCount || 6}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          homepageLayout: {
                            ...settingsForm.homepageLayout,
                            newArrivalsCount: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded-md"
                    >
                      <option value={4}>4 Prints</option>
                      <option value={6}>6 Prints (Balanced 2/3-column grid)</option>
                    </select>
                  </div>
                </div>

                {/* Homepage Sections Order & Visibility */}
                <div className="pt-5 border-t border-[#141413]/10 space-y-3">
                  <div>
                    <h3 className="font-editorial text-lg font-medium text-[#141413]">
                      Homepage Section Visibility &amp; Order
                    </h3>
                    <p className="text-xs text-[#57554F]">
                      Show, hide, or rearrange homepage sections in any order.
                    </p>
                  </div>

                  {/* Hero fixed top toggle */}
                  <div className="flex items-center justify-between gap-3 p-3 rounded-md bg-[#F6F4EF] border border-[#141413]/10">
                    <div>
                      <p className="text-xs font-semibold text-[#141413]">Hero Gallery Wall</p>
                      <p className="text-[11px] text-[#78756E]">Opening showcase above the fold</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsForm({
                          ...settingsForm,
                          homepageLayout: {
                            ...settingsForm.homepageLayout,
                            sectionVisibility: {
                              ...settingsForm.homepageLayout.sectionVisibility,
                              hero: settingsForm.homepageLayout.sectionVisibility?.hero === false,
                            },
                          },
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                        settingsForm.homepageLayout.sectionVisibility?.hero !== false
                          ? 'bg-[#1C3D34] text-white border-[#1C3D34]'
                          : 'bg-white text-[#78756E] border-[#141413]/15'
                      }`}
                    >
                      {settingsForm.homepageLayout.sectionVisibility?.hero !== false ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Shown</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                  </div>

                  {(settingsForm.homepageLayout.sectionsOrder || []).map((key, idx, arr) => {
                    const labels: Record<string, { name: string; desc: string }> = {
                      featured: {
                        name: 'Featured Artwork',
                        desc: 'Main curated print gallery grid',
                      },
                      collections: {
                        name: 'Shop by Category',
                        desc: '6 visual style cards (Nature, Automotive, Calligraphy, etc.)',
                      },
                      featuredCollections: {
                        name: 'Featured Collections',
                        desc: 'Visual wall sets & curated pairings',
                      },
                      newArrivals: {
                        name: 'New Arrivals',
                        desc: 'Latest additions with View All link',
                      },
                      promo: {
                        name: 'Studio Spotlight Promo',
                        desc: 'Optional pinned promotional collection',
                      },
                    };
                    const meta = labels[key] || { name: key, desc: '' };
                    const isVisible =
                      settingsForm.homepageLayout.sectionVisibility?.[key] !== false;

                    return (
                      <div
                        key={key}
                        className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-md bg-[#F6F4EF] border border-[#141413]/10"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#141413]">{meta.name}</p>
                          <p className="text-[11px] text-[#78756E]">{meta.desc}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSettingsForm({
                                ...settingsForm,
                                homepageLayout: {
                                  ...settingsForm.homepageLayout,
                                  sectionVisibility: {
                                    ...settingsForm.homepageLayout.sectionVisibility,
                                    [key]: !isVisible,
                                  },
                                },
                              })
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                              isVisible
                                ? 'bg-[#1C3D34] text-white border-[#1C3D34]'
                                : 'bg-white text-[#78756E] border-[#141413]/15'
                            }`}
                          >
                            {isVisible ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Shown</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Hidden</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveHomepageSection(idx, -1)}
                            aria-label={`Move ${meta.name} up`}
                            className="p-1.5 bg-white border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === arr.length - 1}
                            onClick={() => moveHomepageSection(idx, 1)}
                            aria-label={`Move ${meta.name} down`}
                            className="p-1.5 bg-white border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Visual Pinning & Artwork Showcase Control */}
                <div className="pt-6 border-t border-[#141413]/10 space-y-6">
                  <div>
                    <h3 className="font-editorial text-lg font-medium text-[#141413]">
                      Pin &amp; Arrange Storefront Artworks
                    </h3>
                    <p className="text-xs text-[#57554F]">
                      Choose exactly which prints appear in the top Hero arrangement and at the top of the Featured gallery feed.
                    </p>
                  </div>

                  {/* 1. Hero Wall Artworks (Max 4) */}
                  <div className="p-4 sm:p-5 rounded-lg bg-[#FAF8F3] border border-[#141413]/12 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Pin className="w-4 h-4 text-[#1C3D34]" />
                          <h4 className="text-sm font-semibold text-[#141413]">
                            Pinned Hero Wall Artworks ({settingsForm.homepageLayout.pinnedHeroPosterIds?.length || 0}/4)
                          </h4>
                        </div>
                        <p className="text-[11px] text-[#78756E] mt-0.5">
                          These artworks are prominently presented in the opening hero gallery at the very top of your site.
                        </p>
                      </div>
                      {(settingsForm.homepageLayout.pinnedHeroPosterIds?.length || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = {
                              ...settingsForm,
                              homepageLayout: {
                                ...settingsForm.homepageLayout,
                                pinnedHeroPosterIds: [],
                              },
                            };
                            setSettingsForm(next);
                            void persistWebsiteSettings(next, 'Cleared all pinned hero artworks.');
                          }}
                          className="text-xs text-[#991B1B] hover:underline cursor-pointer"
                        >
                          Clear All Hero Pins
                        </button>
                      )}
                    </div>

                    {/* List of currently pinned hero posters */}
                    <div className="space-y-2">
                      {(settingsForm.homepageLayout.pinnedHeroPosterIds || []).length === 0 ? (
                        <div className="p-3 text-xs text-[#78756E] bg-white rounded border border-[#141413]/10 text-center">
                          No artworks pinned specifically to Hero yet (automatic curated selection is currently greeting visitors). Use the selector below or the &quot;Pin to Hero&quot; button in the Artworks tab.
                        </div>
                      ) : (
                        (settingsForm.homepageLayout.pinnedHeroPosterIds || []).map((id, idx, arr) => {
                          const poster = posters.find((p) => p.id === id);
                          if (!poster) return null;
                          return (
                            <div
                              key={id}
                              className="flex items-center justify-between gap-3 p-2.5 bg-white rounded-md border border-[#141413]/10"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-5 text-center text-xs font-mono font-semibold text-[#1C3D34]">
                                  #{idx + 1}
                                </span>
                                <div className="w-10 h-12 rounded overflow-hidden bg-[#ECE9E2] shrink-0">
                                  <img
                                    src={poster.imageUrl}
                                    alt={poster.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#141413] truncate">
                                    {poster.title}
                                  </p>
                                  <p className="text-[11px] text-[#78756E] truncate">
                                    {poster.category} · {poster.basePricePkr > 0 ? formatPrice(poster.basePricePkr) : 'Curated'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => void handleMovePinnedHero(idx, -1)}
                                  aria-label={`Move ${poster.title} up`}
                                  className="p-1 bg-[#F6F4EF] border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === arr.length - 1}
                                  onClick={() => void handleMovePinnedHero(idx, 1)}
                                  aria-label={`Move ${poster.title} down`}
                                  className="p-1 bg-[#F6F4EF] border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePinHero(id)}
                                  title="Unpin from Hero Wall"
                                  aria-label={`Unpin ${poster.title}`}
                                  className="p-1 text-[#991B1B] bg-red-50 hover:bg-red-100 rounded border border-red-200 cursor-pointer ml-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Add poster to hero wall selector */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#141413]/10">
                      <select
                        value={selectedAddHeroPosterId}
                        onChange={(e) => setSelectedAddHeroPosterId(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded-md"
                      >
                        <option value="">-- Choose artwork to pin to Hero Wall --</option>
                        {posters
                          .filter((p) => !(settingsForm.homepageLayout.pinnedHeroPosterIds || []).includes(p.id))
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title} ({p.category})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!selectedAddHeroPosterId || (settingsForm.homepageLayout.pinnedHeroPosterIds?.length || 0) >= 8}
                        onClick={async () => {
                          if (!selectedAddHeroPosterId) return;
                          await handleTogglePinHero(selectedAddHeroPosterId);
                          setSelectedAddHeroPosterId('');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Hero Wall</span>
                      </button>
                    </div>
                  </div>

                  {/* 2. Featured Artwork Feed Pinning */}
                  <div className="p-4 sm:p-5 rounded-lg bg-[#FAF8F3] border border-[#141413]/12 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Star className="w-4 h-4 text-[#8C5E2A] fill-[#8C5E2A]" />
                          <h4 className="text-sm font-semibold text-[#141413]">
                            Pinned Featured Gallery Artworks ({settingsForm.homepageLayout.pinnedFeaturedPosterIds?.length || 0})
                          </h4>
                        </div>
                        <p className="text-[11px] text-[#78756E] mt-0.5">
                          These artworks will appear first at the top of the Featured Artwork feed before other gallery prints.
                        </p>
                      </div>
                      {(settingsForm.homepageLayout.pinnedFeaturedPosterIds?.length || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = {
                              ...settingsForm,
                              homepageLayout: {
                                ...settingsForm.homepageLayout,
                                pinnedFeaturedPosterIds: [],
                              },
                            };
                            setSettingsForm(next);
                            void persistWebsiteSettings(next, 'Cleared all pinned featured artworks.');
                          }}
                          className="text-xs text-[#991B1B] hover:underline cursor-pointer"
                        >
                          Clear All Feed Pins
                        </button>
                      )}
                    </div>

                    {/* List of currently pinned featured posters */}
                    <div className="space-y-2">
                      {(settingsForm.homepageLayout.pinnedFeaturedPosterIds || []).length === 0 ? (
                        <div className="p-3 text-xs text-[#78756E] bg-white rounded border border-[#141413]/10 text-center">
                          No artworks explicitly pinned to top of feed yet. Use the selector below or the &quot;Pin to Feed&quot; button in the Artworks tab.
                        </div>
                      ) : (
                        (settingsForm.homepageLayout.pinnedFeaturedPosterIds || []).map((id, idx, arr) => {
                          const poster = posters.find((p) => p.id === id);
                          if (!poster) return null;
                          return (
                            <div
                              key={id}
                              className="flex items-center justify-between gap-3 p-2.5 bg-white rounded-md border border-[#141413]/10"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-5 text-center text-xs font-mono font-semibold text-[#8C5E2A]">
                                  #{idx + 1}
                                </span>
                                <div className="w-10 h-12 rounded overflow-hidden bg-[#ECE9E2] shrink-0">
                                  <img
                                    src={poster.imageUrl}
                                    alt={poster.title}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#141413] truncate">
                                    {poster.title}
                                  </p>
                                  <p className="text-[11px] text-[#78756E] truncate">
                                    {poster.category} · {poster.basePricePkr > 0 ? formatPrice(poster.basePricePkr) : 'Curated'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => void handleMovePinnedFeatured(idx, -1)}
                                  aria-label={`Move ${poster.title} up`}
                                  className="p-1 bg-[#F6F4EF] border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === arr.length - 1}
                                  onClick={() => void handleMovePinnedFeatured(idx, 1)}
                                  aria-label={`Move ${poster.title} down`}
                                  className="p-1 bg-[#F6F4EF] border border-[#141413]/15 rounded hover:bg-[#EAE6DC] disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePinFeatured(id)}
                                  title="Unpin from top of feed"
                                  aria-label={`Unpin ${poster.title}`}
                                  className="p-1 text-[#991B1B] bg-red-50 hover:bg-red-100 rounded border border-red-200 cursor-pointer ml-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Add poster to featured feed selector */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#141413]/10">
                      <select
                        value={selectedAddFeaturedPosterId}
                        onChange={(e) => setSelectedAddFeaturedPosterId(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded-md"
                      >
                        <option value="">-- Choose artwork to pin to top of feed --</option>
                        {posters
                          .filter((p) => !(settingsForm.homepageLayout.pinnedFeaturedPosterIds || []).includes(p.id))
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title} ({p.category})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!selectedAddFeaturedPosterId || (settingsForm.homepageLayout.pinnedFeaturedPosterIds?.length || 0) >= 16}
                        onClick={async () => {
                          if (!selectedAddFeaturedPosterId) return;
                          await handleTogglePinFeatured(selectedAddFeaturedPosterId);
                          setSelectedAddFeaturedPosterId('');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#8C5E2A] text-white rounded-md hover:bg-[#724C20] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Pin to Feed</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. COLORS & GALLERY PALETTE PRESETS */}
            {settingsSubTab === 'appearance' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <h3 className="font-editorial text-lg font-medium text-[#141413]">
                    Curated Gallery Palette Presets
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      {
                        name: 'Vellum Forest & Ivory (Default)',
                        primary: '#173D32',
                        secondary: '#A58A61',
                        background: '#F4F0E8',
                      },
                      {
                        name: 'Obsidian & Warm Brass',
                        primary: '#1F1F1D',
                        secondary: '#9C7B4C',
                        background: '#F2EFE9',
                      },
                      {
                        name: 'Deep Navy & Parchment',
                        primary: '#1B2E44',
                        secondary: '#9B7A4B',
                        background: '#F4F1EA',
                      },
                      {
                        name: 'Terracotta & Limestone',
                        primary: '#6D382B',
                        secondary: '#8C6D46',
                        background: '#F5EFE6',
                      },
                    ].map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          setSettingsForm({
                            ...settingsForm,
                            primaryColor: preset.primary,
                            secondaryColor: preset.secondary,
                            backgroundColor: preset.background,
                          })
                        }
                        className="p-3 rounded-md border border-[#141413]/15 bg-[#F6F4EF] hover:border-[#1C3D34] text-left cursor-pointer space-y-2 transition-colors"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-5 h-5 rounded-xs border border-black/10"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span
                            className="w-5 h-5 rounded-xs border border-black/10"
                            style={{ backgroundColor: preset.secondary }}
                          />
                          <span
                            className="w-5 h-5 rounded-xs border border-black/10"
                            style={{ backgroundColor: preset.background }}
                          />
                        </div>
                        <p className="text-xs font-medium text-[#141413]">{preset.name}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#141413]/10 space-y-4">
                  <h3 className="font-editorial text-lg font-medium text-[#141413]">
                    Custom Brand Colors
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Primary Accent (Buttons &amp; Highlights)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={settingsForm.primaryColor || '#173D32'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, primaryColor: e.target.value })
                          }
                          className="w-10 h-10 p-1 rounded border border-[#141413]/15 cursor-pointer bg-white"
                        />
                        <input
                          type="text"
                          value={settingsForm.primaryColor || '#173D32'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, primaryColor: e.target.value })
                          }
                          className="flex-1 px-3 py-2 text-sm font-mono border border-[#141413]/15 rounded-md"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Secondary Accent (Eyebrows &amp; Gold)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={settingsForm.secondaryColor || '#A58A61'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, secondaryColor: e.target.value })
                          }
                          className="w-10 h-10 p-1 rounded border border-[#141413]/15 cursor-pointer bg-white"
                        />
                        <input
                          type="text"
                          value={settingsForm.secondaryColor || '#A58A61'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, secondaryColor: e.target.value })
                          }
                          className="flex-1 px-3 py-2 text-sm font-mono border border-[#141413]/15 rounded-md"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Gallery Canvas Background
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={settingsForm.backgroundColor || '#F4F0E8'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, backgroundColor: e.target.value })
                          }
                          className="w-10 h-10 p-1 rounded border border-[#141413]/15 cursor-pointer bg-white"
                        />
                        <input
                          type="text"
                          value={settingsForm.backgroundColor || '#F4F0E8'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, backgroundColor: e.target.value })
                          }
                          className="flex-1 px-3 py-2 text-sm font-mono border border-[#141413]/15 rounded-md"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5. STORE POLICIES & INTERACTIVE FAQ EDITOR */}
            {settingsSubTab === 'policies' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <h3 className="font-editorial text-lg font-medium text-[#141413]">
                    Store Policies (Live in Help Centre &amp; Policy Page)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Shipping &amp; Delivery Policy
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.policies?.shipping || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            policies: { ...settingsForm.policies, shipping: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Returns &amp; Replacement Policy
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.policies?.returns || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            policies: { ...settingsForm.policies, returns: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Cancellation Policy
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.policies?.cancellation || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            policies: { ...settingsForm.policies, cancellation: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Privacy Policy
                      </label>
                      <textarea
                        rows={3}
                        value={settingsForm.policies?.privacy || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            policies: { ...settingsForm.policies, privacy: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Terms &amp; Artwork Copyright Notice
                    </label>
                    <textarea
                      rows={2}
                      value={settingsForm.policies?.terms || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          policies: { ...settingsForm.policies, terms: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                    />
                  </div>
                </div>

                {/* FAQ Manager */}
                <div className="pt-5 border-t border-[#141413]/10 space-y-4">
                  <div>
                    <h3 className="font-editorial text-lg font-medium text-[#141413]">
                      FAQ Manager ({settingsForm.faqs?.length || 0} Questions)
                    </h3>
                    <p className="text-xs text-[#57554F]">
                      Questions added or edited here appear live in Help Centre &amp; FAQ pages.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {[...(settingsForm.faqs || [])]
                      .sort((a, b) => a.order - b.order)
                      .map((faq, idx, arr) => (
                        <div
                          key={faq.id}
                          className="p-4 rounded-md bg-[#F6F4EF] border border-[#141413]/10 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <input
                              type="text"
                              value={faq.category}
                              placeholder="Topic (e.g. Framing)"
                              onChange={(e) =>
                                setSettingsForm({
                                  ...settingsForm,
                                  faqs: settingsForm.faqs.map((item) =>
                                    item.id === faq.id
                                      ? { ...item, category: e.target.value }
                                      : item
                                  ),
                                })
                              }
                              className="px-2.5 py-1 text-xs font-mono bg-white border border-[#141413]/15 rounded w-44"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveFaqItem(idx, -1)}
                                className="p-1.5 bg-white border border-[#141413]/15 rounded disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === arr.length - 1}
                                onClick={() => moveFaqItem(idx, 1)}
                                className="p-1.5 bg-white border border-[#141413]/15 rounded disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setSettingsForm({
                                    ...settingsForm,
                                    faqs: settingsForm.faqs.filter((item) => item.id !== faq.id),
                                  })
                                }
                                aria-label="Remove FAQ"
                                className="p-1.5 text-[#991B1B] bg-white border border-[#FECACA] rounded hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={faq.q}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                faqs: settingsForm.faqs.map((item) =>
                                  item.id === faq.id ? { ...item, q: e.target.value } : item
                                ),
                              })
                            }
                            placeholder="Question"
                            className="w-full px-3 py-1.5 text-sm font-medium bg-white border border-[#141413]/15 rounded"
                          />
                          <textarea
                            rows={2}
                            value={faq.a}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                faqs: settingsForm.faqs.map((item) =>
                                  item.id === faq.id ? { ...item, a: e.target.value } : item
                                ),
                              })
                            }
                            placeholder="Answer"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-[#141413]/15 rounded"
                          />
                        </div>
                      ))}
                  </div>

                  {/* Add New FAQ */}
                  <div className="p-4 rounded-md border border-dashed border-[#1C3D34]/35 bg-[#FAF8F5] space-y-3">
                    <p className="text-xs font-semibold text-[#1C3D34]">Add New FAQ</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={newFaqCategory}
                        onChange={(e) => setNewFaqCategory(e.target.value)}
                        placeholder="Category (e.g. Framing)"
                        className="px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded"
                      />
                      <input
                        type="text"
                        value={newFaqQ}
                        onChange={(e) => setNewFaqQ(e.target.value)}
                        placeholder="New question..."
                        className="md:col-span-2 px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={newFaqA}
                      onChange={(e) => setNewFaqA(e.target.value)}
                      placeholder="Write the answer..."
                      className="w-full px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newFaqQ.trim() || !newFaqA.trim()) return;
                        const nextOrder = (settingsForm.faqs?.length || 0) + 1;
                        setSettingsForm({
                          ...settingsForm,
                          faqs: [
                            ...(settingsForm.faqs || []),
                            {
                              id: `faq-${Date.now()}`,
                              category: newFaqCategory.trim() || 'General',
                              q: newFaqQ.trim(),
                              a: newFaqA.trim(),
                              order: nextOrder,
                            },
                          ],
                        });
                        setNewFaqQ('');
                        setNewFaqA('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded hover:bg-[#142D26] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Question to List</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 6. STORE OPERATIONS & LEAD TIME */}
            {settingsSubTab === 'operations' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Estimated Readiness / Lead Time Text (Shown on Studio Anchor)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.dispatchLeadTime || ''}
                    placeholder="Dispatched in 24–48 hours"
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        dispatchLeadTime: e.target.value,
                      })
                    }
                    className="w-full max-w-md px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                  />
                </div>

                <div className="p-5 rounded-lg bg-[#FFF8EB]/70 border border-[#8C5E2A]/25 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-editorial text-lg font-medium text-[#141413]">
                        Temporarily Pause Storefront Orders (Holiday / Break Mode)
                      </h3>
                      <p className="text-xs text-[#57554F]">
                        Visitors can still browse all artworks and categories, while checkout displays your custom studio notice and pauses new order submissions.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#8C5E2A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(settingsForm.ordersPaused)}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            ordersPaused: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-[#8C5E2A]"
                      />
                      <span>
                        {settingsForm.ordersPaused ? 'Orders Paused' : 'Accepting Orders'}
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Pause Notice Message (Shown in Top Ribbon &amp; Checkout)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.ordersPausedMessage || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          ordersPausedMessage: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#141413]/15 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#141413]/10 flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="py-2.5 px-6 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
              >
                {savingSettings ? 'Publishing Live...' : 'Save & Apply Live'}
              </button>
            </div>
          </form>
        ) : tab === 'notifications' ? (
          <NotificationCentreTab
            notifications={notifications}
            actionSummary={actionSummary}
            whatsappStatus={whatsappStatus}
            whatsappNumber={settingsForm.whatsappNumber}
            streamConnected={streamConnected}
            onOpenNotification={handleOpenNotification}
            onUpdateNotification={handleUpdateNotification}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onClearNotifications={handleClearNotifications}
            onTestWhatsApp={handleTestWhatsApp}
          />
        ) : null}
      </div>

      <AdminLoginAlertsModal
        open={loginPopupOpen}
        notifications={notifications}
        actionSummary={actionSummary}
        onClose={() => setLoginPopupOpen(false)}
        onDismissAlerts={handleDismissAlertsModal}
        onOpenNotification={handleOpenNotification}
        onOpenCentre={() => {
          setLoginPopupOpen(false);
          setTab('notifications');
        }}
        onMarkAllRead={handleMarkAllNotificationsRead}
      />

      {liveAlertToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] bg-[#141413] text-white border border-white/15 rounded-lg p-4 shadow-2xl space-y-2.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-[#C5A47E] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C5A47E]">
                  Live Admin Alert
                </p>
                <p className="text-xs font-semibold text-white truncate">
                  {liveAlertToast.title}
                </p>
                <p className="text-[11px] text-white/75 line-clamp-2 mt-0.5">
                  {liveAlertToast.summary}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissLiveToast}
              aria-label="Dismiss live alert"
              className="p-1 text-white/60 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleOpenNotification(liveAlertToast)}
              className="px-3 py-1.5 text-[11px] font-medium bg-[#1C3D34] text-white rounded hover:bg-[#234C41] whitespace-nowrap cursor-pointer"
            >
              Open &amp; Act
            </button>
          </div>
        </div>
      )}
      {showBulkUpload && (
        <BulkUploadPostersModal
          token={token}
          categories={categories}
          onClose={() => setShowBulkUpload(false)}
          onComplete={async (count) => {
            await onCatalogChange();
            setStatusMessage(`Published ${count} new poster${count === 1 ? '' : 's'} to your store.`);
          }}
        />
      )}
    </section>
  );
}
