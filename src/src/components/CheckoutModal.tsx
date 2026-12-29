import { FormEvent, useEffect, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Gift,
  Lock,
  MapPin,
  MessageCircle,
  RotateCcw,
  Smartphone,
  Tag,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  CartItem,
  computeEffectiveGiftPrice,
  computeOrderPricingBreakdown,
  CustomerUserPublic,
  DEFAULT_CHARGES_CONFIG,
  DEFAULT_DISCOUNT_SETTINGS,
  DEFAULT_EXPRESS_DELIVERY_CONFIG,
  DEFAULT_GIFT_EXPERIENCE_CONFIG,
  DEFAULT_WEBSITE_SETTINGS,
  DeliveryMethod,
  DeliverySpeed,
  DiscountSettings,
  evaluateExpressDeliveryAvailability,
  ExpressAvailabilityStatus,
  ExpressDeliveryConfig,
  formatPrice,
  FRAME_LABELS,
  getCartItemUnitPricePkr,
  GiftExperienceConfig,
  MAX_READY_DAYS_MESSAGE,
  PaymentGatewayMethod,
  QUALITY_LABELS,
  ShippingChargeConfig,
  STANDARD_FRAME,
  STUDIO_PICKUP_ADDRESS,
  TrackedOrderView,
  WebsiteSettings,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '../types';
import { PosterArtwork } from './PosterArtwork';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  chargesConfig?: ShippingChargeConfig;
  expressDeliveryConfig?: ExpressDeliveryConfig;
  giftExperienceConfig?: GiftExperienceConfig;
  initialGiftMode?: boolean;
  discountSettings?: DiscountSettings;
  settings?: WebsiteSettings;
  customerToken?: string;
  customerUser?: CustomerUserPublic | null;
  onClose: () => void;
  onOrderSuccess: (order: TrackedOrderView, contact: string) => void;
  onTrackOrder: (orderNumber: string, contact: string) => void;
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mp_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function CheckoutModal({
  open,
  items,
  chargesConfig = DEFAULT_CHARGES_CONFIG,
  expressDeliveryConfig = DEFAULT_EXPRESS_DELIVERY_CONFIG,
  giftExperienceConfig = DEFAULT_GIFT_EXPERIENCE_CONFIG,
  initialGiftMode = false,
  discountSettings = DEFAULT_DISCOUNT_SETTINGS,
  settings = DEFAULT_WEBSITE_SETTINGS,
  customerToken,
  customerUser,
  onClose,
  onOrderSuccess,
  onTrackOrder,
}: CheckoutModalProps) {
  const siteName = settings.siteName || DEFAULT_WEBSITE_SETTINGS.siteName;
  const whatsappNumber = settings.whatsappNumber || WHATSAPP_NUMBER;
  const whatsappDisplay = settings.whatsappDisplay || WHATSAPP_DISPLAY;
  const studioAddress = settings.address || STUDIO_PICKUP_ADDRESS;
  const studioHours = settings.studioHours || DEFAULT_WEBSITE_SETTINGS.studioHours;
  const ordersPaused = Boolean(settings.ordersPaused);
  const ordersPausedMessage =
    settings.ordersPausedMessage || DEFAULT_WEBSITE_SETTINGS.ordersPausedMessage;
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('delivery');
  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>('normal');

  // Gift mode & recipient details (only shown when customer chooses Send a Gift)
  const [isGift, setIsGift] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recLine1, setRecLine1] = useState('');
  const [recCity, setRecCity] = useState('');
  const [recPostalCode, setRecPostalCode] = useState('');
  const [recCountry, setRecCountry] = useState('Pakistan');
  const [includeWrapping, setIncludeWrapping] = useState(true);
  const [giftMessage, setGiftMessage] = useState('');

  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Pakistan');

  const [paymentMethod, setPaymentMethod] = useState<PaymentGatewayMethod>('cod');
  const [transactionRef, setTransactionRef] = useState('');
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [cardGatewayConfigured, setCardGatewayConfigured] = useState(false);

  const [liveChargesConfig, setLiveChargesConfig] =
    useState<ShippingChargeConfig>(chargesConfig);
  const [liveExpressConfig, setLiveExpressConfig] =
    useState<ExpressDeliveryConfig>(expressDeliveryConfig);
  const [liveExpressStatus, setLiveExpressStatus] = useState<ExpressAvailabilityStatus>(
    () => evaluateExpressDeliveryAvailability(expressDeliveryConfig)
  );
  const [liveGiftConfig, setLiveGiftConfig] =
    useState<GiftExperienceConfig>(giftExperienceConfig);
  const [expressFallbackNotice, setExpressFallbackNotice] = useState('');
  const [liveDiscountSettings, setLiveDiscountSettings] =
    useState<DiscountSettings>(discountSettings);
  const [showPromoBox, setShowPromoBox] = useState(false);

  // Promo code state (optional / secondary)
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountAmountPkr: number;
  } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);

  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<TrackedOrderView | null>(null);
  const [confirmedWhatsappUrl, setConfirmedWhatsappUrl] = useState('');
  const [confirmedPhone, setConfirmedPhone] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [waOpened, setWaOpened] = useState(false);
  const [waReturned, setWaReturned] = useState(false);
  const [waConfirmed, setWaConfirmed] = useState(false);
  const [waConfirming, setWaConfirming] = useState(false);
  const [waConfirmError, setWaConfirmError] = useState('');
  const [retryNotice, setRetryNotice] = useState(false);

  useEffect(() => {
    setLiveChargesConfig(chargesConfig);
  }, [chargesConfig]);

  useEffect(() => {
    setLiveExpressConfig(expressDeliveryConfig);
    setLiveExpressStatus(evaluateExpressDeliveryAvailability(expressDeliveryConfig));
  }, [expressDeliveryConfig]);

  useEffect(() => {
    setLiveGiftConfig(giftExperienceConfig);
  }, [giftExperienceConfig]);

  useEffect(() => {
    setLiveDiscountSettings(discountSettings);
  }, [discountSettings]);

  const refreshLiveServiceStatus = () => {
    fetch('/api/service-status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            chargesConfig?: ShippingChargeConfig;
            expressDeliveryConfig?: ExpressDeliveryConfig;
            expressAvailability?: ExpressAvailabilityStatus;
            giftExperienceConfig?: GiftExperienceConfig;
          } | null
        ) => {
          if (!data) return;
          if (data.chargesConfig) setLiveChargesConfig(data.chargesConfig);
          if (data.expressDeliveryConfig) {
            setLiveExpressConfig(data.expressDeliveryConfig);
          }
          if (data.expressAvailability) {
            setLiveExpressStatus(data.expressAvailability);
            if (!data.expressAvailability.available) {
              setDeliverySpeed((prev) => {
                if (prev === 'express') {
                  setExpressFallbackNotice(
                    'Express Delivery is now unavailable and was switched to Normal Delivery.'
                  );
                }
                return 'normal';
              });
            }
          }
          if (data.giftExperienceConfig) {
            setLiveGiftConfig(data.giftExperienceConfig);
            if (!data.giftExperienceConfig.enabled) {
              setIsGift(false);
            }
          }
        }
      )
      .catch(() => {});
  };

  useEffect(() => {
    if (!open) return;
    setIdempotencyKey(makeIdempotencyKey());
    setIsGift(Boolean(initialGiftMode && giftExperienceConfig.enabled));
    setExpressFallbackNotice('');
    if (customerUser) {
      setCustomerName((prev) => prev || customerUser.name);
      setCustomerEmail((prev) => prev || customerUser.email);
      setCustomerPhone((prev) => prev || customerUser.phone);
    }
    fetch('/api/payments/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            cardGatewayConfigured?: boolean;
            chargesConfig?: ShippingChargeConfig;
            expressDeliveryConfig?: ExpressDeliveryConfig;
            expressAvailability?: ExpressAvailabilityStatus;
            giftExperienceConfig?: GiftExperienceConfig;
            discountSettings?: DiscountSettings;
          } | null
        ) => {
          if (data) {
            setCardGatewayConfigured(Boolean(data.cardGatewayConfigured));
            if (data.chargesConfig) setLiveChargesConfig(data.chargesConfig);
            if (data.expressDeliveryConfig) setLiveExpressConfig(data.expressDeliveryConfig);
            if (data.expressAvailability) {
              setLiveExpressStatus(data.expressAvailability);
              if (!data.expressAvailability.available) {
                setDeliverySpeed('normal');
              }
            }
            if (data.giftExperienceConfig) {
              setLiveGiftConfig(data.giftExperienceConfig);
              if (!data.giftExperienceConfig.enabled) {
                setIsGift(false);
              }
            }
            if (data.discountSettings) {
              setLiveDiscountSettings(data.discountSettings);
              if (!data.discountSettings.allowPromoCodesAtCheckout) {
                setAppliedPromo(null);
                setShowPromoBox(false);
              }
            }
          }
        }
      )
      .catch(() => setCardGatewayConfigured(false));

    // Keep Express Delivery availability fresh while checkout is open
    const interval = window.setInterval(refreshLiveServiceStatus, 20000);
    return () => window.clearInterval(interval);
  }, [open, customerUser, initialGiftMode, giftExperienceConfig.enabled]);

  useEffect(() => {
    if (!open || !confirmedOrder || !waOpened || waConfirmed) return;
    const handleReturn = () => {
      if (document.visibilityState === 'visible') {
        setWaReturned(true);
      }
    };
    const handleFocus = () => setWaReturned(true);
    document.addEventListener('visibilitychange', handleReturn);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleReturn);
      window.removeEventListener('focus', handleFocus);
    };
  }, [open, confirmedOrder, waOpened, waConfirmed]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || submitting) return;
      // Keep the mandatory WhatsApp step open until the customer confirms sending
      if (confirmedOrder && !waConfirmed) return;
      if (waConfirmed) {
        resetAndClose();
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, confirmedOrder, waConfirmed, onClose]);

  if (!open) return null;

  const subtotalPkr = items.reduce(
    (sum, item) => sum + getCartItemUnitPricePkr(item) * item.quantity,
    0
  );
  const discountAmountPkr =
    liveDiscountSettings.allowPromoCodesAtCheckout && appliedPromo
      ? appliedPromo.discountAmountPkr
      : 0;
  const effectiveGiftPricing = computeEffectiveGiftPrice(liveGiftConfig);
  const activeGiftOrder = isGift && effectiveGiftPricing.enabled;
  const effectiveDeliverySpeed: DeliverySpeed =
    deliveryMethod === 'delivery' && deliverySpeed === 'express' && liveExpressStatus.available
      ? 'express'
      : 'normal';

  const pricing = computeOrderPricingBreakdown({
    subtotalPkr,
    discountAmountPkr,
    deliveryMethod,
    deliverySpeed: effectiveDeliverySpeed,
    chargesConfig: liveChargesConfig,
    expressDeliveryConfig: liveExpressConfig,
    isGift: activeGiftOrder,
    giftExperienceConfig: liveGiftConfig,
  });
  const shippingPkr = pricing.shippingPkr;
  const totalPkr = pricing.totalPkr;

  const formatCardInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleApplyPromo = async () => {
    setPromoError('');
    if (!promoInput.trim()) return;
    setValidatingPromo(true);
    try {
      const res = await fetch('/api/checkout/validate-discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promoInput.trim(), subtotalPkr }),
      });
      const data = (await res.json()) as {
        code?: string;
        discountAmountPkr?: number;
        error?: string;
      };
      if (!res.ok || !data.code || !data.discountAmountPkr) {
        setAppliedPromo(null);
        setPromoError(data.error || 'Invalid promo code.');
        return;
      }
      setAppliedPromo({
        code: data.code,
        discountAmountPkr: data.discountAmountPkr,
      });
    } catch {
      setPromoError('Unable to check promo code right now.');
    } finally {
      setValidatingPromo(false);
    }
  };

  const buildWhatsAppHref = (order: TrackedOrderView) => {
    const hasPhotoFrame =
      order.orderKind === 'photo_frame' ||
      order.items.some((i) => i.itemType === 'photo_frame' || i.photoViaWhatsapp);
    const itemLines = order.items
      .map(
        (i) =>
          `• ${i.quantity}x ${i.title}${
            i.itemType === 'photo_frame' && !i.isUploadedPhoto
              ? ' [SEND PHOTO IN THIS WHATSAPP CHAT]'
              : ''
          } (${QUALITY_LABELS[i.quality || 'standard']}, ${i.size}, ${FRAME_LABELS[i.frame]}) — ${formatPrice(i.lineTotalPkr)}`
      )
      .join('\n');
    const extraChargeLines = (order.extraCharges || []).map(
      (c) => `${c.label}: ${formatPrice(c.amountPkr)}`
    );
    const message = [
      `Hello ${siteName}, I just placed order ${order.orderNumber}:`,
      itemLines,
      `Delivery: ${order.deliveryMethod === 'pickup' ? 'Local Studio Collection' : order.destination}`,
      ...(order.deliveryMethod === 'delivery'
        ? [
            `${order.shippingLabel || 'Insured Delivery'}: ${
              order.shippingPkr === 0 ? 'Free' : formatPrice(order.shippingPkr)
            }`,
          ]
        : []),
      ...extraChargeLines,
      `Payment: ${order.paymentMethod}`,
      `Total: ${formatPrice(order.totalPkr)}`,
      `Name: ${order.customerName}`,
      ...(hasPhotoFrame
        ? [
            `Photo Step: I am attaching my personal photograph in this chat for order ${order.orderNumber}. I confirm I have the right and permission to use it.`,
          ]
        : []),
      order.readyTimelineNote || MAX_READY_DAYS_MESSAGE,
    ].join('\n');
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (paymentMethod === 'card' && !cardGatewayConfigured) {
      setError(
        'Online card gateway is not configured on this server (STRIPE_SECRET_KEY missing). Select Cash on Delivery, Easypaisa / JazzCash, Bank Transfer, or WhatsApp.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }

      const response = await fetch('/api/checkout/process', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          idempotencyKey,
          discountCode: appliedPromo?.code,
          items: items.map((i) =>
            i.kind === 'photo_frame'
              ? {
                  itemType: 'photo_frame',
                  photoViaWhatsapp: true,
                  photoTitle: i.title,
                  size: i.size,
                  quality: i.quality || 'standard',
                  frame: STANDARD_FRAME,
                  quantity: i.quantity,
                }
              : i.kind === 'custom_bundle'
                ? {
                    itemType: 'custom_bundle',
                    posterIds: i.posters.map((p) => p.id),
                    size: i.size,
                    quality: i.quality || 'standard',
                    frame: STANDARD_FRAME,
                    quantity: i.quantity,
                  }
                : i.kind === 'set'
                  ? {
                      itemType: 'set',
                      setId: i.posterSet.id,
                      size: i.size,
                      quality: i.quality || 'standard',
                      frame: STANDARD_FRAME,
                      quantity: i.quantity,
                    }
                  : {
                      itemType: 'poster',
                      posterId: i.poster.id,
                      size: i.size,
                      quality: i.quality || 'standard',
                      frame: STANDARD_FRAME,
                      quantity: i.quantity,
                    }
          ),
          customerName,
          customerEmail,
          customerPhone,
          deliveryMethod,
          deliverySpeed: effectiveDeliverySpeed,
          gift: activeGiftOrder
            ? {
                isGift: true,
                recipientName,
                recipientPhone,
                recipientAddress:
                  deliveryMethod === 'delivery'
                    ? {
                        line1: recLine1,
                        city: recCity,
                        postalCode: recPostalCode,
                        country: recCountry,
                      }
                    : undefined,
                giftMessage: liveGiftConfig.personalMessageEnabled ? giftMessage : '',
                includeWrapping: liveGiftConfig.wrappingEnabled ? includeWrapping : false,
              }
            : { isGift: false },
          shippingAddress:
            deliveryMethod === 'delivery' && !activeGiftOrder
              ? { line1, city, postalCode, country }
              : undefined,
          payment:
            paymentMethod === 'card'
              ? {
                  method: 'card',
                  cardholderName,
                  cardNumber,
                  expiry,
                  cvc,
                }
              : paymentMethod === 'easypaisa_jazzcash' ||
                  paymentMethod === 'bank_transfer'
                ? {
                    method: paymentMethod,
                    transactionRef,
                  }
                : { method: paymentMethod },
        }),
      });

      const data = (await response.json()) as {
        order?: TrackedOrderView;
        whatsappNotifyUrl?: string;
        expressUnavailable?: boolean;
        error?: string;
      };

      if (!response.ok || !data.order) {
        if (data.expressUnavailable) {
          setDeliverySpeed('normal');
          setExpressFallbackNotice(
            data.error || 'Express Delivery is no longer available. Switched to Normal Delivery.'
          );
          refreshLiveServiceStatus();
        }
        setError(data.error || 'Unable to process checkout. Please check your details.');
        setSubmitting(false);
        return;
      }

      const trackContact = customerPhone.trim() || customerEmail.trim().toLowerCase();
      try {
        const existingRaw = window.localStorage.getItem('marrow_recent_orders');
        const parsed = existingRaw ? (JSON.parse(existingRaw) as unknown) : [];
        const list = Array.isArray(parsed) ? parsed : [];
        const updated = [
          {
            orderNumber: data.order.orderNumber,
            contact: trackContact,
            createdAt: data.order.createdAt,
            totalPkr: data.order.totalPkr,
          },
          ...list.filter(
            (r: { orderNumber?: string }) =>
              r?.orderNumber !== data.order?.orderNumber
          ),
        ].slice(0, 5);
        window.localStorage.setItem('marrow_recent_orders', JSON.stringify(updated));
      } catch {
        // ignore storage restrictions
      }
      setConfirmedOrder(data.order);
      setConfirmedWhatsappUrl(data.whatsappNotifyUrl || '');
      setConfirmedPhone(trackContact);
      setWaOpened(false);
      setWaReturned(false);
      setWaConfirmed(false);
      setWaConfirmError('');
      setRetryNotice(false);
      onOrderSuccess(data.order, trackContact);
    } catch {
      setError('Network error while contacting server. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyOrderId = () => {
    if (!confirmedOrder) return;
    navigator.clipboard?.writeText(confirmedOrder.orderNumber).catch(() => {});
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  const handleConfirmWhatsappSent = async () => {
    if (!confirmedOrder || waConfirming) return;
    setWaConfirming(true);
    setWaConfirmError('');
    try {
      const response = await fetch('/api/orders/confirm-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: confirmedOrder.orderNumber,
          contact: confirmedPhone,
        }),
      });
      const data = (await response.json()) as {
        order?: TrackedOrderView;
        error?: string;
      };
      if (!response.ok || !data.order) {
        setWaConfirmError(
          data.error || 'Could not update confirmation status. Please try again.'
        );
        return;
      }
      setConfirmedOrder(data.order);
      setWaConfirmed(true);
      setRetryNotice(false);
    } catch {
      setWaConfirmError(
        'Network error while confirming. Please make sure you are connected and try again.'
      );
    } finally {
      setWaConfirming(false);
    }
  };

  const resetAndClose = () => {
    setConfirmedOrder(null);
    setConfirmedWhatsappUrl('');
    setWaOpened(false);
    setWaReturned(false);
    setWaConfirmed(false);
    setWaConfirming(false);
    setWaConfirmError('');
    setRetryNotice(false);
    setCopiedId(false);
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError('');
    setShowPromoBox(false);
    setTransactionRef('');
    setIsGift(false);
    setGiftMessage('');
    setDeliverySpeed('normal');
    setExpressFallbackNotice('');
    setError('');
    onClose();
  };

  const cardBlocked = paymentMethod === 'card' && !cardGatewayConfigured;

  // Compact centered success pop-up after customer confirms WhatsApp notification
  if (confirmedOrder && waConfirmed) {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#141413]/45 backdrop-blur-[2px] p-4 flex items-center justify-center"
        role="dialog"
        aria-modal="true"
        aria-label="Order Confirmed"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[360px] bg-[#FAF8F5] border border-[#1C3D34]/15 rounded-2xl shadow-2xl p-6 sm:p-7 text-center"
        >
          {/* Smooth Checkmark Tick Animation */}
          <motion.div
            initial={{ scale: 0.55, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 280, damping: 20 }}
            className="w-16 h-16 mx-auto rounded-full bg-[#1C3D34]/10 border border-[#1C3D34]/20 flex items-center justify-center"
          >
            <svg
              viewBox="0 0 52 52"
              className="w-9 h-9 text-[#1C3D34]"
              fill="none"
              aria-hidden="true"
            >
              <motion.path
                d="M13 27.5l8.5 8.5L39 17.5"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </motion.div>

          {/* Message revealed smoothly after tick */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4"
          >
            {confirmedOrder.orderKind === 'gift' ? (
              <>
                <h3 className="font-editorial text-xl sm:text-[22px] font-medium text-[#141413] tracking-tight">
                  A little happiness is on its way!
                </h3>
                <p className="mt-2.5 text-[13px] leading-relaxed text-[#57554F]">
                  Thank you for choosing our studio. We&apos;re preparing something
                  special. We&apos;ll keep you updated on WhatsApp!
                </p>
              </>
            ) : (
              <>
                <h3 className="font-editorial text-xl sm:text-[22px] font-medium text-[#141413] tracking-tight">
                  Thank you for choosing us!
                </h3>
                <p className="mt-2.5 text-[13px] leading-relaxed text-[#57554F]">
                  Your order means a lot to our little studio. We&apos;ll keep you updated
                  on WhatsApp as your artwork is prepared. You can also track your order
                  anytime using your tracking ID.
                </p>
              </>
            )}
          </motion.div>

          {/* Order Tracking ID */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: 0.64, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 px-3.5 py-2.5 bg-white border border-[#1C3D34]/15 rounded-xl flex items-center justify-between gap-2"
          >
            <div className="text-left min-w-0">
              <span className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#78756E]">
                Tracking ID
              </span>
              <span className="block text-sm font-mono font-semibold text-[#1C3D34] truncate">
                {confirmedOrder.orderNumber}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyOrderId}
              aria-label="Copy tracking ID"
              className="shrink-0 w-8 h-8 rounded-lg border border-[#1C3D34]/15 bg-[#F6F4EF] hover:bg-[#1C3D34]/8 text-[#1C3D34] flex items-center justify-center transition-colors cursor-pointer"
            >
              {copiedId ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </motion.div>

          {/* Two Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 grid grid-cols-2 gap-2.5"
          >
            <button
              type="button"
              onClick={resetAndClose}
              className="px-3.5 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-lg hover:bg-[#142D26] transition-colors cursor-pointer"
            >
              Return to Gallery
            </button>
            <button
              type="button"
              onClick={handleCopyOrderId}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium bg-white border border-[#1C3D34]/25 text-[#1C3D34] rounded-lg hover:bg-[#1C3D34]/5 transition-colors cursor-pointer"
            >
              {copiedId ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Tracking ID</span>
                </>
              )}
            </button>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#141413]/50 backdrop-blur-[2px] p-4 sm:p-6 flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Secure Checkout"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-4xl bg-[#F6F4EF] border border-[#141413]/12 rounded-lg shadow-2xl my-6 overflow-hidden"
      >
        <div className="px-6 py-4 bg-white border-b border-[#141413]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#1C3D34]" strokeWidth={1.75} />
            <h2 className="font-editorial text-lg font-medium text-[#141413]">
              {confirmedOrder ? 'Order Confirmation' : 'Checkout & Payment'}
            </h2>
          </div>
          {!confirmedOrder && (
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="Close checkout"
              className="p-2 text-[#57554F] hover:text-[#141413] rounded-md hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {confirmedOrder ? (
          <div className="p-6 sm:p-10 bg-white">
            <div className="max-w-xl mx-auto">
              <div className="flex flex-wrap items-center justify-between gap-3 text-[#141413]">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-7 h-7 text-[#1C3D34]" strokeWidth={1.75} />
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#78756E]">
                      Order Logged Successfully
                    </p>
                    <h3 className="font-editorial text-2xl font-medium">
                      Order #{confirmedOrder.orderNumber}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#141413]/15 rounded-md text-[#141413] hover:bg-[#F6F4EF] cursor-pointer"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-[#1C3D34]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
                </button>
              </div>

              <p className="mt-4 text-sm text-[#57554F] leading-relaxed">
                Thank you, {confirmedOrder.customerName}. Your order has been saved
                under reference{' '}
                <span className="font-mono text-[#141413] font-medium">
                  {confirmedOrder.orderNumber}
                </span>{' '}
                ({confirmedOrder.paymentMethod}). Track progress anytime using this Order ID
                and your phone number or email.
              </p>

              {/* Mandatory Ready Timeline & WhatsApp Notification Banner */}
              <div className="mt-5 p-4 rounded-lg bg-[#1C3D34]/8 border border-[#1C3D34]/25 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#1C3D34]">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>
                      {confirmedOrder.readyTimelineNote || MAX_READY_DAYS_MESSAGE}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-full bg-amber-100/90 text-amber-900 border border-amber-300/70">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                    Notification Pending
                  </span>
                </div>
                <p className="text-xs text-[#45433E] leading-relaxed">
                  Your order details are ready for our studio WhatsApp desk (
                  <span className="font-mono">{whatsappDisplay}</span>).{' '}
                  <strong className="font-semibold text-[#141413]">
                    Please tap &ldquo;Confirm &amp; Notify on WhatsApp&rdquo; below and
                    press Send
                  </strong>{' '}
                  to notify the seller. Your notification status will remain pending until
                  you return and confirm sending the message.
                </p>
              </div>

              {(confirmedOrder.orderKind === 'photo_frame' ||
                confirmedOrder.items.some(
                  (i) => i.itemType === 'photo_frame' || i.photoViaWhatsapp
                )) && (
                <div className="mt-4 p-4 rounded-lg bg-[#ECF5F1] border border-[#1C3D34]/25 space-y-2 text-xs text-[#45433E]">
                  <p className="font-semibold text-[#1C3D34] flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Send Your Photo Directly on WhatsApp</span>
                  </p>
                  <p className="leading-relaxed">
                    When WhatsApp opens below, please{' '}
                    <strong className="font-semibold text-[#141413]">
                      attach the picture you want framed
                    </strong>{' '}
                    in the chat alongside order{' '}
                    <span className="font-mono font-medium text-[#141413]">
                      {confirmedOrder.orderNumber}
                    </span>
                    . We print it in original colour with no AI edits.
                  </p>
                  <p className="text-[11px] leading-snug text-[#4F4B43] pt-1.5 border-t border-[#1C3D34]/15">
                    <strong className="text-[#141413]">Rights &amp; Privacy:</strong> Your
                    photo is your personal responsibility—please only share images you have
                    the right and permission to use. All photos are handled privately and
                    used solely to fulfill your framing order.
                  </p>
                </div>
              )}

              <div className="mt-5 border border-[#141413]/10 rounded-lg p-5 bg-[#F6F4EF] space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#57554F]">Fulfillment</span>
                  <span className="font-medium text-[#141413] text-right">
                    {confirmedOrder.destination}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57554F]">Estimated Readiness</span>
                  <span className="font-medium text-[#1C3D34]">
                    Maximum 3 Days
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57554F]">Payment Status</span>
                  <span className="font-medium text-[#141413]">
                    {confirmedOrder.paymentStatus === 'paid'
                      ? 'Paid'
                      : confirmedOrder.paymentStatus === 'awaiting_verification'
                        ? 'Awaiting Studio Verification'
                        : 'Cash on Delivery / Pickup'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57554F]">Gateway Reference</span>
                  <span className="font-mono text-xs text-[#141413]">
                    {confirmedOrder.paymentGatewayId}
                  </span>
                </div>
                {confirmedOrder.giftDetails && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#57554F]">Gift Experience</span>
                    <span className="font-medium text-[#1C3D34] tabular-nums">
                      {(confirmedOrder.giftChargePkr || 0) === 0
                        ? 'FREE'
                        : formatPrice(confirmedOrder.giftChargePkr || 0)}
                    </span>
                  </div>
                )}
                {confirmedOrder.deliveryMethod === 'delivery' && (
                  <div className="flex justify-between">
                    <span className="text-[#57554F]">
                      {confirmedOrder.shippingLabel || 'Normal Delivery'}
                    </span>
                    <span className="font-medium text-[#141413] tabular-nums">
                      {confirmedOrder.shippingPkr === 0
                        ? 'Free'
                        : formatPrice(confirmedOrder.shippingPkr)}
                    </span>
                  </div>
                )}
                {(confirmedOrder.extraCharges || []).map((c) => (
                  <div key={c.id} className="flex justify-between">
                    <span className="text-[#57554F]">{c.label}</span>
                    <span className="font-medium text-[#141413] tabular-nums">
                      {formatPrice(c.amountPkr)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 border-t border-[#141413]/10 font-semibold text-[#141413]">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatPrice(confirmedOrder.totalPkr)}
                  </span>
                </div>
              </div>

              <div className="mt-7 space-y-3">
                <a
                  href={confirmedWhatsappUrl || buildWhatsAppHref(confirmedOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setWaOpened(true);
                    setRetryNotice(false);
                    setWaConfirmError('');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirm &amp; Notify on WhatsApp</span>
                </a>

                <p className="text-[11px] text-center text-[#57554F]">
                  Required step · Opens WhatsApp with all order details pre-filled for{' '}
                  <span className="font-mono text-[#141413]">{whatsappDisplay}</span>.{' '}
                  {confirmedOrder.orderKind === 'photo_frame' ||
                  confirmedOrder.items.some(
                    (i) => i.itemType === 'photo_frame' || i.photoViaWhatsapp
                  ) ? (
                    <>
                      Please <strong>attach your photo</strong> and press{' '}
                      <strong>Send</strong> inside WhatsApp.
                    </>
                  ) : (
                    <>
                      Please press <strong>Send</strong> inside WhatsApp.
                    </>
                  )}
                </p>

                {waOpened && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className={`mt-2 p-4 rounded-lg border space-y-3 ${
                      waReturned
                        ? 'bg-[#1C3D34]/6 border-[#1C3D34]/30'
                        : 'bg-[#F6F4EF] border-[#141413]/12'
                    }`}
                  >
                    <p className="text-xs font-medium text-[#141413] leading-relaxed">
                      {waReturned
                        ? 'Welcome back! Did you press Send in WhatsApp to notify our studio?'
                        : 'After pressing Send in WhatsApp, return here to confirm your notification:'}
                    </p>

                    {retryNotice && (
                      <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                        Status is still pending. Tap &ldquo;Confirm &amp; Notify on
                        WhatsApp&rdquo; above to retry, press Send in WhatsApp, then
                        confirm below.
                      </p>
                    )}

                    {waConfirmError && (
                      <p
                        role="alert"
                        className="text-[11px] text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3 py-2"
                      >
                        {waConfirmError}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        disabled={waConfirming}
                        onClick={handleConfirmWhatsappSent}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {waConfirming
                            ? 'Confirming...'
                            : "Yes, I've Sent the Message"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={waConfirming}
                        onClick={() => setRetryNotice(true)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium border border-[#141413]/20 bg-white text-[#141413] rounded-md hover:bg-[#F6F4EF] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Not yet — Retry</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-7 bg-white border-b lg:border-b-0 lg:border-r border-[#141413]/10">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
                >
                  {error}
                </div>
              )}

              {/* 1. Contact */}
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                  1. Contact Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Amina Tariq"
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+92 329 4428773"
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                  />
                </div>
              </div>

              {/* Optional Gift Toggle (Only shows Gift fields when switched ON) */}
              {effectiveGiftPricing.enabled && (
                <div className="pt-4 border-t border-[#141413]/10 space-y-3.5">
                  <button
                    type="button"
                    onClick={() => setIsGift((prev) => !prev)}
                    aria-pressed={isGift}
                    className={`w-full p-3.5 rounded-lg border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isGift
                        ? 'border-[#1C3D34] bg-[#1C3D34]/6'
                        : 'border-[#141413]/15 bg-[#FAF8F5] hover:border-[#1C3D34]/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          isGift ? 'bg-[#1C3D34] text-white' : 'bg-[#F5EBDD] text-[#8C5E2A]'
                        }`}
                      >
                        <Gift className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#141413]">
                          Send as a Gift?
                        </p>
                        <p className="text-[11px] text-[#57554F] truncate">
                          Gift wrapping, ribbon &amp; optional personal message card.
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                        effectiveGiftPricing.isFree
                          ? 'bg-[#1C3D34] text-white'
                          : 'bg-white border border-[#1C3D34]/20 text-[#1C3D34]'
                      }`}
                    >
                      {effectiveGiftPricing.isFree
                        ? 'FREE'
                        : `+${formatPrice(effectiveGiftPricing.effectivePricePkr)}`}
                    </span>
                  </button>

                  {isGift && (
                    <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#1C3D34]/20 space-y-3.5">
                      <p className="text-xs font-semibold text-[#1C3D34]">
                        Gift Recipient Details
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            Recipient&apos;s Name
                          </label>
                          <input
                            type="text"
                            required
                            value={recipientName}
                            onChange={(e) => setRecipientName(e.target.value)}
                            placeholder="Sara Ahmed"
                            className="w-full px-3 py-2 text-sm bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            Recipient&apos;s Phone Number
                          </label>
                          <input
                            type="tel"
                            required
                            value={recipientPhone}
                            onChange={(e) => setRecipientPhone(e.target.value)}
                            placeholder="+92 300 1234567"
                            className="w-full px-3 py-2 text-sm bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                      </div>

                      {liveGiftConfig.wrappingEnabled && (
                        <label className="flex items-start gap-2.5 p-2.5 bg-white rounded-md border border-[#141413]/10 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={includeWrapping}
                            onChange={(e) => setIncludeWrapping(e.target.checked)}
                            className="mt-0.5 accent-[#1C3D34]"
                          />
                          <span>
                            <strong className="text-[#141413]">Include Gift Wrapping &amp; Ribbon</strong>
                            <span className="block text-[11px] text-[#6B675E]">
                              Prepared neatly by our studio (
                              {effectiveGiftPricing.isFree
                                ? 'FREE introductory offer'
                                : formatPrice(effectiveGiftPricing.effectivePricePkr)}
                              , charged once per order).
                            </span>
                          </span>
                        </label>
                      )}

                      {liveGiftConfig.personalMessageEnabled && (
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            Personal Gift Message (Optional)
                          </label>
                          <textarea
                            rows={2}
                            maxLength={300}
                            value={giftMessage}
                            onChange={(e) => setGiftMessage(e.target.value)}
                            placeholder="Write a short note for the message card..."
                            className="w-full px-3 py-2 text-sm bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 2. Delivery Preference */}
              <div className="space-y-3.5 pt-4 border-t border-[#141413]/10">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                  2. Delivery Preference
                </h3>

                {expressFallbackNotice && (
                  <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    {expressFallbackNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Normal Delivery */}
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryMethod('delivery');
                      setDeliverySpeed('normal');
                      setExpressFallbackNotice('');
                    }}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      deliveryMethod === 'delivery' && effectiveDeliverySpeed === 'normal'
                        ? 'border-[#1C3D34] bg-[#F6F4EF] ring-1 ring-[#1C3D34]/20'
                        : 'border-[#141413]/12 hover:border-[#141413]/30'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Truck className="w-3.5 h-3.5 text-[#1C3D34] shrink-0" strokeWidth={1.7} />
                      <span>Normal Delivery</span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-[#1C3D34] tabular-nums">
                      {!liveChargesConfig.insuredDeliveryEnabled ||
                      liveChargesConfig.insuredDeliveryPricePkr === 0
                        ? 'Free'
                        : liveChargesConfig.freeDeliveryThresholdEnabled &&
                            liveChargesConfig.freeDeliveryThresholdPkr > 0 &&
                            pricing.discountedSubtotalPkr >=
                              liveChargesConfig.freeDeliveryThresholdPkr
                          ? 'Free'
                          : formatPrice(liveChargesConfig.insuredDeliveryPricePkr)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#6B675E] leading-snug">
                      Standard studio prep &amp; tracked courier.
                    </p>
                  </button>

                  {/* Express Delivery (visible even when unavailable, disabled when OFF/outside PKT hours) */}
                  <button
                    type="button"
                    disabled={!liveExpressStatus.available}
                    onClick={() => {
                      if (!liveExpressStatus.available) return;
                      setDeliveryMethod('delivery');
                      setDeliverySpeed('express');
                      setExpressFallbackNotice('');
                    }}
                    className={`p-3 rounded-md border text-left transition-colors ${
                      !liveExpressStatus.available
                        ? 'border-[#141413]/10 bg-[#F2F0EB] opacity-65 cursor-not-allowed'
                        : deliveryMethod === 'delivery' && effectiveDeliverySpeed === 'express'
                          ? 'border-[#1C3D34] bg-[#1C3D34]/8 ring-1 ring-[#1C3D34]/25 cursor-pointer'
                          : 'border-[#141413]/12 hover:border-[#1C3D34]/50 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Zap
                        className={`w-3.5 h-3.5 shrink-0 ${
                          liveExpressStatus.available ? 'text-[#8C5E2A]' : 'text-[#8A8780]'
                        }`}
                        strokeWidth={1.8}
                      />
                      <span>Express Delivery</span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-[#1C3D34] tabular-nums">
                      {formatPrice(liveExpressConfig.feePkr)}
                    </p>
                    <p
                      className={`mt-0.5 text-[10px] leading-snug ${
                        liveExpressStatus.available ? 'text-[#57554F]' : 'text-[#991B1B] font-medium'
                      }`}
                    >
                      {liveExpressStatus.available
                        ? 'Prep & dispatch in 1–2 hrs after acceptance.'
                        : 'Express Delivery Currently Unavailable'}
                    </p>
                  </button>

                  {/* Local Pickup */}
                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryMethod('pickup');
                      setDeliverySpeed('normal');
                      setExpressFallbackNotice('');
                    }}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      deliveryMethod === 'pickup'
                        ? 'border-[#1C3D34] bg-[#F6F4EF] ring-1 ring-[#1C3D34]/20'
                        : 'border-[#141413]/12 hover:border-[#141413]/30'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <MapPin className="w-3.5 h-3.5 text-[#1C3D34] shrink-0" strokeWidth={1.7} />
                      <span>Studio Pickup</span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-[#1C3D34]">Free</p>
                    <p className="mt-0.5 text-[10px] text-[#6B675E] leading-snug">
                      Collect at Clifton Studio, Karachi.
                    </p>
                  </button>
                </div>

                {deliveryMethod === 'delivery' && effectiveDeliverySpeed === 'express' && (
                  <p className="text-[11px] text-[#1C3D34] bg-[#1C3D34]/6 border border-[#1C3D34]/20 rounded-md px-3 py-2 leading-relaxed">
                    <strong>Note:</strong> Express targets preparation and dispatch within 1–2 hours after order acceptance. Actual delivery arrival depends on courier transit time in your area.
                  </p>
                )}

                {deliveryMethod === 'delivery' ? (
                  activeGiftOrder ? (
                    <div className="space-y-3 pt-1">
                      <p className="text-xs font-medium text-[#1C3D34]">
                        Recipient&apos;s Delivery Address
                      </p>
                      <div>
                        <label className="block text-xs font-medium text-[#57554F] mb-1">
                          Recipient Street Address
                        </label>
                        <input
                          type="text"
                          required
                          value={recLine1}
                          onChange={(e) => setRecLine1(e.target.value)}
                          placeholder="House 14, Street 6, DHA Phase 5"
                          className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            City
                          </label>
                          <input
                            type="text"
                            required
                            value={recCity}
                            onChange={(e) => setRecCity(e.target.value)}
                            placeholder="Lahore"
                            className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            Postal Code
                          </label>
                          <input
                            type="text"
                            required
                            value={recPostalCode}
                            onChange={(e) => setRecPostalCode(e.target.value)}
                            placeholder="54792"
                            className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            Country
                          </label>
                          <input
                            type="text"
                            required
                            value={recCountry}
                            onChange={(e) => setRecCountry(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div>
                        <label className="block text-xs font-medium text-[#57554F] mb-1">
                          Street Address
                        </label>
                        <input
                          type="text"
                          required
                          value={line1}
                          onChange={(e) => setLine1(e.target.value)}
                          placeholder="House 14, Street 6, DHA Phase 5"
                          className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            City
                          </label>
                          <input
                            type="text"
                            required
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Lahore"
                            className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            Postal Code
                          </label>
                          <input
                            type="text"
                            required
                            value={postalCode}
                            onChange={(e) => setPostalCode(e.target.value)}
                            placeholder="54792"
                            className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            Country
                          </label>
                          <input
                            type="text"
                            required
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="p-3.5 bg-[#F6F4EF] border border-[#141413]/10 rounded-md text-xs text-[#57554F]">
                    <p className="font-medium text-[#141413]">Pickup Location</p>
                    <p className="mt-0.5">{studioAddress}</p>
                    <p className="mt-1 text-[#78756E]">
                      Ready within 48 hours · {studioHours}
                    </p>
                  </div>
                )}
              </div>

              {/* 3. Payment & Order Method */}
              <div className="space-y-3.5 pt-4 border-t border-[#141413]/10">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                  3. Payment Method
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    {
                      id: 'cod' as const,
                      label:
                        deliveryMethod === 'pickup' ? 'Pay at Pickup' : 'Cash on Delivery',
                      icon: Truck,
                    },
                    {
                      id: 'easypaisa_jazzcash' as const,
                      label: 'Easypaisa / JazzCash',
                      icon: Smartphone,
                    },
                    {
                      id: 'bank_transfer' as const,
                      label: 'Bank Transfer',
                      icon: Building2,
                    },
                    {
                      id: 'whatsapp' as const,
                      label: 'WhatsApp Order',
                      icon: MessageCircle,
                    },
                    {
                      id: 'card' as const,
                      label: cardGatewayConfigured ? 'Card (Stripe)' : 'Card (Setup Needed)',
                      icon: CreditCard,
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`p-2.5 rounded-md border text-xs font-medium flex flex-col items-start gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                            : 'border-[#141413]/12 bg-white text-[#141413] hover:border-[#141413]/35'
                        }`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.6} />
                        <span className="leading-tight text-left">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === 'easypaisa_jazzcash' && (
                  <div className="p-4 bg-[#F6F4EF] border border-[#141413]/10 rounded-md space-y-3 text-xs text-[#57554F]">
                    <p className="text-[#141413] font-medium">
                      Easypaisa / JazzCash Account: <span className="font-mono">+92 329 4428773</span> (Vellum &amp; Frame)
                    </p>
                    <p>
                      Send <span className="font-semibold text-[#141413]">{formatPrice(totalPkr)}</span> and enter your Transaction ID (TID) below so our studio team can verify and dispatch your print.
                    </p>
                    <div>
                      <label className="block font-medium text-[#141413] mb-1">
                        Transaction ID (TID)
                      </label>
                      <input
                        type="text"
                        required
                        minLength={4}
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        placeholder="e.g. 04192837465"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'bank_transfer' && (
                  <div className="p-4 bg-[#F6F4EF] border border-[#141413]/10 rounded-md space-y-3 text-xs text-[#57554F]">
                    <p className="text-[#141413] font-medium">
                      Bank Transfer (IBFT / Raast): Vellum &amp; Frame Studio · Meezan Bank
                    </p>
                    <p>
                      Confirm transfer details on WhatsApp (+92 3294428773) or submit your IBFT / Raast reference below for studio verification.
                    </p>
                    <div>
                      <label className="block font-medium text-[#141413] mb-1">
                        Transfer Reference Number
                      </label>
                      <input
                        type="text"
                        required
                        minLength={4}
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        placeholder="e.g. RAAST-994821"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  cardGatewayConfigured ? (
                    <div className="p-4 bg-[#F6F4EF] border border-[#141413]/10 rounded-md space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-[#57554F] mb-1">
                          Name on Card
                        </label>
                        <input
                          type="text"
                          required
                          value={cardholderName}
                          onChange={(e) => setCardholderName(e.target.value)}
                          placeholder="Amina Tariq"
                          className="w-full px-3 py-2 text-sm bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#57554F] mb-1">
                          Card Number
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          value={cardNumber}
                          onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                          placeholder="4242 4242 4242 4242"
                          className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            Expiry (MM/YY)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            value={expiry}
                            onChange={(e) => setExpiry(formatExpiryInput(e.target.value))}
                            placeholder="12/28"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#57554F] mb-1">
                            CVC
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            maxLength={4}
                            value={cvc}
                            onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="424"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#991B1B] space-y-1">
                      <p className="font-semibold">Online Card Gateway Not Yet Configured</p>
                      <p>
                        Live card charging requires <code className="font-mono">STRIPE_SECRET_KEY</code> to be set in server secrets. Please use Cash on Delivery, Easypaisa / JazzCash, Bank Transfer, or WhatsApp ordering.
                      </p>
                    </div>
                  )
                )}

                {paymentMethod === 'cod' && (
                  <div className="p-3.5 bg-[#F6F4EF] border border-[#141413]/10 rounded-md text-xs text-[#57554F]">
                    {deliveryMethod === 'pickup'
                      ? 'Reserve your print now and pay in person when collecting at our studio.'
                      : 'Pay in cash upon courier arrival. An Order ID is issued immediately for tracking.'}
                  </div>
                )}

                {paymentMethod === 'whatsapp' && (
                  <div className="p-3.5 bg-[#F6F4EF] border border-[#141413]/10 rounded-md text-xs text-[#57554F]">
                    Logs your order reference for tracking and generates a pre-filled WhatsApp summary to finalize payment with our studio team (+92 3294428773).
                  </div>
                )}
              </div>
            </div>

            {/* Right: Order Summary & Promo Code */}
            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-[#F6F4EF]">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413] mb-4">
                  Order Summary
                </h3>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {items.map((item, idx) => {
                    const line = getCartItemUnitPricePkr(item) * item.quantity;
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
                    return (
                      <div key={`${title}-${idx}`} className="flex items-center gap-3 text-xs">
                        <div className="w-12 aspect-[3/4] rounded overflow-hidden bg-white border border-[#141413]/10 shrink-0">
                          {item.kind === 'photo_frame' && !imageUrl ? (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 bg-[#ECF5F1] text-[#1C3D34] p-1 text-center">
                              <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                              <span className="text-[7px] font-medium leading-tight">
                                Via WhatsApp
                              </span>
                            </div>
                          ) : (
                            <PosterArtwork imageUrl={imageUrl} title={title} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-[#141413] truncate">{title}</p>
                          <p className="text-[#78756E]">
                            {item.kind === 'photo_frame' && !imageUrl
                              ? 'Photo via WhatsApp · '
                              : ''}
                            {QUALITY_LABELS[item.quality || 'standard']} · {item.size} ·{' '}
                            {FRAME_LABELS[item.frame]} × {item.quantity}
                          </p>
                        </div>
                        <span className="font-medium text-[#141413] tabular-nums">
                          {formatPrice(line)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Optional / Secondary Promo Discount Code */}
                {liveDiscountSettings.allowPromoCodesAtCheckout && (
                  <div className="mt-5 pt-4 border-t border-[#141413]/10">
                    {!showPromoBox && !appliedPromo ? (
                      <button
                        type="button"
                        onClick={() => setShowPromoBox(true)}
                        className="inline-flex items-center gap-1.5 text-xs text-[#57554F] hover:text-[#141413] underline underline-offset-4 cursor-pointer"
                      >
                        <Tag className="w-3.5 h-3.5" />
                        <span>Have a discount code? (Optional)</span>
                      </button>
                    ) : (
                      <>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#57554F]">
                            Discount Code (Optional)
                          </label>
                          {!appliedPromo && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowPromoBox(false);
                                setPromoError('');
                              }}
                              className="text-[11px] text-[#78756E] hover:text-[#141413] cursor-pointer"
                            >
                              Hide
                            </button>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Tag className="w-3.5 h-3.5 text-[#78756E] absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={promoInput}
                              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                              placeholder="Enter promo code"
                              className="w-full pl-8 pr-2.5 py-2 text-xs font-mono uppercase bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={validatingPromo || !promoInput.trim()}
                            onClick={() => void handleApplyPromo()}
                            className="px-3.5 py-2 text-xs font-medium border border-[#1C3D34] text-[#1C3D34] bg-white rounded-md hover:bg-[#1C3D34]/5 disabled:opacity-45 cursor-pointer"
                          >
                            {validatingPromo ? '…' : 'Apply'}
                          </button>
                        </div>
                        {promoError && (
                          <p className="mt-1.5 text-[11px] text-[#991B1B]">{promoError}</p>
                        )}
                        {appliedPromo && (
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#1C3D34] font-medium">
                            <span>Code {appliedPromo.code} applied</span>
                            <button
                              type="button"
                              onClick={() => {
                                setAppliedPromo(null);
                                setPromoInput('');
                              }}
                              className="underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-[#141413]/10 space-y-2 text-sm">
                  <div className="flex justify-between text-[#57554F]">
                    <span>Artwork &amp; Frame Subtotal</span>
                    <span className="tabular-nums">{formatPrice(subtotalPkr)}</span>
                  </div>
                  {discountAmountPkr > 0 && (
                    <div className="flex justify-between text-[#1C3D34] font-medium">
                      <span>Discount ({appliedPromo?.code})</span>
                      <span className="tabular-nums">−{formatPrice(discountAmountPkr)}</span>
                    </div>
                  )}
                  {activeGiftOrder && (
                    <div className="flex justify-between text-[#1C3D34]">
                      <span>
                        Gift Experience
                        {pricing.isGiftPromoApplied ? ' (Offer)' : ''}
                      </span>
                      <span className="tabular-nums font-medium">
                        {pricing.giftChargePkr === 0
                          ? 'FREE'
                          : formatPrice(pricing.giftChargePkr)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#57554F]">
                    <span>{pricing.shippingLabel}</span>
                    <span className="tabular-nums">
                      {shippingPkr === 0 ? 'Free' : formatPrice(shippingPkr)}
                    </span>
                  </div>
                  {pricing.appliedExtraCharges.map((charge) => (
                    <div key={charge.id} className="flex justify-between text-[#57554F]">
                      <span>{charge.label}</span>
                      <span className="tabular-nums">{formatPrice(charge.amountPkr)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-3 border-t border-[#141413]/10 text-base font-semibold text-[#141413]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatPrice(totalPkr)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="p-3 rounded-md bg-white border border-[#1C3D34]/20 text-[11px] text-[#45433E] space-y-1">
                  <p className="font-semibold text-[#1C3D34] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{MAX_READY_DAYS_MESSAGE}</span>
                  </p>
                  <p>
                    Every confirmed order notifies {siteName} on WhatsApp ({whatsappDisplay}) automatically and provides a direct confirmation link.
                  </p>
                </div>

                {ordersPaused && (
                  <div className="p-3 rounded-md bg-[#FFF8EB] border border-[#8C5E2A]/30 text-xs text-[#8C5E2A]">
                    {ordersPausedMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || cardBlocked || ordersPaused}
                  className="w-full py-3.5 px-5 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 transition-colors tabular-nums cursor-pointer"
                >
                  {ordersPaused
                    ? 'Checkout Temporarily Paused'
                    : submitting
                      ? 'Processing Order…'
                      : `Confirm Order · ${formatPrice(totalPkr)}`}
                </button>
                <p className="text-[11px] text-center text-[#78756E]">
                  Server-verified pricing, WhatsApp alert, and stock reservation.
                </p>
              </div>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
