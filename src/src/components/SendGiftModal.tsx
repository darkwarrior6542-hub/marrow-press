import { useEffect } from 'react';
import { ArrowRight, Gift, ImagePlus, Sparkles, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  computeEffectiveGiftPrice,
  DEFAULT_GIFT_EXPERIENCE_CONFIG,
  formatPrice,
  GiftExperienceConfig,
} from '../types';

interface SendGiftModalProps {
  open: boolean;
  giftExperienceConfig?: GiftExperienceConfig;
  onClose: () => void;
  onChooseGallery: () => void;
  onChooseUploadPhoto: () => void;
}

export function SendGiftModal({
  open,
  giftExperienceConfig = DEFAULT_GIFT_EXPERIENCE_CONFIG,
  onClose,
  onChooseGallery,
  onChooseUploadPhoto,
}: SendGiftModalProps) {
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

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-[2px] p-4 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Send a Gift"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg bg-[#FAF8F5] border border-[#1F3D2E]/15 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 bg-white border-b border-[#141413]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#1F3D2E]/10 text-[#1F3D2E] flex items-center justify-center">
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-editorial text-xl font-medium text-[#141413] leading-tight">
                Send a Gift
              </h2>
              <p className="text-xs text-[#6B675E]">
                Wrap it nicely and send it straight to someone special.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Send a Gift"
            className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center text-[#57554F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* What's Included */}
          <div className="p-4 rounded-xl bg-[#F5EBDD]/75 border border-[#8C5E2A]/20 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#141413] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#8C5E2A]" />
                <span>Gift Experience Included</span>
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  giftPricing.isFree
                    ? 'bg-[#1F3D2E] text-white'
                    : 'bg-white border border-[#1F3D2E]/20 text-[#1F3D2E]'
                }`}
              >
                {giftPricing.isFree
                  ? 'FREE Offer'
                  : formatPrice(giftPricing.effectivePricePkr)}
              </span>
            </div>
            <p className="text-xs text-[#4F4B43] leading-relaxed">
              Attractive gift wrapping paper &amp; ribbon
              {giftExperienceConfig.personalMessageEnabled
                ? ', an optional personal message card,'
                : ''}{' '}
              and careful studio packaging delivered straight to their door.
            </p>
          </div>

          {/* Two Simple Choices */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B675E]">
              How would you like to start?
            </p>

            <button
              type="button"
              onClick={onChooseGallery}
              className="w-full p-4 rounded-xl bg-white border border-[#141413]/15 hover:border-[#1F3D2E] hover:shadow-sm transition-all flex items-center justify-between gap-3 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-lg bg-[#1F3D2E]/10 text-[#1F3D2E] flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-editorial text-base font-medium text-[#141413] group-hover:text-[#1F3D2E]">
                    Pick an Artwork from Gallery
                  </p>
                  <p className="text-xs text-[#6B675E] mt-0.5">
                    Choose any poster or set and send it wrapped as a gift.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#1F3D2E] shrink-0" />
            </button>

            <button
              type="button"
              onClick={onChooseUploadPhoto}
              className="w-full p-4 rounded-xl bg-white border border-[#141413]/15 hover:border-[#1F3D2E] hover:shadow-sm transition-all flex items-center justify-between gap-3 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-lg bg-[#F5EBDD] text-[#8C5E2A] flex items-center justify-center shrink-0">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-editorial text-base font-medium text-[#141413] group-hover:text-[#1F3D2E]">
                    Frame a Personal Photo (via WhatsApp)
                  </p>
                  <p className="text-xs text-[#6B675E] mt-0.5">
                    Send their photo privately on WhatsApp after ordering — we print in colour and gift-wrap it.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#1F3D2E] shrink-0" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
