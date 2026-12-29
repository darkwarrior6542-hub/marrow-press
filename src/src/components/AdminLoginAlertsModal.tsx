import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  Clock,
  MessageCircle,
  PackageCheck,
  Palette,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import {
  AdminActionSummary,
  AdminNotification,
  formatPrice,
} from '../types';

interface AdminLoginAlertsModalProps {
  open: boolean;
  notifications: AdminNotification[];
  actionSummary: AdminActionSummary | null;
  onClose: () => void;
  onDismissAlerts: () => Promise<void>;
  onOpenNotification: (notification: AdminNotification) => void;
  onOpenCentre: () => void;
  onMarkAllRead: () => Promise<void>;
}

function renderTypeIcon(type: AdminNotification['type']) {
  switch (type) {
    case 'order_confirmation':
    case 'new_order':
      return <ShoppingBag className="w-4 h-4 text-[#991B1B]" />;
    case 'order_processing':
      return <Clock className="w-4 h-4 text-[#8C5E2A]" />;
    case 'order_dispatch':
      return <PackageCheck className="w-4 h-4 text-[#1C3D34]" />;
    case 'custom_request':
      return <Sparkles className="w-4 h-4 text-[#8C5E2A]" />;
    case 'discount_request':
      return <Tag className="w-4 h-4 text-[#1C3D34]" />;
    case 'low_stock':
      return <AlertTriangle className="w-4 h-4 text-[#991B1B]" />;
    default:
      return <Palette className="w-4 h-4 text-[#1C3D34]" />;
  }
}

export function AdminLoginAlertsModal({
  open,
  notifications,
  actionSummary,
  onClose,
  onDismissAlerts,
  onOpenNotification,
  onOpenCentre,
  onMarkAllRead,
}: AdminLoginAlertsModalProps) {
  if (!open) return null;

  const urgentOrActionable = notifications.filter(
    (n) => n.actionState === 'pending' || n.status === 'unread'
  );
  const topAlerts = urgentOrActionable.slice(0, 8);

  const summary = actionSummary || {
    unreadCount: notifications.filter((n) => n.status === 'unread').length,
    pendingActionsCount: notifications.filter((n) => n.actionState === 'pending').length,
    newOrdersCount: 0,
    awaitingConfirmationCount: 0,
    waitingProcessingCount: 0,
    awaitingDispatchCount: 0,
    customInquiriesPending: 0,
    discountInquiriesPending: 0,
    lowStockCount: 0,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-alerts-modal-title"
      className="fixed inset-0 z-50 bg-[#141413]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-[#FAF8F4] border border-[#141413]/15 rounded-lg max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#141413]/10 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-md bg-[#1C3D34] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C5E2A]">
                Studio Action Briefing
              </p>
              <h2
                id="admin-alerts-modal-title"
                className="font-editorial text-xl sm:text-2xl font-medium text-[#141413]"
              >
                {summary.pendingActionsCount > 0
                  ? `${summary.pendingActionsCount} Item${summary.pendingActionsCount === 1 ? '' : 's'} Requiring Your Attention`
                  : `${summary.unreadCount} Unread Notification${summary.unreadCount === 1 ? '' : 's'}`}
              </h2>
              <p className="mt-0.5 text-xs text-[#57554F]">
                Click any alert below to jump directly to the relevant order, inquiry, or artwork.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alerts briefing"
            className="p-1.5 text-[#57554F] hover:text-[#141413] rounded-md hover:bg-black/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Structured Breakdown Strip */}
        <div className="px-6 py-4 bg-[#F4F0E8] border-b border-[#141413]/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-[#141413]/10 rounded-md p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#991B1B]">
              Needs Confirmation
            </p>
            <p className="mt-1 text-xl font-semibold text-[#141413] tabular-nums">
              {summary.awaitingConfirmationCount}
            </p>
          </div>
          <div className="bg-white border border-[#141413]/10 rounded-md p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E2A]">
              Waiting Processing
            </p>
            <p className="mt-1 text-xl font-semibold text-[#141413] tabular-nums">
              {summary.waitingProcessingCount}
            </p>
          </div>
          <div className="bg-white border border-[#141413]/10 rounded-md p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1C3D34]">
              Dispatch &amp; Delivery
            </p>
            <p className="mt-1 text-xl font-semibold text-[#141413] tabular-nums">
              {summary.awaitingDispatchCount}
            </p>
          </div>
          <div className="bg-white border border-[#141413]/10 rounded-md p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#57554F]">
              Inquiries &amp; Low Stock
            </p>
            <p className="mt-1 text-xl font-semibold text-[#141413] tabular-nums">
              {summary.customInquiriesPending +
                summary.discountInquiriesPending +
                summary.lowStockCount}
            </p>
          </div>
        </div>

        {/* Clickable Action Queue */}
        <div className="p-6 overflow-y-auto space-y-2.5 flex-1">
          {topAlerts.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#57554F]">
              All orders and customer requests are up to date.
            </div>
          ) : (
            topAlerts.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onOpenNotification(n)}
                className={`w-full text-left p-4 rounded-md border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                  n.severity === 'urgent'
                    ? 'bg-white border-[#991B1B]/30 hover:border-[#991B1B]'
                    : 'bg-white border-[#141413]/12 hover:border-[#1C3D34]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 shrink-0">{renderTypeIcon(n.type)}</div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {n.status === 'unread' && (
                        <span
                          aria-label="Unread"
                          className="w-2 h-2 rounded-full bg-[#1C3D34] shrink-0"
                        />
                      )}
                      <span className="text-xs font-semibold text-[#141413]">
                        {n.title}
                      </span>
                      {typeof n.amountPkr === 'number' && (
                        <span className="text-[11px] font-mono font-semibold text-[#1C3D34] tabular-nums">
                          {formatPrice(n.amountPkr)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#57554F] line-clamp-1">{n.summary}</p>
                    <p className="text-[11px] font-medium text-[#8C5E2A]">
                      Next: {n.actionRequired}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#78756E] tabular-nums">
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                      {n.whatsappDelivery?.status === 'sent' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#1C3D34] font-medium">
                            <MessageCircle className="w-2.5 h-2.5" />
                            <span>WhatsApp Sent</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1C3D34] whitespace-nowrap shrink-0 self-center">
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-white border-t border-[#141413]/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {summary.unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void onMarkAllRead()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#141413]/15 rounded-md text-[#141413] hover:bg-[#F6F4EF] whitespace-nowrap cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark All Read</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCentre}
              className="px-3.5 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] whitespace-nowrap cursor-pointer"
            >
              Open Notification Centre ({notifications.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => void onDismissAlerts()}
            className="px-3.5 py-2 text-xs font-medium text-[#57554F] hover:text-[#141413] whitespace-nowrap cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
