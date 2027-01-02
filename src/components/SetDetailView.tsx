import { useState } from 'react';
import { ArrowLeft, Check, MessageCircle, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { motion } from 'motion/react';
import {
  computeSetUnitPricePkr,
  formatPrice,
  FRAME_LABELS,
  FrameOption,
  MAX_READY_DAYS_MESSAGE,
  Poster,
  PosterQuality,
  PosterSet,
  PosterSize,
  QUALITY_LABELS,
  SIZE_LABELS,
  SIZE_UPCHARGE_PKR,
  STANDARD_FRAME,
} from '../types';
import { PosterArtwork } from './PosterArtwork';

interface SetDetailViewProps {
  posterSet: PosterSet;
  posters: Poster[];
  showDiscounts?: boolean;
  allowDiscountRequests?: boolean;
  onBack: () => void;
  onAddSetToBag: (
    posterSet: PosterSet,
    includedPosters: Poster[],
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality
  ) => void;
  onOrderSetNow: (
    posterSet: PosterSet,
    includedPosters: Poster[],
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality
  ) => void;
  onAskDiscount: (itemsSummary: string[], totalBasePkr: number) => void;
}

const QUALITY_OPTIONS: PosterQuality[] = ['standard', 'premium'];

export function SetDetailView({
  posterSet,
  posters,
  showDiscounts = false,
  allowDiscountRequests = false,
  onBack,
  onAddSetToBag,
  onOrderSetNow,
  onAskDiscount,
}: SetDetailViewProps) {
  const includedPosters = posterSet.posterIds
    .map((id) => posters.find((p) => p.id === id))
    .filter((p): p is Poster => Boolean(p));

  const inferredFrameCount = /2-frame/i.test(posterSet.title)
    ? 2
    : /3-frame|3-panel/i.test(posterSet.title)
      ? 3
      : 2;
  const countInSet = Math.max(
    posterSet.posterIds.length,
    includedPosters.length,
    inferredFrameCount
  );

  const [selectedSize, setSelectedSize] = useState<PosterSize>(
    posterSet.sizes.includes('A4') ? 'A4' : posterSet.sizes[0] || 'A4'
  );
  const [selectedQuality, setSelectedQuality] = useState<PosterQuality>('standard');
  const selectedFrame: FrameOption = STANDARD_FRAME;
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const isPricePending = posterSet.setPricePkr <= 0;
  const unitPricePkr = computeSetUnitPricePkr(
    posterSet.setPricePkr,
    countInSet,
    selectedSize,
    selectedFrame,
    selectedQuality,
    posterSet.premiumPricePkr
  );
  const compareAtPkr =
    showDiscounts &&
    !isPricePending &&
    typeof posterSet.originalPricePkr === 'number' &&
    posterSet.originalPricePkr > posterSet.setPricePkr
      ? computeSetUnitPricePkr(
          posterSet.originalPricePkr,
          countInSet,
          selectedSize,
          selectedFrame,
          selectedQuality,
          posterSet.premiumPricePkr ? Math.round(posterSet.originalPricePkr * 1.25) : undefined
        )
      : null;

  const maxStock = Math.max(posterSet.stock, 0);
  const isOutOfStock = maxStock === 0;

  const handleAdd = () => {
    if (isOutOfStock || isPricePending) return;
    onAddSetToBag(
      posterSet,
      includedPosters,
      selectedSize,
      selectedFrame,
      quantity,
      selectedQuality
    );
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    if (isOutOfStock || isPricePending) return;
    onOrderSetNow(
      posterSet,
      includedPosters,
      selectedSize,
      selectedFrame,
      quantity,
      selectedQuality
    );
  };

  const handleAskForDiscount = () => {
    const summary = [
      `${quantity}× ${posterSet.title} (${QUALITY_LABELS[selectedQuality]}, ${selectedSize}, ${FRAME_LABELS[selectedFrame]})`,
      ...includedPosters.map((p) => `  • Includes: ${p.title}`),
    ];
    onAskDiscount(summary, unitPricePkr * quantity);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="bg-[#F4F0E8] atelier-paper-texture min-h-[calc(100vh-4.5rem)] py-8 sm:py-12 lg:py-14"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#57554F] hover:text-[#141413] transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Back to Gallery</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left: Multi-Poster / Composite Multi-Frame Gallery */}
          <div className="lg:col-span-7 space-y-5">
            {includedPosters.length > 0 ? (
              <>
                <div className="bg-[#EAE6DC]/75 border border-[#24241F]/10 rounded-sm p-4 sm:p-8 lg:p-10">
                  <div
                    className={`grid gap-4 sm:gap-5 ${
                      includedPosters.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-2 sm:grid-cols-3'
                    }`}
                  >
                    {includedPosters.map((p) => (
                      <div key={p.id} className="space-y-2">
                        <div className="aspect-[3/4] w-full shadow-md">
                          <PosterArtwork
                            imageUrl={p.imageUrl}
                            title={p.title}
                            frame={selectedFrame}
                          />
                        </div>
                        <p className="text-xs font-medium text-[#141413] text-center">
                          {p.title}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {posterSet.extraImages && posterSet.extraImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {posterSet.extraImages.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="aspect-[4/3] rounded-md overflow-hidden border border-[#141413]/10 bg-white"
                      >
                        <PosterArtwork
                          imageUrl={url}
                          title={`${posterSet.title} gallery view ${idx + 1}`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="bg-[#EAE6DC]/75 border border-[#24241F]/10 rounded-sm p-4 sm:p-8 lg:p-10 flex items-center justify-center">
                <div className="w-full max-w-2xl aspect-[4/3] rounded-xs overflow-hidden bg-[#FAF8F5] shadow-lg">
                  <PosterArtwork
                    imageUrl={posterSet.extraImages?.[0] || ''}
                    title={posterSet.title}
                    fit="contain"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right: Purchase & Discount Module */}
          <div className="lg:col-span-5 bg-white border border-[#141413]/10 rounded-lg p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider text-[#78756E]">
              <span>Curated Set</span>
              <span aria-hidden="true">·</span>
              <span>{countInSet} Frames Included</span>
              <span aria-hidden="true">·</span>
              <span>{isOutOfStock ? 'Sold Out' : `${posterSet.stock} sets available`}</span>
            </div>

            <h1 className="mt-2 font-editorial text-3xl font-medium tracking-tight text-[#141413]">
              {posterSet.title}
            </h1>

            <div className="mt-5 flex items-baseline gap-3 tabular-nums">
              {isPricePending ? (
                <div className="space-y-1">
                  <span className="text-lg font-semibold text-[#8C5E2A]">
                    Price Pending — Set by Studio
                  </span>
                  <p className="text-xs text-[#57554F]">
                    Pricing will be added shortly. Contact our WhatsApp concierge to inquire.
                  </p>
                </div>
              ) : (
                <>
                  <span className="text-2xl font-semibold text-[#141413]">
                    {formatPrice(unitPricePkr)}
                  </span>
                  {compareAtPkr !== null && compareAtPkr > unitPricePkr && (
                    <>
                      <span className="text-base text-[#78756E] line-through">
                        {formatPrice(compareAtPkr)}
                      </span>
                      <span className="text-xs font-medium text-[#8C5E2A]">
                        Set Bundle Price
                      </span>
                    </>
                  )}
                </>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#57554F]">
              {posterSet.description}
            </p>

            {includedPosters.length > 0 && (
              <div className="mt-5 p-3.5 rounded-md bg-[#F6F4EF] border border-[#141413]/8">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#141413] mb-1.5">
                  Posters in this set
                </p>
                <ul className="space-y-1 text-xs text-[#57554F]">
                  {includedPosters.map((p) => (
                    <li key={p.id}>
                      • {p.title} ({p.artist})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-[#141413]/10 space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                    Print Size (All {countInSet} Prints)
                  </span>
                  <span className="text-xs text-[#78756E]">
                    {SIZE_LABELS[selectedSize]}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {posterSet.sizes.map((size) => {
                    const active = selectedSize === size;
                    const upcharge = SIZE_UPCHARGE_PKR[size] * countInSet;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`px-3.5 py-2.5 text-left rounded-md border text-xs font-medium transition-all duration-150 cursor-pointer ${
                          active
                            ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                            : 'border-[#141413]/15 bg-white text-[#141413] hover:border-[#141413]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>{size}</span>
                          <span className="tabular-nums opacity-85">
                            {upcharge === 0 ? 'Base' : `+${formatPrice(upcharge)}`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2.5">
                  Poster Quality (All {countInSet} Prints)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {QUALITY_OPTIONS.map((qOpt) => {
                    const active = selectedQuality === qOpt;
                    const tierSetPrice = computeSetUnitPricePkr(
                      posterSet.setPricePkr,
                      countInSet,
                      selectedSize,
                      selectedFrame,
                      qOpt,
                      posterSet.premiumPricePkr
                    );
                    return (
                      <button
                        key={qOpt}
                        type="button"
                        onClick={() => setSelectedQuality(qOpt)}
                        className={`px-3.5 py-2.5 text-left rounded-md border text-xs font-medium transition-all duration-150 cursor-pointer ${
                          active
                            ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                            : 'border-[#141413]/15 bg-white text-[#141413] hover:border-[#141413]/40'
                        }`}
                      >
                        <div className="font-semibold">{QUALITY_LABELS[qOpt]}</div>
                        <div className="tabular-nums opacity-85 mt-0.5">
                          {isPricePending ? 'Price TBA' : formatPrice(tierSetPrice)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 py-2.5 rounded-md border border-[#141413]/10 bg-[#F6F4EF] flex items-center justify-between text-xs">
                <span className="font-medium text-[#141413]">
                  Framing: {FRAME_LABELS[selectedFrame]}
                </span>
                <span className="text-[#57554F]">Included Standard Frame</span>
              </div>

              <div className="pt-2 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                    Set Quantity
                  </span>
                  <div className="inline-flex items-center border border-[#141413]/15 rounded-md">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1 || isOutOfStock}
                      aria-label="Decrease quantity"
                      className="p-2.5 text-[#141413] disabled:opacity-40 hover:bg-black/5 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-4 text-sm font-medium tabular-nums text-[#141413]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))
                      }
                      disabled={quantity >= maxStock || isOutOfStock}
                      aria-label="Increase quantity"
                      className="p-2.5 text-[#141413] disabled:opacity-40 hover:bg-black/5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isOutOfStock || isPricePending}
                    onClick={handleAdd}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium border border-[#1C3D34] text-[#1C3D34] rounded-md hover:bg-[#1C3D34]/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Added Set</span>
                      </>
                    ) : (
                      <span>
                        {isOutOfStock
                          ? 'Sold Out'
                          : isPricePending
                            ? 'Price Pending'
                            : 'Add Set to Bag'}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isOutOfStock || isPricePending}
                    onClick={handleBuyNow}
                    className="inline-flex items-center justify-center px-5 py-3 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-40 disabled:cursor-not-allowed transition-colors tabular-nums cursor-pointer"
                  >
                    {isOutOfStock
                      ? 'Unavailable'
                      : isPricePending
                        ? 'Awaiting Studio Price'
                        : `Buy Set · ${formatPrice(unitPricePkr * quantity)}`}
                  </button>
                </div>

                {allowDiscountRequests && (
                  <button
                    type="button"
                    onClick={handleAskForDiscount}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-[#57554F] hover:text-[#141413] underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Need a custom bulk quote? (Optional)</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#141413]/10 space-y-2.5 text-xs text-[#57554F]">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[#1C3D34] shrink-0" strokeWidth={1.5} />
                <span>{MAX_READY_DAYS_MESSAGE}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#1C3D34] shrink-0" strokeWidth={1.5} />
                <span>Order updates sent on WhatsApp · Cash on Delivery &amp; Easypaisa / JazzCash.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
