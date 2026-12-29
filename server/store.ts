import fs from 'fs/promises';
import path from 'path';
import {
  AdminNotification,
  BundleConfig,
  CustomArtworkRequest,
  CustomerReview,
  DAY_OF_WEEK_LABELS,
  DayOfWeekKey,
  DEFAULT_CHARGES_CONFIG,
  DEFAULT_DISCOUNT_SETTINGS,
  DEFAULT_EXPRESS_DELIVERY_CONFIG,
  DEFAULT_GIFT_EXPERIENCE_CONFIG,
  DEFAULT_WEBSITE_SETTINGS,
  DiscountCode,
  DiscountRequest,
  DiscountSettings,
  ExpressDaySchedule,
  ExpressDeliveryConfig,
  GiftExperienceConfig,
  HomepagePromoConfig,
  Order,
  OrderStatus,
  Poster,
  POSTER_CATEGORIES,
  PosterSet,
  ShippingChargeConfig,
  WebsiteSettings,
} from '../src/types';

export interface AdminCredentialRecord {
  email?: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

export interface CustomerUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordSalt: string;
  passwordHash: string;
  wishlistIds: string[];
  createdAt: string;
}

export interface StoreData {
  posters: Poster[];
  sets: PosterSet[];
  categories: string[];
  orders: Order[];
  discountRequests: DiscountRequest[];
  customRequests: CustomArtworkRequest[];
  discountCodes: DiscountCode[];
  bundleConfig: BundleConfig;
  chargesConfig: ShippingChargeConfig;
  expressDeliveryConfig: ExpressDeliveryConfig;
  giftExperienceConfig: GiftExperienceConfig;
  discountSettings: DiscountSettings;
  homepagePromo: HomepagePromoConfig;
  reviews: CustomerReview[];
  users: CustomerUserRecord[];
  notifications: AdminNotification[];
  settings: WebsiteSettings;
  adminCredential: AdminCredentialRecord | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const SEED_POSTERS: Poster[] = [
  {
    id: 'pst-bauhaus-forms',
    title: 'Bauhaus Modernist Forms',
    artist: 'Lukas Weber',
    category: 'Modernist',
    basePricePkr: 299,
    originalPricePkr: 400,
    sizes: ["A4"],
    orientation: 'Portrait',
    frameAvailable: true,
    stock: 24,
    edition: 'Edition of 250',
    paperSpec: '310gsm Hahnemühle Photo Rag',
    description:
      'Crisp geometric abstraction balancing cobalt discs and architectural arches on warm uncoated cotton rag.',
    imageUrl: '/src/assets/images/poster_bauhaus_geometry_1796053356133.jpg',
    featured: true,
    viewsCount: 0,
    salesCount: 0,
    createdAt: '2026-11-10T10:00:00.000Z',
  },
  {
    id: 'pst-eucalyptus-olive',
    title: 'Eucalyptus & Olive Study',
    artist: 'Clara Lindqvist',
    category: 'Botanical',
    basePricePkr: 299,
    originalPricePkr: 400,
    sizes: ["A4"],
    orientation: 'Portrait',
    frameAvailable: true,
    stock: 32,
    edition: 'Open Studio Edition',
    paperSpec: '310gsm Hahnemühle Photo Rag',
    description:
      'Delicate charcoal ink botanical study with generous negative space and subtle mineral-green washes.',
    imageUrl: '/src/assets/images/poster_botanical_monolith_1796053355383.jpg',
    featured: true,
    viewsCount: 0,
    salesCount: 0,
    createdAt: '2026-11-12T10:00:00.000Z',
  },
  {
    id: 'pst-bergmodernismus',
    title: 'Bergmodernismus Zürich',
    artist: 'Atelier Kamm',
    category: 'Exhibition',
    basePricePkr: 299,
    originalPricePkr: 400,
    sizes: ["A4"],
    orientation: 'Portrait',
    frameAvailable: true,
    stock: 16,
    edition: 'Numbered Run of 150',
    paperSpec: '300gsm Somerset Velvet',
    description:
      'Swiss graphic exhibition print mapping alpine ridges through rhythmic slate and ultramarine contour lines.',
    imageUrl: '/src/assets/images/poster_alpine_topography_1796053355169.jpg',
    featured: true,
    viewsCount: 0,
    salesCount: 0,
    createdAt: '2026-11-14T10:00:00.000Z',
  },
  {
    id: 'pst-concrete-arches',
    title: 'Monolith Concrete Arches',
    artist: 'Tomasz Kowalski',
    category: 'Architecture',
    basePricePkr: 299,
    originalPricePkr: 400,
    sizes: ["A4"],
    orientation: 'Portrait',
    frameAvailable: true,
    stock: 19,
    edition: 'Edition of 200',
    paperSpec: '315gsm Baryta Photographique',
    description:
      'High-contrast architectural study capturing brutalist concrete vaults cut by sharp midday sunlight.',
    imageUrl: '/src/assets/images/poster_brutalist_arch_1796053355497.jpg',
    featured: false,
    viewsCount: 0,
    salesCount: 0,
    createdAt: '2026-11-16T10:00:00.000Z',
  },
  {
    id: 'pst-solar-horizon',
    title: 'Vermilion Sun & Indigo Sea',
    artist: 'Kenji Takahashi',
    category: 'Modernist',
    basePricePkr: 299,
    originalPricePkr: 400,
    sizes: ["A4"],
    orientation: 'Portrait',
    frameAvailable: true,
    stock: 28,
    edition: 'Edition of 300',
    paperSpec: '290gsm Awagami Bamboo Washi',
    description:
      'Mid-century woodblock-inspired print pairing a saturated vermilion disc with interlocking indigo waves.',
    imageUrl: '/src/assets/images/poster_solar_eclipse_1796053355007.jpg',
    featured: true,
    viewsCount: 0,
    salesCount: 0,
    createdAt: '2026-11-18T10:00:00.000Z',
  },
];

const SEED_SETS: PosterSet[] = [
  {
    id: 'set-modernist-trio',
    title: 'Modernist Gallery Trio (3 Posters)',
    description:
      'A balanced three-print wall arrangement pairing Bauhaus geometry, Swiss alpine contours, and mid-century horizon tones.',
    posterIds: [
      'pst-bauhaus-forms',
      'pst-bergmodernismus',
      'pst-solar-horizon',
    ],
    setPricePkr: 749,
    originalPricePkr: 1200,
    sizes: ["A4"],
    stock: 12,
    featured: true,
    createdAt: '2026-11-21T10:00:00.000Z',
  },
  {
    id: 'set-arch-botanical-pair',
    title: 'Architecture & Botanical Pair (2 Posters)',
    description:
      'Contrasting warm botanical ink lines with brutalist concrete shadow geometry for calm living spaces.',
    posterIds: ['pst-eucalyptus-olive', 'pst-concrete-arches'],
    setPricePkr: 529,
    originalPricePkr: 800,
    sizes: ["A4"],
    stock: 15,
    featured: true,
    createdAt: '2026-11-22T10:00:00.000Z',
  },
];

const DEFAULT_BUNDLE_CONFIG: BundleConfig = {
  enabled: false,
  minPosters: 2,
  discountPercent: 10,
  label: '10% Studio Wall Set Savings (2+ Posters)',
};

const DEFAULT_HOMEPAGE_PROMO: HomepagePromoConfig = {
  enabled: true,
  eyebrow: 'Studio Spotlight',
  heading: 'New Studio Editions.',
  subtitle: 'Recently added prints curated by Vellum & Frame.',
  posterIds: [],
};

const SEED_ORDERS: Order[] = [
  {
    id: 'ord-demo-2026',
    orderNumber: 'MP-2026-DEMO',
    customerName: 'Amina Tariq',
    customerEmail: 'collector@vellumframe.art',
    customerPhone: '+92 329 4428773',
    deliveryMethod: 'delivery',
    shippingAddress: {
      line1: 'House 14, Street 6, DHA Phase 5',
      city: 'Lahore',
      postalCode: '54792',
      country: 'Pakistan',
    },
    items: [
      {
        itemType: 'poster',
        posterId: 'pst-bauhaus-forms',
        title: 'Bauhaus Modernist Forms',
        artist: 'Lukas Weber',
        imageUrl: '/src/assets/images/poster_bauhaus_geometry_1796053356133.jpg',
        size: 'A4',
        frame: 'unframed',
        quantity: 2,
        unitPricePkr: 299,
        lineTotalPkr: 598,
      },
    ],
    subtotalPkr: 598,
    shippingPkr: 200,
    totalPkr: 798,
    paymentMethod: 'Card •••• 4242',
    paymentGatewayId: 'pgw_demo_94a8f10c',
    paymentStatus: 'paid',
    status: 'shipped',
    carrier: 'TCS Express Art',
    trackingCode: 'TCS-8849-2019-MP',
    timeline: [
      {
        status: 'confirmed',
        label: 'Confirmed',
        timestamp: '2026-11-26T14:20:00.000Z',
        note: 'Order verified and print sheet queued.',
      },
      {
        status: 'processing',
        label: 'Processing',
        timestamp: '2026-11-27T09:15:00.000Z',
        note: 'Printed on 310gsm Hahnemühle Photo Rag and inspected.',
      },
      {
        status: 'shipped',
        label: 'Shipped',
        timestamp: '2026-11-29T16:05:00.000Z',
        note: 'Dispatched with TCS Express Art (Tracking: TCS-8849-2019-MP).',
      },
    ],
    createdAt: '2026-11-26T14:20:00.000Z',
    updatedAt: '2026-11-29T16:05:00.000Z',
  },
];

let writeQueue: Promise<void> = Promise.resolve();

function normalizeLegacyOrderStatus(status: string): OrderStatus {
  if (status === 'printing' || status === 'inspection') return 'processing';
  if (
    status === 'pending' ||
    status === 'confirmed' ||
    status === 'processing' ||
    status === 'shipped' ||
    status === 'delivered' ||
    status === 'cancelled'
  ) {
    return status;
  }
  return 'pending';
}

async function ensureStoreFile(): Promise<StoreData> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const rawPosters = Array.isArray(parsed.posters) ? parsed.posters : [];

    const cleanedPosters = rawPosters
      .filter((p) => p.id !== 'pst-klangfarben-04')
      .map((p) => ({
        ...p,
        premiumPricePkr:
          typeof p.premiumPricePkr === 'number' && p.premiumPricePkr > 0
            ? p.premiumPricePkr
            : p.basePricePkr + 150,
        orientation: p.orientation || 'Portrait',
        frameAvailable: p.frameAvailable ?? true,
      }));

    const hasChargesConfig = Boolean(parsed.chargesConfig);
    const hasExpressConfig = Boolean(parsed.expressDeliveryConfig);
    const hasGiftConfig = Boolean(parsed.giftExperienceConfig);
    const hasDiscountSettings = Boolean(parsed.discountSettings);

    const needsMigration =
      cleanedPosters.length === 0 ||
      !Array.isArray(parsed.sets) ||
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.customRequests) ||
      !Array.isArray(parsed.discountCodes) ||
      !Array.isArray(parsed.reviews) ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.notifications) ||
      !parsed.bundleConfig ||
      !hasChargesConfig ||
      !hasExpressConfig ||
      !hasGiftConfig ||
      !hasDiscountSettings ||
      cleanedPosters.length !== rawPosters.length;

    const normalizedOrders = (Array.isArray(parsed.orders) ? parsed.orders : SEED_ORDERS).map(
      (o) => ({
        ...o,
        status: normalizeLegacyOrderStatus(o.status),
        timeline: (o.timeline || []).map((t) => ({
          ...t,
          status: normalizeLegacyOrderStatus(t.status),
        })),
      })
    );

    const existingCats = Array.isArray(parsed.categories)
      ? Array.from(new Set([...POSTER_CATEGORIES, ...parsed.categories]))
      : [...POSTER_CATEGORIES];

    const normalizedChargesConfig: ShippingChargeConfig = parsed.chargesConfig
      ? {
          insuredDeliveryEnabled: Boolean(
            parsed.chargesConfig.insuredDeliveryEnabled ?? true
          ),
          insuredDeliveryLabel:
            typeof parsed.chargesConfig.insuredDeliveryLabel === 'string' &&
            parsed.chargesConfig.insuredDeliveryLabel.trim()
              ? parsed.chargesConfig.insuredDeliveryLabel.trim().slice(0, 60)
              : DEFAULT_CHARGES_CONFIG.insuredDeliveryLabel,
          insuredDeliveryPricePkr: Number.isFinite(
            Number(parsed.chargesConfig.insuredDeliveryPricePkr)
          )
            ? Math.max(0, Math.round(Number(parsed.chargesConfig.insuredDeliveryPricePkr)))
            : DEFAULT_CHARGES_CONFIG.insuredDeliveryPricePkr,
          freeDeliveryThresholdEnabled: Boolean(
            parsed.chargesConfig.freeDeliveryThresholdEnabled ?? true
          ),
          freeDeliveryThresholdPkr: Number.isFinite(
            Number(parsed.chargesConfig.freeDeliveryThresholdPkr)
          )
            ? Math.max(0, Math.round(Number(parsed.chargesConfig.freeDeliveryThresholdPkr)))
            : DEFAULT_CHARGES_CONFIG.freeDeliveryThresholdPkr,
          extraCharges: Array.isArray(parsed.chargesConfig.extraCharges)
            ? parsed.chargesConfig.extraCharges
                .filter(
                  (c) =>
                    c &&
                    typeof c.id === 'string' &&
                    typeof c.label === 'string' &&
                    Number.isFinite(Number(c.amountPkr))
                )
                .map((c) => ({
                  id: c.id,
                  label: c.label.trim().slice(0, 60),
                  amountPkr: Math.max(0, Math.round(Number(c.amountPkr))),
                  enabled: Boolean(c.enabled),
                  appliesTo: c.appliesTo === 'delivery' ? ('delivery' as const) : ('all' as const),
                }))
            : [],
        }
      : { ...DEFAULT_CHARGES_CONFIG, extraCharges: [] };

    const validTime = (val: unknown, fallback: string) =>
      typeof val === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(val.trim())
        ? val.trim()
        : fallback;

    const rawExpress = parsed.expressDeliveryConfig;
    const normalizedSchedule = {} as Record<DayOfWeekKey, ExpressDaySchedule>;
    for (const d of DAY_OF_WEEK_LABELS) {
      const defaultDay = DEFAULT_EXPRESS_DELIVERY_CONFIG.schedule[d.key];
      const rawDay = rawExpress?.schedule?.[d.key];
      normalizedSchedule[d.key] = {
        enabled:
          typeof rawDay?.enabled === 'boolean' ? rawDay.enabled : defaultDay.enabled,
        startTime: validTime(rawDay?.startTime, defaultDay.startTime),
        endTime: validTime(rawDay?.endTime, defaultDay.endTime),
      };
    }

    const normalizedExpressConfig: ExpressDeliveryConfig = rawExpress
      ? {
          enabled:
            typeof rawExpress.enabled === 'boolean'
              ? rawExpress.enabled
              : DEFAULT_EXPRESS_DELIVERY_CONFIG.enabled,
          temporarilyDisabled: Boolean(rawExpress.temporarilyDisabled),
          temporaryMessage:
            typeof rawExpress.temporaryMessage === 'string' &&
            rawExpress.temporaryMessage.trim()
              ? rawExpress.temporaryMessage.trim().slice(0, 140)
              : DEFAULT_EXPRESS_DELIVERY_CONFIG.temporaryMessage,
          feePkr: Number.isFinite(Number(rawExpress.feePkr))
            ? Math.max(0, Math.min(50000, Math.round(Number(rawExpress.feePkr))))
            : DEFAULT_EXPRESS_DELIVERY_CONFIG.feePkr,
          defaultStartTime: validTime(
            rawExpress.defaultStartTime,
            DEFAULT_EXPRESS_DELIVERY_CONFIG.defaultStartTime
          ),
          defaultEndTime: validTime(
            rawExpress.defaultEndTime,
            DEFAULT_EXPRESS_DELIVERY_CONFIG.defaultEndTime
          ),
          dispatchWindowLabel:
            typeof rawExpress.dispatchWindowLabel === 'string' &&
            rawExpress.dispatchWindowLabel.trim()
              ? rawExpress.dispatchWindowLabel.trim().slice(0, 140)
              : DEFAULT_EXPRESS_DELIVERY_CONFIG.dispatchWindowLabel,
          schedule: normalizedSchedule,
        }
      : {
          ...DEFAULT_EXPRESS_DELIVERY_CONFIG,
          schedule: { ...DEFAULT_EXPRESS_DELIVERY_CONFIG.schedule },
        };

    const rawGift = parsed.giftExperienceConfig;
    const normalizedGiftConfig: GiftExperienceConfig = rawGift
      ? {
          enabled:
            typeof rawGift.enabled === 'boolean'
              ? rawGift.enabled
              : DEFAULT_GIFT_EXPERIENCE_CONFIG.enabled,
          pricePkr: Number.isFinite(Number(rawGift.pricePkr))
            ? Math.max(0, Math.min(50000, Math.round(Number(rawGift.pricePkr))))
            : DEFAULT_GIFT_EXPERIENCE_CONFIG.pricePkr,
          isFree: Boolean(rawGift.isFree),
          wrappingEnabled:
            typeof rawGift.wrappingEnabled === 'boolean'
              ? rawGift.wrappingEnabled
              : DEFAULT_GIFT_EXPERIENCE_CONFIG.wrappingEnabled,
          personalMessageEnabled:
            typeof rawGift.personalMessageEnabled === 'boolean'
              ? rawGift.personalMessageEnabled
              : DEFAULT_GIFT_EXPERIENCE_CONFIG.personalMessageEnabled,
          promoActive:
            typeof rawGift.promoActive === 'boolean'
              ? rawGift.promoActive
              : DEFAULT_GIFT_EXPERIENCE_CONFIG.promoActive,
          promoLabel:
            typeof rawGift.promoLabel === 'string' && rawGift.promoLabel.trim()
              ? rawGift.promoLabel.trim().slice(0, 100)
              : DEFAULT_GIFT_EXPERIENCE_CONFIG.promoLabel,
          promoEndDate:
            typeof rawGift.promoEndDate === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(rawGift.promoEndDate.trim())
              ? rawGift.promoEndDate.trim()
              : '',
          promoPricePkr: Number.isFinite(Number(rawGift.promoPricePkr))
            ? Math.max(0, Math.min(50000, Math.round(Number(rawGift.promoPricePkr))))
            : DEFAULT_GIFT_EXPERIENCE_CONFIG.promoPricePkr,
        }
      : { ...DEFAULT_GIFT_EXPERIENCE_CONFIG };

    const normalizedDiscountSettings: DiscountSettings = hasDiscountSettings
      ? {
          showCompareAtDiscounts: Boolean(parsed.discountSettings?.showCompareAtDiscounts),
          allowPromoCodesAtCheckout: Boolean(parsed.discountSettings?.allowPromoCodesAtCheckout),
          allowDiscountRequests: Boolean(parsed.discountSettings?.allowDiscountRequests),
        }
      : { ...DEFAULT_DISCOUNT_SETTINGS };

    const normalizedBundleConfig: BundleConfig = parsed.bundleConfig
      ? hasDiscountSettings
        ? parsed.bundleConfig
        : { ...parsed.bundleConfig, enabled: false }
      : { ...DEFAULT_BUNDLE_CONFIG };

    const rawSettings = (parsed.settings || {}) as Partial<WebsiteSettings>;
    const legacyNavIds = Array.isArray(rawSettings.navigationItems)
      ? rawSettings.navigationItems.map((n) => n.target)
      : [];
    const usesLegacyDefaultNav =
      legacyNavIds.length === 5 &&
      legacyNavIds.includes('home') &&
      legacyNavIds.includes('account') &&
      !legacyNavIds.includes('collections');

    const rawLayout = (rawSettings.homepageLayout || {}) as Partial<
      WebsiteSettings['homepageLayout']
    >;
    const mergedSectionVisibility = {
      ...DEFAULT_WEBSITE_SETTINGS.homepageLayout.sectionVisibility,
      ...(rawLayout.sectionVisibility || {}),
    };
    const defaultSectionKeys = DEFAULT_WEBSITE_SETTINGS.homepageLayout.sectionsOrder;
    const rawOrder = Array.isArray(rawLayout.sectionsOrder)
      ? rawLayout.sectionsOrder.filter((k) => defaultSectionKeys.includes(k) && k !== 'story')
      : [];
    const mergedSectionsOrder = Array.from(
      new Set([...rawOrder, ...defaultSectionKeys])
    ).filter((k) => k !== 'story');

    const normalizedSettings: WebsiteSettings = {
      ...DEFAULT_WEBSITE_SETTINGS,
      ...rawSettings,
      studioHours:
        rawSettings.studioHours || DEFAULT_WEBSITE_SETTINGS.studioHours,
      dispatchLeadTime:
        rawSettings.dispatchLeadTime || DEFAULT_WEBSITE_SETTINGS.dispatchLeadTime,
      showHeaderTagline:
        typeof rawSettings.showHeaderTagline === 'boolean'
          ? rawSettings.showHeaderTagline
          : DEFAULT_WEBSITE_SETTINGS.showHeaderTagline,
      showHeaderSearch:
        typeof rawSettings.showHeaderSearch === 'boolean'
          ? rawSettings.showHeaderSearch
          : DEFAULT_WEBSITE_SETTINGS.showHeaderSearch,
      ordersPaused: Boolean(rawSettings.ordersPaused),
      ordersPausedMessage:
        rawSettings.ordersPausedMessage ||
        DEFAULT_WEBSITE_SETTINGS.ordersPausedMessage,
      socialLinks: {
        ...DEFAULT_WEBSITE_SETTINGS.socialLinks,
        ...(rawSettings.socialLinks || {}),
      },
      homepageLayout: {
        ...DEFAULT_WEBSITE_SETTINGS.homepageLayout,
        ...rawLayout,
        heroHeading:
          !rawLayout.heroHeading || rawLayout.heroHeading === 'Walls With A Story.'
            ? DEFAULT_WEBSITE_SETTINGS.homepageLayout.heroHeading
            : rawLayout.heroHeading,
        heroDescription:
          !rawLayout.heroDescription ||
          rawLayout.heroDescription.startsWith('Original art prints and framed studio editions crafted')
            ? DEFAULT_WEBSITE_SETTINGS.homepageLayout.heroDescription
            : rawLayout.heroDescription,
        heroButtonText:
          !rawLayout.heroButtonText || rawLayout.heroButtonText === 'Explore Collection'
            ? DEFAULT_WEBSITE_SETTINGS.homepageLayout.heroButtonText
            : rawLayout.heroButtonText,
        heroButtonUrl:
          !rawLayout.heroButtonUrl ||
          (rawLayout.heroButtonUrl === 'shop' &&
            (!rawLayout.heroHeading || rawLayout.heroHeading === 'Walls With A Story.'))
            ? DEFAULT_WEBSITE_SETTINGS.homepageLayout.heroButtonUrl
            : rawLayout.heroButtonUrl,
        sectionsOrder: mergedSectionsOrder,
        sectionVisibility: {
          ...mergedSectionVisibility,
          story: false,
        },
        pinnedHeroPosterIds: Array.isArray(rawLayout.pinnedHeroPosterIds)
          ? rawLayout.pinnedHeroPosterIds.filter((id): id is string => typeof id === 'string')
          : [],
        pinnedFeaturedPosterIds: Array.isArray(rawLayout.pinnedFeaturedPosterIds)
          ? rawLayout.pinnedFeaturedPosterIds.filter((id): id is string => typeof id === 'string')
          : [],
        announcementBannerText:
          typeof rawLayout.announcementBannerText === 'string'
            ? rawLayout.announcementBannerText
            : DEFAULT_WEBSITE_SETTINGS.homepageLayout.announcementBannerText,
        announcementBannerActive:
          typeof rawLayout.announcementBannerActive === 'boolean'
            ? rawLayout.announcementBannerActive
            : DEFAULT_WEBSITE_SETTINGS.homepageLayout.announcementBannerActive,
        announcementBannerTarget:
          rawLayout.announcementBannerTarget ||
          DEFAULT_WEBSITE_SETTINGS.homepageLayout.announcementBannerTarget,
        announcementBannerBgColor:
          typeof rawLayout.announcementBannerBgColor === 'string' &&
          /^#[0-9A-Fa-f]{6}$/.test(rawLayout.announcementBannerBgColor.trim())
            ? rawLayout.announcementBannerBgColor.trim()
            : DEFAULT_WEBSITE_SETTINGS.homepageLayout.announcementBannerBgColor,
        announcementBannerTextColor:
          typeof rawLayout.announcementBannerTextColor === 'string' &&
          /^#[0-9A-Fa-f]{6}$/.test(rawLayout.announcementBannerTextColor.trim())
            ? rawLayout.announcementBannerTextColor.trim()
            : DEFAULT_WEBSITE_SETTINGS.homepageLayout.announcementBannerTextColor,
        featuredArtworkCount:
          rawLayout.featuredArtworkCount === 4 ||
          rawLayout.featuredArtworkCount === 6 ||
          rawLayout.featuredArtworkCount === 8
            ? rawLayout.featuredArtworkCount
            : DEFAULT_WEBSITE_SETTINGS.homepageLayout.featuredArtworkCount,
        newArrivalsCount:
          rawLayout.newArrivalsCount === 4 || rawLayout.newArrivalsCount === 6
            ? rawLayout.newArrivalsCount
            : DEFAULT_WEBSITE_SETTINGS.homepageLayout.newArrivalsCount,
      },
      navigationItems:
        Array.isArray(rawSettings.navigationItems) &&
        rawSettings.navigationItems.length > 0 &&
        !usesLegacyDefaultNav
          ? rawSettings.navigationItems
          : DEFAULT_WEBSITE_SETTINGS.navigationItems,
      faqs: Array.isArray(rawSettings.faqs)
        ? rawSettings.faqs
        : DEFAULT_WEBSITE_SETTINGS.faqs,
      policies: {
        ...DEFAULT_WEBSITE_SETTINGS.policies,
        ...(rawSettings.policies || {}),
      },
    };

    const data: StoreData = {
      posters: cleanedPosters.length > 0 ? cleanedPosters : SEED_POSTERS,
      sets:
        Array.isArray(parsed.sets) && parsed.sets.length > 0
          ? parsed.sets
          : SEED_SETS,
      categories: existingCats,
      orders: normalizedOrders,
      discountRequests: Array.isArray(parsed.discountRequests)
        ? parsed.discountRequests
        : [],
      customRequests: Array.isArray(parsed.customRequests)
        ? parsed.customRequests
        : [],
      discountCodes: Array.isArray(parsed.discountCodes)
        ? parsed.discountCodes
        : [],
      bundleConfig: normalizedBundleConfig,
      chargesConfig: normalizedChargesConfig,
      expressDeliveryConfig: normalizedExpressConfig,
      giftExperienceConfig: normalizedGiftConfig,
      discountSettings: normalizedDiscountSettings,
      homepagePromo: parsed.homepagePromo || DEFAULT_HOMEPAGE_PROMO,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : [],
      settings: normalizedSettings,
      adminCredential: parsed.adminCredential ?? null,
    };

    if (needsMigration) {
      await writeAtomic(data);
    }

    return data;
  } catch {
    const initial: StoreData = {
      posters: SEED_POSTERS,
      sets: SEED_SETS,
      categories: [...POSTER_CATEGORIES],
      orders: SEED_ORDERS,
      discountRequests: [],
      customRequests: [],
      discountCodes: [],
      bundleConfig: { ...DEFAULT_BUNDLE_CONFIG },
      chargesConfig: { ...DEFAULT_CHARGES_CONFIG, extraCharges: [] },
      expressDeliveryConfig: {
        ...DEFAULT_EXPRESS_DELIVERY_CONFIG,
        schedule: { ...DEFAULT_EXPRESS_DELIVERY_CONFIG.schedule },
      },
      giftExperienceConfig: { ...DEFAULT_GIFT_EXPERIENCE_CONFIG },
      discountSettings: { ...DEFAULT_DISCOUNT_SETTINGS },
      homepagePromo: DEFAULT_HOMEPAGE_PROMO,
      reviews: [],
      users: [],
      notifications: [],
      settings: DEFAULT_WEBSITE_SETTINGS,
      adminCredential: null,
    };
    await writeAtomic(initial);
    return initial;
  }
}

async function writeAtomic(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, STORE_PATH);
}

export async function readStore(): Promise<StoreData> {
  await writeQueue;
  return ensureStoreFile();
}

export async function mutateStore<T>(
  mutator: (data: StoreData) => Promise<T> | T
): Promise<T> {
  let result!: T;
  const task = writeQueue.then(async () => {
    const current = await ensureStoreFile();
    result = await mutator(current);
    await writeAtomic(current);
  });
  writeQueue = task.then(
    () => undefined,
    () => undefined
  );
  await task;
  return result;
}
