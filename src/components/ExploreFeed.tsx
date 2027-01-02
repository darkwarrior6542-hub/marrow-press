import { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatPrice, Poster, PosterCategory, POSTER_CATEGORIES } from '../types';
import { PosterArtwork } from './PosterArtwork';
import { posterGridVariants } from './PosterCard';

interface ExploreFeedProps {
  posters: Poster[];
  wishlistIds: string[];
  initialCategory?: string;
  onViewDetails: (poster: Poster) => void;
  onToggleWishlist: (posterId: string) => void;
  onBackToHome: () => void;
}

const ITEMS_PER_PAGE = 12;

export function ExploreFeed({
  posters,
  wishlistIds: _wishlistIds,
  initialCategory = 'All',
  onViewDetails,
  onToggleWishlist: _onToggleWishlist,
  onBackToHome,
}: ExploreFeedProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [currentPage, setCurrentPage] = useState(1);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory]);

  const filteredPosters = useMemo(() => {
    let list = [...posters];

    if (selectedCategory && selectedCategory !== 'All') {
      list = list.filter(
        (p) => p.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.artist && p.artist.toLowerCase().includes(q))
      );
    }

    return list;
  }, [posters, selectedCategory, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPosters.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedPosters = useMemo(() => {
    const start = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredPosters.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPosters, safeCurrentPage]);

  const hasActiveFilters = searchQuery.trim() !== '' || selectedCategory !== 'All';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setCurrentPage(1);
  };

  return (
    <section className="relative overflow-hidden py-10 sm:py-14 lg:py-18 bg-[#F4F0E8] atelier-paper-texture min-h-[80vh]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-1/4 w-[38rem] h-[38rem] rounded-full bg-[#A58A61]/10 blur-[130px]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <div className="mb-6">
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#524F47] hover:text-[#173D32] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Gallery Home</span>
          </button>
        </div>

        {/* Section Header */}
        <div className="max-w-2xl mb-8">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8C5E2A]">
            Continuous Discovery Feed
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl lg:text-5xl font-normal text-[#24241F] tracking-tight">
            Explore All Artwork
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#524F47] leading-relaxed">
            Browse our complete portfolio of archival museum-grade posters and framed editions. Click any artwork to inspect framing options and details.
          </p>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="bg-white border border-[#24241F]/10 rounded-xs p-4 sm:p-5 mb-8 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#736F66]">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search artwork by title, genre, or keyword..."
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FAF8F5] border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#173D32] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[#736F66] hover:text-[#24241F] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Results count & Clear */}
            <div className="flex items-center justify-between md:justify-end gap-3 text-xs text-[#524F47]">
              <span className="font-mono tabular-nums">
                {filteredPosters.length} {filteredPosters.length === 1 ? 'artwork' : 'artworks'} found
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[#173D32] font-medium underline underline-offset-4 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-t border-[#24241F]/8 pt-3">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#173D32] text-white shadow-xs'
                  : 'bg-[#FAF8F5] text-[#524F47] hover:text-[#24241F] hover:bg-[#EFECE5] border border-[#24241F]/10'
              }`}
            >
              All Artworks ({posters.length})
            </button>
            {POSTER_CATEGORIES.map((cat) => {
              const count = posters.filter((p) => p.category.toLowerCase() === cat.toLowerCase()).length;
              if (count === 0) return null;
              const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#173D32] text-white shadow-xs'
                      : 'bg-[#FAF8F5] text-[#524F47] hover:text-[#24241F] hover:bg-[#EFECE5] border border-[#24241F]/10'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Gallery Feed Grid */}
        {filteredPosters.length === 0 ? (
          <div className="bg-white border border-[#24241F]/10 rounded-xs p-12 text-center my-6 space-y-3">
            <p className="font-editorial text-xl font-medium text-[#24241F]">No artworks match your criteria</p>
            <p className="text-xs text-[#524F47] max-w-sm mx-auto">
              Try searching with different keywords or select a different art category above.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#173D32] text-white rounded-xs hover:bg-[#112E25] cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <motion.div
              variants={posterGridVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8"
            >
              {paginatedPosters.map((poster) => {
                const isOutOfStock = poster.stock <= 0;
                const isPricePending = poster.basePricePkr <= 0;
                return (
                  <motion.article
                    key={`explore-${poster.id}`}
                    layout
                    className="group flex flex-col h-full bg-white border border-[#24241F]/10 rounded-xs overflow-hidden transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_18px_36px_-14px_rgba(20,20,19,0.2)]"
                  >
                    {/* Image Area - Image First, Large, Uncropped */}
                    <div className="relative aspect-[3/4] w-full bg-[#F5F2EB] p-2.5 sm:p-3 overflow-hidden border-b border-[#24241F]/8">
                      <button
                        type="button"
                        onClick={() => onViewDetails(poster)}
                        aria-label={`View artwork: ${poster.title}`}
                        className="w-full h-full block rounded-xs overflow-hidden bg-[#FAF8F5] shadow-[0_6px_18px_-10px_rgba(20,20,19,0.22)] transition-transform duration-500 ease-out group-hover:scale-[1.02] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
                      >
                        <PosterArtwork
                          imageUrl={poster.imageUrl}
                          title={poster.title}
                          fit="contain"
                        />
                      </button>

                      {poster.featured && (
                        <span className="absolute top-3 left-3 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-widest text-[#173D32] bg-[#FAF8F5]/95 border border-[#173D32]/25 rounded-xs pointer-events-none shadow-xs">
                          Featured
                        </span>
                      )}
                    </div>

                    {/* Minimal Information Footprint */}
                    <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2 bg-white">
                      <div
                        onClick={() => onViewDetails(poster)}
                        className="cursor-pointer"
                      >
                        <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756E] truncate">
                          {poster.category}
                        </p>
                        <h3
                          className="mt-0.5 font-editorial text-[13px] sm:text-[15px] font-medium text-[#24241F] leading-snug truncate group-hover:text-[#173D32] transition-colors"
                          title={poster.title}
                        >
                          {poster.title}
                        </h3>

                        <div className="mt-1 flex items-baseline justify-between gap-2 tabular-nums">
                          {isOutOfStock ? (
                            <span className="text-[11px] font-medium text-[#991B1B]">Sold Out</span>
                          ) : isPricePending ? (
                            <span className="text-[11px] font-medium text-[#8C5E2A]">
                              Price on Request
                            </span>
                          ) : (
                            <span className="text-xs sm:text-[14px] font-semibold text-[#173D32]">
                              {formatPrice(poster.basePricePkr)}
                            </span>
                          )}
                          <span className="text-[11px] font-medium text-[#524F47] group-hover:text-[#173D32] underline underline-offset-4 decoration-[#24241F]/20 group-hover:decoration-[#173D32] transition-colors">
                            View Artwork
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-12 pt-6 border-t border-[#24241F]/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-[#524F47] font-mono tabular-nums">
                  Showing page <span className="font-semibold text-[#24241F]">{safeCurrentPage}</span> of <span className="font-semibold text-[#24241F]">{totalPages}</span> ({filteredPosters.length} total artworks)
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeCurrentPage <= 1}
                    onClick={() => {
                      setCurrentPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-[#24241F] border border-[#24241F]/20 rounded-xs hover:bg-[#FAF8F5] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-xs"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous Page</span>
                  </button>

                  <div className="hidden sm:flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          setCurrentPage(num);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`w-8 h-8 text-xs font-mono rounded-xs transition-colors cursor-pointer ${
                          num === safeCurrentPage
                            ? 'bg-[#173D32] text-white font-semibold'
                            : 'bg-white text-[#524F47] border border-[#24241F]/15 hover:bg-[#FAF8F5] hover:text-[#24241F]'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={safeCurrentPage >= totalPages}
                    onClick={() => {
                      setCurrentPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#173D32] text-white rounded-xs hover:bg-[#112E25] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-xs"
                  >
                    <span>Next Page</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
