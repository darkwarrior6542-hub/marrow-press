import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  Gift,
  ImagePlus,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  formatPrice,
  FRAME_LABELS,
  MAX_READY_DAYS_MESSAGE,
  ORDER_STATUS_STEPS,
  QUALITY_LABELS,
  TrackedOrderView,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '../types';
import { PosterArtwork } from './PosterArtwork';

interface OrderTrackerProps {
  initialOrderNumber?: string;
  initialEmail?: string;
}

interface RecentSavedOrder {
  orderNumber: string;
  contact: string;
  createdAt: string;
  totalPkr: number;
}

const ACTIVE_STEPS = ORDER_STATUS_STEPS.filter((s) => s.key !== 'cancelled');
const RECENT_ORDERS_KEY = 'marrow_recent_orders';

function readRecentOrders(): RecentSavedOrder[] {
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter(
          (r): r is RecentSavedOrder =>
            Boolean(r) &&
            typeof r.orderNumber === 'string' &&
            typeof r.contact === 'string'
        )
      : [];
  } catch {
    return [];
  }
}

export function OrderTracker({
  initialOrderNumber = '',
  initialEmail = '',
}: OrderTrackerProps) {
  const [query, setQuery] = useState(initialOrderNumber || initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState<TrackedOrderView[]>([]);
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string>('');
  const [recentOrders, setRecentOrders] = useState<RecentSavedOrder[]>(() =>
    readRecentOrders()
  );
  const [copiedId, setCopiedId] = useState(false);

  const order =
    orders.find((o) => o.orderNumber === selectedOrderNumber) || orders[0] || null;

  const performLookup = async (
    queryInput: string,
    explicitOrderNumber?: string,
    explicitContact?: string
  ) => {
    setError('');
    setLoading(true);
    try {
      const payload =
        explicitOrderNumber && explicitContact
          ? { orderNumber: explicitOrderNumber, contact: explicitContact }
          : { query: queryInput.trim() };

      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        order?: TrackedOrderView;
        orders?: TrackedOrderView[];
        error?: string;
      };
      const foundList =
        Array.isArray(data.orders) && data.orders.length > 0
          ? data.orders
          : data.order
            ? [data.order]
            : [];

      if (!res.ok || foundList.length === 0) {
        setOrders([]);
        setSelectedOrderNumber('');
        setError(data.error || 'No matching order found.');
        return;
      }

      setOrders(foundList);
      setSelectedOrderNumber(foundList[0].orderNumber);
    } catch {
      setError('Unable to check order status right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setRecentOrders(readRecentOrders());
    if (initialOrderNumber && initialEmail) {
      setQuery(initialOrderNumber);
      void performLookup(initialOrderNumber, initialOrderNumber, initialEmail);
    } else if (initialOrderNumber) {
      setQuery(initialOrderNumber);
      void performLookup(initialOrderNumber);
    } else if (initialEmail) {
      setQuery(initialEmail);
      void performLookup(initialEmail);
    }
  }, [initialOrderNumber, initialEmail]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    void performLookup(query);
  };

  const loadSampleOrder = () => {
    const sampleNum = 'MP-2026-DEMO';
    setQuery(sampleNum);
    void performLookup(sampleNum, sampleNum, '+92 329 4428773');
  };

  const activeStepIndex = order
    ? ACTIVE_STEPS.findIndex((s) => s.key === order.status)
    : -1;
  const progressPct =
    order && order.status !== 'cancelled' && activeStepIndex >= 0
      ? Math.round(((activeStepIndex + 1) / ACTIVE_STEPS.length) * 100)
      : 0;

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#F4F0E8] atelier-paper-texture min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-[#8C5E2A]">
            Instant Order Status
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium text-[#141413]">
            Track Your Order
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#57554F]">
            Just enter your phone number, email address, or Order ID—no need to
            remember multiple codes.
          </p>
        </div>

        {/* 1-Tap Recent Orders Placed on This Device */}
        {recentOrders.length > 0 && (
          <div className="mt-7">
            <p className="text-xs font-medium text-[#57554F] mb-2.5">
              Recent orders from this device (tap to track):
            </p>
            <div className="flex flex-wrap gap-2.5">
              {recentOrders.map((ro) => {
                const isSelected = order?.orderNumber === ro.orderNumber;
                return (
                  <button
                    key={ro.orderNumber}
                    type="button"
                    onClick={() => {
                      setQuery(ro.orderNumber);
                      void performLookup(ro.orderNumber, ro.orderNumber, ro.contact);
                    }}
                    className={`px-3.5 py-2 text-left rounded-md border text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                        : 'border-[#141413]/15 bg-white text-[#141413] hover:border-[#1C3D34]'
                    }`}
                  >
                    <span className="font-mono font-semibold">{ro.orderNumber}</span>
                    <span className="mx-1.5 opacity-60">·</span>
                    <span className="tabular-nums">{formatPrice(ro.totalPkr)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Single-Field Smart Search Bar */}
        <form
          onSubmit={handleSubmit}
          className="mt-6 bg-white border border-[#141413]/10 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end shadow-xs"
        >
          <div className="flex-1">
            <label
              htmlFor="order-track-query"
              className="block text-xs font-medium text-[#57554F] mb-1.5"
            >
              Phone Number, Email, or Order ID
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#78756E] absolute left-3.5 top-1/2 -translate-y-1/2"
                strokeWidth={1.75}
              />
              <input
                id="order-track-query"
                type="text"
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="0300 1234567, email, or MP-2026-DEMO"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" strokeWidth={1.75} />
            <span>{loading ? 'Checking…' : 'Check Status'}</span>
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#78756E]">
          <span>Works with 03xx / +92 phone numbers, your checkout email, or MP-2026 codes.</span>
          <button
            type="button"
            onClick={loadSampleOrder}
            className="text-[#1C3D34] underline underline-offset-4 decoration-[#1C3D34]/35 hover:decoration-[#1C3D34] cursor-pointer"
          >
            Try sample order
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 p-4 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
          >
            {error}
          </div>
        )}

        {/* Multiple Matching Orders Switcher (when phone/email matches >1 order) */}
        {orders.length > 1 && (
          <div className="mt-6 bg-white border border-[#141413]/10 rounded-lg p-4 space-y-2.5">
            <p className="text-xs font-medium text-[#57554F]">
              Found {orders.length} orders for your contact — select one to view details:
            </p>
            <div className="flex flex-wrap gap-2">
              {orders.map((ordItem) => {
                const active = order?.orderNumber === ordItem.orderNumber;
                return (
                  <button
                    key={ordItem.orderNumber}
                    type="button"
                    onClick={() => setSelectedOrderNumber(ordItem.orderNumber)}
                    className={`px-3.5 py-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                        : 'border-[#141413]/15 bg-[#F6F4EF] text-[#141413] hover:border-[#1C3D34]'
                    }`}
                  >
                    <span className="font-mono">{ordItem.orderNumber}</span>
                    <span className="mx-1.5 opacity-60">·</span>
                    <span className="capitalize">{ordItem.status}</span>
                    <span className="mx-1.5 opacity-60">·</span>
                    <span className="tabular-nums">{formatPrice(ordItem.totalPkr)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {order && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 bg-white border border-[#141413]/10 rounded-lg p-6 sm:p-8 space-y-8 shadow-xs"
          >
            {/* Header Summary + Quick Actions */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#141413]/10">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#78756E]">
                  Order Reference
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h2 className="font-mono text-xl font-medium text-[#141413]">
                    {order.orderNumber}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(order.orderNumber).catch(() => {});
                      setCopiedId(true);
                      window.setTimeout(() => setCopiedId(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border border-[#141413]/12 rounded text-[#57554F] hover:text-[#141413] cursor-pointer"
                  >
                    {copiedId ? (
                      <Check className="w-3 h-3 text-[#1C3D34]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedId ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="mt-1 text-sm text-[#57554F]">
                  {order.customerName} · {order.destination}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {order.orderKind === 'gift' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[#1C3D34]/10 text-[#1C3D34] border border-[#1C3D34]/20 rounded">
                      <Gift className="w-3 h-3" />
                      Gift Order
                    </span>
                  )}
                  {order.orderKind === 'photo_frame' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[#8C5E2A]/10 text-[#8C5E2A] border border-[#8C5E2A]/20 rounded">
                      <ImagePlus className="w-3 h-3" />
                      Frame My Photo
                    </span>
                  )}
                  {order.deliverySpeed === 'express' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-[#9A3412]/10 text-[#9A3412] border border-[#9A3412]/20 rounded">
                      <Zap className="w-3 h-3" />
                      Express Dispatch
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:items-end gap-2">
                <div className="text-left sm:text-right">
                  <p className="text-xs uppercase tracking-wider text-[#78756E]">
                    {order.deliveryMethod === 'pickup'
                      ? 'Collection Status'
                      : 'Courier & Tracking'}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#141413]">
                    {order.carrier}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#57554F]">
                    {order.trackingCode}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void performLookup(order.orderNumber)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#141413]/15 rounded-md text-[#141413] hover:bg-[#F6F4EF] cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>

                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                      `Hello Vellum & Frame, I am checking on my order ${order.orderNumber} (${order.customerName}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Ask Studio ({WHATSAPP_DISPLAY})</span>
                  </a>
                </div>
              </div>
            </div>

            {order.status !== 'cancelled' && (
              <div className="p-4 rounded-md bg-[#F2EEE5] border border-[#1C3D34]/20 flex items-start gap-3 text-xs text-[#141413]">
                {order.deliverySpeed === 'express' ? (
                  <Zap className="w-4 h-4 text-[#9A3412] shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-4 h-4 text-[#1C3D34] shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold text-[#1C3D34]">
                    {order.deliverySpeed === 'express'
                      ? order.expressDispatchNote ||
                        'Express Preparation & Dispatch: target 1–2 hours after order acceptance (courier arrival time varies by area).'
                      : order.readyTimelineNote || MAX_READY_DAYS_MESSAGE}
                  </p>
                  <p className="mt-0.5 text-[#57554F]">
                    Vellum &amp; Frame studio desk has been notified via WhatsApp ({WHATSAPP_DISPLAY}) to begin preparing your order.
                  </p>
                </div>
              </div>
            )}

            {order.items.some(
              (it) =>
                (it.itemType === 'photo_frame' && !it.isUploadedPhoto) ||
                it.photoViaWhatsapp
            ) && (
              <div className="p-4 rounded-md bg-[#ECF5F1] border border-[#1C3D34]/25 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs text-[#141413]">
                <div className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-[#1C3D34] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-[#1C3D34]">
                      Personalized Photo — Send via WhatsApp
                    </p>
                    <p className="text-[#45433E] leading-relaxed">
                      Please send the picture you want framed directly to our WhatsApp ({WHATSAPP_DISPLAY}) with order number{' '}
                      <span className="font-mono font-medium text-[#141413]">
                        {order.orderNumber}
                      </span>
                      .
                    </p>
                    <p className="text-[11px] text-[#57554F] leading-snug">
                      Your photo is your personal responsibility—please only share pictures you have the right and permission to use. All photos are handled privately and used only to fulfill your framing order.
                    </p>
                  </div>
                </div>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `Hello Vellum & Frame, here is my photo for order ${order.orderNumber} (${order.customerName}). I confirm I have the right and permission to use it.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] shrink-0 whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Send Photo</span>
                </a>
              </div>
            )}

            {order.giftDetails?.isGift && (
              <div className="p-4 rounded-md bg-[#FAF6EE] border border-[#8C5E2A]/25 flex items-start gap-3 text-xs text-[#141413]">
                <Gift className="w-4 h-4 text-[#8C5E2A] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#141413]">
                    Gift Packaging &amp; Recipient Details
                  </p>
                  <p className="text-[#57554F]">
                    Delivering to{' '}
                    <span className="font-medium text-[#141413]">
                      {order.giftDetails.recipientName}
                    </span>
                    {order.giftDetails.recipientCity ? ` (${order.giftDetails.recipientCity})` : ''}
                    {order.giftDetails.includeWrapping ? ' · Gift Wrapping & Ribbon Included' : ''}
                  </p>
                  {order.giftDetails.giftMessage && (
                    <p className="text-[#45433E] italic">
                      &ldquo;{order.giftDetails.giftMessage}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            )}

            {order.status === 'cancelled' ? (
              <div className="p-4 rounded-md bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-3 text-sm text-[#991B1B]">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">This order was cancelled</p>
                  <p className="mt-1 text-xs">
                    Contact Vellum &amp; Frame on WhatsApp ({WHATSAPP_DISPLAY}) if you need help placing a new order.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                    Fulfillment Progress ({progressPct}%)
                  </h3>
                  <span className="text-xs font-medium text-[#1C3D34]">
                    Current Stage: {ACTIVE_STEPS[Math.max(0, activeStepIndex)]?.label}
                  </span>
                </div>

                <div className="w-full h-2.5 bg-[#ECE9E2] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1C3D34] transition-all duration-500 rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-1">
                  {ACTIVE_STEPS.map((step, index) => {
                    const completed = index <= activeStepIndex;
                    const current = index === activeStepIndex;
                    return (
                      <div
                        key={step.key}
                        className={`p-3.5 rounded-md border transition-colors ${
                          current
                            ? 'border-[#1C3D34] bg-[#F6F4EF]'
                            : completed
                              ? 'border-[#141413]/15 bg-white'
                              : 'border-[#141413]/8 bg-[#F6F4EF]/50 opacity-55'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[#78756E]">
                            0{index + 1}
                          </span>
                          {completed ? (
                            <Check className="w-3.5 h-3.5 text-[#1C3D34]" strokeWidth={2.2} />
                          ) : (
                            <Package className="w-3.5 h-3.5 text-[#A1A1AA]" strokeWidth={1.5} />
                          )}
                        </div>
                        <p className="mt-2 text-xs font-semibold text-[#141413]">
                          {step.label}
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-[#57554F]">
                          {step.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Timeline Log & Items */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-[#141413]/10">
              <div className="lg:col-span-6">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413] mb-4">
                  Studio Activity Log
                </h3>
                <div className="space-y-4">
                  {[...order.timeline].reverse().map((ev, idx) => (
                    <div
                      key={`${ev.status}-${idx}`}
                      className="pb-4 border-b border-[#141413]/8 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#141413]">
                          {ev.label}
                        </span>
                        <span className="font-mono text-[11px] text-[#78756E]">
                          {new Date(ev.timestamp).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#57554F]">{ev.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413] mb-4">
                  Items &amp; Payment
                </h3>
                <div className="space-y-3">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.posterId}-${idx}`}
                      className="flex items-center gap-3 p-3 rounded-md bg-[#F6F4EF] border border-[#141413]/8"
                    >
                      <div className="w-11 aspect-[3/4] rounded overflow-hidden bg-white shrink-0">
                        {item.itemType === 'photo_frame' && !item.imageUrl ? (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 bg-[#ECF5F1] text-[#1C3D34] p-1 text-center">
                            <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.6} />
                            <span className="text-[7px] font-medium leading-tight">
                              Via WhatsApp
                            </span>
                          </div>
                        ) : (
                          <PosterArtwork imageUrl={item.imageUrl} title={item.title} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#141413] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#78756E]">
                          {item.isUploadedPhoto
                            ? 'Original Colour Photo · '
                            : item.itemType === 'photo_frame'
                              ? 'Photo via WhatsApp · '
                              : ''}
                          {QUALITY_LABELS[item.quality || 'standard']} · {item.size} ·{' '}
                          {FRAME_LABELS[item.frame]} × {item.quantity}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#141413] tabular-nums">
                        {formatPrice(item.lineTotalPkr)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-[#141413]/10 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#57554F]">
                    <span>Payment Method</span>
                    <span>
                      {order.paymentMethod} (
                      {order.paymentStatus === 'paid'
                        ? 'Paid'
                        : order.paymentStatus === 'awaiting_verification'
                          ? 'Awaiting Studio Verification'
                          : 'Due on Delivery/Pickup'}
                      )
                    </span>
                  </div>
                  <div className="flex justify-between text-[#57554F]">
                    <span>Items Subtotal</span>
                    <span className="tabular-nums">{formatPrice(order.subtotalPkr)}</span>
                  </div>
                  {order.discountAmountPkr ? (
                    <div className="flex justify-between text-[#1C3D34]">
                      <span>Discount ({order.discountCode})</span>
                      <span className="tabular-nums">
                        −{formatPrice(order.discountAmountPkr)}
                      </span>
                    </div>
                  ) : null}
                  {order.giftDetails?.isGift && (
                    <div className="flex justify-between text-[#1C3D34]">
                      <span>{order.giftChargeLabel || 'Gift Experience'}</span>
                      <span className="tabular-nums font-medium">
                        {!order.giftChargePkr || order.giftChargePkr === 0
                          ? 'FREE'
                          : formatPrice(order.giftChargePkr)}
                      </span>
                    </div>
                  )}
                  {order.deliveryMethod === 'delivery' && (
                    <div className="flex justify-between text-[#57554F]">
                      <span>{order.shippingLabel || 'Normal Delivery'}</span>
                      <span className="tabular-nums">
                        {order.shippingPkr === 0 ? 'Free' : formatPrice(order.shippingPkr)}
                      </span>
                    </div>
                  )}
                  {(order.extraCharges || []).map((charge) => (
                    <div key={charge.id} className="flex justify-between text-[#57554F]">
                      <span>{charge.label}</span>
                      <span className="tabular-nums">{formatPrice(charge.amountPkr)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-semibold text-sm text-[#141413] pt-1 border-t border-[#141413]/8">
                    <span>Order Total</span>
                    <span className="tabular-nums">{formatPrice(order.totalPkr)}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
