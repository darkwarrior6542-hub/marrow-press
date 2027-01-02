import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ALL_ORIENTATIONS,
  HOMEPAGE_FEED_PAGE_SIZE,
  Poster,
  PosterOrientation,
} from '../types';
import { PosterCard, posterGridVariants } from './PosterCard';

type FeedSortOption = 'feed' | 'newest' | 'popularity' | 'price-asc' | 'price-desc';
type FeedPriceRange = 'all' | 'under-300' | '300-400' | '400-plus';

interface HomepageGalleryFeedProps {
  feedPosters: Poster[];
  categories: string[];
  wishlistIds: string[];
  showDiscounts?: boolean;
  loading?: boolean;
  onToggleWishlist: (posterId: string) => void;
  onAddToBag: (poster: Poster) => void;
  onViewDetails: (poster: Poster) => void;
}

export function HomepageGalleryFeed({
  feedPosters,
  categories,
  wishlistIds,
  showDiscounts = false,
  loading = false,
  onToggleWishlist,
  onAddToBag,
  onViewDetails,
}: HomepageGalleryFeedProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [priceRange, setPriceRange] = useState<FeedPriceRange>('all');
  const [orientationFilter, setOrientationFilter] = useState<PosterOrientation | 'All'>('All');
  const [sortBy, setSortBy] = useState<FeedSortOption>('feed');
  const [currentPage, setCurrentPage] = useState(1);

  const feedTopRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, priceRange, orientationFilter, sortBy]);

  const availableCategories = useMemo(() => {
    const fromPosters = feedPosters.map((p) => p.category).filter(Boolean);
    return Array.from(new Set([...categories, ...fromPosters]));
  }, [categories, feedPosters]);

  const filteredPosters = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = feedPosters.filter((p) => {
      let catMatch =
        selectedCategory === 'All' ||
        p.category.toLowerCase() === selectedCategory.toLowerCase();

      if (!catMatch && selectedCategory === 'Automotive Art') {
        catMatch = /lamborghini|car|porsche|ferrari|motorsport|auto|bmw|mclaren|bugatti|nissan|supra|dodge|pagani/i.test(
          `${p.category} ${p.title} ${p.description}`
        );
      } else if (!catMatch && selectedCategory === 'Nature & Sceneries') {
        catMatch =
          p.category === 'Botanical' ||
          /mountain|alpine|sea|sun|eucalyptus|botanical|landscape|scenery|crescent|moon|pine|horses/i.test(
            `${p.category} ${p.title} ${p.description}`
          );
      } else if (!catMatch && selectedCategory === 'Minimalist & Abstract') {
        catMatch =
          p.category === 'Modernist' ||
          p.category === 'Exhibition' ||
          p.category === 'Architecture' ||
          /modernist|exhibition|bergmodernismus|abstract|minimal|geometry|amber sun|architecture/i.test(
            `${p.category} ${p.title} ${p.description}`
          );
      } else if (!catMatch && selectedCategory === 'Modern Wall Decor') {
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

      const orientationMatch =
        orientationFilter === 'All' ||
        (p.orientation || 'Portrait') === orientationFilter;

      const textMatch =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        (p.artist && p.artist.toLowerCase().includes(query)) ||
        (p.description && p.description.toLowerCase().includes(query));

      return catMatch && priceMatch && orientationMatch && textMatch;
    });

    if (sortBy === 'newest') {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    if (sortBy === 'popularity') {
      return [...list].sort((a, b) => {
        const scoreA = (a.salesCount ?? 0) * 3 + (a.viewsCount ?? 0);
        const scoreB = (b.salesCount ?? 0) * 3 + (b.viewsCount ?? 0);
        return scoreB - scoreA;
      });
    }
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
    return list;
  }, [feedPosters, selectedCategory, priceRange, orientationFilter, searchQuery, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPosters.length / HOMEPAGE_FEED_PAGE_SIZE)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * HOMEPAGE_FEED_PAGE_SIZE;
  const paginatedPosters = useMemo(
    () => filteredPosters.slice(startIndex, startIndex + HOMEPAGE_FEED_PAGE_SIZE),
    [filteredPosters, startIndex]
  );

  const remainingCount = Math.max(
    0,
    filteredPosters.length - (startIndex + paginatedPosters.length)
  );
  const nextPageCount = Math.min(HOMEPAGE_FEED_PAGE_SIZE, remainingCount);

  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (priceRange !== 'all' ? 1 : 0) +
    (orientationFilter !== 'All' ? 1 : 0) +
    (searchQuery.trim() !== '' ? 1 : 0) +
    (sortBy !== 'feed' ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedCategory('All');
    setPriceRange('all');
    setOrientationFilter('All');
    setSearchQuery('');
    setSortBy('feed');
    setCurrentPage(1);
  };

  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(clamped);
    feedTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="drawing-feed"
      ref={feedTopRef}
      className="relative py-6 sm:py-8 lg:py-10 bg-[#FAF8F3] atelier-paper-texture border-b border-[#24241F]/10 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Top Feed Header + Existing Filter Icon & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#24241F]/10">
          <div className="flex items-baseline gap-3 flex-wrap">
            <h2 className="font-editorial text-2xl sm:text-3xl font-normal text-[#24241F] tracking-tight">
              Drawings &amp; Posters
            </h2>
            <span className="text-xs font-mono text-[#736F66] tabular-nums">
              {filteredPosters.length === 0
                ? '0 artworks'
                : `${startIndex + 1}–${startIndex + paginatedPosters.length} of ${filteredPosters.length} · Page ${safeCurrentPage} of ${totalPages}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-[#173D32] underline underline-offset-4 mr-1 cursor-pointer"
              >
                Reset ({activeFilterCount})
              </button>
            )}

            <button
              type="button"
              onClick={() => setFilterOpen((prev) => !prev)}
              aria-expanded={filterOpen}
              aria-controls="feed-filter-panel"
              className={`inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-xs border transition-colors cursor-pointer ${
                filterOpen || activeFilterCount > 0
                  ? 'bg-[#173D32] text-white border-[#173D32]'
                  : 'bg-white text-[#24241F] border-[#24241F]/15 hover:border-[#173D32]/50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-mono bg-[#A58A61] text-white rounded-xs tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Compact Collapsible Filter Drawer */}
        <AnimatePresence initial={false}>
          {filterOpen && (
            <motion.div
              id="feed-filter-panel"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-4 p-3.5 sm:p-4 bg-white border border-[#24241F]/12 rounded-xs shadow-xs space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {/* Search */}
                  <div className="relative lg:col-span-2">
                    <label htmlFor="feed-search-input" className="sr-only">
                      Search drawings and posters
                    </label>
                    <Search className="w-3.5 h-3.5 text-[#736F66] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="feed-search-input"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by title, theme, or keyword..."
                      className="w-full pl-8.5 pr-8 py-2 text-xs bg-[#FAF8F5] border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#173D32]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#736F66] hover:text-[#24241F] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Category */}
                  <div>
                    <label htmlFor="feed-category-select" className="sr-only">
                      Filter by category
                    </label>
                    <select
                      id="feed-category-select"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#173D32]"
                    >
                      <option value="All">Category: All ({feedPosters.length})</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Price & Orientation */}
                  <div>
                    <label htmlFor="feed-price-select" className="sr-only">
                      Filter by price
                    </label>
                    <select
                      id="feed-price-select"
                      value={priceRange}
                      onChange={(e) => setPriceRange(e.target.value as FeedPriceRange)}
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#173D32]"
                    >
                      <option value="all">Price: All</option>
                      <option value="under-300">Under PKR 300</option>
                      <option value="300-400">PKR 300 – 400</option>
                      <option value="400-plus">PKR 400+</option>
                    </select>
                  </div>

                  {/* Sort */}
                  <div>
                    <label htmlFor="feed-sort-select" className="sr-only">
                      Sort drawings
                    </label>
                    <select
                      id="feed-sort-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as FeedSortOption)}
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#173D32]"
                    >
                      <option value="feed">Order: Studio Curated</option>
                      <option value="newest">Sort: Newest</option>
                      <option value="popularity">Sort: Popularity</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                    </select>
                  </div>
                </div>

                {/* Compact Orientation & Quick Category Chips */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#24241F]/8">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#736F66] mr-1">
                      Format:
                    </span>
                    {(['All', ...ALL_ORIENTATIONS] as const).map((orient) => (
                      <button
                        key={orient}
                        type="button"
                        onClick={() => setOrientationFilter(orient)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-xs transition-colors cursor-pointer ${
                          orientationFilter === orient
                            ? 'bg-[#173D32] text-white'
                            : 'bg-[#FAF8F5] text-[#524F47] border border-[#24241F]/12 hover:text-[#24241F]'
                        }`}
                      >
                        {orient}
                      </button>
                    ))}
                  </div>

                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-medium text-[#991B1B] hover:underline cursor-pointer"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Image-First Symmetrical Feed (One Product Per Row Across Screen Width) */}
        {loading ? (
          <div className="mt-8 flex flex-col space-y-10 sm:space-y-14 max-w-3xl lg:max-w-4xl mx-auto">
            {Array.from({ length: 6 }, (_, idx) => (
              <div
                key={`skel-${idx}`}
                className="w-full aspect-[4/3] sm:aspect-[16/10] rounded-xs bg-[#EAE6DC] animate-pulse"
              />
            ))}
          </div>
        ) : filteredPosters.length === 0 ? (
          <div className="mt-8 bg-white border border-[#24241F]/10 rounded-xs p-10 text-center space-y-3">
            <p className="font-editorial text-xl text-[#24241F]">
              No matching drawings found
            </p>
            <p className="text-xs text-[#524F47] max-w-sm mx-auto">
              Clear your filters or search query to browse all available artwork.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#173D32] text-white rounded-xs hover:bg-[#112E25] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <motion.div
              key={`page-${safeCurrentPage}-${selectedCategory}-${priceRange}-${orientationFilter}-${sortBy}-${searchQuery}`}
              variants={posterGridVariants}
              initial="hidden"
              animate="visible"
              className="mt-8 flex flex-col space-y-12 sm:space-y-16 max-w-3xl lg:max-w-4xl mx-auto"
            >
              {paginatedPosters.map((poster) => (
                <PosterCard
                  key={`feed-${poster.id}`}
                  poster={poster}
                  variant="gallery"
                  isWishlisted={wishlistIds.includes(poster.id)}
                  showDiscounts={showDiscounts}
                  onToggleWishlist={onToggleWishlist}
                  onAddToBag={onAddToBag}
                  onViewDetails={onViewDetails}
                />
              ))}
            </motion.div>

            {/* Clear Bottom Pagination & Continuation Prompt */}
            <div className="mt-8 sm:mt-10 pt-6 border-t border-[#24241F]/12 space-y-5">
              {/* Continuation Callout so visitor always knows more drawings exist */}
              {remainingCount > 0 ? (
                <div className="bg-[#F4F0E8] border border-[#A58A61]/35 rounded-xs p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-editorial text-base sm:text-lg font-medium text-[#141413]">
                      {remainingCount} more {remainingCount === 1 ? 'drawing' : 'drawings'} remaining in the gallery
                    </p>
                    <p className="mt-0.5 text-xs text-[#524F47]">
                      You are viewing Page {safeCurrentPage} of {totalPages}. Continue to Page {safeCurrentPage + 1} to explore {nextPageCount} more artworks.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => goToPage(safeCurrentPage + 1)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium bg-[#173D32] text-white rounded-xs hover:bg-[#112E25] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    <span>Explore Page {safeCurrentPage + 1} ({nextPageCount} more)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="bg-[#F4F0E8] border border-[#24241F]/10 rounded-xs px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#524F47]">
                  <span>
                    Showing final drawings ({startIndex + 1}–{filteredPosters.length} of {filteredPosters.length} total artworks).
                  </span>
                  {totalPages > 1 && (
                    <button
                      type="button"
                      onClick={() => goToPage(1)}
                      className="font-medium text-[#173D32] underline underline-offset-4 cursor-pointer"
                    >
                      Back to Page 1
                    </button>
                  )}
                </div>
              )}

              {/* Classic Page 1, Page 2, Previous & Next Controls */}
              {totalPages > 1 && (
                <nav
                  aria-label="Drawings pagination"
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <p className="text-xs font-mono text-[#524F47] tabular-nums">
                    Page <strong className="text-[#141413]">{safeCurrentPage}</strong> of{' '}
                    <strong className="text-[#141413]">{totalPages}</strong> · {HOMEPAGE_FEED_PAGE_SIZE} per page
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      disabled={safeCurrentPage <= 1}
                      onClick={() => goToPage(safeCurrentPage - 1)}
                      className="inline-flex items-center gap-1 px-3 min-h-[38px] text-xs font-medium bg-white text-[#24241F] border border-[#24241F]/18 rounded-xs hover:bg-[#F4F0E8] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                        const isActive = pageNum === safeCurrentPage;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            aria-current={isActive ? 'page' : undefined}
                            onClick={() => goToPage(pageNum)}
                            className={`min-w-[38px] min-h-[38px] px-2.5 text-xs font-mono rounded-xs transition-colors cursor-pointer tabular-nums ${
                              isActive
                                ? 'bg-[#173D32] text-white font-semibold'
                                : 'bg-white text-[#524F47] border border-[#24241F]/15 hover:bg-[#F4F0E8] hover:text-[#24241F]'
                            }`}
                          >
                            Page {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={safeCurrentPage >= totalPages}
                      onClick={() => goToPage(safeCurrentPage + 1)}
                      className="inline-flex items-center gap-1 px-3.5 min-h-[38px] text-xs font-medium bg-[#173D32] text-white rounded-xs hover:bg-[#112E25] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </nav>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
