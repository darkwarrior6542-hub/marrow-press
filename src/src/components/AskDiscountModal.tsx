import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, Percent, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatPrice, WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from '../types';

interface AskDiscountModalProps {
  open: boolean;
  itemsSummary: string[];
  totalBasePkr: number;
  onClose: () => void;
}

export function AskDiscountModal({
  open,
  itemsSummary,
  totalBasePkr,
  onClose,
}: AskDiscountModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [requestedOfferPkr, setRequestedOfferPkr] = useState('');
  const [message, setMessage] = useState(
    'Hi, I am buying multiple posters together as a set and would love to ask for a bundle discount.'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const buildWhatsAppLink = () => {
    const offerLine = requestedOfferPkr
      ? `Target Set Price: PKR ${requestedOfferPkr}`
      : '';
    const text = [
      `Hello Vellum & Frame! I would like to ask for a set discount on these posters:`,
      ...itemsSummary.map((line) => `• ${line}`),
      `Current Total: ${formatPrice(totalBasePkr)}`,
      offerLine,
      customerName ? `Name: ${customerName}` : '',
      message ? `Note: ${message}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  const handleSubmitInApp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/discount-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerContact,
          itemsSummary,
          totalBasePkr,
          requestedOfferPkr: requestedOfferPkr ? Number(requestedOfferPkr) : undefined,
          message,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not submit your discount request.');
        return;
      }
      setSubmitted(true);
    } catch {
      setError('Network error while sending request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#141413]/50 backdrop-blur-[2px] p-4 sm:p-6 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Ask for Set Discount"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-lg bg-white border border-[#141413]/12 rounded-lg shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 bg-[#F6F4EF] border-b border-[#141413]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Percent className="w-4 h-4 text-[#8C5E2A]" strokeWidth={1.75} />
            <h2 className="font-editorial text-lg font-medium text-[#141413]">
              Ask for Set Discount
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-2 text-[#57554F] hover:text-[#141413] rounded-md hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="text-center py-4">
              <CheckCircle2
                className="w-8 h-8 text-[#1C3D34] mx-auto"
                strokeWidth={1.75}
              />
              <h3 className="mt-3 font-editorial text-xl font-medium text-[#141413]">
                Discount Request Sent
              </h3>
              <p className="mt-2 text-sm text-[#57554F]">
                Our studio team has received your multi-poster set request and will
                reach out to <span className="font-medium text-[#141413]">{customerContact}</span>{' '}
                shortly.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={buildWhatsAppLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Also Message on WhatsApp ({WHATSAPP_DISPLAY})</span>
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 text-xs font-medium border border-[#141413]/15 rounded-md text-[#141413] hover:bg-black/5 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitInApp} className="space-y-4">
              <div className="p-3.5 rounded-md bg-[#F6F4EF] border border-[#141413]/8">
                <div className="flex items-center justify-between text-xs font-semibold text-[#141413] mb-1.5">
                  <span>Selected Poster Set</span>
                  <span className="tabular-nums">{formatPrice(totalBasePkr)}</span>
                </div>
                <ul className="space-y-1 text-xs text-[#57554F] max-h-28 overflow-y-auto">
                  {itemsSummary.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>

              {error && (
                <div className="p-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Hamza Khan"
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#57554F] mb-1">
                    WhatsApp or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={customerContact}
                    onChange={(e) => setCustomerContact(e.target.value)}
                    placeholder="+92 300 ... or email"
                    className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57554F] mb-1">
                  Proposed Set Offer in PKR (optional)
                </label>
                <input
                  type="number"
                  min="100"
                  step="1"
                  value={requestedOfferPkr}
                  onChange={(e) => setRequestedOfferPkr(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full px-3 py-2 text-sm tabular-nums border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57554F] mb-1">
                  Message to Studio
                </label>
                <textarea
                  rows={2}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <a
                  href={buildWhatsAppLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Ask on WhatsApp ({WHATSAPP_DISPLAY})</span>
                </a>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2.5 text-xs font-medium border border-[#1C3D34] text-[#1C3D34] rounded-md hover:bg-[#1C3D34]/5 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submitting ? 'Sending…' : 'Send Request to Studio'}
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
