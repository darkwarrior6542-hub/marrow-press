import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Plus, Search, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { AccountView } from './components/AccountView';
import { AskDiscountModal } from './components/AskDiscountModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { CustomStudioView } from './components/CustomStudioView';
import { ExploreFeed } from './components/ExploreFeed';
import { FrameMyPhotoModal } from './components/FrameMyPhotoModal';
import { GiftPromoBanner } from './components/GiftPromoBanner';
import { HelpCenterView } from './components/HelpCenterView';
import { HomeLandingView } from './components/HomeLandingView';
import { ActiveSection, Navbar } from './components/Navbar';
import { OrderTracker } from './components/OrderTracker';
import { PoliciesAndFaqView } from './components/PoliciesAndFaqView';
import { PosterCard, posterGridVariants } from './components/PosterCard';
import { PosterSetCard } from './components/PosterSetCard';
import { ProductDetailView } from './components/ProductDetailView';
import { SellerStudio } from './components/SellerStudio';
import { SendGiftModal } from './components/SendGiftModal';
import { SetDetailView } from './components/SetDetailView';
import { Footer } from './components/StudioSections';
import {
  BundleConfig,
  CartItem,
  computeOrderedFeedPosters,
  CustomerUserPublic,
  DEFAULT_CHARGES_CONFIG,
  DEFAULT_DISCOUNT_SETTINGS,
  DEFAULT_EXPRESS_DELIVERY_CONFIG,
  DEFAULT_GIFT_EXPERIENCE_CONFIG,
  DEFAULT_WEBSITE_SETTINGS,
  DiscountSettings,
  ExpressDeliveryConfig,
  FrameOption,
  GiftExperienceConfig,
  HomepagePromoConfig,
  Poster,
  POSTER_CATEGORIES,
  PosterCategory,
  PosterQuality,
  PosterSet,
  PosterSize,
  ShippingChargeConfig,
  STANDARD_FRAME,
  TrackedOrderView,
  WebsiteSettings,
  WHATSAPP_DISPLAY,
} from './types';

type SortOption = 'newest' | 'popularity' | 'price-asc' | 'price-desc';
type PriceRangeOption = 'all' | 'under-300' | '300-400' | '400-plus';

const WISHLIST_STORAGE_KEY = 'marrow_wishlist_ids';
const RECENT_STORAGE_KEY = 'marrow_recent_ids';

function readStoredIds(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [posters, setPosters] = useState<Poster[]>([]);
  const [sets, setSets] = useState<PosterSet[]>([]);
  const [categories, setCategories] = useState<string[]>(POSTER_CATEGORIES);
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
  const [discountSettings, setDiscountSettings] = useState<DiscountSettings>(
    DEFAULT_DISCOUNT_SETTINGS
  );
  const [homepagePromo, setHomepagePromo] = useState<HomepagePromoConfig>({
    enabled: true,
    eyebrow: 'Studio Spotlight',
    heading: 'New Studio Editions.',
    subtitle: 'Recently added prints curated by Vellum & Frame.',
    posterIds: [],
  });
  const [loadingPosters, setLoadingPosters] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [initialAdminTarget, setInitialAdminTarget] = useState<{
    tab: 'orders' | 'custom' | 'discounts' | 'catalog' | 'notifications' | 'dashboard';
    orderNumber?: string;
    targetId?: string;
  } | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawTab = params.get('adminTab');
      if (
        rawTab === 'orders' ||
        rawTab === 'custom' ||
        rawTab === 'discounts' ||
        rawTab === 'catalog' ||
        rawTab === 'notifications' ||
        rawTab === 'dashboard'
      ) {
        return {
          tab: rawTab,
          orderNumber: params.get('order') || undefined,
          targetId: params.get('targetId') || undefined,
        };
      }
    } catch {
      // ignore URL parsing error
    }
    return null;
  });

  const [activeView, setActiveView] = useState<ActiveSection>(() =>
    initialAdminTarget ? 'seller' : 'home'
  );
  const [selectedPoster, setSelectedPoster] = useState<Poster | null>(null);
  const [selectedSet, setSelectedSet] = useState<PosterSet | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<PosterCategory | 'All'>('All');
  const [priceRange, setPriceRange] = useState<PriceRangeOption>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStoredIds(WISHLIST_STORAGE_KEY)
  );
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    readStoredIds(RECENT_STORAGE_KEY)
  );

  const [customerToken, setCustomerToken] = useState<string>('');
  const [customerUser, setCustomerUser] = useState<CustomerUserPublic | null>(null);
  const [customerOrders, setCustomerOrders] = useState<TrackedOrderView[]>([]);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [adminToken, setAdminToken] = useState<string>('');
  const isAdminLoggedIn = Boolean(adminToken);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutGiftMode, setCheckoutGiftMode] = useState(false);
  const [framePhotoModal, setFramePhotoModal] = useState<{
    open: boolean;
    giftMode: boolean;
  }>({ open: false, giftMode: false });
  const [sendGiftModalOpen, setSendGiftModalOpen] = useState(false);
  const [discountModalState, setDiscountModalState] = useState<{
    open: boolean;
    itemsSummary: string[];
    totalBasePkr: number;
  }>({ open: false, itemsSummary: [], totalBasePkr: 0 });

  const [trackPrefill, setTrackPrefill] = useState<{
    orderNumber: string;
    contact: string;
  }>({ orderNumber: '', contact: '' });

  const [bagToast, setBagToast] = useState<string | null>(null);
  const bagToastTimerRef = useRef<number | null>(null);

  const announceAddedToBag = useCallback((label: string) => {
    setBagToast(label);
    if (bagToastTimerRef.current !== null) {
      window.clearTimeout(bagToastTimerRef.current);
    }
    bagToastTimerRef.current = window.setTimeout(() => {
      setBagToast(null);
      bagToastTimerRef.current = null;
    }, 4500);
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      setCatalogError('');
      const res = await fetch('/api/posters');
      if (!res.ok) throw new Error('Failed to load catalog');
      const data = (await res.json()) as {
        posters: Poster[];
        sets?: PosterSet[];
        categories?: string[];
        bundleConfig?: BundleConfig;
        homepagePromo?: HomepagePromoConfig;
        chargesConfig?: ShippingChargeConfig;
        expressDeliveryConfig?: ExpressDeliveryConfig;
        giftExperienceConfig?: GiftExperienceConfig;
        discountSettings?: DiscountSettings;
        settings?: WebsiteSettings;
      };
      setPosters(data.posters);
      setSets(data.sets || []);
      if (data.categories && data.categories.length > 0) {
        setCategories(data.categories);
      }
      if (data.bundleConfig) {
        setBundleConfig(data.bundleConfig);
      }
      if (data.homepagePromo) {
        setHomepagePromo(data.homepagePromo);
      }
      if (data.chargesConfig) {
        setChargesConfig(data.chargesConfig);
      }
      if (data.expressDeliveryConfig) {
        setExpressDeliveryConfig(data.expressDeliveryConfig);
      }
      if (data.giftExperienceConfig) {
        setGiftExperienceConfig(data.giftExperienceConfig);
      }
      if (data.discountSettings) {
        setDiscountSettings(data.discountSettings);
      }
      if (data.settings) {
        setWebsiteSettings(data.settings);
      }
    } catch {
      setCatalogError('Unable to load poster catalog. Please refresh.');
    } finally {
      setLoadingPosters(false);
    }
  }, []);

  const [websiteSettings, setWebsiteSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = (await res.json()) as { settings?: WebsiteSettings };
        if (data.settings) {
          setWebsiteSettings(data.settings);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
    void loadSettings();
  }, [loadCatalog, loadSettings]);

  // Keep Express Delivery availability (PKT schedule) and Gift Experience settings live
  useEffect(() => {
    let active = true;
    const refreshServiceStatus = async () => {
      try {
        const res = await fetch('/api/service-status', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          chargesConfig?: ShippingChargeConfig;
          expressDeliveryConfig?: ExpressDeliveryConfig;
          giftExperienceConfig?: GiftExperienceConfig;
        };
        if (!active) return;
        if (data.chargesConfig) setChargesConfig(data.chargesConfig);
        if (data.expressDeliveryConfig) {
          setExpressDeliveryConfig(data.expressDeliveryConfig);
        }
        if (data.giftExperienceConfig) {
          setGiftExperienceConfig(data.giftExperienceConfig);
        }
      } catch {
        // ignore transient errors
      }
    };
    const timer = window.setInterval(() => {
      void refreshServiceStatus();
    }, 30000);
    const onFocus = () => {
      void refreshServiceStatus();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    const titleSuffix = websiteSettings.tagline?.trim()
      ? ` — ${websiteSettings.tagline.trim()}`
      : '';
    document.title = `${websiteSettings.siteName}${titleSuffix}`;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && websiteSettings.description) {
      metaDesc.setAttribute('content', websiteSettings.description);
    }

    const isHex = (c: string | undefined): c is string =>
      typeof c === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c.trim());

    const primary = isHex(websiteSettings.primaryColor)
      ? websiteSettings.primaryColor.trim()
      : '#173D32';
    const secondary = isHex(websiteSettings.secondaryColor)
      ? websiteSettings.secondaryColor.trim()
      : '#A58A61';
    const bg = isHex(websiteSettings.backgroundColor)
      ? websiteSettings.backgroundColor.trim()
      : '#F4F0E8';

    document.documentElement.style.setProperty('--vf-primary', primary);
    document.documentElement.style.setProperty('--vf-secondary', secondary);
    document.documentElement.style.setProperty('--vf-bg', bg);

    const styleId = 'vf-live-theme-overrides';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    const rules: string[] = [];
    if (primary.toUpperCase() !== '#173D32' && primary.toUpperCase() !== '#1C3D34') {
      rules.push(`
        .bg-\\[\\#173D32\\], .bg-\\[\\#1C3D34\\] { background-color: ${primary} !important; }
        .text-\\[\\#173D32\\], .text-\\[\\#1C3D34\\] { color: ${primary} !important; }
        .border-\\[\\#173D32\\], .border-\\[\\#1C3D34\\] { border-color: ${primary} !important; }
      `);
    }
    if (secondary.toUpperCase() !== '#A58A61' && secondary.toUpperCase() !== '#8C5E2A') {
      rules.push(`
        .text-\\[\\#8C5E2A\\], .text-\\[\\#A58A61\\] { color: ${secondary} !important; }
        .border-\\[\\#8C5E2A\\], .border-\\[\\#A58A61\\] { border-color: ${secondary} !important; }
      `);
    }
    if (bg.toUpperCase() !== '#F4F0E8' && bg.toUpperCase() !== '#FBF9F5') {
      rules.push(`
        body, .bg-\\[\\#F4F0E8\\], .bg-\\[\\#FBF9F5\\], .bg-\\[\\#FAF8F3\\] { background-color: ${bg} !important; }
      `);
    }
    styleEl.textContent = rules.join('\n');
  }, [websiteSettings]);

  const loadCustomerAccount = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/account/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        user: CustomerUserPublic;
        orders: TrackedOrderView[];
      };
      setCustomerUser(data.user);
      setCustomerOrders(data.orders || []);
      if (data.user.wishlistIds.length > 0) {
        setWishlistIds((prev) => {
          const merged = Array.from(new Set([...prev, ...data.user.wishlistIds]));
          try {
            window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
          return merged;
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const handleToggleWishlist = (posterId: string) => {
    setWishlistIds((prev) => {
      const next = prev.includes(posterId)
        ? prev.filter((id) => id !== posterId)
        : [posterId, ...prev];
      try {
        window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (customerToken) {
        void fetch('/api/account/wishlist', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${customerToken}`,
          },
          body: JSON.stringify({ wishlistIds: next }),
        }).catch(() => {});
      }
      return next;
    });
  };

  const openPosterDetail = (poster: Poster) => {
    setSelectedSet(null);
    setSelectedPoster(poster);
    setRecentIds((prev) => {
      const next = [poster.id, ...prev.filter((id) => id !== poster.id)].slice(0, 6);
      try {
        window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (target: ActiveSection) => {
    setSelectedPoster(null);
    setSelectedSet(null);
    if (target === 'collections') {
      setActiveView('home');
      window.setTimeout(() => {
        document
          .getElementById('collections-section')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (target === 'contact') {
      setActiveView('home');
      window.setTimeout(() => {
        document
          .getElementById('contact-section')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    setActiveView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategoryFromCollection = (category: PosterCategory) => {
    setSelectedPoster(null);
    setSelectedSet(null);
    setCategoryFilter(category);
    setActiveView('shop');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addPosterToCart = (
    poster: Poster,
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality = 'standard'
  ) => {
    if (poster.basePricePkr <= 0) return;
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.kind === 'poster' &&
          item.poster.id === poster.id &&
          item.size === size &&
          item.quality === quality &&
          item.frame === frame
      );
      if (idx > -1) {
        const updated = [...prev];
        const existing = updated[idx];
        if (existing.kind === 'poster') {
          updated[idx] = {
            ...existing,
            quantity: Math.min(poster.stock, existing.quantity + quantity),
          };
        }
        return updated;
      }
      return [...prev, { kind: 'poster', poster, size, quality, frame, quantity }];
    });
    announceAddedToBag(`"${poster.title}" (${size}) added to your bag.`);
  };

  const addSetToCart = (
    posterSet: PosterSet,
    includedPosters: Poster[],
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality = 'standard'
  ) => {
    if (posterSet.setPricePkr <= 0) return;
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.kind === 'set' &&
          item.posterSet.id === posterSet.id &&
          item.size === size &&
          item.quality === quality &&
          item.frame === frame
      );
      if (idx > -1) {
        const updated = [...prev];
        const existing = updated[idx];
        if (existing.kind === 'set') {
          updated[idx] = {
            ...existing,
            quantity: Math.min(posterSet.stock, existing.quantity + quantity),
          };
        }
        return updated;
      }
      return [
        ...prev,
        { kind: 'set', posterSet, includedPosters, size, quality, frame, quantity },
      ];
    });
    announceAddedToBag(`"${posterSet.title}" (${size}) added to your bag.`);
  };

  const handleOrderPosterNow = (
    poster: Poster,
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality = 'standard'
  ) => {
    addPosterToCart(poster, size, frame, quantity, quality);
    setCheckoutOpen(true);
  };

  const handleOrderSetNow = (
    posterSet: PosterSet,
    includedPosters: Poster[],
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality = 'standard'
  ) => {
    addSetToCart(posterSet, includedPosters, size, frame, quantity, quality);
    setCheckoutOpen(true);
  };

  const addGenericCartItem = (item: CartItem) => {
    setCart((prev) => [...prev, item]);
    const label =
      item.kind === 'photo_frame'
        ? item.title
        : item.kind === 'poster'
          ? item.poster.title
          : item.kind === 'set'
            ? item.posterSet.title
            : item.title;
    announceAddedToBag(`"${label}" (${item.size}) added to your bag.`);
  };

  const handlePhotoFrameBuyNow = (item: CartItem, asGift: boolean) => {
    setCart((prev) => [...prev, item]);
    setCheckoutGiftMode(asGift);
    setCheckoutOpen(true);
  };

  const handleSendPosterAsGift = (
    poster: Poster,
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality = 'standard'
  ) => {
    addPosterToCart(poster, size, frame, quantity, quality);
    setCheckoutGiftMode(true);
    setCheckoutOpen(true);
  };

  const handleUpdateCartQuantity = (index: number, delta: number) => {
    setCart((prev) => {
      const item = prev[index];
      if (!item) return prev;
      const nextQty = item.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      const maxStock =
        item.kind === 'photo_frame'
          ? 20
          : item.kind === 'poster'
            ? item.poster.stock
            : item.kind === 'set'
              ? item.posterSet.stock
              : Math.max(1, Math.min(...item.posters.map((p) => p.stock)));
      const updated = [...prev];
      updated[index] = {
        ...item,
        quantity: Math.min(maxStock, nextQty),
      };
      return updated;
    });
  };

  const handleRemoveCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleOrderSuccess = (_order: TrackedOrderView, _contact: string) => {
    setCart([]);
    void loadCatalog();
    if (customerToken) {
      void loadCustomerAccount(customerToken);
    }
  };

  const handleOpenTrackedOrder = (orderNumber: string, contact: string) => {
    setTrackPrefill({ orderNumber, contact });
    setSelectedPoster(null);
    setSelectedSet(null);
    setActiveView('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAskDiscountModal = (itemsSummary: string[], totalBasePkr: number) => {
    setDiscountModalState({ open: true, itemsSummary, totalBasePkr });
  };

  const totalBagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const quickAddPosterToCart = (poster: Poster) => {
    const defaultSize: PosterSize = poster.sizes.includes('A4')
      ? 'A4'
      : poster.sizes[0] || 'A4';
    addPosterToCart(poster, defaultSize, STANDARD_FRAME, 1, 'standard');
  };

  const quickBuyPoster = (poster: Poster) => {
    const defaultSize: PosterSize = poster.sizes.includes('A4')
      ? 'A4'
      : poster.sizes[0] || 'A4';
    addPosterToCart(poster, defaultSize, STANDARD_FRAME, 1, 'standard');
    setCheckoutOpen(true);
  };

  const homepageShowcase = useMemo(() => {
    const usedIds = new Set<string>();

    // 1. Hero Gallery Wall (pinned posters take priority, up to 4)
    const pinnedHeroIds = websiteSettings.homepageLayout?.pinnedHeroPosterIds || [];
    const pinnedHeroPosters = pinnedHeroIds
      .map((id) => posters.find((p) => p.id === id))
      .filter((p): p is Poster => Boolean(p));

    const heroArtworks: Poster[] = [...pinnedHeroPosters];
    pinnedHeroPosters.forEach((p) => usedIds.add(p.id));

    if (heroArtworks.length < 4) {
      const featuredPool = posters.filter((p) => p.featured && !usedIds.has(p.id));
      const remainingPool = posters.filter((p) => !usedIds.has(p.id));
      const heroPool = [...featuredPool, ...remainingPool];
      const heroCats = new Set<string>(heroArtworks.map((h) => h.category));

      for (const p of heroPool) {
        if (heroArtworks.length >= 4) break;
        if (!heroCats.has(p.category)) {
          heroArtworks.push(p);
          heroCats.add(p.category);
          usedIds.add(p.id);
        }
      }
      for (const p of heroPool) {
        if (heroArtworks.length >= 4) break;
        if (!usedIds.has(p.id)) {
          heroArtworks.push(p);
          usedIds.add(p.id);
        }
      }
    }

    const featuredLimit =
      websiteSettings.homepageLayout?.featuredArtworkCount === 4 ||
      websiteSettings.homepageLayout?.featuredArtworkCount === 6
        ? websiteSettings.homepageLayout.featuredArtworkCount
        : 8;

    // 2. Featured Artwork (pinned posters take priority at top of feed)
    const pinnedFeaturedIds =
      websiteSettings.homepageLayout?.pinnedFeaturedPosterIds || [];
    const pinnedFeaturedPosters = pinnedFeaturedIds
      .map((id) => posters.find((p) => p.id === id))
      .filter((p): p is Poster => Boolean(p));

    const featuredPosters: Poster[] = [...pinnedFeaturedPosters];
    const featuredSet = new Set<string>(pinnedFeaturedPosters.map((p) => p.id));
    pinnedFeaturedPosters.forEach((p) => usedIds.add(p.id));

    const orderedHeroPool = [
      ...posters.filter((p) => p.featured && !featuredSet.has(p.id)),
      ...posters.filter((p) => !featuredSet.has(p.id)),
    ];

    for (const p of orderedHeroPool) {
      if (featuredPosters.length >= featuredLimit) break;
      if (!usedIds.has(p.id)) {
        featuredPosters.push(p);
        featuredSet.add(p.id);
        usedIds.add(p.id);
      }
    }
    for (const p of orderedHeroPool) {
      if (featuredPosters.length >= featuredLimit) break;
      if (!featuredSet.has(p.id)) {
        featuredPosters.push(p);
        featuredSet.add(p.id);
      }
    }

    // 3. Visual Category Representative Overrides (9 categories)
    const styleCategories: { cat: string; regex: RegExp }[] = [
      {
        cat: 'Anime',
        regex: /anime|demon slayer|luffy|gojo|saitama|zoro|akatsuki|manga/i,
      },
      {
        cat: 'Superheroes',
        regex: /superhero|spider-?man|deadpool|marvel|hero/i,
      },
      {
        cat: 'Movies & Music',
        regex: /movies|music|john wick|death row|cinema/i,
      },
      {
        cat: 'Nature & Sceneries',
        regex: /nature|scenery|joy|mountain|alpine|crescent|moon|pine|landscape|horses/i,
      },
      {
        cat: 'Automotive Art',
        regex: /automotive|car|lamborghini|bmw|mclaren|bugatti|nissan|supra|dodge|pagani/i,
      },
      {
        cat: 'Minimalist & Abstract',
        regex: /modernist|exhibition|bergmodernismus|abstract|minimal|geometry|amber sun|architecture/i,
      },
      {
        cat: 'Islamic Calligraphy',
        regex: /calligraphy|islamic|arabic|bismillah|rabbi|sufi/i,
      },
      {
        cat: 'Portraits & Sketches',
        regex: /portrait|sketch|charcoal|stag|mare|checkmate/i,
      },
      {
        cat: 'Modern Wall Decor',
        regex: /botanical|eucalyptus|olive|stallion|decor|vermilion/i,
      },
    ];
    const categoryOverrides: Record<string, Poster> = {};
    for (const item of styleCategories) {
      const pick =
        posters.find(
          (p) =>
            !featuredSet.has(p.id) &&
            p.category.toLowerCase() === item.cat.toLowerCase()
        ) ||
        posters.find(
          (p) =>
            !featuredSet.has(p.id) && item.regex.test(`${p.category} ${p.title}`)
        ) ||
        posters.find((p) => item.regex.test(`${p.category} ${p.title}`));
      if (pick) {
        categoryOverrides[item.cat] = pick;
      }
    }

    const newArrivalsLimit =
      websiteSettings.homepageLayout?.newArrivalsCount === 4 ? 4 : 6;

    // 4. New Arrivals (sorted newest first by createdAt)
    const sortedByDate = [...posters].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const unseenNewest = sortedByDate.filter((p) => !featuredSet.has(p.id));
    const newArrivals: Poster[] = [];
    for (const p of [...unseenNewest, ...sortedByDate]) {
      if (newArrivals.length >= newArrivalsLimit) break;
      if (!newArrivals.some((n) => n.id === p.id)) {
        newArrivals.push(p);
      }
    }

    // 5. Optional Admin-Pinned Spotlight Collection
    const promotionalPosters: Poster[] =
      homepagePromo.posterIds.length > 0
        ? homepagePromo.posterIds
            .map((id) => posters.find((p) => p.id === id))
            .filter((p): p is Poster => Boolean(p))
            .slice(0, 4)
        : [];

    return {
      heroArtworks,
      featuredPosters,
      categoryOverrides,
      newArrivals,
      promotionalPosters,
    };
  }, [
    posters,
    homepagePromo.posterIds,
    websiteSettings.homepageLayout?.pinnedHeroPosterIds,
    websiteSettings.homepageLayout?.pinnedFeaturedPosterIds,
    websiteSettings.homepageLayout?.featuredArtworkCount,
    websiteSettings.homepageLayout?.newArrivalsCount,
  ]);

  const orderedHomepageFeedPosters = useMemo(
    () => computeOrderedFeedPosters(posters, websiteSettings.homepageLayout),
    [posters, websiteSettings.homepageLayout]
  );

  const recentlyViewedPosters = useMemo(
    () =>
      recentIds
        .map((id) => posters.find((p) => p.id === id))
        .filter((p): p is Poster => Boolean(p))
        .slice(0, 3),
    [recentIds, posters]
  );

  const relatedPostersForSelected = useMemo(() => {
    if (!selectedPoster) return [];
    const others = posters.filter((p) => p.id !== selectedPoster.id);
    const sameCat = others.filter((p) => p.category === selectedPoster.category);
    const rest = others.filter((p) => p.category !== selectedPoster.category);
    return [...sameCat, ...rest].slice(0, 3);
  }, [selectedPoster, posters]);

  const filteredShopPosters = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = posters.filter((p) => {
      let catMatch = categoryFilter === 'All' || p.category === categoryFilter;
      if (!catMatch && categoryFilter === 'Automotive Art') {
        catMatch = /lamborghini|car|porsche|ferrari|motorsport|auto|bmw|mclaren|bugatti|nissan|supra|dodge|pagani/i.test(
          `${p.category} ${p.title} ${p.description}`
        );
      } else if (!catMatch && categoryFilter === 'Nature & Sceneries') {
        catMatch =
          p.category === 'Botanical' ||
          /mountain|alpine|sea|sun|eucalyptus|botanical|landscape|scenery|crescent|moon|pine|horses/i.test(
            `${p.category} ${p.title} ${p.description}`
          );
      } else if (!catMatch && categoryFilter === 'Minimalist & Abstract') {
        catMatch =
          p.category === 'Modernist' ||
          p.category === 'Exhibition' ||
          p.category === 'Architecture' ||
          /modernist|exhibition|bergmodernismus|abstract|minimal|geometry|amber sun|architecture/i.test(
            `${p.category} ${p.title} ${p.description}`
          );
      } else if (!catMatch && categoryFilter === 'Modern Wall Decor') {
        catMatch =
          p.category === 'Botanical' ||
          p.category === 'Exhibition' ||
          /botanical|eucalyptus|olive|stallion|decor|vermilion|crescent/i.test(
            `${p.category} ${p.title} ${p.description}`
          );
      }

      const priceMatch =
        priceRange === 'all'
          ? true
          : p.basePricePkr <= 0
            ? false
            : priceRange === 'under-300'
              ? p.basePricePkr < 300
              : priceRange === '300-400'
                ? p.basePricePkr >= 300 && p.basePricePkr <= 400
                : p.basePricePkr > 400;

      const textMatch =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.artist.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query);

      return catMatch && priceMatch && textMatch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => {
        if (a.basePricePkr <= 0 && b.basePricePkr <= 0) return 0;
        if (a.basePricePkr <= 0) return 1;
        if (b.basePricePkr <= 0) return -1;
        return a.basePricePkr - b.basePricePkr;
      });
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => {
        if (a.basePricePkr <= 0 && b.basePricePkr <= 0) return 0;
        if (a.basePricePkr <= 0) return 1;
        if (b.basePricePkr <= 0) return -1;
        return b.basePricePkr - a.basePricePkr;
      });
    }
    if (sortBy === 'popularity') {
      return [...list].sort((a, b) => {
        const scoreA = (a.salesCount ?? 0) * 3 + (a.viewsCount ?? 0);
        const scoreB = (b.salesCount ?? 0) * 3 + (b.viewsCount ?? 0);
        return scoreB - scoreA;
      });
    }
    return list;
  }, [posters, categoryFilter, priceRange, searchQuery, sortBy]);

  const hasActiveShopFilters =
    categoryFilter !== 'All' || priceRange !== 'all' || searchQuery.trim().length > 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#141413]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:bg-[#1C3D34] focus:text-white focus:rounded-md focus:shadow-lg"
        >
          Skip to main content
        </a>

        <Navbar
          activeView={selectedPoster || selectedSet ? 'shop' : activeView}
          cartCount={totalBagCount}
          wishlistCount={wishlistIds.length}
          settings={websiteSettings}
          isAdminLoggedIn={isAdminLoggedIn}
          onNavigate={handleNavigate}
          onOpenCart={() => setCartOpen(true)}
          onOpenSearch={() => {
            setCategoryFilter('All');
            handleNavigate('shop');
            setTimeout(() => {
              document.getElementById('shop-search-input')?.focus();
            }, 120);
          }}
        />

        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          {selectedSet ? (
            <SetDetailView
              posterSet={selectedSet}
              posters={posters}
              showDiscounts={discountSettings.showCompareAtDiscounts}
              allowDiscountRequests={discountSettings.allowDiscountRequests}
              onBack={() => setSelectedSet(null)}
              onAddSetToBag={addSetToCart}
              onOrderSetNow={handleOrderSetNow}
              onAskDiscount={openAskDiscountModal}
            />
          ) : selectedPoster ? (
            <ProductDetailView
              poster={selectedPoster}
              relatedPosters={relatedPostersForSelected}
              isWishlisted={wishlistIds.includes(selectedPoster.id)}
              showDiscounts={discountSettings.showCompareAtDiscounts}
              onToggleWishlist={handleToggleWishlist}
              onSelectPoster={openPosterDetail}
              onBack={() => setSelectedPoster(null)}
              onAddToBag={addPosterToCart}
              onOrderNow={handleOrderPosterNow}
              giftEnabled={giftExperienceConfig.enabled}
              giftExperienceConfig={giftExperienceConfig}
              expressDeliveryConfig={expressDeliveryConfig}
              onSendAsGift={handleSendPosterAsGift}
            />
          ) : activeView === 'custom-studio' ? (
            <CustomStudioView
              onOpenFramePhoto={() => setFramePhotoModal({ open: true, giftMode: false })}
            />
          ) : activeView === 'account' ? (
            <AccountView
              posters={posters}
              wishlistIds={wishlistIds}
              customerUser={customerUser}
              customerOrders={customerOrders}
              onAuthSuccess={(token, user) => {
                setCustomerToken(token);
                setCustomerUser(user);
                void loadCustomerAccount(token);
              }}
              onSignOut={() => {
                setCustomerToken('');
                setCustomerUser(null);
                setCustomerOrders([]);
              }}
              onToggleWishlist={handleToggleWishlist}
              onViewPoster={openPosterDetail}
              onAddPosterToBag={quickAddPosterToCart}
              onTrackOrder={handleOpenTrackedOrder}
            />
          ) : activeView === 'help-centre' ? (
            <HelpCenterView
              settings={websiteSettings}
              chargesConfig={chargesConfig}
              onNavigate={handleNavigate}
            />
          ) : activeView === 'policies' ? (
            <PoliciesAndFaqView
              chargesConfig={chargesConfig}
              settings={websiteSettings}
            />
          ) : activeView === 'track' ? (
            <OrderTracker
              initialOrderNumber={trackPrefill.orderNumber}
              initialEmail={trackPrefill.contact}
            />
          ) : activeView === 'seller' ? (
            <SellerStudio
              posters={posters}
              sets={sets}
              adminToken={adminToken}
              onAdminTokenChange={setAdminToken}
              initialTarget={initialAdminTarget}
              onConsumeInitialTarget={() => setInitialAdminTarget(null)}
              onCatalogChange={loadCatalog}
              onSettingsChange={setWebsiteSettings}
            />
          ) : activeView === 'explore' ? (
            <ExploreFeed
              posters={posters}
              wishlistIds={wishlistIds}
              onViewDetails={openPosterDetail}
              onToggleWishlist={handleToggleWishlist}
              onBackToHome={() => handleNavigate('home')}
            />
          ) : activeView === 'shop' ? (
            <section className="relative overflow-hidden py-7 sm:py-12 lg:py-16 bg-[#F4F0E8] atelier-paper-texture">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 right-10 w-96 h-96 rounded-full bg-[#A58A61]/10 blur-3xl atelier-orb-slow"
              />
              <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-end justify-between gap-3 pb-5 border-b border-[#24241F]/10">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#8C5E2A]">
                      {categoryFilter === 'All'
                        ? 'Archival Print Catalog'
                        : 'Category Collection'}
                    </p>
                    <h1 className="mt-1 font-editorial text-2xl sm:text-4xl font-medium text-[#141413]">
                      {categoryFilter === 'All' ? 'Shop All Posters' : categoryFilter}
                    </h1>
                    {categoryFilter !== 'All' && (
                      <button
                        type="button"
                        onClick={() => setCategoryFilter('All')}
                        className="mt-1 text-xs font-medium text-[#1C3D34] underline underline-offset-4 cursor-pointer"
                      >
                        View all categories
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isAdminLoggedIn && (
                      <button
                        type="button"
                        onClick={() => handleNavigate('seller')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#141413]/18 rounded-md text-[#141413] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Admin</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Smart Product Discovery: Category, Price Range, Search, Sort */}
                <div className="mt-6 space-y-4">
                  <div
                    role="group"
                    aria-label="Filter by artwork category"
                    className="flex flex-wrap items-center gap-1.5 p-1 bg-[#ECE9E2] rounded-lg w-fit"
                  >
                    {(['All', ...Array.from(new Set([...categories, ...(categoryFilter !== 'All' ? [categoryFilter] : [])]))] as const).map((cat) => {
                      const active = categoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setCategoryFilter(cat)}
                          className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white text-[#141413] shadow-xs'
                              : 'text-[#45433E] hover:text-[#141413]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[230px] max-w-md">
                      <label htmlFor="shop-search-input" className="sr-only">
                        Search artworks
                      </label>
                      <Search className="w-4 h-4 text-[#5E5B54] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="shop-search-input"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by artwork name, style, or keyword..."
                        className="pl-9 pr-9 py-2.5 text-xs bg-white border border-[#141413]/15 rounded-md w-full focus:outline-none focus:border-[#1C3D34]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#5E5B54] hover:text-[#141413] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        role="group"
                        aria-label="Filter by price range"
                        className="flex flex-wrap items-center gap-1 p-1 bg-[#ECE9E2] rounded-md"
                      >
                        {[
                          { value: 'all' as const, label: 'All Prices' },
                          { value: 'under-300' as const, label: 'Under PKR 300' },
                          { value: '300-400' as const, label: 'PKR 300 – 400' },
                          { value: '400-plus' as const, label: 'PKR 400+' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={priceRange === opt.value}
                            onClick={() => setPriceRange(opt.value)}
                            className={`min-h-[32px] px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                              priceRange === opt.value
                                ? 'bg-white text-[#141413] shadow-xs'
                                : 'text-[#45433E] hover:text-[#141413]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <select
                        aria-label="Sort posters"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="min-h-[38px] px-3 py-2 text-xs bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                      >
                        <option value="newest">Sort: Newest</option>
                        <option value="popularity">Sort: Popularity</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E5B54]">
                    <span>
                      Showing <strong className="text-[#141413] tabular-nums">{filteredShopPosters.length}</strong> of{' '}
                      <span className="tabular-nums">{posters.length}</span> artworks
                    </span>
                    {hasActiveShopFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryFilter('All');
                          setPriceRange('all');
                          setSearchQuery('');
                        }}
                        className="text-xs font-medium text-[#1C3D34] underline underline-offset-4 cursor-pointer"
                      >
                        Clear all filters
                      </button>
                    )}
                  </div>
                </div>

                {catalogError && (
                  <div className="mt-8 p-4 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
                    {catalogError}
                  </div>
                )}

                {loadingPosters ? (
                  <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="aspect-[3/4] rounded-lg bg-[#ECE9E2] animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredShopPosters.length === 0 ? (
                  <div className="mt-12 bg-white border border-[#141413]/10 rounded-lg p-12 text-center">
                    <p className="font-editorial text-xl text-[#141413]">
                      No matching posters found
                    </p>
                    <p className="mt-2 text-sm text-[#57554F]">
                      Try clearing your search, price range, or choosing another artistic collection.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryFilter('All');
                        setPriceRange('all');
                        setSearchQuery('');
                      }}
                      className="mt-5 px-4 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <motion.div
                    key={`${categoryFilter}-${priceRange}-${sortBy}-${searchQuery}`}
                    variants={posterGridVariants}
                    initial="hidden"
                    animate="visible"
                    className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-7"
                  >
                    <AnimatePresence mode="popLayout">
                      {filteredShopPosters.map((poster) => (
                        <PosterCard
                          key={poster.id}
                          poster={poster}
                          isWishlisted={wishlistIds.includes(poster.id)}
                          showDiscounts={discountSettings.showCompareAtDiscounts}
                          onToggleWishlist={handleToggleWishlist}
                          onAddToBag={addPosterToCart}
                          onViewDetails={openPosterDetail}
                        />
                      ))}
                    </AnimatePresence>
                  </motion.div>
                )}

                {/* Curated Poster Sets inside Shop */}
                {sets.length > 0 && (
                  <div className="mt-10 pt-8 border-t border-[#141413]/10">
                    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-[#8C5E2A]">
                          Multi-Poster Bundles
                        </p>
                        <h2 className="mt-0.5 font-editorial text-2xl sm:text-3xl font-medium text-[#141413]">
                          Curated Poster Sets
                        </h2>
                      </div>
                    </div>

                    <motion.div
                      variants={posterGridVariants}
                      initial="hidden"
                      whileInView="visible"
                      viewport={{ once: true, amount: 0.1 }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
                    >
                      {sets.map((s) => (
                        <PosterSetCard
                          key={s.id}
                          posterSet={s}
                          posters={posters}
                          showDiscounts={discountSettings.showCompareAtDiscounts}
                          onViewSet={(chosen) => {
                            setSelectedSet(chosen);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        />
                      ))}
                    </motion.div>
                  </div>
                )}

                {/* Recently Viewed Products */}
                {recentlyViewedPosters.length > 0 && (
                  <div className="mt-10 pt-8 border-t border-[#141413]/10">
                    <p className="text-xs font-medium uppercase tracking-wider text-[#8C5E2A]">
                      Recent History
                    </p>
                    <h2 className="mt-0.5 font-editorial text-2xl font-medium text-[#141413] mb-5">
                      Recently Viewed
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-7">
                      {recentlyViewedPosters.map((rp) => (
                        <PosterCard
                          key={`recent-${rp.id}`}
                          poster={rp}
                          isWishlisted={wishlistIds.includes(rp.id)}
                          showDiscounts={discountSettings.showCompareAtDiscounts}
                          onToggleWishlist={handleToggleWishlist}
                          onAddToBag={addPosterToCart}
                          onViewDetails={openPosterDetail}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <HomeLandingView
              posters={posters}
              sets={sets}
              categories={categories}
              settings={websiteSettings}
              showDiscounts={discountSettings.showCompareAtDiscounts}
              wishlistIds={wishlistIds}
              onNavigate={handleNavigate}
              onSelectCategory={handleSelectCategoryFromCollection}
              onViewDetails={openPosterDetail}
              onViewSet={(chosen) => {
                setSelectedSet(chosen);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onBuyNow={quickBuyPoster}
              onAddToBag={addPosterToCart}
              onToggleWishlist={handleToggleWishlist}
              expressDeliveryConfig={expressDeliveryConfig}
              giftExperienceConfig={giftExperienceConfig}
              onOpenFramePhoto={(giftMode = false) =>
                setFramePhotoModal({ open: true, giftMode })
              }
              onOpenSendGift={() => setSendGiftModalOpen(true)}
            />
          )}
        </main>

        <Footer
          settings={websiteSettings}
          isAdminLoggedIn={isAdminLoggedIn}
          onNavigate={handleNavigate}
        />

        <CartDrawer
          open={cartOpen}
          items={cart}
          chargesConfig={chargesConfig}
          discountSettings={discountSettings}
          onClose={() => setCartOpen(false)}
          onUpdateQuantity={handleUpdateCartQuantity}
          onRemoveItem={handleRemoveCartItem}
          onCheckout={() => {
            setCartOpen(false);
            setCheckoutOpen(true);
          }}
          onAskDiscount={openAskDiscountModal}
        />

        <CheckoutModal
          open={checkoutOpen}
          items={cart}
          chargesConfig={chargesConfig}
          expressDeliveryConfig={expressDeliveryConfig}
          giftExperienceConfig={giftExperienceConfig}
          initialGiftMode={checkoutGiftMode}
          discountSettings={discountSettings}
          settings={websiteSettings}
          customerToken={customerToken}
          customerUser={customerUser}
          onClose={() => {
            setCheckoutOpen(false);
            setCheckoutGiftMode(false);
          }}
          onOrderSuccess={handleOrderSuccess}
          onTrackOrder={handleOpenTrackedOrder}
        />

        <FrameMyPhotoModal
          open={framePhotoModal.open}
          defaultGiftMode={framePhotoModal.giftMode}
          giftExperienceConfig={giftExperienceConfig}
          whatsappDisplay={websiteSettings.whatsappDisplay || WHATSAPP_DISPLAY}
          onClose={() => setFramePhotoModal({ open: false, giftMode: false })}
          onAddToBag={addGenericCartItem}
          onBuyNow={handlePhotoFrameBuyNow}
        />

        <SendGiftModal
          open={sendGiftModalOpen}
          giftExperienceConfig={giftExperienceConfig}
          onClose={() => setSendGiftModalOpen(false)}
          onChooseGallery={() => {
            setSendGiftModalOpen(false);
            setCategoryFilter('All');
            handleNavigate('shop');
          }}
          onChooseUploadPhoto={() => {
            setSendGiftModalOpen(false);
            setFramePhotoModal({ open: true, giftMode: true });
          }}
        />

        <AskDiscountModal
          open={discountModalState.open}
          itemsSummary={discountModalState.itemsSummary}
          totalBasePkr={discountModalState.totalBasePkr}
          onClose={() =>
            setDiscountModalState({ open: false, itemsSummary: [], totalBasePkr: 0 })
          }
        />

        <GiftPromoBanner
          giftExperienceConfig={giftExperienceConfig}
          hidden={
            cartOpen ||
            checkoutOpen ||
            framePhotoModal.open ||
            sendGiftModalOpen ||
            discountModalState.open ||
            Boolean(bagToast) ||
            Boolean(selectedPoster) ||
            activeView === 'seller' ||
            activeView === 'track' ||
            activeView === 'account'
          }
          onExplore={() => {
            if (activeView === 'home' && !selectedSet) {
              const el = document.getElementById('gift-experience');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                return;
              }
            }
            setSendGiftModalOpen(true);
          }}
        />

        {/* Accessible 1-Tap Bag Feedback Toast */}
        <AnimatePresence>
          {bagToast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-sm z-40 bg-[#141413] text-white border border-white/15 rounded-lg px-4 py-3 shadow-xl flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-[#C5A47E] shrink-0" />
                <p className="text-xs leading-snug truncate">{bagToast}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setBagToast(null);
                    setCartOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#1C3D34] text-white rounded hover:bg-[#234C41] whitespace-nowrap cursor-pointer"
                >
                  <ShoppingBag className="w-3 h-3" />
                  <span>View Bag ({totalBagCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBagToast(null)}
                  aria-label="Dismiss notification"
                  className="p-1 text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
