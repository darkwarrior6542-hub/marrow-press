import { useEffect, useState } from 'react';
import { Check, Layers, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  BundleConfig,
  computeCustomBundleUnitPricePkr,
  computeUnitPricePkr,
  formatPrice,
  FRAME_LABELS,
  FrameOption,
  getPosterBaseByQuality,
  Poster,
  PosterQuality,
  PosterSize,
  QUALITY_LABELS,
  SIZE_LABELS,
  STANDARD_FRAME,
} from '../types';
import { PosterArtwork } from './PosterArtwork';

interface BuildCustomSetModalProps {
  open: boolean;
  posters: Poster[];
  bundleConfig: BundleConfig;
  allowDiscountRequests?: boolean;
  onClose: () => void;
  onAddCustomBundleToBag: (
    selectedPosters: Poster[],
    size: PosterSize,
    frame: FrameOption,
    discountPercent: number,
    quality: PosterQuality
  ) => void;
  onAskDiscount: (itemsSummary: string[], totalBasePkr: number) => void;
}

const SIZES: PosterSize[] = ['A4'];
const QUALITIES: PosterQuality[] = ['standard', 'premium'];

export function BuildCustomSetModal({
  open,
  posters,
  bundleConfig,
  allowDiscountRequests = false,
  onClose,
  onAddCustomBundleToBag,
  onAskDiscount,
}: BuildCustomSetModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [size, setSize] = useState<PosterSize>('A4');
  const [quality, setQuality] = useState<PosterQuality>('standard');
  const effectiveFrame: FrameOption = STANDARD_FRAME;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const availablePosters = posters.filter((p) => p.stock > 0 && p.basePricePkr > 0);
  const selectedPosters = availablePosters.filter((p) => selectedIds.includes(p.id));

  const togglePoster = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const qualifiesForBundleDiscount =
    bundleConfig.enabled && selectedPosters.length >= bundleConfig.minPosters;
  const appliedDiscountPct = qualifiesForBundleDiscount
    ? bundleConfig.discountPercent
    : 0;

  const pricing = computeCustomBundleUnitPricePkr(
    selectedPosters,
    size,
    effectiveFrame,
    appliedDiscountPct,
    quality
  );

  const canProceed = selectedPosters.length >= 2;

  const handleAddSet = () => {
    if (!canProceed) return;
    onAddCustomBundleToBag(
      selectedPosters,
      size,
      effectiveFrame,
      appliedDiscountPct,
      quality
    );
    setSelectedIds([]);
    onClose();
  };

  const handleAskDiscount = () => {
    if (!canProceed) return;
    const summary = selectedPosters.map(
      (p) =>
        `${p.title} (${QUALITY_LABELS[quality]}, ${size}, ${FRAME_LABELS[effectiveFrame]}) — ${formatPrice(
          computeUnitPricePkr(getPosterBaseByQuality(p, quality), size, effectiveFrame)
        )}`
    );
    onClose();
    onAskDiscount(summary, pricing.finalPkr);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#141413]/50 backdrop-blur-[2px] p-4 sm:p-6 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Build Your Own Wall Set"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-4xl bg-[#FBF9F5] border border-[#141413]/12 rounded-lg shadow-2xl overflow-hidden my-6"
      >
        <div className="px-6 py-4 bg-white border-b border-[#141413]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Layers className="w-4 h-4 text-[#1C3D34]" strokeWidth={1.75} />
            <div>
              <h2 className="font-editorial text-lg font-medium text-[#141413]">
                Build Your Own Wall Set
              </h2>
              {bundleConfig.enabled && (
                <p className="text-[11px] text-[#8C5E2A] font-medium">
                  {bundleConfig.label}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wall set builder"
            className="p-2 text-[#57554F] hover:text-[#141413] rounded-md hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#57554F]">
              Combine 2 or more artworks below to preview your wall pairing together.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                      size === sz
                        ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                        : 'border-[#141413]/15 bg-white text-[#45433E]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUALITIES.map((qOpt) => (
                  <button
                    key={qOpt}
                    type="button"
                    onClick={() => setQuality(qOpt)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                      quality === qOpt
                        ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                        : 'border-[#141413]/15 bg-white text-[#45433E]'
                    }`}
                  >
                    {QUALITY_LABELS[qOpt]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Side-by-Side Live Wall Pairing Preview */}
          <div className="bg-[#ECE9E2] border border-[#141413]/10 rounded-lg p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#45433E]">
                Live Wall Pairing Preview ({selectedPosters.length} selected)
              </span>
              <div className="flex items-center gap-3">
                {qualifiesForBundleDiscount && (
                  <span className="text-[11px] font-semibold text-[#1C3D34]">
                    {appliedDiscountPct}% Bundle Discount Applied
                  </span>
                )}
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[11px] font-medium text-[#5E5B54] underline underline-offset-4 hover:text-[#141413] cursor-pointer"
                  >
                    Clear selection
                  </button>
                )}
              </div>
            </div>

            {selectedPosters.length === 0 ? (
              <div className="h-36 flex items-center justify-center text-xs text-[#78756E] border border-dashed border-[#141413]/15 rounded-md">
                Click posters below to preview them side-by-side on your wall.
              </div>
            ) : (
              <div className="flex items-center gap-4 overflow-x-auto pb-1">
                {selectedPosters.map((sp) => (
                  <div key={sp.id} className="w-28 shrink-0 text-center">
                    <div className="aspect-[3/4] w-full shadow-md">
                      <PosterArtwork
                        imageUrl={sp.imageUrl}
                        title={sp.title}
                        frame={effectiveFrame}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-[#141413] truncate">
                      {sp.title}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Poster Selection Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 max-h-64 overflow-y-auto pr-1">
            {availablePosters.map((poster) => {
              const selected = selectedIds.includes(poster.id);
              const price = computeUnitPricePkr(
                getPosterBaseByQuality(poster, quality),
                size,
                effectiveFrame
              );
              return (
                <button
                  key={poster.id}
                  type="button"
                  onClick={() => togglePoster(poster.id)}
                  className={`text-left rounded-lg border p-2 transition-all cursor-pointer bg-white ${
                    selected
                      ? 'border-[#1C3D34] ring-2 ring-[#1C3D34]/20'
                      : 'border-[#141413]/10 hover:border-[#141413]/30'
                  }`}
                >
                  <div className="relative aspect-[3/4] rounded overflow-hidden bg-[#ECE9E2]">
                    <PosterArtwork imageUrl={poster.imageUrl} title={poster.title} />
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#1C3D34] text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[#141413] truncate">
                    {poster.title}
                  </p>
                  <p className="text-[11px] text-[#57554F] tabular-nums">
                    {formatPrice(price)}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Footer Pricing & Actions */}
          <div className="pt-4 border-t border-[#141413]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#57554F]">
                {selectedPosters.length} artwork{selectedPosters.length === 1 ? '' : 's'} ·{' '}
                {QUALITY_LABELS[quality]} · {SIZE_LABELS[size]} · {FRAME_LABELS[effectiveFrame]}
              </p>
              <div className="flex items-baseline gap-2.5 tabular-nums mt-0.5">
                <span className="text-base font-semibold text-[#141413]">
                  Wall Set Total: {formatPrice(pricing.finalPkr)}
                </span>
                {pricing.discountPkr > 0 && (
                  <>
                    <span className="text-xs text-[#78756E] line-through">
                      {formatPrice(pricing.rawTotalPkr)}
                    </span>
                    <span className="text-xs font-medium text-[#1C3D34]">
                      Save {formatPrice(pricing.discountPkr)}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {allowDiscountRequests && (
                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={handleAskDiscount}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#57554F] hover:text-[#141413] underline underline-offset-4 disabled:opacity-40 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Request Custom Quote</span>
                </button>
              )}

              <button
                type="button"
                disabled={!canProceed}
                onClick={handleAddSet}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-40 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add Wall Set to Bag</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
