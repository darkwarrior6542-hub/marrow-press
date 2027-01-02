import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Gift,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  ALL_POSTER_SIZES,
  CartItem,
  computeEffectiveGiftPrice,
  computeUnitPricePkr,
  DEFAULT_GIFT_EXPERIENCE_CONFIG,
  formatPrice,
  getPhotoFrameBasePricePkr,
  GiftExperienceConfig,
  PosterQuality,
  PosterSize,
  QUALITY_LABELS,
  SIZE_LABELS,
  SIZE_UPCHARGE_PKR,
  STANDARD_FRAME,
  WHATSAPP_DISPLAY,
} from '../types';

interface FrameMyPhotoModalProps {
  open: boolean;
  defaultGiftMode?: boolean;
  giftExperienceConfig?: GiftExperienceConfig;
  whatsappDisplay?: string;
  onClose: () => void;
  onAddToBag: (item: CartItem) => void;
  onBuyNow: (item: CartItem, asGift: boolean) => void;
}

const QUALITY_OPTIONS: PosterQuality[] = ['standard', 'premium'];

export function FrameMyPhotoModal({
  open,
  defaultGiftMode = false,
  giftExperienceConfig = DEFAULT_GIFT_EXPERIENCE_CONFIG,
  whatsappDisplay = WHATSAPP_DISPLAY,
  onClose,
  onAddToBag,
  onBuyNow,
}: FrameMyPhotoModalProps) {
  const [photoTitle, setPhotoTitle] = useState('My Framed Photo');
  const [selectedSize, setSelectedSize] = useState<PosterSize>('A4');
  const [selectedQuality, setSelectedQuality] = useState<PosterQuality>('standard');
  const [quantity, setQuantity] = useState(1);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [addedNotice, setAddedNotice] = useState(false);

  const giftPricing = computeEffectiveGiftPrice(giftExperienceConfig);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const unitPrice = computeUnitPricePkr(
    getPhotoFrameBasePricePkr(selectedQuality),
    selectedSize,
    STANDARD_FRAME
  );
  const lineTotal = unitPrice * quantity;

  const buildItem = (): CartItem => ({
    kind: 'photo_frame',
    photoId: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: photoTitle.trim() || 'My Framed Photo',
    imageUrl: '',
    photoViaWhatsapp: true,
    size: selectedSize,
    quality: selectedQuality,
    frame: STANDARD_FRAME,
    quantity,
  });

  const handleProceed = (asGift: boolean) => {
    if (!rightsConfirmed) {
      setError(
        'Please confirm that you have the right and permission to use the photo you will send on WhatsApp.'
      );
      return;
    }
    const item = buildItem();
    setQuantity(1);
    setRightsConfirmed(false);
    setError('');
    onBuyNow(item, asGift);
  };

  const handleAdd = () => {
    if (!rightsConfirmed) {
      setError(
        'Please confirm that you have the right and permission to use the photo you will send on WhatsApp.'
      );
      return;
    }
    onAddToBag(buildItem());
    setAddedNotice(true);
    setError('');
    window.setTimeout(() => setAddedNotice(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#141413]/50 backdrop-blur-[2px] p-4 sm:p-6 flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Frame My Photo"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-4xl bg-[#FAF8F5] border border-[#141413]/12 rounded-xl shadow-2xl my-4 sm:my-8 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#141413]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#1F3D2E]/10 text-[#1F3D2E] flex items-center justify-center shrink-0">
              {defaultGiftMode ? (
                <Gift className="w-4 h-4" />
              ) : (
                <MessageCircle className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-editorial text-lg sm:text-xl font-medium text-[#141413] leading-tight">
                {defaultGiftMode ? 'Frame a Photo as a Gift' : 'Frame My Photo'}
              </h2>
              <p className="text-[11px] text-[#6B675E] truncate">
                No website upload — send your photo directly to our studio on WhatsApp after ordering.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Frame My Photo"
            className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center text-[#57554F] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: WhatsApp Photo Sharing Guide + Rights & Privacy Notice */}
          <div className="lg:col-span-6 p-5 sm:p-6 bg-[#F2EEE5]/70 border-b lg:border-b-0 lg:border-r border-[#141413]/10 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1F3D2E]">
                How to Send Your Photo
              </p>

              <div className="p-4 sm:p-5 rounded-xl bg-white border border-[#1F3D2E]/20 shadow-xs space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#1F3D2E] text-white flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3 className="font-editorial text-lg font-medium text-[#141413] leading-snug">
                      Send Your Picture on WhatsApp
                    </h3>
                    <p className="mt-1 text-xs text-[#57554F] leading-relaxed">
                      Instead of uploading your photo to this website, simply place your order here and share your picture directly in our studio WhatsApp chat (
                      <span className="font-mono text-[#141413]">{whatsappDisplay}</span>).
                    </p>
                  </div>
                </div>

                <ol className="space-y-2.5 pt-3 border-t border-[#141413]/10 text-xs text-[#45433E]">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[10px] font-semibold text-[#8C5E2A] bg-[#F5EBDD] px-1.5 py-0.5 rounded shrink-0 mt-0.5">
                      01
                    </span>
                    <span>
                      Choose your paper quality, size, and quantity, then complete checkout.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[10px] font-semibold text-[#8C5E2A] bg-[#F5EBDD] px-1.5 py-0.5 rounded shrink-0 mt-0.5">
                      02
                    </span>
                    <span>
                      Tap <strong>Confirm &amp; Notify on WhatsApp</strong> on the confirmation screen.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-[10px] font-semibold text-[#8C5E2A] bg-[#F5EBDD] px-1.5 py-0.5 rounded shrink-0 mt-0.5">
                      03
                    </span>
                    <span>
                      Attach your original photo directly in that WhatsApp chat with your Order Tracking ID. We print it in full colour (no drawings, filters, or AI edits) and frame it ready to hang.
                    </span>
                  </li>
                </ol>
              </div>
            </div>

            {/* Clear Photo Responsibility, Rights & Privacy Reassurance */}
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#8C5E2A]/25 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#8C5E2A] shrink-0 mt-0.5" strokeWidth={1.85} />
                <div className="text-[11px] leading-relaxed text-[#4F4B43]">
                  <p className="font-semibold text-[#141413]">
                    Your Photo, Your Responsibility
                  </p>
                  <p className="mt-0.5">
                    Any photograph you share is your personal responsibility. Please only send pictures that you own or have the right and permission to use.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#1F3D2E]/6 border border-[#1F3D2E]/20 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-[#1F3D2E] shrink-0 mt-0.5" strokeWidth={1.85} />
                <div className="text-[11px] leading-relaxed text-[#4F4B43]">
                  <p className="font-semibold text-[#1F3D2E]">
                    Private &amp; Used Only for Your Order
                  </p>
                  <p className="mt-0.5">
                    Your photo is never uploaded to this website. It is handled privately by our studio and used strictly to print and fulfill your framing order.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Options & Proceed to Checkout */}
          <div className="lg:col-span-6 p-5 sm:p-6 bg-white space-y-5">
            {error && (
              <div
                role="alert"
                className="p-3 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
              >
                {error}
              </div>
            )}

            {/* Photo Label */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F3D2E] mb-1.5">
                Frame Label (Optional)
              </label>
              <input
                type="text"
                maxLength={60}
                value={photoTitle}
                onChange={(e) => setPhotoTitle(e.target.value)}
                placeholder="e.g. Family Dinner Photo"
                className="w-full px-3.5 py-2.5 text-sm border border-[#141413]/15 rounded-lg focus:outline-none focus:border-[#1F3D2E]"
              />
            </div>

            {/* Paper Quality */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2">
                Paper Quality
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {QUALITY_OPTIONS.map((q) => {
                  const active = selectedQuality === q;
                  const price = getPhotoFrameBasePricePkr(q);
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setSelectedQuality(q)}
                      className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#1F3D2E] bg-[#1F3D2E] text-white'
                          : 'border-[#141413]/15 bg-white text-[#141413] hover:border-[#1F3D2E]/50'
                      }`}
                    >
                      <span className="block text-xs font-semibold">
                        {QUALITY_LABELS[q]}
                      </span>
                      <span
                        className={`block text-[11px] tabular-nums mt-0.5 ${
                          active ? 'text-white/85' : 'text-[#6B675E]'
                        }`}
                      >
                        From {formatPrice(price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Paper Size */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2">
                Paper Size
              </span>
              <div className="grid grid-cols-2 gap-2">
                {ALL_POSTER_SIZES.map((sz) => {
                  const active = selectedSize === sz;
                  const extra = SIZE_UPCHARGE_PKR[sz];
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#1F3D2E] bg-[#1F3D2E] text-white'
                          : 'border-[#141413]/15 bg-white text-[#141413] hover:border-[#1F3D2E]/50'
                      }`}
                    >
                      <span className="block text-xs font-semibold">{SIZE_LABELS[sz]}</span>
                      <span
                        className={`block text-[10px] tabular-nums ${
                          active ? 'text-white/85' : 'text-[#6B675E]'
                        }`}
                      >
                        {extra === 0 ? 'Standard size' : `+${formatPrice(extra)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Single Studio Frame Option (Consistent with Storefront) */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2">
                Frame Finish
              </span>
              <div className="px-3 py-2 rounded-lg border border-[#1F3D2E] bg-[#1F3D2E] text-white text-left">
                <p className="text-[11px] font-semibold leading-snug">
                  Studio-crafted frame · Ready to hang · Made for your walls.
                </p>
                <p className="mt-1 text-[10px] text-white/85 leading-snug">
                  Carefully crafted and assembled by our studio, with an easy-to-hang design. Your artwork arrives framed and ready to display.
                </p>
              </div>
            </div>

            {/* Quantity & Live Price */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#141413]/10">
              <div className="inline-flex items-center border border-[#141413]/15 rounded-lg bg-[#FAF8F5]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 inline-flex items-center justify-center text-[#141413] hover:bg-black/5 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-10 inline-flex items-center justify-center text-[#141413] hover:bg-black/5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-[#6B675E]">
                  Frame Price
                </p>
                <p className="text-xl font-bold text-[#1F3D2E] tabular-nums">
                  {formatPrice(lineTotal)}
                </p>
              </div>
            </div>

            {/* Permission & Privacy Acknowledgement */}
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FAF8F5] border border-[#141413]/12 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rightsConfirmed}
                onChange={(e) => {
                  setRightsConfirmed(e.target.checked);
                  if (e.target.checked) setError('');
                }}
                className="mt-0.5 accent-[#1F3D2E] w-4 h-4 shrink-0 cursor-pointer"
              />
              <span className="text-[11px] leading-snug text-[#45433E]">
                I understand I am responsible for the photo I send on WhatsApp and confirm I have the right and permission to use it.
              </span>
            </label>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-0.5">
              {defaultGiftMode ? (
                <button
                  type="button"
                  onClick={() => handleProceed(true)}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-[#1F3D2E] text-white rounded-lg hover:bg-[#162D22] transition-colors cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    Continue to Send as a Gift ·{' '}
                    {giftPricing.isFree ? 'FREE Gift Wrap' : `+${formatPrice(giftPricing.effectivePricePkr)}`}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleProceed(false)}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-[#1F3D2E] text-white rounded-lg hover:bg-[#162D22] transition-colors cursor-pointer"
                  >
                    <span>Buy for Myself · {formatPrice(lineTotal)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    {giftPricing.enabled && (
                      <button
                        type="button"
                        onClick={() => handleProceed(true)}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#F5EBDD] border border-[#8C5E2A]/30 text-[#141413] rounded-lg hover:bg-[#EFE1CE] transition-colors cursor-pointer"
                      >
                        <Gift className="w-3.5 h-3.5 text-[#8C5E2A]" />
                        <span>
                          Send as Gift{' '}
                          {giftPricing.isFree
                            ? '(FREE)'
                            : `(+${formatPrice(giftPricing.effectivePricePkr)})`}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleAdd}
                      className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#1F3D2E]/25 text-[#1F3D2E] bg-white rounded-lg hover:bg-[#1F3D2E]/5 transition-colors cursor-pointer ${
                        !giftPricing.enabled ? 'col-span-2' : ''
                      }`}
                    >
                      {addedNotice ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added to Bag!</span>
                        </>
                      ) : (
                        <span>Add to Bag</span>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
