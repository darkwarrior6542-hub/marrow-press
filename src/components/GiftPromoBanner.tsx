import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Gift, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  computeEffectiveGiftPrice,
  formatPrice,
  GiftExperienceConfig,
} from '../types';

const DISMISS_KEY = 'vf_gift_promo_banner_dismissed';

interface GiftPromoBannerProps {
  giftExperienceConfig?: GiftExperienceConfig;
  hidden?: boolean;
  onExplore: () => void;
}

export function GiftPromoBanner({
  giftExperienceConfig,
  hidden = false,
  onExplore,
}: GiftPromoBannerProps) {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [scrolledIn, setScrolledIn] = useState(false);

  // Appear gently after scrolling, then auto-dismiss after 6 seconds so it never stays in the way
  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY > 320) {
        setScrolledIn(true);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!scrolledIn || dismissed || hidden) return;
    const timer = window.setTimeout(() => {
      setDismissed(true);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [scrolledIn, dismissed, hidden]);

  const pricing = useMemo(
    () => (giftExperienceConfig ? computeEffectiveGiftPrice(giftExperienceConfig) : null),
    [giftExperienceConfig]
  );

  const shouldShow =
    Boolean(giftExperienceConfig?.enabled) &&
    Boolean(pricing?.enabled) &&
    !dismissed &&
    !hidden &&
    scrolledIn;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <AnimatePresence>
      {shouldShow && pricing && (
        <motion.aside
          aria-label="Gift Experience promotion"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-20 lg:bottom-5 right-3 sm:right-5 left-auto max-w-[290px] w-[calc(100vw-24px)] z-30 pointer-events-auto"
        >
          <div className="bg-[#FAF8F5]/95 backdrop-blur-md border border-[#1F3D2E]/20 rounded-sm shadow-lg p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xs bg-[#1F3D2E] text-white flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4" strokeWidth={1.75} />
            </div>

            <button
              type="button"
              onClick={onExplore}
              className="flex-1 min-w-0 text-left group cursor-pointer"
            >
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-[#141413] leading-tight">
                  Gift Experience
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#1F3D2E]/10 text-[#1F3D2E] leading-none tabular-nums">
                  {pricing.isFree
                    ? 'FREE'
                    : formatPrice(pricing.effectivePricePkr)}
                </span>
              </div>
              <p className="text-[11px] text-[#57554F] mt-0.5 leading-snug truncate">
                {pricing.isPromoApplied && pricing.isFree
                  ? 'Intro offer — wrapping & card included'
                  : 'Wrap, ribbon & optional card'}
              </p>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#1F3D2E] mt-0.5 group-hover:underline underline-offset-2">
                <span>Explore</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss Gift Experience banner"
              className="w-7 h-7 rounded-full hover:bg-black/5 text-[#6B675E] hover:text-[#141413] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
