import { useState } from 'react';
import { Check, Heart, ShoppingBag } from 'lucide-react';
import { motion, type Variants } from 'motion/react';
import { formatPrice, Poster } from '../types';
import { PosterArtwork } from './PosterArtwork';

export const posterGridVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.035,
      delayChildren: 0.02,
    },
  },
};

export const posterCardVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 10,
    scale: 0.99,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.3,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  exit: {
    opacity: 0,
    y: 6,
    scale: 0.99,
    transition: {
      duration: 0.16,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

interface PosterCardProps {
  poster: Poster;
  onViewDetails: (poster: Poster) => void;
  onAddToBag?: (poster: Poster) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (posterId: string) => void;
  showDiscounts?: boolean;
  variant?: 'default' | 'gallery';
}

export function PosterCard({
  poster,
  onViewDetails,
  onAddToBag,
  isWishlisted = false,
  onToggleWishlist,
  showDiscounts = false,
  variant = 'default',
}: PosterCardProps) {
  const [added, setAdded] = useState(false);
  const isOutOfStock = poster.stock <= 0;
  const isPricePending = poster.basePricePkr <= 0;
  const hasDiscount =
    showDiscounts &&
    !isPricePending &&
    typeof poster.originalPricePkr === 'number' &&
    poster.originalPricePkr > poster.basePricePkr;
  const discountPercent = hasDiscount
    ? Math.round(
        ((poster.originalPricePkr! - poster.basePricePkr) /
          poster.originalPricePkr!) *
          100
      )
    : 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock || isPricePending || !onAddToBag) return;
    onAddToBag(poster);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  if (variant === 'gallery') {
    return (
      <motion.article
        layout
        variants={posterCardVariants}
        className="group flex flex-col w-full bg-white border border-[#24241F]/10 rounded-xs overflow-hidden transition-all duration-300 ease-out hover:shadow-[0_20px_40px_-16px_rgba(20,20,19,0.18)]"
      >
        {/* Large Horizontal Display Area Across Available Width (Zero cropping) */}
        <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] max-h-[580px] bg-[#F5F2EB] p-3 sm:p-6 overflow-hidden flex items-center justify-center">
          <button
            type="button"
            onClick={() => onViewDetails(poster)}
            aria-label={`View artwork: ${poster.title}`}
            className="w-full h-full flex items-center justify-center rounded-xs overflow-hidden bg-[#FAF8F5] transition-transform duration-500 ease-out group-hover:scale-[1.015] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
          >
            <PosterArtwork
              imageUrl={poster.imageUrl}
              title={poster.title}
              fit="contain"
            />
          </button>

          {/* Top-Left Corner: Small, elegant label for Sets */}
          {poster.isSet && (
            <span className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 px-2.5 py-1 text-[11px] font-mono tracking-widest uppercase font-semibold text-white bg-[#173D32] rounded-xs shadow-xs pointer-events-none z-10">
              SET
            </span>
          )}

          {hasDiscount && (
            <span
              className={`absolute top-3.5 sm:top-4 ${
                poster.isSet ? 'left-18 sm:left-20' : 'left-3.5 sm:left-4'
              } px-2 py-0.5 text-[10px] font-mono font-medium text-[#173D32] bg-[#FAF8F5]/95 border border-[#173D32]/20 rounded-xs shadow-xs pointer-events-none z-10`}
            >
              -{discountPercent}%
            </span>
          )}

          {/* Top-Right Corner Action: Wishlist */}
          <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 flex items-center gap-2 z-10">
            {onToggleWishlist && (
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
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                  isWishlisted
                    ? 'bg-white text-[#173D32]'
                    : 'bg-white/85 text-[#736F66] hover:text-[#24241F] hover:bg-white'
                }`}
              >
                <Heart
                  className="w-4 h-4"
                  strokeWidth={1.6}
                  fill={isWishlisted ? 'currentColor' : 'none'}
                />
              </button>
            )}
          </div>
        </div>

        {/* Product Information Directly Underneath Image */}
        <div className="p-4 sm:p-6 bg-white border-t border-[#24241F]/8 flex flex-col gap-3.5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-6">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8C5E2A]">
                  {poster.isSet ? 'Curated Poster Set' : poster.category}
                </span>
                <span className="text-[11px] text-[#24241F]/30">•</span>
                <span className="text-[11px] font-mono text-[#736F66]">
                  {poster.sizes?.length ? poster.sizes.join(', ') : 'A4'}
                </span>
              </div>

              {/* 2-line title wrapping so the name is never cut off */}
              <button
                type="button"
                onClick={() => onViewDetails(poster)}
                className="text-left cursor-pointer group-hover:text-[#173D32] transition-colors"
              >
                <h3
                  className="font-editorial text-lg sm:text-2xl font-medium text-[#141413] leading-snug line-clamp-2"
                  title={poster.title}
                >
                  {poster.title}
                </h3>
              </button>

              {/* Concise supporting description text */}
              {poster.description && (
                <p className="mt-1.5 text-xs sm:text-sm text-[#524F47] leading-relaxed line-clamp-2">
                  {poster.description}
                </p>
              )}
            </div>

            {/* Price Area: Larger and Prominent */}
            <div className="sm:text-right shrink-0 flex flex-col justify-center">
              {isOutOfStock ? (
                <span className="text-sm font-semibold text-[#991B1B]">Sold Out</span>
              ) : isPricePending ? (
                <span className="text-sm font-semibold text-[#8C5E2A]">Price on Request</span>
              ) : (
                <>
                  <div className="flex items-baseline sm:justify-end gap-2">
                    <span className="text-xl sm:text-2xl font-bold text-[#173D32] tabular-nums">
                      {formatPrice(poster.basePricePkr)}
                    </span>
                    {hasDiscount && (
                      <span className="text-xs text-[#736F66] line-through tabular-nums">
                        {formatPrice(poster.originalPricePkr!)}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#736F66] font-mono">
                    {poster.isSet
                      ? 'Complete Frame Set'
                      : typeof poster.premiumPricePkr === 'number' && poster.premiumPricePkr > 0
                        ? `Standard · Premium ${formatPrice(poster.premiumPricePkr)}`
                        : 'Standard Archival'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="pt-3 border-t border-[#24241F]/8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onViewDetails(poster)}
              className="text-xs sm:text-sm font-medium text-[#173D32] hover:text-[#112E25] underline underline-offset-4 cursor-pointer"
            >
              {poster.isSet ? 'Explore Set Details & Framing →' : 'View Artwork Details & Sizes →'}
            </button>

            <div className="flex items-center gap-2">
              {onAddToBag && !isPricePending && !isOutOfStock && (
                <>
                  <button
                    type="button"
                    onClick={handleQuickAdd}
                    className="inline-flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-medium rounded-xs border border-[#173D32] text-[#173D32] bg-white hover:bg-[#173D32]/5 transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add to Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewDetails(poster)}
                    className="inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-medium rounded-xs transition-colors shrink-0 cursor-pointer bg-[#173D32] text-white hover:bg-[#112E25]"
                  >
                    <span>{poster.isSet ? 'Buy Set' : 'Buy'}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      layout
      variants={posterCardVariants}
      className="group flex flex-col h-full bg-white border border-[#24241F]/10 rounded-xs overflow-hidden transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-14px_rgba(20,20,19,0.18)]"
    >
      {/* 1. Large Artwork Display Area (Maximized visual space, zero cropping or distortion) */}
      <div className="relative aspect-[3/4] w-full bg-[#F5F2EB] p-2 sm:p-2.5 overflow-hidden border-b border-[#24241F]/8">
        <button
          type="button"
          onClick={() => onViewDetails(poster)}
          aria-label={`View artwork: ${poster.title}`}
          className="w-full h-full block rounded-xs overflow-hidden bg-[#FAF8F5] shadow-[0_4px_14px_-8px_rgba(20,20,19,0.2)] transition-transform duration-500 ease-out group-hover:scale-[1.02] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
        >
          <PosterArtwork
            imageUrl={poster.imageUrl}
            title={poster.title}
            fit="contain"
          />
        </button>

        {/* Subtle Discount Tag */}
        {hasDiscount && (
          <span className="absolute top-2.5 left-2.5 px-1.5 py-0.5 text-[10px] font-mono font-medium text-[#173D32] bg-[#FAF8F5]/95 border border-[#173D32]/20 rounded-xs shadow-xs pointer-events-none">
            -{discountPercent}%
          </span>
        )}

        {/* Discreet Wishlist Button */}
        {onToggleWishlist && (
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
            className={`absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs ${
              isWishlisted
                ? 'bg-[#FAF8F5] text-[#173D32]'
                : 'bg-[#FAF8F5]/85 text-[#736F66] hover:text-[#24241F] hover:bg-[#FAF8F5]'
            }`}
          >
            <Heart
              className="w-3.5 h-3.5"
              strokeWidth={1.6}
              fill={isWishlisted ? 'currentColor' : 'none'}
            />
          </button>
        )}
      </div>

      {/* 2. Compact, Art-Directed Product Info & Clean Actions */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between gap-2 bg-white">
        <div
          onClick={() => onViewDetails(poster)}
          className="cursor-pointer"
        >
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#78756E] truncate">
            {poster.category}
          </p>

          <h3
            className="mt-0.5 font-editorial text-[13px] sm:text-[14px] font-medium text-[#24241F] leading-snug truncate group-hover:text-[#173D32] transition-colors"
            title={poster.title}
          >
            {poster.title}
          </h3>

          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            {isOutOfStock ? (
              <span className="text-[11px] font-medium text-[#991B1B]">Sold Out</span>
            ) : isPricePending ? (
              <span className="text-[11px] font-medium text-[#8C5E2A]">
                Price on Request
              </span>
            ) : (
              <>
                <span className="text-xs sm:text-[13px] font-semibold text-[#173D32]">
                  {formatPrice(poster.basePricePkr)}
                </span>
                {hasDiscount && (
                  <span className="text-[10px] text-[#78756E] line-through">
                    {formatPrice(poster.originalPricePkr!)}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <div className="mt-auto pt-2 border-t border-[#24241F]/8 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(poster)}
            className="text-[11px] sm:text-xs font-medium text-[#524F47] hover:text-[#173D32] underline underline-offset-4 decoration-[#24241F]/25 hover:decoration-[#173D32] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
          >
            View
          </button>

          {onAddToBag && !isPricePending && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleQuickAdd}
                aria-label={`Add ${poster.title} to bag`}
                className="min-h-[30px] inline-flex items-center justify-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-xs border border-[#173D32] text-[#173D32] bg-white hover:bg-[#173D32]/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-3 h-3" />
                <span>Bag</span>
              </button>
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => onViewDetails(poster)}
                aria-label={`Buy ${poster.title}`}
                className="min-h-[30px] inline-flex items-center justify-center gap-1 px-3 py-1 text-[11px] font-medium rounded-xs border border-[#173D32] bg-[#173D32] text-white hover:bg-[#112E25] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>{isOutOfStock ? 'Sold Out' : 'Buy'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
}
