import { FileText, MessageCircle, PackageCheck, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import {
  DEFAULT_CHARGES_CONFIG,
  DEFAULT_WEBSITE_SETTINGS,
  formatDeliverySummary,
  ShippingChargeConfig,
  STUDIO_PICKUP_ADDRESS,
  WebsiteSettings,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '../types';

interface PoliciesAndFaqViewProps {
  chargesConfig?: ShippingChargeConfig;
  settings?: WebsiteSettings;
}

export function PoliciesAndFaqView({
  chargesConfig = DEFAULT_CHARGES_CONFIG,
  settings = DEFAULT_WEBSITE_SETTINGS,
}: PoliciesAndFaqViewProps) {
  const whatsappNumber = settings.whatsappNumber || WHATSAPP_NUMBER;
  const whatsappDisplay = settings.whatsappDisplay || WHATSAPP_DISPLAY;
  const studioAddress = settings.address || STUDIO_PICKUP_ADDRESS;
  const studioHours = settings.studioHours || DEFAULT_WEBSITE_SETTINGS.studioHours;
  const siteName = settings.siteName || DEFAULT_WEBSITE_SETTINGS.siteName;
  const policies = settings.policies || DEFAULT_WEBSITE_SETTINGS.policies;
  const faqs =
    settings.faqs && settings.faqs.length > 0
      ? [...settings.faqs].sort((a, b) => a.order - b.order)
      : DEFAULT_WEBSITE_SETTINGS.faqs;

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hello ${siteName}, I have a question regarding shipping or returns.`
  )}`;

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#F4F0E8] atelier-paper-texture min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="max-w-2xl pb-8 border-b border-[#141413]/10">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#8C5E2A]">
            Collector Care
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium text-[#141413]">
            FAQ, Delivery &amp; Return Policy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#57554F]">
            Clear information on print specifications, packaging, nationwide shipping,
            and our studio damage-replacement guarantee.
          </p>
        </div>

        {/* Policy Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[#1C3D34]">
              <Truck className="w-5 h-5" strokeWidth={1.6} />
              <h2 className="font-editorial text-xl font-medium text-[#141413]">
                Delivery &amp; Studio Pickup
              </h2>
            </div>
            <p className="text-sm text-[#57554F] leading-relaxed">
              {policies.shipping || formatDeliverySummary(chargesConfig)}
            </p>
            <p className="text-xs text-[#78756E]">
              Local Pickup: {studioAddress} ({studioHours}).
            </p>
          </div>

          <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[#1C3D34]">
              <RefreshCw className="w-5 h-5" strokeWidth={1.6} />
              <h2 className="font-editorial text-xl font-medium text-[#141413]">
                Returns &amp; Transit Damage
              </h2>
            </div>
            <p className="text-sm text-[#57554F] leading-relaxed">
              {policies.returns}
            </p>
            {policies.cancellation && (
              <p className="text-xs text-[#78756E]">
                Cancellation: {policies.cancellation}
              </p>
            )}
          </div>

          <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[#1C3D34]">
              <PackageCheck className="w-5 h-5" strokeWidth={1.6} />
              <h2 className="font-editorial text-xl font-medium text-[#141413]">
                Privacy &amp; Terms
              </h2>
            </div>
            <p className="text-sm text-[#57554F] leading-relaxed">
              {policies.privacy}
            </p>
            {policies.terms && (
              <p className="text-xs text-[#78756E] flex items-start gap-1.5">
                <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8C5E2A]" />
                <span>{policies.terms}</span>
              </p>
            )}
          </div>

          <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-[#1C3D34]">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.6} />
              <h2 className="font-editorial text-xl font-medium text-[#141413]">
                Direct WhatsApp Studio Support
              </h2>
            </div>
            <p className="text-sm text-[#57554F] leading-relaxed">
              Questions about sizing, bulk wall sets, or payment verification? Reach
              our team directly on WhatsApp.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#1C3D34] underline underline-offset-4"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Message {whatsappDisplay}</span>
            </a>
          </div>
        </div>

        {/* FAQ List */}
        <div className="space-y-4">
          <h2 className="font-editorial text-2xl font-medium text-[#141413]">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {faqs.map((item) => (
              <div
                key={item.id || item.q}
                className="bg-white border border-[#141413]/10 rounded-lg p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#141413]">{item.q}</h3>
                  {item.category && (
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#8C5E2A] shrink-0">
                      {item.category}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-[#57554F] leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
