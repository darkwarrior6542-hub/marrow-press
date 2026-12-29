import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  HelpCircle,
  ImagePlus,
  Layers,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  computeEffectiveGiftPrice,
  evaluateExpressDeliveryAvailability,
  ExpressDeliveryConfig,
  formatPrice,
  GiftExperienceConfig,
  Poster,
  PosterCategory,
  PosterSet,
  WebsiteSettings,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '../types';
import { PosterArtwork } from './PosterArtwork';
import { PosterSetCard } from './PosterSetCard';
import { ReviewStackSection } from './ReviewStackSection';

interface HomeLandingViewProps {
  posters: Poster[];
  sets: PosterSet[];
  categories: string[];
  settings?: WebsiteSettings;
  showDiscounts?: boolean;
  wishlistIds: string[];
  onNavigate: (
    target:
      | 'home'
      | 'shop'
      | 'explore'
      | 'collections'
      | 'custom-studio'
      | 'help-centre'
      | 'track'
      | 'account'
      | 'policies'
      | 'contact'
  ) => void;
  onSelectCategory: (category: PosterCategory) => void;
  onViewDetails: (poster: Poster) => void;
  onViewSet: (posterSet: PosterSet) => void;
  onBuyNow: (poster: Poster) => void;
  onAddToBag?: (poster: Poster) => void;
  onToggleWishlist: (posterId: string) => void;
  expressDeliveryConfig?: ExpressDeliveryConfig;
  giftExperienceConfig?: GiftExperienceConfig;
  onOpenFramePhoto?: (giftMode?: boolean) => void;
  onOpenSendGift?: () => void;
}

const CATEGORY_METADATA: {
  name: string;
  defaultImage: string;
  alt: string;
  matchRegex: RegExp;
}[] = [
  {
    name: 'Islamic Calligraphy',
    defaultImage: '/src/assets/images/cat_islamic_calligraphy_1796061564892.jpg',
    alt: 'Islamic calligraphy and Quranic fine art prints',
    matchRegex: /calligraphy|islamic|arabic|bismillah|dhikr|rabbi|sabr|tawakkul|shukr/i,
  },
  {
    name: 'Automotive Art',
    defaultImage: '/src/assets/images/cat_automotive_art_1796061564098.jpg',
    alt: 'Collector supercar and motorsport wall art',
    matchRegex: /automotive|car|bmw|lamborghini|porsche|ferrari|mclaren|dodge|f1/i,
  },
  {
    name: 'Nature & Sceneries',
    defaultImage: '/src/assets/images/cat_nature_sceneries_1796061565299.jpg',
    alt: 'Alpine mountains, coastal vistas, and landscape prints',
    matchRegex: /nature|scenery|mountain|alpine|crescent|moon|pine|landscape|horizon/i,
  },
  {
    name: 'Portraits & Sketches',
    defaultImage: '/src/assets/images/cat_portraits_sketches_1796061565090.jpg',
    alt: 'Fine line drawings and charcoal figurative portraits',
    matchRegex: /portrait|sketch|charcoal|drawing|stag|mare/i,
  },
  {
    name: 'Anime & Manga',
    defaultImage: '/assets/aistudio/8c404c236ac042ad7fa5e9243fe5a246_c9325913.jpg',
    alt: 'Demon Slayer, One Piece, and collector anime prints',
    matchRegex: /anime|demon slayer|luffy|gojo|saitama|zoro/i,
  },
  {
    name: 'Modernist & Abstract',
    defaultImage: '/src/assets/images/poster_bauhaus_geometry_1796053356133.jpg',
    alt: 'Bauhaus geometry, Swiss typography, and modernist compositions',
    matchRegex: /modernist|exhibition|abstract|minimal|geometry|bauhaus/i,
  },
  {
    name: 'Superheroes',
    defaultImage: '/assets/aistudio/c854ccce48c3dbbeb16a834046bce01c_6b1f283d.jpg',
    alt: 'Spider-Man, Marvel, and iconic comic wall art',
    matchRegex: /superhero|spider|deadpool|marvel|hero|avengers/i,
  },
  {
    name: 'Movies & Music',
    defaultImage: '/assets/aistudio/932f1935af5cad9b8732694ba3b56fba_8e602248.jpg',
    alt: 'Cinema classics, guitar sets, and musical tributes',
    matchRegex: /movies|music|cinema|guitar|wick|rock/i,
  },
  {
    name: 'Botanical & Flora',
    defaultImage: '/src/assets/images/poster_botanical_monolith_1796053355383.jpg',
    alt: 'Eucalyptus, olive leaves, and organic botanical studies',
    matchRegex: /botanical|eucalyptus|olive|leaf|flora/i,
  },
  {
    name: 'Architecture',
    defaultImage: '/src/assets/images/poster_brutalist_arch_1796053355497.jpg',
    alt: 'Brutalist arches and architectural photography',
    matchRegex: /architecture|arch|concrete|structure|facade|kaaba|clock tower|dome/i,
  },
  {
    name: 'Typography',
    defaultImage: '/assets/aistudio/69dcfe4322692a674bb86bc13f3026d8_84913e3b.jpg',
    alt: 'Minimalist typography, quotes, and motivational wall art',
    matchRegex: /typography|quote|words|text|step by step|believe|work hard|clock/i,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    title: 'Choose Your Artwork',
    description:
      'Browse single prints or coordinated wall sets across calligraphy, automotive art, anime, portraits, and landscapes.',
    meta: 'Single prints & multi-print sets',
  },
  {
    num: '02',
    title: 'Framed to Order',
    description:
      'Printed on 300gsm archival vellum paper and optionally framed by hand in studio black or solid natural oak.',
    meta: 'Museum glass & dust-sealed',
  },
  {
    num: '03',
    title: 'Safely Delivered',
    description:
      'Shipped in shockproof gallery mailers across Pakistan via tracked couriers, or collect free from our Clifton studio.',
    meta: 'Cash on delivery & online pay',
  },
];

function seededPick<T>(items: T[], seed: number): T | undefined {
  if (items.length === 0) return undefined;
  const idx = Math.abs(Math.floor(seed)) % items.length;
  return items[idx];
}

export function HomeLandingView({
  posters,
  sets,
  settings,
  showDiscounts = false,
  wishlistIds,
  onNavigate,
  onSelectCategory,
  onViewDetails,
  onViewSet,
  onBuyNow,
  onAddToBag,
  onToggleWishlist,
  expressDeliveryConfig,
  giftExperienceConfig,
  onOpenFramePhoto,
  onOpenSendGift,
}: HomeLandingViewProps) {
  const effectiveGift = useMemo(
    () => (giftExperienceConfig ? computeEffectiveGiftPrice(giftExperienceConfig) : null),
    [giftExperienceConfig]
  );
  const giftEnabled = giftExperienceConfig ? giftExperienceConfig.enabled : false;
  const expressStatus = useMemo(
    () =>
      expressDeliveryConfig
        ? evaluateExpressDeliveryAvailability(expressDeliveryConfig)
        : null,
    [expressDeliveryConfig]
  );
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [promoImgFailed, setPromoImgFailed] = useState(false);
  const [giftImgFailed, setGiftImgFailed] = useState(false);

  // Generated once per page load so category thumbnails randomize on every refresh
  const [refreshSeed] = useState<number>(() => Math.floor(Math.random() * 100000) + 1);

  const whatsappNumber = settings?.whatsappNumber || WHATSAPP_NUMBER;
  const whatsappDisplay = settings?.whatsappDisplay || WHATSAPP_DISPLAY;
  const siteName = settings?.siteName || 'Vellum & Frame';

  useEffect(() => {
    if (!howItWorksOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHowItWorksOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [howItWorksOpen]);

  // Interactive category filter and expandable feed (all posters accessible on homepage)
  const [selectedFeedCategory, setSelectedFeedCategory] = useState<string>('All');
  const [visibleCount, setVisibleCount] = useState<number>(20);

  const feedCategories = useMemo(() => {
    return [
      'All',
      'Islamic Calligraphy',
      'Automotive Art',
      'Nature & Sceneries',
      'Typography',
      'Modernist & Abstract',
      'Superheroes',
      'Anime & Manga',
      'Architecture',
      'Portraits & Sketches',
    ];
  }, []);

  const displayedPosters = useMemo(() => {
    let list = posters;
    if (selectedFeedCategory !== 'All') {
      const target = selectedFeedCategory.toLowerCase();
      list = posters.filter((p) => {
        if (p.category.toLowerCase() === target) return true;
        const meta = CATEGORY_METADATA.find(
          (m) => m.name.toLowerCase() === target
        );
        if (
          meta &&
          meta.matchRegex.test(`${p.category} ${p.title} ${p.description}`)
        ) {
          return true;
        }
        return false;
      });
    }
    const featured = list.filter((p) => p.featured);
    const standard = list.filter((p) => !p.featured);
    return [...featured, ...standard];
  }, [posters, selectedFeedCategory]);

  const visiblePosters = useMemo(() => {
    return displayedPosters.slice(0, visibleCount);
  }, [displayedPosters, visibleCount]);

  // Curated Customer Favourites from real featured catalog products across distinct categories
  const customerFavourites = useMemo(() => {
    const inStockFeatured = posters.filter((p) => p.stock > 0 && p.featured);
    const pool = inStockFeatured.length > 0 ? inStockFeatured : posters.filter((p) => p.stock > 0);
    const picked: Poster[] = [];
    const seenCategories = new Set<string>();
    for (const p of pool) {
      if (picked.length >= 4) break;
      const catKey = p.category.toLowerCase();
      if (!seenCategories.has(catKey)) {
        seenCategories.add(catKey);
        picked.push(p);
      }
    }
    for (const p of pool) {
      if (picked.length >= 4) break;
      if (!picked.some((x) => x.id === p.id)) {
        picked.push(p);
      }
    }
    return picked;
  }, [posters]);

  const scrollToCollection = useCallback(() => {
    const el = document.getElementById('customer-favourites');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onNavigate('shop');
    }
  }, [onNavigate]);

  // Build categories with randomized thumbnail image on every refresh
  const categoryCards = useMemo(() => {
    return CATEGORY_METADATA.map((meta, idx) => {
      const matched = posters.filter(
        (p) =>
          p.category.toLowerCase() === meta.name.toLowerCase() ||
          meta.matchRegex.test(`${p.category} ${p.title}`)
      );
      const imagePool = Array.from(
        new Set([
          ...matched.map((p) => p.imageUrl).filter(Boolean),
          meta.defaultImage,
        ])
      );
      const chosenImage =
        seededPick(imagePool, refreshSeed + idx * 31) || meta.defaultImage;

      return {
        name: meta.name,
        count: matched.length > 0 ? matched.length : 1,
        imageUrl: chosenImage,
        alt: meta.alt,
      };
    });
  }, [posters, refreshSeed]);

  // User-controllable Category Carousel
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const isCategoryInteractingRef = useRef(false);
  const categoryResumeTimerRef = useRef<number | null>(null);
  const isPointerDownRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartScrollLeftRef = useRef(0);

  // Triple list for seamless infinite looping in both directions
  const loopedCategories = useMemo(
    () => [...categoryCards, ...categoryCards, ...categoryCards],
    [categoryCards]
  );

  // Center scroll position at middle copy on mount
  useEffect(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const timer = window.setTimeout(() => {
      const singleWidth = el.scrollWidth / 3;
      if (singleWidth > 0 && el.scrollLeft === 0) {
        el.scrollLeft = singleWidth;
      }
    }, 50);
    return () => window.clearTimeout(timer);
  }, [categoryCards]);

  const pauseCategoryAutoScroll = useCallback(() => {
    isCategoryInteractingRef.current = true;
    if (categoryResumeTimerRef.current !== null) {
      window.clearTimeout(categoryResumeTimerRef.current);
      categoryResumeTimerRef.current = null;
    }
  }, []);

  const resumeCategoryAutoScrollLater = useCallback((delay = 2400) => {
    if (categoryResumeTimerRef.current !== null) {
      window.clearTimeout(categoryResumeTimerRef.current);
    }
    categoryResumeTimerRef.current = window.setTimeout(() => {
      isCategoryInteractingRef.current = false;
    }, delay);
  }, []);

  // Continuous auto-scrolling loop moving forward (right to left, scrollLeft increasing)
  useEffect(() => {
    let animId: number;
    const speed = 0.55;
    let subpixel = 0;

    const step = () => {
      const el = categoryScrollRef.current;
      if (el && !isCategoryInteractingRef.current) {
        subpixel += speed;
        if (subpixel >= 1) {
          const movePx = Math.floor(subpixel);
          subpixel -= movePx;
          el.scrollLeft += movePx;
          const singleWidth = el.scrollWidth / 3;
          if (singleWidth > 0) {
            if (el.scrollLeft <= 0) {
              el.scrollLeft += singleWidth;
            } else if (el.scrollLeft >= singleWidth * 2) {
              el.scrollLeft -= singleWidth;
            }
          }
        }
      }
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Manual scroll buttons for Category feed
  const handleScrollCategory = (direction: 'left' | 'right') => {
    const el = categoryScrollRef.current;
    if (!el) return;
    pauseCategoryAutoScroll();
    const amount = direction === 'left' ? -200 : 200;
    el.scrollBy({ left: amount, behavior: 'smooth' });
    resumeCategoryAutoScrollLater(2800);
  };

  // Pointer drag support for desktop & touch
  const handleCategoryPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = categoryScrollRef.current;
    if (!el) return;
    pauseCategoryAutoScroll();
    isPointerDownRef.current = true;
    hasDraggedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartScrollLeftRef.current = el.scrollLeft;
  };

  const handleCategoryPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return;
    const el = categoryScrollRef.current;
    if (!el) return;
    const deltaX = e.clientX - dragStartXRef.current;
    if (Math.abs(deltaX) > 6) {
      hasDraggedRef.current = true;
    }
    el.scrollLeft = dragStartScrollLeftRef.current - deltaX;
  };

  const handleCategoryPointerUp = () => {
    if (isPointerDownRef.current) {
      isPointerDownRef.current = false;
      resumeCategoryAutoScrollLater(2400);
    }
  };

  // Sets Carousel: continuous slow auto-scroll from left to right with pause/resume & drag support
  const setsScrollRef = useRef<HTMLDivElement>(null);
  const isSetsInteractingRef = useRef(false);
  const setsResumeTimerRef = useRef<number | null>(null);
  const isSetsPointerDownRef = useRef(false);
  const hasSetsDraggedRef = useRef(false);
  const setsDragStartXRef = useRef(0);
  const setsDragStartScrollLeftRef = useRef(0);
  const setsScrollSubpixelRef = useRef(0);

  const loopedSets = useMemo(
    () => (sets.length > 1 ? [...sets, ...sets, ...sets] : sets),
    [sets]
  );

  // Center scroll position at middle copy on mount when looping
  useEffect(() => {
    if (sets.length <= 1) return;
    const el = setsScrollRef.current;
    if (!el) return;
    const timer = window.setTimeout(() => {
      const singleWidth = el.scrollWidth / 3;
      if (singleWidth > 0 && el.scrollLeft === 0) {
        el.scrollLeft = singleWidth;
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [sets]);

  const pauseSetsAutoScroll = useCallback(() => {
    isSetsInteractingRef.current = true;
    if (setsResumeTimerRef.current !== null) {
      window.clearTimeout(setsResumeTimerRef.current);
      setsResumeTimerRef.current = null;
    }
  }, []);

  const resumeSetsAutoScrollLater = useCallback((delay = 2400) => {
    if (setsResumeTimerRef.current !== null) {
      window.clearTimeout(setsResumeTimerRef.current);
    }
    setsResumeTimerRef.current = window.setTimeout(() => {
      isSetsInteractingRef.current = false;
    }, delay);
  }, []);

  // Continuous slow auto-scrolling loop moving forward (right to left, scrollLeft increasing)
  useEffect(() => {
    if (sets.length <= 1) return;
    let animId: number;
    const speed = 0.45;

    const step = () => {
      const el = setsScrollRef.current;
      if (el && !isSetsInteractingRef.current) {
        setsScrollSubpixelRef.current += speed;
        if (setsScrollSubpixelRef.current >= 1) {
          const movePx = Math.floor(setsScrollSubpixelRef.current);
          setsScrollSubpixelRef.current -= movePx;
          el.scrollLeft += movePx;
          const singleWidth = el.scrollWidth / 3;
          if (singleWidth > 0) {
            if (el.scrollLeft <= 0) {
              el.scrollLeft += singleWidth;
            } else if (el.scrollLeft >= singleWidth * 2) {
              el.scrollLeft -= singleWidth;
            }
          }
        }
      }
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [sets.length]);

  const handleScrollSets = (direction: 'left' | 'right') => {
    const container = setsScrollRef.current;
    if (!container) return;
    pauseSetsAutoScroll();
    const firstCard = container.firstElementChild as HTMLElement | null;
    const cardWidth = firstCard?.offsetWidth || 340;
    const delta = direction === 'left' ? -cardWidth : cardWidth;
    container.scrollBy({ left: delta, behavior: 'smooth' });
    resumeSetsAutoScrollLater(2800);
  };

  const handleSetsPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = setsScrollRef.current;
    if (!el) return;
    pauseSetsAutoScroll();
    isSetsPointerDownRef.current = true;
    hasSetsDraggedRef.current = false;
    setsDragStartXRef.current = e.clientX;
    setsDragStartScrollLeftRef.current = el.scrollLeft;
  };

  const handleSetsPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSetsPointerDownRef.current) return;
    const el = setsScrollRef.current;
    if (!el) return;
    const deltaX = e.clientX - setsDragStartXRef.current;
    if (Math.abs(deltaX) > 6) {
      hasSetsDraggedRef.current = true;
    }
    el.scrollLeft = setsDragStartScrollLeftRef.current - deltaX;
  };

  const handleSetsPointerUp = () => {
    if (isSetsPointerDownRef.current) {
      isSetsPointerDownRef.current = false;
      resumeSetsAutoScrollLater(2400);
    }
  };

  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hello ${siteName}, I would like assistance with choosing and framing prints.`
  )}`;

  return (
    <div className="bg-[#FAF8F5] text-[#141413] selection:bg-[#1F3D2E] selection:text-white">
      {/* ============================================================ */}
      {/* 1. HERO SECTION                                              */}
      {/* ============================================================ */}
      <section className="relative overflow-hidden bg-[#241F1B] text-white">
        <div className="absolute inset-0 z-0">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_gallery_wall_1798442888444.jpg"
              alt="Curated arrangement of framed fine art prints on a warm cream living room wall"
              referrerPolicy="no-referrer"
              fetchPriority="high"
              loading="eager"
              decoding="sync"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover object-[center_35%] brightness-[0.86] contrast-[1.03]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="w-full h-full bg-gradient-to-br from-[#292019] via-[#1F3D2E] to-[#17120F]"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#141210]/90 via-[#141210]/45 to-[#141210]/18 sm:bg-gradient-to-r sm:from-[#141210]/85 sm:via-[#141210]/50 sm:to-[#141210]/12"
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-11 sm:pt-24 sm:pb-20 lg:pt-28 lg:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl text-center sm:text-left mx-auto sm:mx-0"
          >
            <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#E6D5B8] mb-2.5">
              Vellum &amp; Frame Studio
            </p>

            <h1 className="font-editorial text-[34px] sm:text-5xl lg:text-[56px] font-normal tracking-tight text-white leading-[1.08] text-balance drop-shadow-sm">
              Give Your Walls a Story.
            </h1>

            <p className="mt-3 text-[13px] sm:text-[15px] text-[#F5EFE5]/92 max-w-md mx-auto sm:mx-0 leading-relaxed">
              Beautiful prints, thoughtfully crafted frames and personalized artwork, made to bring your favourite moments to life.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center sm:justify-start gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={scrollToCollection}
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-xs sm:text-sm font-medium bg-[#1F3D2E] text-white rounded-xs hover:bg-[#162D22] active:scale-[0.99] transition-all cursor-pointer shadow-md whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Explore the Collection</span>
                <ArrowRight className="w-3.5 h-3.5 ml-2" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onOpenFramePhoto) {
                    onOpenFramePhoto(false);
                  } else {
                    onNavigate('custom-studio');
                  }
                }}
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-xs sm:text-sm font-medium bg-white/14 hover:bg-white/24 text-white border border-white/65 rounded-xs active:scale-[0.99] transition-all cursor-pointer backdrop-blur-xs whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Create a Personalized Frame</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. COMPACT SINGLE-ROW ACTION BAR                             */}
      {/* ============================================================ */}
      {(() => {
        const showGift = Boolean(giftEnabled && onOpenSendGift);
        const showExpress = Boolean(expressDeliveryConfig && expressStatus?.available);
        const cardCount = 2 + (showGift ? 1 : 0) + (showExpress ? 1 : 0);
        const gridColsClass =
          cardCount === 4
            ? 'grid-cols-4'
            : cardCount === 3
              ? 'grid-cols-3'
              : 'grid-cols-2';
        return (
          <section
            aria-label="Quick actions"
            className="bg-[#FAF8F5] border-b border-[#24241F]/10"
          >
            <div className="max-w-7xl mx-auto px-1.5 sm:px-6 lg:px-8">
              <div
                className={`grid ${gridColsClass} divide-x divide-[#24241F]/10`}
              >
                {/* 1. Shop Artwork */}
                <button
                  type="button"
                  onClick={scrollToCollection}
                  className="group min-w-0 w-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 sm:px-3 py-2.5 sm:py-3 text-center sm:text-left hover:bg-[#F3EFE6]/70 transition-colors cursor-pointer"
                >
                  <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-xs bg-[#1F3D2E]/8 text-[#1F3D2E] flex items-center justify-center shrink-0 group-hover:bg-[#1F3D2E] group-hover:text-white transition-colors">
                    <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 leading-tight">
                    <p className="text-[9.5px] sm:text-xs font-semibold text-[#141413] leading-tight">
                      Shop Artwork
                    </p>
                    <p className="text-[8px] sm:text-[10.5px] text-[#6B675E] mt-0.5 leading-tight line-clamp-2 sm:line-clamp-1">
                      Prints &amp; wall sets
                    </p>
                  </div>
                </button>

                {/* 2. Frame My Photo */}
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenFramePhoto) {
                      onOpenFramePhoto(false);
                    } else {
                      onNavigate('custom-studio');
                    }
                  }}
                  className="group min-w-0 w-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 sm:px-3 py-2.5 sm:py-3 text-center sm:text-left hover:bg-[#F3EFE6]/70 transition-colors cursor-pointer"
                >
                  <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-xs bg-[#8C5E2A]/12 text-[#8C5E2A] flex items-center justify-center shrink-0 group-hover:bg-[#8C5E2A] group-hover:text-white transition-colors">
                    <ImagePlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 leading-tight">
                    <p className="text-[9.5px] sm:text-xs font-semibold text-[#141413] leading-tight">
                      Frame My Photo
                    </p>
                    <p className="text-[8px] sm:text-[10.5px] text-[#6B675E] mt-0.5 leading-tight line-clamp-2 sm:line-clamp-1">
                      Original photo framed
                    </p>
                  </div>
                </button>

                {/* 3. Send a Gift */}
                {showGift && onOpenSendGift && (
                  <button
                    type="button"
                    onClick={onOpenSendGift}
                    className="group min-w-0 w-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 sm:px-3 py-2.5 sm:py-3 text-center sm:text-left bg-[#FAF6EE]/80 hover:bg-[#F3EBD9] transition-colors cursor-pointer"
                  >
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-xs bg-[#1F3D2E] text-white flex items-center justify-center shrink-0">
                      <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <p className="text-[9.5px] sm:text-xs font-semibold text-[#141413] leading-tight flex flex-wrap items-center justify-center sm:justify-start gap-x-1 gap-y-0.5">
                        <span>Send a Gift</span>
                        {effectiveGift && (
                          <span className="text-[7.5px] sm:text-[9px] font-semibold px-1 py-0.5 rounded bg-[#1F3D2E] text-white leading-none tabular-nums">
                            {effectiveGift.isFree
                              ? 'FREE'
                              : formatPrice(effectiveGift.effectivePricePkr)}
                          </span>
                        )}
                      </p>
                      <p className="text-[8px] sm:text-[10.5px] text-[#6B675E] mt-0.5 leading-tight line-clamp-2 sm:line-clamp-1">
                        Wrap, ribbon &amp; card
                      </p>
                    </div>
                  </button>
                )}

                {/* 4. Express Delivery — strictly visible only when enabled & currently available */}
                {showExpress && expressDeliveryConfig && expressStatus && (
                  <button
                    type="button"
                    onClick={scrollToCollection}
                    title={`${expressDeliveryConfig.dispatchWindowLabel}. Courier arrival varies by area.`}
                    className="group min-w-0 w-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 sm:px-3 py-2.5 sm:py-3 text-center sm:text-left bg-[#FAF6EE]/80 hover:bg-[#F3EBD9] transition-colors cursor-pointer"
                  >
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-xs bg-[#1F3D2E] text-[#E6D5B8] flex items-center justify-center shrink-0">
                      <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <p className="text-[9.5px] sm:text-xs font-semibold text-[#141413] leading-tight flex flex-wrap items-center justify-center sm:justify-start gap-x-1 gap-y-0.5">
                        <span>Express Delivery</span>
                        <span className="text-[7.5px] sm:text-[9px] font-semibold text-[#1F3D2E] tabular-nums">
                          {formatPrice(expressDeliveryConfig.feePkr)}
                        </span>
                      </p>
                      <p className="text-[8px] sm:text-[10.5px] text-[#6B675E] mt-0.5 leading-tight line-clamp-2 sm:line-clamp-1">
                        1–2 hr prep &amp; dispatch
                      </p>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </section>
        );
      })()}

      {/* ============================================================ */}
      {/* 3. BROWSE BY CATEGORY: User-Controllable Auto-Moving Carousel */}
      {/* ============================================================ */}
      <section
        id="browse-categories"
        className="py-5 sm:py-7 border-b border-[#24241F]/8 bg-[#F5EBDD]/35 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8C5E2A]">
              Explore By Theme
            </p>
            <h2 className="font-editorial text-xl sm:text-2xl font-medium text-[#141413] tracking-tight leading-tight">
              Browse by Category
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Manual Left/Right Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleScrollCategory('left')}
                aria-label="Scroll categories left"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-[#24241F]/15 hover:bg-[#EFECE5] text-[#141413] flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleScrollCategory('right')}
                aria-label="Scroll categories right"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white border border-[#24241F]/15 hover:bg-[#EFECE5] text-[#141413] flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#1F3D2E] hover:underline underline-offset-4 cursor-pointer shrink-0 ml-1"
            >
              <span>All prints</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* User-controllable scroll container with mouse drag, touch scroll & smooth auto-movement */}
        <div
          ref={categoryScrollRef}
          onPointerDown={handleCategoryPointerDown}
          onPointerMove={handleCategoryPointerMove}
          onPointerUp={handleCategoryPointerUp}
          onPointerCancel={handleCategoryPointerUp}
          onTouchStart={pauseCategoryAutoScroll}
          onTouchEnd={() => resumeCategoryAutoScrollLater(2400)}
          onWheel={() => {
            pauseCategoryAutoScroll();
            resumeCategoryAutoScrollLater(2000);
          }}
          onMouseEnter={pauseCategoryAutoScroll}
          onMouseLeave={() => resumeCategoryAutoScrollLater(1800)}
          className="flex overflow-x-auto no-scrollbar gap-3 px-4 select-none cursor-grab active:cursor-grabbing"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {loopedCategories.map((cat, index) => (
            <button
              key={`${cat.name}-${index}`}
              type="button"
              onClick={() => {
                if (hasDraggedRef.current) return;
                onSelectCategory(cat.name);
              }}
              className="group w-[134px] sm:w-[162px] shrink-0 text-left bg-white border border-[#24241F]/10 rounded-xs overflow-hidden hover:shadow-md transition-shadow duration-200 cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3D2E]"
            >
              <div className="relative aspect-[4/5] w-full bg-[#EFECE5] overflow-hidden border-b border-[#24241F]/8 pointer-events-none">
                <PosterArtwork
                  imageUrl={cat.imageUrl}
                  title={cat.alt}
                  fit="cover"
                />
              </div>
              <div className="p-2 flex-1 flex flex-col justify-between pointer-events-none">
                <h3 className="font-editorial text-[11px] sm:text-xs font-medium text-[#141413] leading-snug line-clamp-2 group-hover:text-[#1F3D2E] transition-colors">
                  {cat.name}
                </h3>
                <p className="mt-0.5 text-[10px] font-mono text-[#736F66] tabular-nums">
                  {cat.count} {cat.count === 1 ? 'print' : 'prints'}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 4. CUSTOMER FAVOURITES                                       */}
      {/* ============================================================ */}
      {customerFavourites.length > 0 && (
        <section
          id="customer-favourites"
          aria-label="Customer Favourites"
          className="py-7 sm:py-11 bg-[#FAF8F5] border-b border-[#24241F]/8"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-3 mb-5 sm:mb-6">
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#141413] tracking-tight leading-tight">
                  Customer Favourites
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#6B675E]">
                  Discover artwork worth bringing home.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1F3D2E] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
              {customerFavourites.map((poster) => {
                const isWishlisted = wishlistIds.includes(poster.id);
                const isOutOfStock = poster.stock <= 0;
                return (
                  <article
                    key={`fav-${poster.id}`}
                    className="group flex flex-col bg-white border border-[#24241F]/10 rounded-xs overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
                  >
                    <div className="relative aspect-[4/5] w-full bg-[#F2EFE7] p-2 sm:p-3 overflow-hidden border-b border-[#24241F]/8">
                      <button
                        type="button"
                        onClick={() => onViewDetails(poster)}
                        aria-label={`View artwork details: ${poster.title}`}
                        className="w-full h-full block rounded-xs overflow-hidden bg-[#FAF8F5] transition-transform duration-300 group-hover:scale-[1.02] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3D2E]"
                      >
                        <PosterArtwork
                          imageUrl={poster.imageUrl}
                          title={poster.title}
                          fit="contain"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(poster.id);
                        }}
                        aria-pressed={isWishlisted}
                        aria-label={
                          isWishlisted
                            ? `Remove ${poster.title} from wishlist`
                            : `Save ${poster.title} to wishlist`
                        }
                        className="absolute top-2 right-2 sm:top-3.5 sm:right-3.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/92 hover:bg-white text-[#736F66] hover:text-[#1F3D2E] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                      >
                        <Heart
                          className="w-3.5 h-3.5 sm:w-4 sm:h-4"
                          fill={isWishlisted ? 'currentColor' : 'none'}
                          strokeWidth={1.75}
                        />
                      </button>
                    </div>

                    <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3 bg-white">
                      <div
                        onClick={() => onViewDetails(poster)}
                        className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-[9px] sm:text-[11px] font-medium text-[#8C5E2A] truncate">
                            {poster.category}
                          </p>
                          <h3 className="mt-0.5 font-editorial text-xs sm:text-[15px] font-medium text-[#141413] leading-snug line-clamp-2 group-hover:text-[#1F3D2E] transition-colors">
                            {poster.title}
                          </h3>
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-[#1F3D2E] tabular-nums shrink-0 sm:pt-0.5">
                          {formatPrice(poster.basePricePkr)}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 w-full">
                        <button
                          type="button"
                          disabled={isOutOfStock || !onAddToBag}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isOutOfStock || !onAddToBag) return;
                            onAddToBag(poster);
                          }}
                          className="min-h-[38px] sm:min-h-[40px] inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] sm:text-xs font-medium bg-white text-[#1F3D2E] border border-[#1F3D2E]/30 hover:bg-[#1F3D2E]/5 rounded-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Add to Bag</span>
                        </button>
                        <button
                          type="button"
                          disabled={isOutOfStock}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isOutOfStock) return;
                            onBuyNow(poster);
                          }}
                          className="min-h-[38px] sm:min-h-[40px] inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] sm:text-xs font-medium bg-[#1F3D2E] text-white hover:bg-[#162D22] active:scale-[0.99] rounded-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <span>{isOutOfStock ? 'Sold Out' : 'Buy'}</span>
                          {!isOutOfStock && <ArrowRight className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* 5. PERSONALIZED PHOTO FRAMES (Distinct Custom Upload Service)*/}
      {/* ============================================================ */}
      <section
        id="personalized-frames"
        aria-label="Custom Studio — Frame My Own Photo"
        className="py-5 sm:py-14 lg:py-16 bg-[#EDE8DE]/80 border-y border-[#1F3D2E]/15"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#FAF8F5] border border-[#1F3D2E]/20 rounded-sm p-3 sm:p-6 lg:p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-6 lg:gap-10 items-center">
              {/* Distinctive Phone-to-Frame Editorial Scene */}
              <div className="md:col-span-7">
                <div className="relative aspect-[16/10] sm:aspect-[4/3] w-full rounded-sm overflow-hidden bg-[#EAE2D6] border border-[#24241F]/12 shadow-md">
                  {!promoImgFailed ? (
                    <>
                      <img
                        src="/src/assets/images/custom_photo_framing_studio_1798445021568.jpg"
                        alt="Hand holding a smartphone with a family beach photo next to the exact same photo beautifully framed on a sunlit cream wall"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() => setPromoImgFailed(true)}
                        className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.015]"
                      />
                      {/* Delicate architectural dashed arc connecting phone screen to wall frame */}
                      <svg
                        viewBox="0 0 100 75"
                        preserveAspectRatio="xMidYMid slice"
                        fill="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full"
                      >
                        <path
                          d="M 38.5 23.5 Q 45.2 12.5 51.2 18.8"
                          stroke="#1F3D2E"
                          strokeOpacity="0.72"
                          strokeWidth="0.6"
                          strokeDasharray="1.8 1.4"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 49.4 18.9 L 51.5 19.1 L 51.1 17.0"
                          stroke="#1F3D2E"
                          strokeOpacity="0.82"
                          strokeWidth="0.65"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#EFECE5] to-[#E2D9CB] text-[#1F3D2E] p-4 sm:p-6 text-center">
                      <ImagePlus className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={1.5} />
                      <span className="font-editorial text-base sm:text-lg">
                        Your Photo. Your Frame. Your Memory.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Editorial Copy & Clear Upload-Your-Own Visual Cues */}
              <div className="md:col-span-5 text-center md:text-left">
                <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C5E2A]">
                  <span className="w-5 h-px bg-[#8C5E2A]/60" aria-hidden="true" />
                  <span>CUSTOM STUDIO</span>
                  <span className="w-5 h-px bg-[#8C5E2A]/60 md:hidden" aria-hidden="true" />
                </div>

                <h2 className="mt-1.5 sm:mt-3 font-editorial text-[24px] sm:text-[34px] lg:text-[40px] font-normal text-[#141413] tracking-tight leading-[1.1] text-balance">
                  Your Photo. Your Frame. Your Memory.
                </h2>

                <p className="mt-2 sm:mt-3.5 text-[13px] sm:text-[15px] text-[#4F4B43] leading-snug sm:leading-relaxed max-w-md mx-auto md:mx-0">
                  Have a favourite photograph? Send us your picture directly on WhatsApp and let us transform it into a beautifully finished frame.
                </p>

                {/* Minimal 3-step visual cue distinguishing custom photo service from store prints */}
                <div className="mt-3 pt-3 sm:mt-5 sm:pt-5 border-t border-[#24241F]/10 grid grid-cols-3 gap-2 sm:gap-4 text-left max-w-md mx-auto md:mx-0">
                  <div className="space-y-0.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#8C5E2A]">
                      01
                    </span>
                    <p className="text-[11px] sm:text-xs font-semibold text-[#141413] leading-tight">
                      Send on WhatsApp
                    </p>
                  </div>
                  <div className="space-y-0.5 border-l border-[#24241F]/10 pl-2 sm:pl-3.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#8C5E2A]">
                      02
                    </span>
                    <p className="text-[11px] sm:text-xs font-semibold text-[#141413] leading-tight">
                      Printed in Colour
                    </p>
                  </div>
                  <div className="space-y-0.5 border-l border-[#24241F]/10 pl-2 sm:pl-3.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#8C5E2A]">
                      03
                    </span>
                    <p className="text-[11px] sm:text-xs font-semibold text-[#141413] leading-tight">
                      Framed &amp; Ready
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 sm:mt-6 flex flex-col sm:flex-row gap-2 sm:gap-2.5 sm:items-center justify-center md:justify-start">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenFramePhoto) {
                        onOpenFramePhoto(false);
                      } else {
                        onNavigate('custom-studio');
                      }
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[46px] px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-medium bg-[#1F3D2E] text-white rounded-xs hover:bg-[#162D22] active:scale-[0.99] transition-all cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    <ImagePlus className="w-4 h-4" strokeWidth={1.75} />
                    <span>Frame My Own Photo</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {giftEnabled && onOpenFramePhoto && (
                    <button
                      type="button"
                      onClick={() => onOpenFramePhoto(true)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[46px] px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-medium bg-white text-[#1F3D2E] border border-[#1F3D2E]/30 rounded-xs hover:bg-[#F5EBDD]/50 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Gift className="w-3.5 h-3.5 text-[#8C5E2A]" />
                      <span>Frame &amp; Send as Gift</span>
                    </button>
                  )}
                </div>

                <p className="mt-2.5 sm:mt-3 text-[10.5px] sm:text-[11px] leading-snug text-[#5C5850] max-w-md mx-auto md:mx-0">
                  Please only share photos you have the right and permission to use—your pictures are your responsibility, handled privately, and used only to fulfill your framing order.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 6. PROMOTED CURATED ARTWORK SETS (Elevated Dark Gallery Band)*/}
      {/* ============================================================ */}
      {sets.length > 0 && (
        <section
          id="curated-sets"
          aria-label="Curated multi-print artwork sets"
          className="relative py-6 sm:py-9 bg-[#1F3D2E] text-white overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#E0C9A6]/10 blur-3xl"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-3 mb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#E0C9A6] bg-white/10 border border-[#E0C9A6]/25 rounded-xs mb-1.5">
                  <Layers className="w-3 h-3" />
                  <span>Coordinated Multi-Print Sets</span>
                </div>
                <h2 className="font-editorial text-xl sm:text-2xl md:text-3xl font-normal tracking-tight text-white leading-tight">
                  Curated Wall Sets
                </h2>
                <p className="mt-0.5 text-[11px] sm:text-xs text-[#F4EFE6]/80">
                  Matched pairs &amp; trios designed to hang together.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {/* Manual Scroll Buttons for Sets */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleScrollSets('left')}
                    aria-label="Previous set"
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleScrollSets('right')}
                    aria-label="Next set"
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] sm:text-xs font-medium text-[#1F3D2E] bg-[#F5EBDD] hover:bg-white rounded-xs transition-colors shrink-0 cursor-pointer ml-1"
                >
                  <span>All sets ({sets.length})</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Single horizontal auto-scrolling row moving slowly left-to-right across all screens */}
            <div
              ref={setsScrollRef}
              onPointerDown={handleSetsPointerDown}
              onPointerMove={handleSetsPointerMove}
              onPointerUp={handleSetsPointerUp}
              onPointerCancel={handleSetsPointerUp}
              onTouchStart={pauseSetsAutoScroll}
              onTouchEnd={() => resumeSetsAutoScrollLater(2400)}
              onWheel={() => {
                pauseSetsAutoScroll();
                resumeSetsAutoScrollLater(2000);
              }}
              onMouseEnter={pauseSetsAutoScroll}
              onMouseLeave={() => resumeSetsAutoScrollLater(1800)}
              className="flex gap-4 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 select-none cursor-grab active:cursor-grabbing"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {loopedSets.map((s, idx) => (
                <div
                  key={`home-set-${s.id}-${idx}`}
                  className="w-[84vw] max-w-[360px] sm:w-[340px] md:w-[360px] lg:w-[385px] shrink-0"
                >
                  <PosterSetCard
                    posterSet={s}
                    posters={posters}
                    showDiscounts={showDiscounts}
                    onViewSet={(posterSet) => {
                      if (hasSetsDraggedRef.current) return;
                      onViewSet(posterSet);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* 6B. GIFT EXPERIENCE PROMOTIONAL & DEDICATED SECTION          */}
      {/* ============================================================ */}
      {giftEnabled && effectiveGift && (
        <section
          id="gift-experience"
          aria-label="Gift Experience"
          className="py-5 sm:py-14 lg:py-16 bg-[#F5EFE4] border-b border-[#24241F]/10"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-7 lg:gap-12 items-center">
              {/* Text & How Gifting Works */}
              <div className="md:col-span-6 order-2 md:order-1 text-center md:text-left">
                <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-medium tracking-[0.16em] uppercase text-[#8C5E2A]">
                  <span className="w-5 h-px bg-[#8C5E2A]/60" aria-hidden="true" />
                  <span>GIFT EXPERIENCE</span>
                  <span className="w-5 h-px bg-[#8C5E2A]/60 md:hidden" aria-hidden="true" />
                </div>

                <h2 className="mt-1.5 sm:mt-3 font-editorial text-[24px] sm:text-[34px] lg:text-[42px] font-normal text-[#141413] tracking-tight leading-[1.1] text-balance">
                  Make It a Gift Worth Remembering.
                </h2>

                <p className="mt-2 sm:mt-3.5 text-[13px] sm:text-[15px] text-[#4F4B43] leading-snug sm:leading-relaxed max-w-lg mx-auto md:mx-0">
                  Turn any gallery print or personal photograph into a ready-to-gift keepsake, thoughtfully prepared by our studio and delivered straight to someone special.
                </p>

                {/* Live Pricing & Promo Callout (Strictly from Admin Settings) */}
                <div className="mt-3 sm:mt-5 inline-flex flex-wrap items-center justify-center md:justify-start gap-1.5 sm:gap-2.5 px-3 sm:px-3.5 py-1.5 sm:py-2 bg-white border border-[#8C5E2A]/25 rounded-xs text-[11px] sm:text-xs">
                  {effectiveGift.isPromoApplied && (
                    <Sparkles className="w-3.5 h-3.5 text-[#8C5E2A] shrink-0" />
                  )}
                  <span className="font-semibold text-[#1F3D2E] tabular-nums">
                    {effectiveGift.isFree
                      ? 'FREE Gift Experience'
                      : `Gift Experience: ${formatPrice(effectiveGift.effectivePricePkr)}`}
                  </span>
                  {effectiveGift.isPromoApplied &&
                    effectiveGift.regularPricePkr > effectiveGift.effectivePricePkr && (
                      <span className="text-[#78756E] line-through tabular-nums">
                        {formatPrice(effectiveGift.regularPricePkr)}
                      </span>
                    )}
                  {effectiveGift.isPromoApplied && giftExperienceConfig?.promoLabel && (
                    <span className="text-[10.5px] sm:text-[11px] text-[#8C5E2A]">
                      · {giftExperienceConfig.promoLabel}
                    </span>
                  )}
                </div>

                {/* Live Enabled Gift Options */}
                <div className="mt-3 sm:mt-5 space-y-1.5 sm:space-y-2.5 max-w-lg mx-auto md:mx-0 text-left">
                  {giftExperienceConfig?.wrappingEnabled && (
                    <div className="flex items-start gap-2.5 sm:gap-3 p-2 sm:p-3 bg-white/80 border border-[#24241F]/10 rounded-xs">
                      <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#1F3D2E] shrink-0 mt-0.5" strokeWidth={1.75} />
                      <div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#141413] leading-tight sm:leading-normal">
                          Premium Gift Wrapping &amp; Satin Ribbon
                        </p>
                        <p className="text-[10.5px] sm:text-[11px] text-[#57554F] mt-0.5 leading-snug sm:leading-normal">
                          Hand-wrapped in textured cream gift paper and finished with our signature forest-green ribbon.
                        </p>
                      </div>
                    </div>
                  )}
                  {giftExperienceConfig?.personalMessageEnabled && (
                    <div className="flex items-start gap-2.5 sm:gap-3 p-2 sm:p-3 bg-white/80 border border-[#24241F]/10 rounded-xs">
                      <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#1F3D2E] shrink-0 mt-0.5" strokeWidth={1.75} />
                      <div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#141413] leading-tight sm:leading-normal">
                          Optional Personal Message Card
                        </p>
                        <p className="text-[10.5px] sm:text-[11px] text-[#57554F] mt-0.5 leading-snug sm:leading-normal">
                          Include your own short note, printed carefully on an off-white card tucked inside the parcel.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* How Gifting Works — 3 concise steps */}
                <div className="mt-3 pt-3 sm:mt-5 sm:pt-5 border-t border-[#24241F]/10 grid grid-cols-3 gap-2 sm:gap-4 text-left max-w-lg mx-auto md:mx-0">
                  <div className="space-y-0.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#8C5E2A]">
                      01
                    </span>
                    <p className="text-[11px] sm:text-xs font-semibold text-[#141413] leading-tight">
                      Pick Art or Photo
                    </p>
                  </div>
                  <div className="space-y-0.5 border-l border-[#24241F]/10 pl-2 sm:pl-3.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#8C5E2A]">
                      02
                    </span>
                    <p className="text-[11px] sm:text-xs font-semibold text-[#141413] leading-tight">
                      Add Recipient &amp; Note
                    </p>
                  </div>
                  <div className="space-y-0.5 border-l border-[#24241F]/10 pl-2 sm:pl-3.5">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#8C5E2A]">
                      03
                    </span>
                    <p className="text-[11px] sm:text-xs font-semibold text-[#141413] leading-tight">
                      Wrapped &amp; Sent
                    </p>
                  </div>
                </div>

                {onOpenSendGift && (
                  <div className="mt-3.5 sm:mt-6 flex flex-col sm:flex-row gap-2 sm:gap-2.5 sm:items-center justify-center md:justify-start">
                    <button
                      type="button"
                      onClick={onOpenSendGift}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[46px] px-5 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-sm font-medium bg-[#1F3D2E] text-white rounded-xs hover:bg-[#162D22] active:scale-[0.99] transition-all cursor-pointer shadow-sm whitespace-nowrap"
                    >
                      <Gift className="w-4 h-4" strokeWidth={1.75} />
                      <span>Explore Gift Experience</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Editorial Gift Packaging Photography */}
              <div className="md:col-span-6 order-1 md:order-2">
                <div className="aspect-[16/10] sm:aspect-[4/3] w-full rounded-sm overflow-hidden bg-[#EAE2D6] border border-[#24241F]/12 shadow-md">
                  {!giftImgFailed ? (
                    <img
                      src="/src/assets/images/gift_experience_wrapping_1798445156424.jpg"
                      alt="Framed artwork wrapped in cream textured gift paper tied with a forest green satin ribbon alongside a blank cotton note card"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() => setGiftImgFailed(true)}
                      className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.015]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#EFECE5] to-[#E2D9CB] text-[#1F3D2E] p-4 sm:p-6 text-center">
                      <Gift className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={1.5} />
                      <span className="font-editorial text-base sm:text-lg">
                        Make It a Gift Worth Remembering.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ============================================================ */}
      {/* 5. FEATURED PRINTS: Single-Column Social Feed on Mobile      */}
      {/* ============================================================ */}
      <section id="artwork-gallery-feed" className="py-6 sm:py-10 border-b border-[#24241F]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-3 mb-3 sm:mb-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8C5E2A]">
                Gallery Feed
              </p>
              <h2 className="font-editorial text-xl sm:text-2xl md:text-3xl font-medium text-[#141413] tracking-tight leading-tight">
                {selectedFeedCategory === 'All' ? 'All Artworks' : selectedFeedCategory}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] sm:text-xs font-medium bg-white hover:bg-[#EFECE5] text-[#141413] border border-[#24241F]/15 rounded-xs transition-colors cursor-pointer shrink-0"
            >
              <span>Shop all ({posters.length})</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* Quick Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-3 mb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
            {feedCategories.map((cat) => {
              const isSelected = selectedFeedCategory === cat;
              return (
                <button
                  key={`filter-${cat}`}
                  type="button"
                  onClick={() => {
                    setSelectedFeedCategory(cat);
                    setVisibleCount(20);
                  }}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1F3D2E] text-white shadow-xs'
                      : 'bg-white/90 hover:bg-white text-[#4A453E] border border-[#24241F]/10'
                  }`}
                >
                  {cat === 'All' ? `All (${posters.length})` : cat}
                </button>
              );
            })}
          </div>

          {/* Two-column grid: exactly two artwork cards side by side */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
            {visiblePosters.map((poster) => {
              const isWishlisted = wishlistIds.includes(poster.id);
              const isOutOfStock = poster.stock <= 0;
              return (
                <article
                  key={`feat-${poster.id}`}
                  className="group flex flex-col bg-white border border-[#24241F]/10 rounded-xs overflow-hidden hover:shadow-md transition-shadow duration-200"
                >
                  {/* Large Full-Width Artwork Display */}
                  <div className="relative aspect-[4/5] w-full bg-[#F2EFE7] p-2 sm:p-2.5 overflow-hidden border-b border-[#24241F]/8">
                    <button
                      type="button"
                      onClick={() => onViewDetails(poster)}
                      aria-label={`View artwork details: ${poster.title}`}
                      className="w-full h-full block rounded-xs overflow-hidden bg-[#FAF8F5] transition-transform duration-300 group-hover:scale-[1.015] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F3D2E]"
                    >
                      <PosterArtwork
                        imageUrl={poster.imageUrl}
                        title={poster.title}
                        fit="contain"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(poster.id);
                      }}
                      aria-pressed={isWishlisted}
                      aria-label={
                        isWishlisted
                          ? `Remove ${poster.title} from wishlist`
                          : `Save ${poster.title} to wishlist`
                      }
                      className="absolute top-2 right-2 sm:top-3.5 sm:right-3.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/92 hover:bg-white text-[#736F66] hover:text-[#1F3D2E] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                    >
                      <Heart
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4"
                        fill={isWishlisted ? 'currentColor' : 'none'}
                        strokeWidth={1.75}
                      />
                    </button>
                  </div>

                  {/* Artwork Info & Quick Add Directly Underneath */}
                  <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-2.5 bg-white">
                    <div
                      onClick={() => onViewDetails(poster)}
                      className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[#8C5E2A] truncate">
                          {poster.category}
                        </p>
                        <h3 className="mt-0.5 font-editorial text-xs sm:text-sm font-medium text-[#141413] leading-snug line-clamp-2 group-hover:text-[#1F3D2E] transition-colors">
                          {poster.title}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-[#1F3D2E] tabular-nums shrink-0 sm:pt-0.5">
                        {formatPrice(poster.basePricePkr)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isOutOfStock) return;
                        onBuyNow(poster);
                      }}
                      className="w-full min-h-[38px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-medium bg-[#1F3D2E] text-white hover:bg-[#162D22] active:scale-[0.99] rounded-xs transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <span>{isOutOfStock ? 'Sold Out' : 'Buy'}</span>
                      {!isOutOfStock && <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            {displayedPosters.length > visibleCount && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 text-xs sm:text-sm font-medium bg-white hover:bg-[#F2EFE7] text-[#141413] border border-[#24241F]/20 rounded-xs transition-colors cursor-pointer shadow-xs"
              >
                <span>Load More Prints ({displayedPosters.length - visibleCount} remaining)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] px-7 py-2.5 text-xs sm:text-sm font-medium bg-[#1F3D2E] text-white rounded-xs hover:bg-[#162D22] transition-colors cursor-pointer shadow-xs"
            >
              <span>Explore All {posters.length} Prints in Shop</span>
              <ArrowRight className="w-3.5 h-3.5 ml-2" />
            </button>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 6. COMPACT "HOW IT WORKS" TRIGGER (Opens Popup Modal)        */}
      {/* ============================================================ */}
      <section className="py-3.5 sm:py-4 border-b border-[#24241F]/8 bg-[#F5EBDD]/30">
        <div className="max-w-5xl mx-auto px-4 flex items-center justify-center">
          <button
            type="button"
            onClick={() => setHowItWorksOpen(true)}
            className="inline-flex items-center gap-2 min-h-[40px] px-5 py-2 text-xs font-medium text-[#1F3D2E] bg-white hover:bg-[#1F3D2E] hover:text-white border border-[#1F3D2E]/25 rounded-full transition-colors cursor-pointer shadow-xs"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>How It Works</span>
          </button>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 7. INTERACTIVE STACKED-CARD REVIEWS & WHATSAPP CTA           */}
      {/* ============================================================ */}
      <section className="py-6 sm:py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <ReviewStackSection posters={posters} />

          {/* Compact WhatsApp Concierge Banner */}
          <div className="mt-7 bg-[#F5EBDD]/55 border border-[#24241F]/10 rounded-xs p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#1F3D2E]">
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Direct Framer Consultation</span>
              </div>
              <h3 className="mt-0.5 font-editorial text-lg sm:text-xl font-medium text-[#141413]">
                Need sizing or framing advice?
              </h3>
              <p className="mt-0.5 text-xs text-[#524F47]">
                Chat directly with our Karachi studio on WhatsApp.
              </p>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1F3D2E] text-white hover:bg-[#162D22] rounded-xs transition-colors shrink-0 cursor-pointer shadow-xs"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Chat on WhatsApp ({whatsappDisplay})</span>
            </a>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* HOW IT WORKS POPUP MODAL                                     */}
      {/* ============================================================ */}
      <AnimatePresence>
        {howItWorksOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHowItWorksOpen(false)}
            className="fixed inset-0 z-50 bg-[#141210]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-it-works-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-[#FAF8F5] border border-[#24241F]/12 rounded-sm p-5 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8C5E2A]">
                    Crafted With Care
                  </p>
                  <h3
                    id="how-it-works-modal-title"
                    className="mt-0.5 font-editorial text-2xl font-medium text-[#141413]"
                  >
                    How It Works
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setHowItWorksOpen(false)}
                  aria-label="Close How It Works"
                  className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-[#524F47] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {HOW_IT_WORKS_STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="bg-white border border-[#24241F]/10 rounded-xs p-4 flex items-start gap-3.5"
                  >
                    <span className="font-editorial text-2xl font-semibold text-[#8C5E2A] leading-none pt-0.5 shrink-0">
                      {step.num}
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-editorial text-base font-medium text-[#141413]">
                        {step.title}
                      </h4>
                      <p className="mt-1 text-xs text-[#524F47] leading-relaxed">
                        {step.description}
                      </p>
                      <p className="mt-1.5 text-[10px] font-mono uppercase tracking-wider text-[#1F3D2E]">
                        {step.meta}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHowItWorksOpen(false);
                    onNavigate('shop');
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 text-xs font-medium bg-[#1F3D2E] text-white hover:bg-[#162D22] rounded-xs transition-colors cursor-pointer"
                >
                  <span>Browse Prints</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
