import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  MailOpen,
  MessageCircle,
  PackageCheck,
  Palette,
  Send,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  AdminActionSummary,
  AdminNotification,
  formatPrice,
  WHATSAPP_NUMBER,
  WhatsAppIntegrationStatus,
} from '../types';

type NotificationFilter = 'all' | 'unread' | 'pending_actions' | 'completed' | 'read';

interface NotificationCentreTabProps {
  notifications: AdminNotification[];
  actionSummary: AdminActionSummary | null;
  whatsappStatus: WhatsAppIntegrationStatus | null;
  whatsappNumber?: string;
  streamConnected: boolean;
  onOpenNotification: (notification: AdminNotification) => void;
  onUpdateNotification: (
    id: string,
    patch: { status?: 'read' | 'unread'; actionState?: 'pending' | 'completed' }
  ) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onClearNotifications: (mode: 'read' | 'completed') => Promise<void>;
  onTestWhatsApp: () => Promise<{
    delivery: AdminNotification['whatsappDelivery'];
    whatsappStatus: WhatsAppIntegrationStatus;
  } | null>;
}

function buildWhatsAppDirectHref(
  notification: Pick<
    AdminNotification,
    | 'title'
    | 'customerName'
    | 'orderNumber'
    | 'productSummary'
    | 'amountPkr'
    | 'orderStatus'
    | 'actionRequired'
    | 'targetTab'
    | 'targetId'
  >,
  rawNumber?: string
): string {
  const digits = (rawNumber || WHATSAPP_NUMBER).replace(/\D/g, '') || WHATSAPP_NUMBER;
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : '';
  const deepLink = origin
    ? `${origin}/?adminTab=${encodeURIComponent(notification.targetTab)}${
        notification.orderNumber
          ? `&order=${encodeURIComponent(notification.orderNumber)}`
          : notification.targetId
            ? `&targetId=${encodeURIComponent(notification.targetId)}`
            : ''
      }`
    : '';
  const lines = [
    `[Vellum & Frame Alert] ${notification.title}`,
    ...(notification.customerName ? [`Customer: ${notification.customerName}`] : []),
    ...(notification.orderNumber ? [`Order: ${notification.orderNumber}`] : []),
    ...(notification.productSummary ? [`Artwork: ${notification.productSummary}`] : []),
    ...(typeof notification.amountPkr === 'number'
      ? [`Amount: ${formatPrice(notification.amountPkr)}`]
      : []),
    ...(notification.orderStatus
      ? [`Status: ${notification.orderStatus.toUpperCase()}`]
      : []),
    `Action Required: ${notification.actionRequired}`,
    ...(deepLink ? [`Admin Link: ${deepLink}`] : []),
  ];
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function getTargetLabel(tab: AdminNotification['targetTab']): string {
  switch (tab) {
    case 'orders':
      return 'Open Order';
    case 'custom':
      return 'Open Custom Brief';
    case 'discounts':
      return 'Open Inquiry';
    case 'catalog':
      return 'Open Artwork Stock';
  }
}

function getTypeIcon(type: AdminNotification['type']) {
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

export function NotificationCentreTab({
  notifications,
  actionSummary,
  whatsappStatus,
  whatsappNumber,
  streamConnected,
  onOpenNotification,
  onUpdateNotification,
  onMarkAllRead,
  onClearNotifications,
  onTestWhatsApp,
}: NotificationCentreTabProps) {
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [testingWa, setTestingWa] = useState(false);
  const [waTestResult, setWaTestResult] = useState<string | null>(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.status === 'unread').length,
    [notifications]
  );
  const readCount = useMemo(
    () => notifications.filter((n) => n.status === 'read').length,
    [notifications]
  );
  const pendingCount = useMemo(
    () => notifications.filter((n) => n.actionState === 'pending').length,
    [notifications]
  );
  const completedCount = useMemo(
    () => notifications.filter((n) => n.actionState === 'completed').length,
    [notifications]
  );

  const filtered = useMemo(() => {
    switch (filter) {
      case 'unread':
        return notifications.filter((n) => n.status === 'unread');
      case 'read':
        return notifications.filter((n) => n.status === 'read');
      case 'pending_actions':
        return notifications.filter((n) => n.actionState === 'pending');
      case 'completed':
        return notifications.filter((n) => n.actionState === 'completed');
      default:
        return notifications;
    }
  }, [notifications, filter]);

  const handleRunTestWhatsApp = async () => {
    setTestingWa(true);
    setWaTestResult(null);
    try {
      const res = await onTestWhatsApp();
      if (!res) {
        setWaTestResult('Unable to reach WhatsApp test endpoint.');
        return;
      }
      if (res.delivery.status === 'sent') {
        setWaTestResult(
          `WhatsApp test delivered via ${res.delivery.provider === 'meta_cloud_api' ? 'Meta Business Cloud API' : 'Webhook'} at ${new Date(res.delivery.sentAt || Date.now()).toLocaleTimeString()}.`
        );
      } else if (res.delivery.status === 'not_configured') {
        setWaTestResult(
          'Meta WhatsApp Business Cloud API credentials are not configured yet on the server environment.'
        );
      } else {
        setWaTestResult(
          `Delivery attempt failed: ${res.delivery.error || 'Unknown API error'}`
        );
      }
    } finally {
      setTestingWa(false);
    }
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#141413]/10 rounded-lg p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
            Unread Alerts
          </p>
          <p className="mt-1 font-editorial text-2xl font-medium text-[#991B1B] tabular-nums">
            {actionSummary?.unreadCount ?? unreadCount}
          </p>
        </div>
        <div className="bg-white border border-[#141413]/10 rounded-lg p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
            Pending Actions
          </p>
          <p className="mt-1 font-editorial text-2xl font-medium text-[#8C5E2A] tabular-nums">
            {actionSummary?.pendingActionsCount ?? pendingCount}
          </p>
        </div>
        <div className="bg-white border border-[#141413]/10 rounded-lg p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
            Completed Actions
          </p>
          <p className="mt-1 font-editorial text-2xl font-medium text-[#1C3D34] tabular-nums">
            {completedCount}
          </p>
        </div>
        <div className="bg-white border border-[#141413]/10 rounded-lg p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#78756E]">
            Real-Time &amp; WhatsApp
          </p>
          <p className="mt-1 text-sm font-semibold text-[#141413]">
            {streamConnected ? 'Live Stream Active' : 'Connecting…'} ·{' '}
            <span className="text-[#1C3D34]">
              {whatsappStatus?.cloudApiConfigured
                ? 'Cloud API Ready'
                : whatsappStatus?.webhookConfigured
                  ? 'Webhook Ready'
                  : 'WhatsApp Setup Needed'}
            </span>
          </p>
        </div>
      </div>

      {/* Main Split: Notification Centre Feed (Left) + WhatsApp Integration Panel (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Filterable Notification Centre */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-[#141413]/10 rounded-lg p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#1C3D34]" />
                <h2 className="font-editorial text-xl font-medium text-[#141413]">
                  Notification Centre
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void onMarkAllRead()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] whitespace-nowrap cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark All Read</span>
                  </button>
                )}
                {readCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void onClearNotifications('read')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#141413]/15 text-[#57554F] hover:text-[#991B1B] hover:border-[#991B1B]/40 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Read</span>
                  </button>
                )}
                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void onClearNotifications('completed')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#141413]/15 text-[#57554F] hover:text-[#141413] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    <span>Clear Completed</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter Bar */}
            <div
              role="group"
              aria-label="Filter notifications"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F4F0E8] rounded-md w-fit"
            >
              {[
                { id: 'all' as const, label: `All (${notifications.length})` },
                { id: 'unread' as const, label: `Unread (${unreadCount})` },
                { id: 'pending_actions' as const, label: `Pending Actions (${pendingCount})` },
                { id: 'completed' as const, label: `Completed (${completedCount})` },
                { id: 'read' as const, label: `Read (${readCount})` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={filter === opt.id}
                  onClick={() => setFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === opt.id
                      ? 'bg-white text-[#141413] shadow-xs'
                      : 'text-[#57554F] hover:text-[#141413]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {unreadCount > 0 && (
              <p className="text-[11px] font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded px-3 py-2">
                {unreadCount} unread alert(s) active. Read, complete, or click Mark All Read to return the alert button to normal.
              </p>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white border border-[#141413]/10 rounded-lg p-10 text-center text-sm text-[#57554F]">
              No notifications match this view.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((n) => {
                const isUnread = n.status === 'unread';
                const isPending = n.actionState === 'pending';
                return (
                  <div
                    key={n.id}
                    className={`bg-white rounded-lg border p-5 space-y-3 transition-colors ${
                      isUnread
                        ? 'border-[#1C3D34]/45 shadow-xs'
                        : 'border-[#141413]/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="mt-0.5 shrink-0">{getTypeIcon(n.type)}</div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isUnread && (
                              <span
                                aria-label="Unread alert"
                                className="w-2 h-2 rounded-full bg-[#1C3D34] shrink-0"
                              />
                            )}
                            <h3 className="text-sm font-semibold text-[#141413]">
                              {n.title}
                            </h3>
                            <span
                              className={`text-[11px] font-medium ${
                                isPending ? 'text-[#8C5E2A]' : 'text-[#1C3D34]'
                              }`}
                            >
                              · {isPending ? 'Action Pending' : 'Completed'}
                            </span>
                          </div>

                          <p className="text-xs text-[#57554F] leading-relaxed">
                            {n.summary}
                          </p>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#57554F] pt-0.5 tabular-nums">
                            {n.customerName && <span>Customer: {n.customerName}</span>}
                            {n.orderNumber && (
                              <span className="font-mono text-[#141413]">
                                {n.orderNumber}
                              </span>
                            )}
                            {typeof n.amountPkr === 'number' && (
                              <span className="font-semibold text-[#141413]">
                                {formatPrice(n.amountPkr)}
                              </span>
                            )}
                            {n.orderStatus && (
                              <span className="uppercase tracking-wider">
                                Status: {n.orderStatus.replace(/_/g, ' ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right text-[11px] text-[#78756E] tabular-nums shrink-0">
                        <p>{new Date(n.createdAt).toLocaleDateString()}</p>
                        <p>{new Date(n.createdAt).toLocaleTimeString()}</p>
                      </div>
                    </div>

                    <div className="bg-[#F6F4EF] border border-[#141413]/8 rounded px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#141413]">
                        <strong className="font-semibold text-[#8C5E2A]">
                          Action Required:{' '}
                        </strong>
                        {n.actionRequired}
                      </span>

                      <span className="inline-flex items-center gap-1 text-[11px] text-[#57554F]">
                        <MessageCircle className="w-3 h-3 text-[#1C3D34]" />
                        <span>
                          {n.whatsappDelivery?.status === 'sent'
                            ? 'WhatsApp Sent'
                            : n.whatsappDelivery?.status === 'failed'
                              ? `WhatsApp Failed${n.whatsappDelivery.error ? `: ${n.whatsappDelivery.error}` : ''}`
                              : n.whatsappDelivery?.status === 'skipped'
                                ? 'Dashboard Sync'
                                : 'WhatsApp Pending Setup'}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenNotification(n)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>{getTargetLabel(n.targetTab)}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>

                        <a
                          href={buildWhatsAppDirectHref(n, whatsappNumber)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#1C3D34]/25 text-[#1C3D34] rounded-md hover:bg-[#1C3D34]/5 whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Send on WhatsApp</span>
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateNotification(n.id, {
                              status: isUnread ? 'read' : 'unread',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#141413]/15 rounded-md text-[#57554F] hover:text-[#141413] hover:bg-[#F6F4EF] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <MailOpen className="w-3 h-3" />
                          <span>{isUnread ? 'Mark Read' : 'Mark Unread'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateNotification(n.id, {
                              actionState: isPending ? 'completed' : 'pending',
                              status: 'read',
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                            isPending
                              ? 'border border-[#1C3D34]/40 text-[#1C3D34] hover:bg-[#1C3D34]/5'
                              : 'bg-[#F6F4EF] border border-[#141413]/12 text-[#57554F] hover:text-[#141413]'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>{isPending ? 'Mark Completed' : 'Reopen Action'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Official WhatsApp Business Cloud API Integration Status & Setup */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#141413]/10 rounded-lg p-5 space-y-4">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-md bg-[#1C3D34]/10 text-[#1C3D34] flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-editorial text-lg font-medium text-[#141413]">
                  WhatsApp Alert Delivery
                </h3>
                <p className="text-xs text-[#57554F]">
                  Automated WhatsApp messages via Meta WhatsApp Business Cloud API when logged out.
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs bg-[#F6F4EF] border border-[#141413]/10 rounded-md p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57554F]">Meta Cloud API</span>
                <span
                  className={`font-semibold ${
                    whatsappStatus?.cloudApiConfigured
                      ? 'text-[#1C3D34]'
                      : 'text-[#8C5E2A]'
                  }`}
                >
                  {whatsappStatus?.cloudApiConfigured ? 'Configured' : 'Needs Secrets'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57554F]">Phone Number ID</span>
                <span className="font-mono text-[#141413]">
                  {whatsappStatus?.phoneNumberIdMasked || 'Not set'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57554F]">Admin Recipient</span>
                <span className="font-mono text-[#141413]">
                  {whatsappStatus?.recipientMasked || 'Studio Default'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#57554F]">Deep Links (APP_URL)</span>
                <span className="font-medium text-[#141413]">
                  {whatsappStatus?.appUrlConfigured ? 'Active' : 'Fallback'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={testingWa}
                onClick={() => void handleRunTestWhatsApp()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testingWa ? 'Sending Test…' : 'Test Automated Cloud API'}</span>
              </button>

              <a
                href={buildWhatsAppDirectHref(
                  {
                    title: 'Test Order Alert · MP-2026-TEST',
                    customerName: 'Test Buyer',
                    orderNumber: 'MP-2026-TEST',
                    productSummary: 'Archival Studio Print (A4)',
                    amountPkr: 299,
                    orderStatus: 'pending',
                    actionRequired: 'Confirm order to start studio printing.',
                    targetTab: 'orders',
                    targetId: '',
                  },
                  whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium border border-[#1C3D34] text-[#1C3D34] rounded-md hover:bg-[#1C3D34]/5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Preview Alert in WhatsApp App</span>
              </a>
            </div>

            {waTestResult && (
              <div className="p-3 rounded-md bg-[#F6F4EF] border border-[#141413]/12 text-xs text-[#141413] leading-relaxed">
                {waTestResult}
              </div>
            )}

            <div className="pt-2 border-t border-[#141413]/10 space-y-2.5 text-[11px] text-[#57554F] leading-relaxed">
              <p className="font-semibold text-[#141413]">
                What goes into each Secret Key?
              </p>
              <div className="space-y-2 bg-[#F6F4EF] p-3 rounded text-[11px]">
                <div>
                  <p className="font-mono text-[10px] font-semibold text-[#141413]">
                    WHATSAPP_ADMIN_RECIPIENT
                  </p>
                  <p className="text-[#57554F]">
                    Your real WhatsApp mobile number with country code, no &ldquo;+&rdquo; (e.g.{' '}
                    <span className="font-mono text-[#141413]">923294428773</span> — already used by default).
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-semibold text-[#141413]">
                    WHATSAPP_CLOUD_API_TOKEN
                  </p>
                  <p className="text-[#57554F]">
                    <strong>Not</strong> a personal password you invent — this is an API token generated inside{' '}
                    <span className="font-medium text-[#141413]">developers.facebook.com</span>{' '}
                    (Your App → WhatsApp → API Setup).
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-semibold text-[#141413]">
                    WHATSAPP_PHONE_NUMBER_ID
                  </p>
                  <p className="text-[#57554F]">
                    <strong>Not</strong> your mobile number — this is Meta&apos;s numeric sender ID shown right under the token in Meta API Setup.
                  </p>
                </div>
              </div>
              <p>
                Without Meta&apos;s Cloud API credentials (or a webhook relay), WhatsApp blocks background automated sending—add those three secrets in the Secrets panel to receive offline WhatsApp alerts automatically.
              </p>
              <a
                href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#1C3D34] underline underline-offset-2"
              >
                <span>Meta WhatsApp Cloud API Setup Guide</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
