import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Gift,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  computeEffectiveGiftPrice,
  computeUnitPricePkr,
  CustomerReview,
  evaluateExpressDeliveryAvailability,
  ExpressDeliveryConfig,
  formatPrice,
  FRAME_LABELS,
  FrameOption,
  getPosterBaseByQuality,
  GiftExperienceConfig,
  MAX_READY_DAYS_MESSAGE,
  Poster,
  PosterQuality,
  PosterSize,
  QUALITY_LABELS,
  SIZE_LABELS,
  SIZE_UPCHARGE_PKR,
  STANDARD_FRAME,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '../types';
import { PosterArtwork } from './PosterArtwork';
import { PosterCard } from './PosterCard';

interface ProductDetailViewProps {
  poster: Poster;
  relatedPosters?: Poster[];
  isWishlisted?: boolean;
  showDiscounts?: boolean;
  onToggleWishlist?: (posterId: string) => void;
  onSelectPoster?: (poster: Poster) => void;
  onBack: () => void;
  onAddToBag: (
    poster: Poster,
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality
  ) => void;
  onOrderNow: (
    poster: Poster,
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality
  ) => void;
  giftEnabled?: boolean;
  giftExperienceConfig?: GiftExperienceConfig;
  expressDeliveryConfig?: ExpressDeliveryConfig;
  onSendAsGift?: (
    poster: Poster,
    size: PosterSize,
    frame: FrameOption,
    quantity: number,
    quality: PosterQuality
  ) => void;
}

const QUALITY_OPTIONS: PosterQuality[] = ['standard', 'premium'];
const FRAME_CHOICES: FrameOption[] = ['studio-frame'];

export function ProductDetailView({
  poster,
  relatedPosters = [],
  isWishlisted = false,
  showDiscounts = false,
  onToggleWishlist,
  onSelectPoster,
  onBack,
  onAddToBag,
  onOrderNow,
  giftEnabled = false,
  giftExperienceConfig,
  expressDeliveryConfig,
  onSendAsGift,
}: ProductDetailViewProps) {
  const effectiveGift = useMemo(
    () => (giftExperienceConfig ? computeEffectiveGiftPrice(giftExperienceConfig) : null),
    [giftExperienceConfig]
  );
  const showGiftCard =
    Boolean(giftExperienceConfig ? giftExperienceConfig.enabled : giftEnabled) &&
    Boolean(onSendAsGift);
  const expressStatus = useMemo(
    () =>
      expressDeliveryConfig
        ? evaluateExpressDeliveryAvailability(expressDeliveryConfig)
        : null,
    [expressDeliveryConfig]
  );
  const allImages = useMemo(
    () =>
      Array.from(
        new Set([poster.imageUrl, ...(poster.galleryImages || [])].filter(Boolean))
      ),
    [poster]
  );

  const [activeImageUrl, setActiveImageUrl] = useState(poster.imageUrl);
  const [selectedSize, setSelectedSize] = useState<PosterSize>(
    poster.sizes.includes('A4') ? 'A4' : poster.sizes[0] || 'A4'
  );
  const [selectedQuality, setSelectedQuality] = useState<PosterQuality>('standard');
  const [selectedFrame, setSelectedFrame] = useState<FrameOption>(STANDARD_FRAME);
  const [quantity, setQuantity] = useState<number>(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Genuine Customer Reviews state
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [revName, setRevName] = useState('');
  const [revEmail, setRevEmail] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revError, setRevError] = useState('');
  const [revSuccess, setRevSuccess] = useState('');

  useEffect(() => {
    setActiveImageUrl(poster.imageUrl);
    setSelectedSize(poster.sizes.includes('A4') ? 'A4' : poster.sizes[0] || 'A4');
    setSelectedQuality('standard');
    setSelectedFrame(STANDARD_FRAME);
    setQuantity(1);
    setRevError('');
    setRevSuccess('');

    void fetch(`/api/posters/${poster.id}/view`, { method: 'POST' }).catch(() => {});

    let cancelled = false;
    setLoadingReviews(true);
    fetch(`/api/posters/${poster.id}/reviews`)
      .then((res) => (res.ok ? res.json() : { reviews: [] }))
      .then((data: { reviews?: CustomerReview[] }) => {
        if (!cancelled) setReviews(data.reviews || []);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingReviews(false);
      });

    return () => {
      cancelled = true;
    };
  }, [poster]);

  const effectiveFrame: FrameOption = selectedFrame;
  const qualityBasePkr = getPosterBaseByQuality(poster, selectedQuality);

  const unitPricePkr = computeUnitPricePkr(
    qualityBasePkr,
    selectedSize,
    effectiveFrame
  );
  const compareAtUnitPkr =
    showDiscounts &&
    selectedQuality === 'standard' &&
    typeof poster.originalPricePkr === 'number' &&
    poster.originalPricePkr > poster.basePricePkr
      ? computeUnitPricePkr(poster.originalPricePkr, selectedSize, effectiveFrame)
      : undefined;

  const lineTotalPkr = unitPricePkr * quantity;
  const maxStock = Math.max(poster.stock, 0);
  const isOutOfStock = maxStock === 0;
  const isPricePending = poster.basePricePkr <= 0;

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return null;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const handleAdd = () => {
    if (isOutOfStock || isPricePending) return;
    onAddToBag(poster, selectedSize, effectiveFrame, quantity, selectedQuality);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    if (isOutOfStock || isPricePending) return;
    onOrderNow(poster, selectedSize, effectiveFrame, quantity, selectedQuality);
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setRevError('');
    setRevSuccess('');
    setRevSubmitting(true);
    try {
      const res = await fetch(`/api/posters/${poster.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: revName,
          customerEmail: revEmail,
          rating: revRating,
          comment: revComment,
        }),
      });
      const data = (await res.json()) as {
        review?: CustomerReview;
        error?: string;
      };
      if (!res.ok || !data.review) {
        setRevError(data.error || 'Could not submit your review.');
        return;
      }
      setReviews((prev) => [data.review!, ...prev]);
      setRevName('');
      setRevEmail('');
      setRevComment('');
      setRevRating(5);
      setRevSuccess('Thank you. Your review has been published.');
    } catch {
      setRevError('Network error submitting review.');
    } finally {
      setRevSubmitting(false);
    }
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
          className="inline-flex items-center gap-2 min-h-[44px] pr-3 text-sm font-medium text-[#45433E] hover:text-[#141413] transition-colors mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          <span>Back to Shop</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Sticky Large Artwork Preview & Multi-Image Thumbnails */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="relative bg-[#EAE6DC]/75 border border-[#24241F]/10 rounded-sm p-5 sm:p-10 lg:p-14 flex items-center justify-center">
              {poster.isSet && (
                <span className="absolute top-4 left-4 z-10 px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] bg-[#141413]/90 text-[#FAF8F5] border border-white/15 rounded-xs shadow-xs">
                  SET
                </span>
              )}
              <motion.div
                key={`${activeImageUrl}-${effectiveFrame}`}
                initial={{ opacity: 0.85, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-md aspect-[3/4] shadow-lg"
              >
                <PosterArtwork
                  imageUrl={activeImageUrl}
                  title={poster.title}
                  frame={effectiveFrame}
                />
              </motion.div>
            </div>

            {allImages.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {allImages.map((imgUrl, idx) => {
                  const active = activeImageUrl === imgUrl;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageUrl(imgUrl)}
                      aria-label={`View angle ${idx + 1}`}
                      className={`w-16 aspect-[3/4] rounded overflow-hidden border bg-white p-0.5 transition-all cursor-pointer ${
                        active
                          ? 'border-[#1C3D34] ring-2 ring-[#1C3D34]/20'
                          : 'border-[#141413]/15 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <PosterArtwork
                        imageUrl={imgUrl}
                        title={`${poster.title} preview ${idx + 1}`}
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E5B54]">
              <span>Paper Size: {SIZE_LABELS[selectedSize]}</span>
              <span>Orientation: {poster.orientation || 'Portrait'}</span>
              <span>Framing: {FRAME_LABELS[effectiveFrame]}</span>
            </div>
          </div>

          {/* Contiguous Purchase Module */}
          <div className="lg:col-span-5 bg-white border border-[#141413]/10 rounded-lg p-6 sm:p-8 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wider text-[#5E5B54]">
                <span>{poster.category}</span>
                {poster.isSet && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#8C5E2A]">Poster Set</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{poster.edition}</span>
                <span aria-hidden="true">·</span>
                <span>{isOutOfStock ? 'Sold Out' : `${poster.stock} available`}</span>
              </div>

              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(poster.id)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                      : 'border-[#141413]/15 text-[#57554F] hover:text-[#141413]'
                  }`}
                >
                  <Heart
                    className="w-3.5 h-3.5"
                    fill={isWishlisted ? 'currentColor' : 'none'}
                  />
                  <span>{isWishlisted ? 'Saved' : 'Save'}</span>
                </button>
              )}
            </div>

            <h1 className="mt-2 font-editorial text-3xl font-medium tracking-tight text-[#141413]">
              {poster.title}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-[#57554F]">
              <span>By {poster.artist}</span>
              {averageRating && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8C5E2A]">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {averageRating} ({reviews.length})
                  </span>
                </span>
              )}
            </div>

            <div className="mt-5 flex items-baseline gap-3 tabular-nums">
              {isPricePending ? (
                <div className="space-y-1">
                  <span className="text-lg font-semibold text-[#8C5E2A]">
                    Price Pending — Set by Studio
                  </span>
                  <p className="text-xs text-[#57554F]">
                    Pricing is being finalized. Message us on WhatsApp to reserve or inquire.
                  </p>
                </div>
              ) : (
                <>
                  <span className="text-2xl font-semibold text-[#141413]">
                    {formatPrice(unitPricePkr)}
                  </span>
                  {compareAtUnitPkr && (
                    <>
                      <span className="text-base text-[#5E5B54] line-through">
                        {formatPrice(compareAtUnitPkr)}
                      </span>
                      <span className="text-xs font-medium text-[#8C5E2A]">
                        Studio Discount
                      </span>
                    </>
                  )}
                </>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#45433E]">
              {poster.description}
            </p>

            {/* Simple Print Details Grid: Paper Size, Orientation, Framing */}
            <div className="mt-5 p-3.5 bg-[#F6F4EF] border border-[#141413]/8 rounded-md grid grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-[#5E5B54] block">Paper Size</span>
                <span className="font-medium text-[#141413]">
                  {poster.sizes.join(', ')}
                </span>
              </div>
              <div>
                <span className="text-[#5E5B54] block">Orientation</span>
                <span className="font-medium text-[#141413]">
                  {poster.orientation || 'Portrait'}
                </span>
              </div>
              <div>
                <span className="text-[#5E5B54] block">Framing</span>
                <span className="font-medium text-[#141413]">
                  {FRAME_LABELS[effectiveFrame]}
                </span>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[#141413]/10 space-y-6">
              {/* Poster Quality Choice: Normal vs Better */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2.5">
                  Poster Quality
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {QUALITY_OPTIONS.map((qOpt) => {
                    const active = selectedQuality === qOpt;
                    const tierPrice = computeUnitPricePkr(
                      getPosterBaseByQuality(poster, qOpt),
                      selectedSize,
                      effectiveFrame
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
                          {isPricePending ? 'Price TBA' : formatPrice(tierPrice)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Size Selector */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                    Paper Size
                  </span>
                  <span className="text-xs text-[#78756E]">
                    {SIZE_LABELS[selectedSize]}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {poster.sizes.map((size) => {
                    const active = selectedSize === size;
                    const upcharge = SIZE_UPCHARGE_PKR[size];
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

              {/* Gallery Frame Selector */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                    Frame Finish
                  </span>
                  <span className="text-xs text-[#78756E]">Included</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {FRAME_CHOICES.map((frameOpt) => {
                    const active = selectedFrame === frameOpt;
                    return (
                      <button
                        key={frameOpt}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedFrame(frameOpt)}
                        className={`w-full px-3 py-2 text-left rounded-md border text-[11px] font-medium transition-all duration-150 cursor-pointer ${
                          active
                            ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                            : 'border-[#141413]/15 bg-white text-[#141413] hover:border-[#141413]/40'
                        }`}
                      >
                        <span className="block text-[10.5px] font-medium leading-tight">
                          Studio-crafted frame · Ready to hang · Made for your walls.
                        </span>
                        <span
                          className={`block mt-0.5 text-[9.5px] font-normal leading-tight ${
                            active ? 'text-white/75' : 'text-[#5E5B54]'
                          }`}
                        >
                          Carefully crafted and assembled by our studio, with an easy-to-hang design. Your artwork arrives framed and ready to display.
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & Action Buttons */}
              <div className="pt-2 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                    Quantity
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
                        <span>Added to Bag</span>
                      </>
                    ) : (
                      <span>
                        {isOutOfStock
                          ? 'Sold Out'
                          : isPricePending
                            ? 'Price Pending'
                            : 'Add to Bag'}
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
                        : `Buy Now · ${formatPrice(lineTotalPkr)}`}
                  </button>
                </div>

                {showGiftCard && onSendAsGift && (
                  <button
                    type="button"
                    disabled={isOutOfStock || isPricePending}
                    onClick={() => {
                      if (isOutOfStock || isPricePending) return;
                      onSendAsGift(poster, selectedSize, effectiveFrame, quantity, selectedQuality);
                    }}
                    className="w-full text-left px-4 py-3 bg-[#FAF6EE] hover:bg-[#F3EBD9] border border-[#8C5E2A]/28 rounded-md flex items-center justify-between gap-3 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Gift className="w-4 h-4 text-[#8C5E2A] shrink-0 mt-0.5" strokeWidth={1.75} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1C3D34] leading-snug">
                          Want to Gift This Artwork?
                        </p>
                        <p className="text-[11px] text-[#57554F] leading-snug mt-0.5">
                          {[
                            giftExperienceConfig?.wrappingEnabled ? 'Gift wrapping & ribbon' : null,
                            giftExperienceConfig?.personalMessageEnabled ? 'optional card' : null,
                          ]
                            .filter(Boolean)
                            .join(' + ') || 'Send directly to your recipient'}
                          {effectiveGift
                            ? ` · ${
                                effectiveGift.isFree
                                  ? 'FREE'
                                  : formatPrice(effectiveGift.effectivePricePkr)
                              }`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#1C3D34] underline underline-offset-2 shrink-0 whitespace-nowrap">
                      Send as Gift
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#141413]/10 space-y-2.5 text-xs text-[#45433E]">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-[#1C3D34] shrink-0" strokeWidth={1.5} />
                <span>{MAX_READY_DAYS_MESSAGE} Home delivery or free local studio pickup.</span>
              </div>
              {expressDeliveryConfig && expressStatus?.available && (
                <div className="flex items-start gap-2.5 text-[#1C3D34]">
                  <Zap className="w-4 h-4 text-[#8C5E2A] shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>
                    <strong>Express Delivery available now</strong> (
                    {formatPrice(expressDeliveryConfig.feePkr)}) —{' '}
                    {expressDeliveryConfig.dispatchWindowLabel}. Courier arrival depends on area.
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#1C3D34] shrink-0" strokeWidth={1.5} />
                <span>Mandatory WhatsApp order alert ({WHATSAPP_DISPLAY}) · COD, Easypaisa / JazzCash &amp; Card.</span>
              </div>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                  `Hello Vellum & Frame, I have a question about "${poster.title}" (${selectedSize}, ${QUALITY_LABELS[selectedQuality]}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 pt-1 font-medium text-[#1C3D34] underline underline-offset-4 decoration-[#1C3D34]/35 hover:decoration-[#1C3D34]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Ask about this print on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Genuine Customer Reviews & Ratings */}
        <div className="mt-16 pt-12 border-t border-[#141413]/10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[#8C5E2A]">
              Collector Feedback
            </p>
            <h2 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-medium text-[#141413]">
              Reviews &amp; Ratings
            </h2>
            <p className="mt-2 text-sm text-[#57554F]">
              Only genuine reviews submitted by visitors and verified buyers are shown here.
            </p>

            <form
              onSubmit={handleSubmitReview}
              className="mt-6 bg-white border border-[#141413]/10 rounded-lg p-5 space-y-3.5"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                Write a Review
              </h3>
              {revError && (
                <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] p-2.5 rounded">
                  {revError}
                </p>
              )}
              {revSuccess && (
                <p className="text-xs text-[#1C3D34] bg-[#F2EEE5] border border-[#1C3D34]/20 p-2.5 rounded">
                  {revSuccess}
                </p>
              )}

              <div>
                <span className="block text-xs font-medium text-[#57554F] mb-1">
                  Rating
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= revRating
                            ? 'text-[#8C5E2A] fill-[#8C5E2A]'
                            : 'text-[#D6D3CB]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="Zainab Raza"
                    className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Email (optional, verifies purchase)
                  </label>
                  <input
                    type="email"
                    value={revEmail}
                    onChange={(e) => setRevEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57554F] mb-1">
                  Your Review
                </label>
                <textarea
                  required
                  rows={3}
                  minLength={6}
                  maxLength={600}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share your impression of print detail, paper weight, or framing..."
                  className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md"
                />
              </div>

              <button
                type="submit"
                disabled={revSubmitting}
                className="w-full py-2.5 px-4 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
              >
                {revSubmitting ? 'Publishing…' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {loadingReviews ? (
              <div className="p-6 bg-white border border-[#141413]/10 rounded-lg text-xs text-[#78756E]">
                Loading reviews…
              </div>
            ) : reviews.length === 0 ? (
              <div className="p-8 bg-white border border-[#141413]/10 rounded-lg text-center">
                <p className="font-editorial text-lg text-[#141413]">
                  No reviews submitted for this print yet
                </p>
                <p className="mt-1.5 text-xs text-[#57554F]">
                  Be the first collector to share feedback on paper texture, print sharpness, and framing.
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white border border-[#141413]/10 rounded-lg p-5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#141413]">
                        {rev.customerName}
                      </span>
                      {rev.verifiedPurchase && (
                        <span className="text-[11px] font-medium text-[#1C3D34]">
                          · Verified Buyer
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#78756E]">
                      {new Date(rev.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating
                            ? 'text-[#8C5E2A] fill-[#8C5E2A]'
                            : 'text-[#D6D3CB]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#57554F] leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Related Artwork Suggestions */}
        {relatedPosters.length > 0 && onSelectPoster && (
          <div className="mt-16 pt-12 border-t border-[#141413]/10">
            <p className="text-xs font-medium uppercase tracking-wider text-[#8C5E2A]">
              Complementary Prints
            </p>
            <h2 className="mt-1.5 font-editorial text-2xl sm:text-3xl font-medium text-[#141413] mb-8">
              Related Artwork
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-7">
              {relatedPosters.map((rp) => (
                <PosterCard
                  key={rp.id}
                  poster={rp}
                  showDiscounts={showDiscounts}
                  onViewDetails={(chosen) => {
                    onSelectPoster(chosen);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onAddToBag={(chosen) =>
                    onAddToBag(
                      chosen,
                      chosen.sizes.includes('A4') ? 'A4' : chosen.sizes[0] || 'A4',
                      STANDARD_FRAME,
                      1,
                      'standard'
                    )
                  }
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Thumb-Friendly Sticky Purchase Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F4F0E8]/95 backdrop-blur-md border-t border-[#24241F]/12 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#5E5B54] truncate">
            {selectedSize} · {QUALITY_LABELS[selectedQuality]}
          </p>
          <p className="text-sm font-semibold text-[#141413] tabular-nums">
            {formatPrice(lineTotalPkr)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAdd}
            className="min-h-[40px] px-3.5 py-2 text-xs font-medium border border-[#1C3D34] text-[#1C3D34] rounded-md disabled:opacity-40 cursor-pointer"
          >
            {addedFeedback ? 'Added' : 'Add to Bag'}
          </button>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleBuyNow}
            className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md disabled:opacity-40 cursor-pointer"
          >
            Buy Now
          </button>
        </div>
      </div>
    </motion.section>
  );
}
