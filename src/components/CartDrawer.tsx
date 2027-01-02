import { useEffect } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CartItem,
  computeOrderPricingBreakdown,
  DEFAULT_CHARGES_CONFIG,
  DEFAULT_DISCOUNT_SETTINGS,
  DiscountSettings,
  formatPrice,
  FRAME_LABELS,
  getCartItemUnitPricePkr,
  getCartTotalPosterCount,
  QUALITY_LABELS,
  ShippingChargeConfig,
} from '../types';
import { PosterArtwork } from './PosterArtwork';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  chargesConfig?: ShippingChargeConfig;
  discountSettings?: DiscountSettings;
  onClose: () => void;
  onUpdateQuantity: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onCheckout: () => void;
  onAskDiscount: (itemsSummary: string[], totalBasePkr: number) => void;
}

export function CartDrawer({
  open,
  items,
  chargesConfig = DEFAULT_CHARGES_CONFIG,
  discountSettings = DEFAULT_DISCOUNT_SETTINGS,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  onAskDiscount,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const subtotalPkr = items.reduce(
    (sum, item) => sum + getCartItemUnitPricePkr(item) * item.quantity,
    0
  );
  const totalPosterCount = getCartTotalPosterCount(items);
  const deliveryEstimate = computeOrderPricingBreakdown({
    subtotalPkr,
    discountAmountPkr: 0,
    deliveryMethod: 'delivery',
    chargesConfig,
  });
  const remainingForFreeShipping =
    chargesConfig.insuredDeliveryEnabled &&
    chargesConfig.insuredDeliveryPricePkr > 0 &&
    chargesConfig.freeDeliveryThresholdEnabled &&
    chargesConfig.freeDeliveryThresholdPkr > 0
      ? Math.max(0, chargesConfig.freeDeliveryThresholdPkr - subtotalPkr)
      : 0;

  const handleRequestBagDiscount = () => {
    const summary = items.map((item) => {
      const unit = getCartItemUnitPricePkr(item);
      const title =
        item.kind === 'photo_frame'
          ? item.title
          : item.kind === 'poster'
            ? item.poster.title
            : item.kind === 'set'
              ? item.posterSet.title
              : `${item.title} (${item.posters.map((p) => p.title).join(', ')})`;
      return `${item.quantity}× ${title} (${QUALITY_LABELS[item.quality || 'standard']}, ${item.size}, ${FRAME_LABELS[item.frame]}) — ${formatPrice(
        unit * item.quantity
      )}`;
    });
    onClose();
    onAskDiscount(summary, subtotalPkr);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#141413]/45 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-[#F6F4EF] h-full flex flex-col border-l border-[#141413]/12 shadow-2xl"
          >
            <div className="px-6 py-5 border-b border-[#141413]/10 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#1C3D34]" strokeWidth={1.75} />
                <h2 className="font-editorial text-lg font-medium text-[#141413]">
                  Your Bag
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close bag"
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#45433E] hover:text-[#141413] rounded-md hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <p className="font-editorial text-lg text-[#141413]">
                    Your bag is empty
                  </p>
                  <p className="mt-2 text-sm text-[#57554F] max-w-xs">
                    Browse the curated poster collection or build a custom wall set to begin.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-5 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer"
                  >
                    Continue Browsing
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item, idx) => {
                    const unitPrice = getCartItemUnitPricePkr(item);
                    const title =
                      item.kind === 'photo_frame'
                        ? item.title
                        : item.kind === 'poster'
                          ? item.poster.title
                          : item.kind === 'set'
                            ? item.posterSet.title
                            : item.title;
                    const imageUrl =
                      item.kind === 'photo_frame'
                        ? item.imageUrl
                        : item.kind === 'poster'
                          ? item.poster.imageUrl
                          : item.kind === 'set'
                            ? item.posterSet.extraImages?.[0] ||
                              item.includedPosters[0]?.imageUrl ||
                              ''
                            : item.posters[0]?.imageUrl || '';
                    const maxStock =
                      item.kind === 'photo_frame'
                        ? 20
                        : item.kind === 'poster'
                          ? item.poster.stock
                          : item.kind === 'set'
                            ? item.posterSet.stock
                            : Math.max(1, Math.min(...item.posters.map((p) => p.stock)));
                    const itemKey =
                      item.kind === 'photo_frame'
                        ? `pf-${item.photoId}-${item.size}-${item.quality}`
                        : item.kind === 'poster'
                          ? `p-${item.poster.id}-${item.size}-${item.quality}-${item.frame}`
                          : item.kind === 'set'
                            ? `s-${item.posterSet.id}-${item.size}-${item.quality}-${item.frame}`
                            : `cb-${item.bundleId}-${item.quality}`;

                    return (
                      <div
                        key={itemKey}
                        className="flex gap-4 p-4 bg-white border border-[#141413]/10 rounded-lg"
                      >
                        <div className="w-16 aspect-[3/4] shrink-0 bg-[#ECE9E2] rounded overflow-hidden">
                          {item.kind === 'photo_frame' && !imageUrl ? (
                            <div className="w-full h-full bg-[#1F3D2E]/8 border border-[#1F3D2E]/20 flex flex-col items-center justify-center gap-1 p-1.5 text-center text-[#1F3D2E]">
                              <MessageCircle className="w-5 h-5" strokeWidth={1.75} />
                              <span className="text-[9px] font-semibold leading-tight">
                                Via WhatsApp
                              </span>
                            </div>
                          ) : (
                            <PosterArtwork imageUrl={imageUrl} title={title} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#141413] truncate">
                              {title}
                            </h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(idx)}
                              aria-label={`Remove ${title}`}
                              className="text-[#5E5B54] hover:text-[#991B1B] min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md hover:bg-black/5 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-[#5E5B54] mt-0.5">
                            {item.kind === 'photo_frame'
                              ? item.photoViaWhatsapp || !item.imageUrl
                                ? 'Photo via WhatsApp · '
                                : 'Original Colour Photo · '
                              : item.kind === 'set'
                                ? `${item.posterSet.posterIds.length}-Poster Set · `
                                : item.kind === 'custom_bundle'
                                  ? `${item.posters.length} Artworks${
                                      item.discountPercent > 0
                                        ? ` (${item.discountPercent}% Off)`
                                        : ''
                                    } · `
                                  : ''}
                            {QUALITY_LABELS[item.quality || 'standard']} · {item.size} ·{' '}
                            {FRAME_LABELS[item.frame]}
                          </p>
                          {item.kind === 'custom_bundle' && (
                            <p className="text-[11px] text-[#57554F] mt-1 truncate">
                              Includes: {item.posters.map((p) => p.title).join(', ')}
                            </p>
                          )}

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#141413]/15 rounded-md">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(idx, -1)}
                                aria-label={`Decrease quantity of ${title}`}
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[#141413] hover:bg-black/5 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-3 text-xs font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(idx, 1)}
                                disabled={item.quantity >= maxStock}
                                aria-label={`Increase quantity of ${title}`}
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[#141413] hover:bg-black/5 disabled:opacity-40 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className="text-sm font-medium text-[#141413] tabular-nums">
                              {formatPrice(unitPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="p-6 bg-white border-t border-[#141413]/10 space-y-3.5">
                {discountSettings.allowDiscountRequests && totalPosterCount >= 2 && (
                  <button
                    type="button"
                    onClick={handleRequestBagDiscount}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-[#57554F] bg-[#F6F4EF] border border-[#141413]/12 rounded-md hover:text-[#141413] hover:border-[#141413]/25 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageCircle className="w-3.5 h-3.5 shrink-0 text-[#8C5E2A]" />
                      <span>Buying {totalPosterCount} posters? Ask about a set quote (Optional)</span>
                    </span>
                    <span className="underline">Inquire</span>
                  </button>
                )}

                <div className="text-xs text-[#57554F] space-y-1">
                  {!chargesConfig.insuredDeliveryEnabled ||
                  chargesConfig.insuredDeliveryPricePkr === 0 ? (
                    <span>No insured delivery fee applies — or pick up free at our local studio.</span>
                  ) : remainingForFreeShipping === 0 &&
                    chargesConfig.freeDeliveryThresholdEnabled &&
                    chargesConfig.freeDeliveryThresholdPkr > 0 ? (
                    <span>
                      Qualifies for complimentary {chargesConfig.insuredDeliveryLabel.toLowerCase()}.
                    </span>
                  ) : (
                    <span>
                      {chargesConfig.insuredDeliveryLabel}:{' '}
                      {formatPrice(deliveryEstimate.shippingPkr)}
                      {chargesConfig.freeDeliveryThresholdEnabled &&
                      chargesConfig.freeDeliveryThresholdPkr > 0
                        ? ` (Add ${formatPrice(remainingForFreeShipping)} more for free home delivery)`
                        : ' · Or pick up free at our local studio.'}
                    </span>
                  )}

                  {deliveryEstimate.appliedExtraCharges.length > 0 && (
                    <div className="pt-1 space-y-0.5 text-[11px] text-[#78756E]">
                      {deliveryEstimate.appliedExtraCharges.map((c) => (
                        <div key={c.id} className="flex justify-between">
                          <span>{c.label}</span>
                          <span className="tabular-nums">{formatPrice(c.amountPkr)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-base font-semibold text-[#141413]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatPrice(subtotalPkr)}</span>
                </div>

                <button
                  type="button"
                  onClick={onCheckout}
                  className="w-full py-3.5 px-5 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] transition-colors cursor-pointer"
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
