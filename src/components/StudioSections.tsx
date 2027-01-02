import { ArrowRight, Layers, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { motion } from 'motion/react';
import {
  DEFAULT_WEBSITE_SETTINGS,
  formatPrice,
  HomepagePromoConfig,
  Poster,
  PosterCategory,
  PosterSet,
  STUDIO_PICKUP_ADDRESS,
  WebsiteSettings,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '../types';
import { ActiveSection } from './Navbar';
import { PosterArtwork } from './PosterArtwork';
import { PosterCard, posterGridVariants } from './PosterCard';
import { PosterSetCard } from './PosterSetCard';

interface CollectionsSectionProps {
  posters?: Poster[];
  categories?: string[];
  categoryOverrides?: Record<string, Poster>;
  onSelectCategory: (cat: PosterCategory) => void;
}

const VISUAL_CATEGORY_CARDS: {
  category: PosterCategory;
  fallbackImage: string;
  alt: string;
  matchRegex: RegExp;
}[] = [
  {
    category: 'Anime',
    fallbackImage: '/assets/aistudio/8c404c236ac042ad7fa5e9243fe5a246_c9325913.jpg',
    alt: 'Anime character and manga collage posters from Vellum & Frame',
    matchRegex: /anime|demon slayer|luffy|gojo|saitama|zoro|akatsuki|manga/i,
  },
  {
    category: 'Superheroes',
    fallbackImage: '/assets/aistudio/c854ccce48c3dbbeb16a834046bce01c_6b1f283d.jpg',
    alt: 'Collector superhero editorial posters from Vellum & Frame',
    matchRegex: /superhero|spider-?man|deadpool|marvel|hero/i,
  },
  {
    category: 'Movies & Music',
    fallbackImage: '/assets/aistudio/932f1935af5cad9b8732694ba3b56fba_8e602248.jpg',
    alt: 'Cinema and music icon posters from Vellum & Frame',
    matchRegex: /movies|music|john wick|death row|cinema/i,
  },
  {
    category: 'Nature & Sceneries',
    fallbackImage: '/src/assets/images/cat_nature_sceneries_1796061565299.jpg',
    alt: 'Nature and scenery art print from Vellum & Frame',
    matchRegex: /nature|scenery|joy|mountain|alpine|crescent|moon|pine|landscape|horses/i,
  },
  {
    category: 'Automotive Art',
    fallbackImage: '/src/assets/images/cat_automotive_art_1796061564098.jpg',
    alt: 'Collector automotive art print from Vellum & Frame',
    matchRegex: /automotive|car|lamborghini|bmw|mclaren|bugatti|nissan|supra|dodge|pagani/i,
  },
  {
    category: 'Minimalist & Abstract',
    fallbackImage: '/src/assets/images/poster_bauhaus_geometry_1796053356133.jpg',
    alt: 'Minimalist and modernist architectural print',
    matchRegex: /modernist|exhibition|bergmodernismus|abstract|minimal|geometry|amber sun|architecture/i,
  },
  {
    category: 'Islamic Calligraphy',
    fallbackImage: '/src/assets/images/cat_islamic_calligraphy_1796061564892.jpg',
    alt: 'Islamic calligraphy fine art print',
    matchRegex: /calligraphy|islamic|arabic|bismillah|rabbi|sufi/i,
  },
  {
    category: 'Portraits & Sketches',
    fallbackImage: '/src/assets/images/cat_portraits_sketches_1796061565090.jpg',
    alt: 'Charcoal portrait and sketch artwork print',
    matchRegex: /portrait|sketch|charcoal|stag|mare|checkmate/i,
  },
  {
    category: 'Modern Wall Decor',
    fallbackImage: '/src/assets/images/poster_botanical_monolith_1796053355383.jpg',
    alt: 'Modern botanical and studio wall decor edition',
    matchRegex: /botanical|eucalyptus|olive|stallion|decor|vermilion/i,
  },
];

export function CollectionsSection({
  posters = [],
  categories = [],
  categoryOverrides,
  onSelectCategory,
}: CollectionsSectionProps) {
  const usedCategoryImageIds = new Set<string>();

  const baseCategories = VISUAL_CATEGORY_CARDS.map((item) => {
    const override = categoryOverrides?.[item.category];
    if (override) usedCategoryImageIds.add(override.id);

    const exactUnused = posters.find(
      (p) =>
        !usedCategoryImageIds.has(p.id) &&
        p.category.toLowerCase() === item.category.toLowerCase()
    );
    const keywordUnused = posters.find(
      (p) =>
        !usedCategoryImageIds.has(p.id) &&
        item.matchRegex.test(`${p.category} ${p.title}`)
    );
    const anyKeyword = posters.find((p) =>
      item.matchRegex.test(`${p.category} ${p.title}`)
    );

    const matchedPoster = override || exactUnused || keywordUnused || anyKeyword;
    if (matchedPoster) usedCategoryImageIds.add(matchedPoster.id);

    const count = posters.filter(
      (p) =>
        p.category.toLowerCase() === item.category.toLowerCase() ||
        item.matchRegex.test(`${p.category} ${p.title}`)
    ).length;

    return {
      category: item.category,
      imageUrl: matchedPoster ? matchedPoster.imageUrl : item.fallbackImage,
      alt: matchedPoster ? `${matchedPoster.title} — ${item.category}` : item.alt,
      count,
    };
  });

  const knownLower = new Set(baseCategories.map((c) => c.category.toLowerCase()));
  const extraCategories = Array.from(
    new Set([...categories, ...posters.map((p) => p.category)])
  )
    .filter((cat) => cat && !knownLower.has(cat.toLowerCase()))
    .map((cat) => {
      const catPosters = posters.filter(
        (p) => p.category.toLowerCase() === cat.toLowerCase()
      );
      if (catPosters.length === 0) return null;
      const sample = catPosters[0];
      return {
        category: cat,
        imageUrl: sample.imageUrl,
        alt: `${sample.title} — ${cat}`,
        count: catPosters.length,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const categoriesWithImages = [...baseCategories, ...extraCategories];

  return (
    <section
      id="collections-section"
      className="relative overflow-hidden py-8 sm:py-10 lg:py-12 bg-[#F4F0E8] atelier-paper-texture border-b border-[#24241F]/10"
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8C5E2A]">
              Explore by Theme
            </p>
            <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-normal text-[#24241F] tracking-tight">
              Browse by Category
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {categoriesWithImages.map((item, idx) => (
            <motion.button
              key={item.category}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{
                duration: 0.3,
                delay: idx * 0.03,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={() => onSelectCategory(item.category)}
              className="group text-left bg-white border border-[#24241F]/10 rounded-xs overflow-hidden hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-14px_rgba(20,20,19,0.16)] transition-all duration-200 cursor-pointer flex flex-col h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
            >
              <div className="relative aspect-[3/4] w-full bg-[#EFECE5]/55 p-2 sm:p-2.5 overflow-hidden border-b border-[#24241F]/8">
                <div className="w-full h-full rounded-xs overflow-hidden bg-[#FAF8F5] shadow-[0_6px_16px_-10px_rgba(20,20,19,0.18)] transition-transform duration-500 ease-out group-hover:scale-[1.02]">
                  <PosterArtwork
                    imageUrl={item.imageUrl}
                    title={item.alt}
                    fit="contain"
                  />
                </div>
              </div>

              <div className="p-3 sm:p-3.5 flex items-center justify-between gap-2 bg-white">
                <div className="min-w-0">
                  <h3 className="font-editorial text-sm sm:text-base font-medium text-[#24241F] truncate group-hover:text-[#173D32] transition-colors">
                    {item.category}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-medium text-[#173D32] inline-flex items-center gap-1.5">
                    <span>Explore</span>
                    {item.count > 0 && (
                      <span className="text-[#736F66] font-mono tabular-nums">
                        · {item.count} {item.count === 1 ? 'print' : 'prints'}
                      </span>
                    )}
                  </p>
                </div>
                <ArrowRight
                  className="w-4 h-4 text-[#173D32] opacity-75 group-hover:translate-x-1 transition-transform shrink-0"
                  strokeWidth={1.75}
                />
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}

interface CuratedCollectionsSectionProps {
  posters: Poster[];
  onSelectCategory: (category: PosterCategory) => void;
  onSelectPoster: (poster: Poster) => void;
}

export function CuratedCollectionsSection({
  posters,
  onSelectCategory,
  onSelectPoster,
}: CuratedCollectionsSectionProps) {
  const curatedGroups = [
    {
      id: 'gallery-automotive',
      label: 'Collector Series',
      title: 'Automotive Icons',
      description: 'Coordinated motorsport editions framed together for a striking statement wall.',
      category: 'Automotive Art' as PosterCategory,
      items: posters
        .filter(
          (p) =>
            p.category === 'Automotive Art' ||
            /lamborghini|bmw|mclaren|bugatti|nissan|supra|dodge/i.test(p.title)
        )
        .slice(0, 3),
    },
    {
      id: 'gallery-anime',
      label: 'Atelier Series',
      title: 'Anime & Manga Masterworks',
      description: 'Archival character portraits and dynamic manga splash layouts framed with black gallery matting.',
      category: 'Anime' as PosterCategory,
      items: posters
        .filter(
          (p) =>
            p.category === 'Anime' ||
            /demon slayer|luffy|gojo|saitama|zoro|akatsuki/i.test(p.title)
        )
        .slice(0, 3),
    },
    {
      id: 'gallery-heritage',
      label: 'Gallery Pairing',
      title: 'Calligraphy & Calm Form',
      description: 'Archival calligraphy paired with serene tonal studies in matching gallery frames.',
      category: 'Islamic Calligraphy' as PosterCategory,
      items: posters
        .filter(
          (p) =>
            p.category === 'Islamic Calligraphy' ||
            p.category === 'Minimalist & Abstract' ||
            /calligraphy|arabic|rabbi|bismillah/i.test(p.title)
        )
        .slice(0, 3),
    },
    {
      id: 'gallery-nature',
      label: 'Living Scapes',
      title: 'Botanical & Mountain Horizons',
      description: 'Serene alpine peaks, pine groves, and botanical studies for natural light interiors.',
      category: 'Nature & Sceneries' as PosterCategory,
      items: posters
        .filter(
          (p) =>
            p.category === 'Nature & Sceneries' ||
            /pine|mountain|autumn|tree|forest|lake|crescent/i.test(p.title)
        )
        .slice(0, 3),
    },
  ]
    .filter((g) => g.items.length >= 2)
    .map((g) => ({
      ...g,
      totalPricePkr: g.items.reduce((sum, p) => sum + p.basePricePkr, 0),
    }));

  if (curatedGroups.length === 0) return null;

  return (
    <section
      id="curated-collections"
      className="relative overflow-hidden py-8 sm:py-10 lg:py-12 bg-[#FAF8F3] atelier-paper-texture border-b border-[#24241F]/10"
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8C5E2A]">
              Art-Directed Pairings
            </p>
            <h2 className="mt-1 font-editorial text-2xl sm:text-3xl lg:text-4xl font-normal text-[#24241F] tracking-tight">
              Curated Collections
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#524F47]">
              Harmonious multi-piece arrangements curated by our studio printmaker for instant gallery walls.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
          {curatedGroups.map((group) => (
            <article
              key={group.id}
              className="group flex flex-col h-full bg-white border border-[#24241F]/10 rounded-xs overflow-hidden transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-14px_rgba(20,20,19,0.18)]"
            >
              {/* Complete Framed Poster Arrangement */}
              <div className="relative aspect-[16/10] w-full bg-[#EFECE5] p-3.5 sm:p-5 overflow-hidden flex items-center justify-center border-b border-[#24241F]/8">
                <div
                  className={`w-full h-full grid gap-2.5 sm:gap-3.5 items-center justify-center ${
                    group.items.length <= 2 ? 'grid-cols-2 max-w-md mx-auto' : 'grid-cols-3'
                  }`}
                >
                  {group.items.map((item, idx) => {
                    const centerLift =
                      group.items.length === 3 && idx === 1
                        ? 'group-hover:-translate-y-1.5 group-hover:scale-[1.03]'
                        : 'group-hover:-translate-y-0.5';
                    return (
                      <button
                        key={`${group.id}-${item.id}`}
                        type="button"
                        onClick={() => onSelectPoster(item)}
                        aria-label={`View ${item.title}`}
                        className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
                      >
                        <div
                          className={`bg-[#1C1C1A] p-1 sm:p-1.5 shadow-[0_12px_24px_-10px_rgba(20,20,19,0.32)] transition-transform duration-500 ease-out ${centerLift}`}
                        >
                          <div className="bg-[#FAF8F5] p-1">
                            <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFECE5]">
                              <PosterArtwork
                                imageUrl={item.imageUrl}
                                title={item.title}
                                fit="contain"
                              />
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collection Name, Short Description, Price & Explore Collection Button */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 bg-white">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756E]">
                    {group.label} · {group.items.length} Prints
                  </p>
                  <h3 className="mt-1 font-editorial text-lg sm:text-xl font-medium text-[#24241F] leading-snug line-clamp-1 group-hover:text-[#173D32] transition-colors">
                    {group.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#524F47] line-clamp-2">
                    {group.description}
                  </p>
                </div>

                <div className="mt-auto pt-3 flex items-center justify-between gap-3 border-t border-[#24241F]/8">
                  <div className="flex items-baseline gap-2 tabular-nums">
                    {group.items.some((p) => p.basePricePkr <= 0) ? (
                      <span className="text-xs sm:text-sm font-medium text-[#8C5E2A]">
                        Price on Request
                      </span>
                    ) : (
                      <span className="text-base sm:text-[17px] font-semibold text-[#173D32]">
                        {formatPrice(group.totalPricePkr)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectCategory(group.category)}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-4 py-2 text-xs font-medium bg-[#173D32] text-white rounded-xs hover:bg-[#112E25] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
                  >
                    <span>Explore Collection</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

interface PromotionalCollectionSectionProps {
  promo: HomepagePromoConfig;
  posters: Poster[];
  wishlistIds: string[];
  showDiscounts?: boolean;
  onToggleWishlist: (posterId: string) => void;
  onAddToBag: (poster: Poster) => void;
  onViewDetails: (poster: Poster) => void;
  onOpenShop: () => void;
  onOpenBuildSet: () => void;
}

export function PromotionalCollectionSection({
  promo,
  posters,
  wishlistIds,
  showDiscounts = false,
  onToggleWishlist,
  onAddToBag,
  onViewDetails,
  onOpenShop,
  onOpenBuildSet,
}: PromotionalCollectionSectionProps) {
  if (!promo.enabled || posters.length === 0) {
    return null;
  }

  return (
    <section className="relative overflow-hidden py-6 sm:py-8 lg:py-10 bg-[#FAF8F3] atelier-paper-texture border-b border-[#24241F]/10">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8C5E2A]">
              {promo.eyebrow || 'Studio Spotlight'}
            </p>
            <h2 className="mt-1 font-editorial text-2xl sm:text-3xl lg:text-4xl font-normal text-[#24241F] tracking-tight">
              {promo.heading}
            </h2>
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onOpenBuildSet}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C5E2A] underline underline-offset-4 decoration-[#8C5E2A]/35 hover:decoration-[#8C5E2A] whitespace-nowrap cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Build a Wall Set</span>
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="text-xs font-medium text-[#173D32] underline underline-offset-4 decoration-[#173D32]/35 hover:decoration-[#173D32] whitespace-nowrap cursor-pointer"
            >
              Browse Full Catalog
            </button>
          </div>
        </div>

        <motion.div
          variants={posterGridVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-7"
        >
          {posters.map((poster) => (
            <PosterCard
              key={`promo-${poster.id}`}
              poster={poster}
              isWishlisted={wishlistIds.includes(poster.id)}
              showDiscounts={showDiscounts}
              onToggleWishlist={onToggleWishlist}
              onAddToBag={onAddToBag}
              onViewDetails={onViewDetails}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

interface FeaturedGallerySetsSectionProps {
  posters: Poster[];
  sets: PosterSet[];
  showDiscounts?: boolean;
  onSelectCategory?: (category: PosterCategory) => void;
  onSelectPoster?: (poster: Poster) => void;
  onSelectSet: (posterSet: PosterSet) => void;
  onOpenBuildSet: () => void;
}

export function FeaturedGallerySetsSection({
  posters,
  sets,
  showDiscounts = false,
  onSelectSet,
  onOpenBuildSet,
}: FeaturedGallerySetsSectionProps) {
  if (sets.length === 0) return null;

  return (
    <section
      id="gallery-sets"
      className="relative overflow-hidden py-8 sm:py-10 lg:py-12 bg-[#F4F0E8] atelier-paper-texture border-b border-[#24241F]/10"
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8C5E2A]">
              Multi-Frame Wall Sets
            </p>
            <h2 className="mt-1 font-editorial text-2xl sm:text-3xl lg:text-4xl font-normal text-[#24241F] tracking-tight">
              Featured Gallery Sets
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#524F47]">
              Complete framed collections designed to hang together, with pre-configured multi-poster savings.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenBuildSet}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D32] underline underline-offset-4 decoration-[#173D32]/35 hover:decoration-[#173D32] whitespace-nowrap cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Build Custom Wall Set</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
          {sets.slice(0, 6).map((s) => (
            <PosterSetCard
              key={`featured-set-${s.id}`}
              posterSet={s}
              posters={posters}
              showDiscounts={showDiscounts}
              onViewSet={onSelectSet}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// Backward compatible export for any existing references
export const FeaturedCollectionsSection = FeaturedGallerySetsSection;

interface FinalBrandStatementSectionProps {
  posters?: Poster[];
  settings?: WebsiteSettings;
  onExploreShop: () => void;
  onOpenCustomStudio?: () => void;
  onSelectPoster?: (poster: Poster) => void;
}

export function FinalBrandStatementSection({
  posters = [],
  settings = DEFAULT_WEBSITE_SETTINGS,
  onExploreShop,
  onOpenCustomStudio,
  onSelectPoster,
}: FinalBrandStatementSectionProps) {
  const showcasePoster = posters.find((p) => p.featured) || posters[0];
  const companionPoster =
    posters.find((p) => p.id !== showcasePoster?.id && p.imageUrl) || posters[1];

  return (
    <section
      id="brand-statement"
      className="relative overflow-hidden py-10 sm:py-14 lg:py-16 bg-[#FAF8F3] atelier-paper-texture border-b border-[#24241F]/10"
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Visual Gallery Pair */}
          <div className="lg:col-span-6">
            {showcasePoster ? (
              <div className="relative bg-[#EFECE5] p-4 sm:p-6 rounded-xs border border-[#24241F]/10">
                <div className="grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-7">
                    <button
                      type="button"
                      onClick={() => onSelectPoster?.(showcasePoster)}
                      className="block w-full bg-[#1C1C1A] p-2 sm:p-2.5 shadow-[0_20px_40px_-14px_rgba(20,20,19,0.35)] transition-transform duration-300 hover:-translate-y-1 cursor-pointer text-left"
                    >
                      <div className="bg-[#FAF8F5] p-2">
                        <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFECE5]">
                          <PosterArtwork
                            imageUrl={showcasePoster.imageUrl}
                            title={showcasePoster.title}
                            fit="contain"
                          />
                        </div>
                      </div>
                    </button>
                  </div>
                  {companionPoster && (
                    <div className="col-span-5">
                      <button
                        type="button"
                        onClick={() => onSelectPoster?.(companionPoster)}
                        className="block w-full bg-[#1C1C1A] p-1.5 sm:p-2 shadow-[0_16px_32px_-12px_rgba(20,20,19,0.3)] transition-transform duration-300 hover:-translate-y-1 cursor-pointer text-left"
                      >
                        <div className="bg-[#FAF8F5] p-1.5">
                          <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFECE5]">
                            <PosterArtwork
                              imageUrl={companionPoster.imageUrl}
                              title={companionPoster.title}
                              fit="contain"
                            />
                          </div>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Right Quiet Curatorial Statement & 3 Pillars */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8C5E2A]">
              Vellum &amp; Frame Studio
            </p>
            <h2 className="mt-2 font-editorial text-2xl sm:text-3xl lg:text-[2.25rem] leading-[1.12] font-normal text-[#24241F] tracking-tight text-balance">
              Art Handcrafted for Intentional Spaces.
            </h2>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#524F47] max-w-lg">
              Every edition is printed on 310gsm archival cotton rag, paired with custom studio framing, and dispatched nationwide with insured tracking.
            </p>

            {/* 3 Quiet Craft Highlights (Clean Unboxed Typography, Zero Pills) */}
            <div className="mt-6 pt-5 border-t border-[#24241F]/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs font-semibold text-[#24241F]">310gsm Cotton Rag</p>
                <p className="mt-1 text-[11px] text-[#78756E] leading-relaxed">
                  Acid-free museum paper with fade-resistant pigment inks.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#24241F]">Signature Frames</p>
                <p className="mt-1 text-[11px] text-[#78756E] leading-relaxed">
                  Solid timber gallery profiles with glare-reduced acrylic.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#24241F]">Insured Transit</p>
                <p className="mt-1 text-[11px] text-[#78756E] leading-relaxed">
                  Reinforced corner-protected packaging door-to-door.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onExploreShop}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium bg-[#173D32] text-white rounded-xs hover:bg-[#112E25] transition-all whitespace-nowrap cursor-pointer shadow-xs"
              >
                <span>Explore Full Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {onOpenCustomStudio && (
                <button
                  type="button"
                  onClick={onOpenCustomStudio}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#24241F] underline underline-offset-4 decoration-[#24241F]/30 hover:text-[#173D32] hover:decoration-[#173D32] whitespace-nowrap cursor-pointer"
                >
                  <span>Custom Studio Commissions</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Backward compatible export for BrandStorySection
export const BrandStorySection = FinalBrandStatementSection;

interface FooterProps {
  settings?: WebsiteSettings;
  isAdminLoggedIn?: boolean;
  onNavigate: (target: ActiveSection) => void;
}

export function Footer({
  settings = DEFAULT_WEBSITE_SETTINGS,
  isAdminLoggedIn = false,
  onNavigate,
}: FooterProps) {
  const siteName = settings.siteName || DEFAULT_WEBSITE_SETTINGS.siteName;
  const businessName = settings.businessName || siteName;
  const footerText = settings.footerText || DEFAULT_WEBSITE_SETTINGS.footerText;
  const contactEmail = settings.contactEmail || DEFAULT_WEBSITE_SETTINGS.contactEmail;
  const whatsappNumber = settings.whatsappNumber || WHATSAPP_NUMBER;
  const whatsappDisplay = settings.whatsappDisplay || WHATSAPP_DISPLAY;
  const studioAddress = settings.address || STUDIO_PICKUP_ADDRESS;
  const studioHours = settings.studioHours || DEFAULT_WEBSITE_SETTINGS.studioHours;
  const whatsappUrl =
    settings.socialLinks?.whatsapp?.trim() ||
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      `Hello ${siteName}, I would like to inquire about an artwork or multi-poster set.`
    )}`;
  const instagramUrl = settings.socialLinks?.instagram?.trim();
  const pinterestUrl = settings.socialLinks?.pinterest?.trim();

  return (
    <footer className="bg-[#181816] text-[#F4F0E8] border-t border-white/10 pt-8 pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8 pb-6 border-b border-white/12">
          {/* Brand */}
          <div className="lg:col-span-4">
            <span className="font-editorial text-2xl font-medium tracking-tight text-white">
              {siteName}
            </span>
            <p className="mt-2.5 text-xs leading-relaxed text-[#B5B1A8] max-w-xs">
              {footerText}
            </p>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#C5A47E]">
              Explore
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs text-[#D6D3CB]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Shop All Prints
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('collections')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Categories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('custom-studio')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Custom Studio
                </button>
              </li>
            </ul>
          </div>

          {/* Shopping Links */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#C5A47E]">
              Shopping &amp; Care
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs text-[#D6D3CB]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Track an Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('account')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Account &amp; Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('policies')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  FAQ &amp; Delivery Policy
                </button>
              </li>
              {isAdminLoggedIn && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('seller')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Admin Dashboard
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#C5A47E]">
              Contact &amp; Social
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs text-[#D6D3CB]">
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#C5A47E] shrink-0" />
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono hover:text-white transition-colors"
                >
                  {whatsappDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#C5A47E] shrink-0" />
                <a
                  href={`mailto:${contactEmail}`}
                  className="hover:text-white transition-colors"
                >
                  {contactEmail}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 mt-0.5 text-[#C5A47E] shrink-0" />
                <span>{studioAddress}</span>
              </li>
              <li className="pt-2 flex items-center gap-4 text-xs font-medium text-white">
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 decoration-white/30 hover:decoration-white"
                  >
                    Instagram
                  </a>
                )}
                {pinterestUrl && (
                  <a
                    href={pinterestUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 decoration-white/30 hover:decoration-white"
                  >
                    Pinterest
                  </a>
                )}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 decoration-white/30 hover:decoration-white"
                >
                  WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#8C8880]">
          <p>© {new Date().getFullYear()} {businessName}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <p>{studioHours} · Home Delivery &amp; Studio Pickup</p>
            <button
              type="button"
              onClick={() => onNavigate('seller')}
              className="px-3 py-1.5 text-[11px] font-medium text-[#D6D3CB] border border-white/15 rounded-xs hover:text-white hover:border-white/40 transition-colors cursor-pointer"
            >
              {isAdminLoggedIn ? 'Admin Dashboard' : 'Admin'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
