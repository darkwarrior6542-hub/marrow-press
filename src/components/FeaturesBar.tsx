import {
  HelpCircle,
  Layers,
  MessageCircle,
  PackageSearch,
  PenTool,
  Truck,
  User,
} from 'lucide-react';
import {
  DEFAULT_CHARGES_CONFIG,
  DEFAULT_WEBSITE_SETTINGS,
  formatPrice,
  ShippingChargeConfig,
  WebsiteSettings,
  WHATSAPP_NUMBER,
} from '../types';
import { ActiveSection } from './Navbar';

interface FeaturesBarProps {
  settings?: WebsiteSettings;
  chargesConfig?: ShippingChargeConfig;
  wishlistCount?: number;
  onNavigate: (target: ActiveSection) => void;
  onOpenBuildSet: () => void;
}

export function FeaturesBar({
  settings = DEFAULT_WEBSITE_SETTINGS,
  chargesConfig = DEFAULT_CHARGES_CONFIG,
  wishlistCount = 0,
  onNavigate,
  onOpenBuildSet,
}: FeaturesBarProps) {
  const siteName = settings.siteName || DEFAULT_WEBSITE_SETTINGS.siteName;
  const whatsappNumber = settings.whatsappNumber || WHATSAPP_NUMBER;
  const whatsappUrl =
    settings.socialLinks?.whatsapp?.trim() ||
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      `Hello ${siteName}, I would like assistance with an artwork or order.`
    )}`;

  const deliveryLabel =
    !chargesConfig.insuredDeliveryEnabled || chargesConfig.insuredDeliveryPricePkr <= 0
      ? 'Free Nationwide Delivery & Pickup'
      : chargesConfig.freeDeliveryThresholdEnabled && chargesConfig.freeDeliveryThresholdPkr > 0
        ? `Delivery · Free ${formatPrice(chargesConfig.freeDeliveryThresholdPkr)}+`
        : `Delivery ${formatPrice(chargesConfig.insuredDeliveryPricePkr)} · Studio Pickup`;

  return (
    <nav
      aria-label="Studio services and navigation"
      className="bg-[#FAF8F3] border-b border-[#24241F]/10"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center lg:justify-center gap-1 sm:gap-2 overflow-x-auto py-2.5 no-scrollbar">
          <button
            type="button"
            onClick={() => onNavigate('policies')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#24241F] hover:text-[#173D32] hover:bg-[#EFECE5]/80 rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5 text-[#8C5E2A] shrink-0" strokeWidth={1.75} />
            <span>{deliveryLabel}</span>
          </button>

          <span aria-hidden="true" className="text-[#24241F]/20 select-none shrink-0">
            |
          </span>

          <button
            type="button"
            onClick={() => onNavigate('track')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#24241F] hover:text-[#173D32] hover:bg-[#EFECE5]/80 rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PackageSearch className="w-3.5 h-3.5 text-[#173D32] shrink-0" strokeWidth={1.75} />
            <span>Track Order</span>
          </button>

          <span aria-hidden="true" className="text-[#24241F]/20 select-none shrink-0">
            |
          </span>

          <button
            type="button"
            onClick={() => onNavigate('custom-studio')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#24241F] hover:text-[#173D32] hover:bg-[#EFECE5]/80 rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5 text-[#8C5E2A] shrink-0" strokeWidth={1.75} />
            <span>Custom Studio</span>
          </button>

          <span aria-hidden="true" className="text-[#24241F]/20 select-none shrink-0">
            |
          </span>

          <button
            type="button"
            onClick={onOpenBuildSet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#24241F] hover:text-[#173D32] hover:bg-[#EFECE5]/80 rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#173D32] shrink-0" strokeWidth={1.75} />
            <span>Build Wall Set</span>
          </button>

          <span aria-hidden="true" className="text-[#24241F]/20 select-none shrink-0">
            |
          </span>

          <button
            type="button"
            onClick={() => onNavigate('help-centre')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#24241F] hover:text-[#173D32] hover:bg-[#EFECE5]/80 rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#736F66] shrink-0" strokeWidth={1.75} />
            <span>Help &amp; FAQ</span>
          </button>

          <span aria-hidden="true" className="text-[#24241F]/20 select-none shrink-0">
            |
          </span>

          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#24241F] hover:text-[#173D32] hover:bg-[#EFECE5]/80 rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-[#736F66] shrink-0" strokeWidth={1.75} />
            <span>
              Account{wishlistCount > 0 ? ` (${wishlistCount} saved)` : ''}
            </span>
          </button>

          <span aria-hidden="true" className="text-[#24241F]/20 select-none shrink-0">
            |
          </span>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#173D32] hover:bg-[#EFECE5]/80 rounded-xs transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span>WhatsApp Studio</span>
          </a>
        </div>
      </div>
    </nav>
  );
}

interface StudioInfoStripProps {
  settings?: WebsiteSettings;
  chargesConfig?: ShippingChargeConfig;
  onNavigate: (target: ActiveSection) => void;
}

export function StudioInfoStrip({
  settings = DEFAULT_WEBSITE_SETTINGS,
  chargesConfig = DEFAULT_CHARGES_CONFIG,
  onNavigate,
}: StudioInfoStripProps) {
  const siteName = settings.siteName || DEFAULT_WEBSITE_SETTINGS.siteName;
  const whatsappDisplay = settings.whatsappDisplay || '+92 3294428773';
  const contactEmail = settings.contactEmail || DEFAULT_WEBSITE_SETTINGS.contactEmail;
  const dispatchLeadTime =
    settings.dispatchLeadTime || DEFAULT_WEBSITE_SETTINGS.dispatchLeadTime;

  const deliverySummary =
    !chargesConfig.insuredDeliveryEnabled || chargesConfig.insuredDeliveryPricePkr <= 0
      ? 'Free nationwide insured shipping & local pickup.'
      : chargesConfig.freeDeliveryThresholdEnabled && chargesConfig.freeDeliveryThresholdPkr > 0
        ? `PKR ${chargesConfig.insuredDeliveryPricePkr} delivery · Free over ${formatPrice(chargesConfig.freeDeliveryThresholdPkr)}.`
        : `PKR ${chargesConfig.insuredDeliveryPricePkr} flat insured courier delivery.`;

  return (
    <section
      aria-label="Storefront highlights"
      className="bg-[#F4F0E8] border-b border-[#24241F]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => onNavigate('policies')}
            className="text-left group flex items-start gap-2.5 p-2.5 rounded-xs hover:bg-[#FAF8F3] transition-colors cursor-pointer"
          >
            <Truck className="w-4 h-4 text-[#8C5E2A] mt-0.5 shrink-0" strokeWidth={1.6} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#24241F] group-hover:text-[#173D32]">
                Nationwide Delivery
              </p>
              <p className="mt-0.5 text-[11px] text-[#524F47] leading-snug">
                {deliverySummary} {dispatchLeadTime}.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('track')}
            className="text-left group flex items-start gap-2.5 p-2.5 rounded-xs hover:bg-[#FAF8F3] transition-colors cursor-pointer"
          >
            <PackageSearch className="w-4 h-4 text-[#173D32] mt-0.5 shrink-0" strokeWidth={1.6} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#24241F] group-hover:text-[#173D32]">
                Live Order Tracking
              </p>
              <p className="mt-0.5 text-[11px] text-[#524F47] leading-snug">
                Track dispatch status anytime with your order number.
              </p>
            </div>
          </button>

          <div className="flex items-start gap-2.5 p-2.5">
            <Layers className="w-4 h-4 text-[#8C5E2A] mt-0.5 shrink-0" strokeWidth={1.6} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#24241F]">
                About {siteName}
              </p>
              <p className="mt-0.5 text-[11px] text-[#524F47] leading-snug">
                310gsm cotton rag prints, A4 editions &amp; framed wall sets.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('help-centre')}
            className="text-left group flex items-start gap-2.5 p-2.5 rounded-xs hover:bg-[#FAF8F3] transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-[#173D32] mt-0.5 shrink-0" strokeWidth={1.6} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#24241F] group-hover:text-[#173D32]">
                Support &amp; Contact
              </p>
              <p className="mt-0.5 text-[11px] text-[#524F47] leading-snug truncate">
                {whatsappDisplay} · {contactEmail}
              </p>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
