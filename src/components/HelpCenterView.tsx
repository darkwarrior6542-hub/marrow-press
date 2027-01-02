import { useState } from 'react';
import { MessageCircle, PackageCheck, RefreshCw, Search, ShieldCheck, Truck } from 'lucide-react';
import {
  DEFAULT_CHARGES_CONFIG,
  formatDeliverySummary,
  ShippingChargeConfig,
  STUDIO_PICKUP_ADDRESS,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
  WebsiteSettings,
} from '../types';

interface HelpCenterViewProps {
  settings?: WebsiteSettings;
  chargesConfig?: ShippingChargeConfig;
  onNavigate: (target: 'track' | 'shop' | 'home') => void;
}

export function HelpCenterView({
  settings,
  chargesConfig = DEFAULT_CHARGES_CONFIG,
  onNavigate,
}: HelpCenterViewProps) {
  const [search, setSearch] = useState('');
  const faqs = settings?.faqs || [];
  const policies = settings?.policies;

  const filteredFaqs = faqs.filter(
    (f) =>
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase()) ||
      f.category.toLowerCase().includes(search.toLowerCase())
  );

  const whatsappUrl = `https://wa.me/${
    settings?.whatsappNumber || WHATSAPP_NUMBER
  }?text=${encodeURIComponent('Hello Vellum & Frame Studio, I need assistance with my order or art prints.')}`;

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#F4F0E8] atelier-paper-texture min-h-[80vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="max-w-2xl pb-8 border-b border-[#141413]/10 space-y-3">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#8C5E2A]">
            Collector Assistance &amp; Policies
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#141413]">
            Help Centre &amp; Studio Guide
          </h1>
          <p className="text-sm leading-relaxed text-[#57554F]">
            Find answers regarding archival print specifications, shipping times, studio pickup,
            and warranty replacements.
          </p>

          {/* Quick Search */}
          <div className="pt-2 relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78756E]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions (e.g., shipping, framing, pickup)..."
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
            />
          </div>
        </div>

        {/* Quick Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('track')}
            className="bg-white border border-[#141413]/10 rounded-lg p-5 text-left hover:border-[#1C3D34] transition-colors cursor-pointer group"
          >
            <Truck className="w-5 h-5 text-[#1C3D34] mb-2" strokeWidth={1.6} />
            <h2 className="font-editorial text-lg font-medium text-[#141413] group-hover:text-[#1C3D34]">
              Track Your Order
            </h2>
            <p className="mt-1 text-xs text-[#57554F]">
              Check real-time processing, courier dispatch, and tracking codes.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="bg-white border border-[#141413]/10 rounded-lg p-5 text-left hover:border-[#1C3D34] transition-colors cursor-pointer group"
          >
            <PackageCheck className="w-5 h-5 text-[#1C3D34] mb-2" strokeWidth={1.6} />
            <h2 className="font-editorial text-lg font-medium text-[#141413] group-hover:text-[#1C3D34]">
              Explore Collection
            </h2>
            <p className="mt-1 text-xs text-[#57554F]">
              Browse available poster editions, wall sets, and framed artwork.
            </p>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white border border-[#141413]/10 rounded-lg p-5 text-left hover:border-[#1C3D34] transition-colors cursor-pointer group block"
          >
            <MessageCircle className="w-5 h-5 text-[#1C3D34] mb-2" strokeWidth={1.6} />
            <h2 className="font-editorial text-lg font-medium text-[#141413] group-hover:text-[#1C3D34]">
              WhatsApp Concierge
            </h2>
            <p className="mt-1 text-xs text-[#57554F]">
              Direct chat with our Karachi studio desk ({settings?.whatsappDisplay || WHATSAPP_DISPLAY}).
            </p>
          </a>
        </div>

        {/* Core Policies */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-3">
            <h3 className="font-editorial text-xl font-medium text-[#141413]">
              Shipping &amp; Studio Delivery
            </h3>
            <p className="text-sm text-[#57554F] leading-relaxed">
              {policies?.shipping || formatDeliverySummary(chargesConfig)}
            </p>
            <p className="text-xs text-[#78756E]">
              Studio Pickup: {settings?.address || STUDIO_PICKUP_ADDRESS} ({settings?.studioHours || 'Tue–Sat, 11 AM – 7 PM'}).
            </p>
          </div>

          <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-3">
            <h3 className="font-editorial text-xl font-medium text-[#141413]">
              Returns &amp; Transit Damage Guarantee
            </h3>
            <p className="text-sm text-[#57554F] leading-relaxed">
              {policies?.returns ||
                'If a print or frame arrives creased, scratched, or damaged in transit, send clear photos on WhatsApp within 48 hours of delivery and we will dispatch a complimentary replacement sheet.'}
            </p>
          </div>
        </div>

        {/* FAQs */}
        <div className="space-y-4">
          <h3 className="font-editorial text-2xl font-medium text-[#141413]">
            Frequently Asked Questions
          </h3>
          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <p className="text-xs text-[#57554F]">No matching questions found.</p>
            ) : (
              filteredFaqs.map((item) => (
                <div
                  key={item.id || item.q}
                  className="bg-white border border-[#141413]/10 rounded-lg p-5 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-[#141413]">{item.q}</h4>
                    {item.category && (
                      <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 bg-[#F6F4EF] text-[#8C5E2A] rounded">
                        {item.category}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#57554F] leading-relaxed">{item.a}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
