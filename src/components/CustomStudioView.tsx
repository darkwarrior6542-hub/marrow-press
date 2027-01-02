import { FormEvent, useState } from 'react';
import { CheckCircle2, ImagePlus, Lock, MessageCircle, Palette, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import {
  ALL_POSTER_SIZES,
  CustomArtworkRequest,
  CustomArtworkType,
  SIZE_LABELS,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '../types';

const ARTWORK_TYPES: CustomArtworkType[] = [
  'Personalized Portrait',
  'Custom Drawing',
  'Personalized Poster',
];

const PREFERRED_SIZE_OPTIONS = [
  ...ALL_POSTER_SIZES.map((s) => `${s} — ${SIZE_LABELS[s]}`),
  'Custom Dimensions (specify in brief)',
];

interface CustomStudioViewProps {
  onOpenFramePhoto?: () => void;
}

export function CustomStudioView({ onOpenFramePhoto }: CustomStudioViewProps) {
  const [artworkType, setArtworkType] = useState<CustomArtworkType>(
    'Personalized Portrait'
  );
  const [preferredSize, setPreferredSize] = useState(PREFERRED_SIZE_OPTIONS[1]);
  const [description, setDescription] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRequest, setSubmittedRequest] =
    useState<CustomArtworkRequest | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/custom-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artworkType,
          preferredSize,
          description,
          referenceImages: [],
          customerName,
          customerPhone,
          customerEmail,
        }),
      });
      const data = (await res.json()) as {
        customRequest?: CustomArtworkRequest;
        error?: string;
      };
      if (!res.ok || !data.customRequest) {
        setError(data.error || 'Please check your request details and try again.');
        return;
      }
      setSubmittedRequest(data.customRequest);
      setDescription('');
    } catch {
      setError('Network error submitting your custom request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = submittedRequest
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `Hello Vellum & Frame, I submitted Custom Studio request ${submittedRequest.id} (${submittedRequest.artworkType}, ${submittedRequest.preferredSize}).`
      )}`
    : `https://wa.me/${WHATSAPP_NUMBER}`;

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#F4F0E8] atelier-paper-texture min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl pb-8 border-b border-[#141413]/10">
          <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#8C5E2A]">
            <Palette className="w-3.5 h-3.5" />
            <span>Bespoke Commissions</span>
          </div>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-medium text-[#141413]">
            Custom Studio
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#57554F]">
            Commission a personalized portrait, hand-drawn sketch, or bespoke poster
            edition tailored to your space. Submit your brief below and share any
            reference photos directly with us on WhatsApp—our studio reviews every
            commission individually and replies with a custom quotation and timeline.
          </p>
        </div>

        {onOpenFramePhoto && (
          <div className="mt-6 max-w-2xl bg-[#ECF5F1] border border-[#1C3D34]/25 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#1C3D34] uppercase tracking-wider">
                Want Your Original Photo Framed?
              </p>
              <p className="mt-1 text-xs text-[#45433E]">
                Choose your frame size and send your photograph directly on WhatsApp after ordering—we print it in original colour (no AI edits or drawings) and handle every photo privately.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenFramePhoto}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Frame My Photo</span>
            </button>
          </div>
        )}

        {submittedRequest ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 bg-white border border-[#141413]/10 rounded-lg p-8 max-w-2xl shadow-xs space-y-5"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-[#1C3D34] shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-wider text-[#78756E]">
                  Commission Request Received
                </p>
                <h2 className="font-editorial text-2xl font-medium text-[#141413]">
                  Reference #{submittedRequest.id}
                </h2>
              </div>
            </div>

            <p className="text-sm text-[#57554F] leading-relaxed">
              Thank you, {submittedRequest.customerName}. Your{' '}
              <span className="font-medium text-[#141413]">
                {submittedRequest.artworkType}
              </span>{' '}
              brief ({submittedRequest.preferredSize}) has been saved for review by our
              studio team. We will contact you via WhatsApp or email with a tailored
              quotation once your references have been reviewed.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Photos &amp; Discuss on WhatsApp ({WHATSAPP_DISPLAY})</span>
              </a>
              <button
                type="button"
                onClick={() => setSubmittedRequest(null)}
                className="px-4 py-2.5 text-xs font-medium border border-[#141413]/15 rounded-md text-[#141413] hover:bg-black/5 cursor-pointer"
              >
                Submit Another Request
              </button>
            </div>
          </motion.div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-8 bg-white border border-[#141413]/10 rounded-lg p-6 sm:p-8 space-y-6 shadow-xs">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
                >
                  {error}
                </div>
              )}

              {/* Artwork Type */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2.5">
                  1. Artwork Type
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {ARTWORK_TYPES.map((type) => {
                    const active = artworkType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setArtworkType(type)}
                        className={`p-3 rounded-md border text-left text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1C3D34] bg-[#1C3D34] text-white'
                            : 'border-[#141413]/15 bg-white text-[#141413] hover:border-[#141413]/35'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preferred Size */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2">
                  2. Preferred Print Size
                </label>
                <select
                  value={preferredSize}
                  onChange={(e) => setPreferredSize(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                >
                  {PREFERRED_SIZE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reference Images via WhatsApp */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2">
                  3. Reference Photos (Sent Privately on WhatsApp)
                </span>
                <div className="rounded-lg border border-[#1C3D34]/20 bg-[#ECF5F1]/60 p-4 space-y-3 text-xs text-[#45433E]">
                  <div className="flex items-start gap-2.5">
                    <MessageCircle className="w-4 h-4 text-[#1C3D34] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      We do not ask you to upload personal photographs to this website.
                      After submitting your brief, simply tap the WhatsApp button to send
                      your reference images directly to{' '}
                      <span className="font-mono font-medium text-[#141413]">
                        {WHATSAPP_DISPLAY}
                      </span>{' '}
                      along with your reference ID.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#1C3D34]/15">
                    <div className="flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#8C5E2A] shrink-0 mt-0.5" />
                      <p className="text-[11px] leading-snug">
                        <strong className="text-[#141413]">Your Responsibility:</strong>{' '}
                        Only share photos you have the right and permission to use.
                      </p>
                    </div>
                    <div className="flex items-start gap-2">
                      <Lock className="w-4 h-4 text-[#1C3D34] shrink-0 mt-0.5" />
                      <p className="text-[11px] leading-snug">
                        <strong className="text-[#141413]">Private &amp; Secure:</strong>{' '}
                        Your pictures are handled privately and used only for your order.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#141413] mb-2">
                  4. Artwork Brief &amp; Requirements
                </label>
                <textarea
                  required
                  rows={4}
                  minLength={15}
                  maxLength={1500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe subjects, mood, colors, text/calligraphy wording, background style, or framing preferences..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                />
              </div>

              {/* Contact Info */}
              <div className="pt-4 border-t border-[#141413]/10 space-y-3.5">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#141413]">
                  5. Contact Information for Quotation
                </span>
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
                      placeholder="Hamza Qureshi"
                      className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57554F] mb-1">
                      WhatsApp / Phone Number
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

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 text-sm font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting Request…' : 'Submit Custom Studio Request'}
              </button>
            </div>

            {/* Side Editorial Info */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="bg-white border border-[#141413]/10 rounded-lg p-6 space-y-4">
                <h2 className="font-editorial text-xl font-medium text-[#141413]">
                  How Custom Studio Works
                </h2>
                <ol className="space-y-3 text-xs leading-relaxed text-[#57554F]">
                  <li>
                    <span className="font-semibold text-[#141413]">01 · Submit Brief &amp; WhatsApp Photo:</span>{' '}
                    Share your artwork type and dimensions here, then send any reference photographs privately on WhatsApp.
                  </li>
                  <li>
                    <span className="font-semibold text-[#141413]">02 · Individual Studio Review:</span>{' '}
                    Our printmaker reviews complexity, paper sizing, and illustration scope before quoting.
                  </li>
                  <li>
                    <span className="font-semibold text-[#141413]">03 · Custom Quote &amp; Proof:</span>{' '}
                    We contact you directly with pricing and lead time before any work begins.
                  </li>
                </ol>
              </div>

              <div className="bg-[#F2EEE5] border border-[#141413]/10 rounded-lg p-6 space-y-3 text-xs text-[#57554F]">
                <p className="font-semibold text-[#141413]">Need advice before submitting?</p>
                <p>
                  Message our studio desk directly on WhatsApp to share inspiration
                  or ask about framing sizes.
                </p>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-medium text-[#1C3D34] underline underline-offset-4"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat on WhatsApp ({WHATSAPP_DISPLAY})</span>
                </a>
              </div>
            </aside>
          </form>
        )}
      </div>
    </section>
  );
}
