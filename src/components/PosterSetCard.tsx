import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { formatPrice, Poster, PosterSet } from '../types';
import { PosterArtwork } from './PosterArtwork';
import { posterCardVariants } from './PosterCard';

interface PosterSetCardProps {
  posterSet: PosterSet;
  posters: Poster[];
  onViewSet: (posterSet: PosterSet) => void;
  showDiscounts?: boolean;
}

export function PosterSetCard({
  posterSet,
  posters,
  onViewSet,
  showDiscounts = false,
}: PosterSetCardProps) {
  const includedPosters = posterSet.posterIds
    .map((id) => posters.find((p) => p.id === id))
    .filter((p): p is Poster => Boolean(p));

  const previewImages = [
    ...includedPosters.map((p) => ({ url: p.imageUrl, title: p.title })),
    ...(posterSet.extraImages || []).map((url, idx) => ({
      url,
      title: `${posterSet.title} preview ${idx + 1}`,
    })),
  ].slice(0, 3);

  const isPricePending = posterSet.setPricePkr <= 0;
  const hasCompareAt =
    showDiscounts &&
    !isPricePending &&
    typeof posterSet.originalPricePkr === 'number' &&
    posterSet.originalPricePkr > posterSet.setPricePkr;

  const savingsPercent = hasCompareAt
    ? Math.round(
        ((posterSet.originalPricePkr! - posterSet.setPricePkr) /
          posterSet.originalPricePkr!) *
          100
      )
    : 0;

  const isSingleCompositePreview =
    includedPosters.length === 0 && previewImages.length === 1;

  const labelBadge =
    posterSet.posterIds.length > 0
      ? `Curated Collection · ${posterSet.posterIds.length} Prints`
      : /2-frame/i.test(posterSet.title)
        ? 'Multi-Frame Set · 2 Frames'
        : /3-frame|3-panel/i.test(posterSet.title)
          ? 'Multi-Frame Set · 3 Frames'
          : /4-frame|4-panel/i.test(posterSet.title)
            ? 'Multi-Frame Set · 4 Frames'
            : 'Curated Wall Set';

  return (
    <motion.article
      layout
      variants={posterCardVariants}
      className="group flex flex-col h-full bg-white border border-[#24241F]/10 rounded-xs overflow-hidden transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-14px_rgba(20,20,19,0.16)]"
    >
      {/* Large Visual Arrangement Showing Complete Poster Composition */}
      <button
        type="button"
        onClick={() => onViewSet(posterSet)}
        aria-label={`Explore ${posterSet.title}`}
        className="relative aspect-[16/10] w-full bg-[#EAE6DC]/70 p-3.5 sm:p-5 overflow-hidden flex items-center justify-center border-b border-[#24241F]/8 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#173D32]"
      >
        {isSingleCompositePreview ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-full h-full bg-[#1C1C1A] p-1.5 sm:p-2 shadow-[0_14px_26px_-12px_rgba(20,20,19,0.3)] transition-transform duration-500 ease-out group-hover:scale-[1.02]">
              <div className="w-full h-full bg-[#FAF8F5] p-1.5">
                <div className="w-full h-full overflow-hidden bg-[#EFECE5]">
                  <PosterArtwork
                    imageUrl={previewImages[0].url}
                    title={posterSet.title}
                    fit="contain"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`w-full h-full grid gap-2.5 sm:gap-3.5 items-center justify-center ${
              previewImages.length <= 1
                ? 'grid-cols-1 max-w-xs mx-auto'
                : previewImages.length === 2
                  ? 'grid-cols-2 max-w-md mx-auto'
                  : 'grid-cols-3'
            }`}
          >
            {previewImages.map((img, i) => {
              const centerLift =
                previewImages.length === 3 && i === 1
                  ? 'group-hover:-translate-y-1.5 group-hover:scale-[1.03]'
                  : 'group-hover:-translate-y-0.5';
              return (
                <div
                  key={`${img.url}-${i}`}
                  className={`bg-[#1C1C1A] p-1.5 sm:p-2 shadow-[0_12px_22px_-10px_rgba(20,20,19,0.32)] transition-transform duration-500 ease-out ${centerLift}`}
                >
                  <div className="bg-[#FAF8F5] p-1 sm:p-1.5">
                    <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFECE5]">
                      <PosterArtwork
                        imageUrl={img.url}
                        title={img.title}
                        fit="contain"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="absolute top-3 left-3 flex items-center gap-1.5 pointer-events-none">
          <span className="px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] bg-[#141413]/90 text-[#FAF8F5] border border-white/15 rounded-xs shadow-xs">
            SET
          </span>
          {savingsPercent > 0 && (
            <span className="px-2 py-1 text-[10px] font-mono text-[#173D32] bg-[#FAF8F5]/95 border border-[#173D32]/20 rounded-xs shadow-xs">
              -{savingsPercent}%
            </span>
          )}
        </div>
      </button>

      {/* Collection Name, Short Description, Price & Explore Collection CTA */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 bg-white">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#736F66]">
            {labelBadge}
          </p>

          <h3 className="mt-1 font-editorial text-lg sm:text-xl font-medium text-[#24241F] leading-snug line-clamp-2 group-hover:text-[#173D32] transition-colors">
            {posterSet.title}
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-[#524F47] line-clamp-2">
            {posterSet.description}
          </p>
        </div>

        <div className="mt-auto pt-3 flex items-center justify-between gap-3 border-t border-[#24241F]/8">
          <div className="flex items-baseline gap-2 tabular-nums">
            {isPricePending ? (
              <span className="text-xs sm:text-sm font-medium text-[#8C5E2A]">
                Price on Request
              </span>
            ) : (
              <>
                <span className="text-lg sm:text-xl font-semibold text-[#173D32]">
                  {formatPrice(posterSet.setPricePkr)}
                </span>
                {hasCompareAt && (
                  <span className="text-xs text-[#736F66] line-through">
                    {formatPrice(posterSet.originalPricePkr!)}
                  </span>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onViewSet(posterSet)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 text-xs font-medium bg-[#173D32] text-white rounded-xs hover:bg-[#112E25] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
          >
            <span>Explore Collection</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
