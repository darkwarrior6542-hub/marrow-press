import { useEffect, useMemo, useState } from 'react';
import { Check, Gift, Save, Sparkles } from 'lucide-react';
import {
  computeEffectiveGiftPrice,
  DEFAULT_GIFT_EXPERIENCE_CONFIG,
  formatPrice,
  GiftExperienceConfig,
} from '../types';

interface GiftExperienceManagementTabProps {
  token: string;
  config: GiftExperienceConfig;
  onSaved: (nextConfig: GiftExperienceConfig) => void;
}

export function GiftExperienceManagementTab({
  token,
  config,
  onSaved,
}: GiftExperienceManagementTabProps) {
  const [draft, setDraft] = useState<GiftExperienceConfig>(
    config || DEFAULT_GIFT_EXPERIENCE_CONFIG
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    setDraft(config || DEFAULT_GIFT_EXPERIENCE_CONFIG);
  }, [config]);

  const previewPricing = useMemo(
    () => computeEffectiveGiftPrice(draft),
    [draft]
  );

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/gift-experience-config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = (await res.json()) as {
        giftExperienceConfig?: GiftExperienceConfig;
        error?: string;
      };
      if (!res.ok || !data.giftExperienceConfig) {
        setFeedback({
          type: 'err',
          text: data.error || 'Could not save Gift Experience settings.',
        });
        return;
      }
      setDraft(data.giftExperienceConfig);
      onSaved(data.giftExperienceConfig);
      setFeedback({
        type: 'ok',
        text: 'Gift Experience settings saved and live across checkout.',
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Network error while saving Gift Experience settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8C5E2A]">
            Wrapping · Ribbon · Message Card
          </p>
          <h2 className="font-editorial text-2xl font-medium text-[#141413]">
            Gift Experience Management
          </h2>
          <p className="mt-1 text-xs text-[#57554F] max-w-2xl">
            Manage gift wrapping, optional message card, introductory free promotions,
            and pricing. Customers are never charged twice for Gift Experience in the
            same order.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving…' : 'Save Gift Settings'}</span>
        </button>
      </div>

      {/* Live Customer Price Preview */}
      <div className="p-4 rounded-lg border bg-[#FAF6EE] border-[#8C5E2A]/25 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Gift className="w-5 h-5 text-[#1C3D34] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[#141413]">
              Live Customer Price:{' '}
              <span className="text-[#1C3D34]">
                {!draft.enabled
                  ? 'DISABLED'
                  : previewPricing.isFree
                    ? 'FREE'
                    : formatPrice(previewPricing.effectivePricePkr)}
              </span>
            </p>
            <p className="text-xs text-[#57554F] mt-0.5">
              {!draft.enabled
                ? 'The Send as a Gift option is currently hidden from customers.'
                : previewPricing.isPromoApplied
                  ? `${previewPricing.label} (Promo active — regular price ${formatPrice(draft.pricePkr)})`
                  : previewPricing.label}
            </p>
          </div>
        </div>
        {previewPricing.isPromoApplied && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded bg-[#1C3D34] text-white">
            <Sparkles className="w-3 h-3" />
            <span>Promo Active</span>
          </span>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-md text-xs flex items-center gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-[#ECF5F1] border-[#1C3D34]/25 text-[#1C3D34]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          {feedback.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Core Controls */}
        <div className="bg-white border border-[#141413]/10 rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">
                Enable Gift Experience
              </h3>
              <p className="text-xs text-[#57554F] mt-0.5">
                Show the &ldquo;Send a Gift&rdquo; flow and checkout toggle.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                className="w-4 h-4 accent-[#1C3D34]"
              />
              <span>{draft.enabled ? 'ON' : 'OFF'}</span>
            </label>
          </div>

          <div className="pt-3 border-t border-[#141413]/10">
            <label className="block text-xs font-medium text-[#57554F] mb-1">
              Regular Gift Experience Price (PKR)
            </label>
            <input
              type="number"
              min={0}
              max={10000}
              step={1}
              value={draft.pricePkr}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  pricePkr: Math.max(0, Math.round(Number(e.target.value) || 0)),
                })
              }
              className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md tabular-nums focus:outline-none focus:border-[#1C3D34]"
            />
            <p className="mt-1 text-[11px] text-[#78756E]">
              Initial planned post-promotion price: PKR 99.
            </p>
          </div>

          <div className="pt-3 border-t border-[#141413]/10 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">
                Make Service FREE
              </h3>
              <p className="text-xs text-[#57554F] mt-0.5">
                Quickly override regular price and charge PKR 0.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isFree}
                onChange={(e) => setDraft({ ...draft, isFree: e.target.checked })}
                className="w-4 h-4 accent-[#1C3D34]"
              />
              <span>{draft.isFree ? 'FREE' : 'Paid'}</span>
            </label>
          </div>

          <div className="pt-3 border-t border-[#141413]/10 space-y-2.5">
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="font-medium text-[#141413]">
                Include Gift Wrapping &amp; Ribbon Option
              </span>
              <input
                type="checkbox"
                checked={draft.wrappingEnabled}
                onChange={(e) =>
                  setDraft({ ...draft, wrappingEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#1C3D34]"
              />
            </label>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="font-medium text-[#141413]">
                Include Optional Personal Message Card
              </span>
              <input
                type="checkbox"
                checked={draft.personalMessageEnabled}
                onChange={(e) =>
                  setDraft({ ...draft, personalMessageEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#1C3D34]"
              />
            </label>
          </div>
        </div>

        {/* Promotional Controls */}
        <div className="bg-white border border-[#141413]/10 rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">
                Introductory Promotion
              </h3>
              <p className="text-xs text-[#57554F] mt-0.5">
                Offer discounted or free gift packaging for a limited period.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={draft.promoActive}
                onChange={(e) =>
                  setDraft({ ...draft, promoActive: e.target.checked })
                }
                className="w-4 h-4 accent-[#1C3D34]"
              />
              <span>{draft.promoActive ? 'Active' : 'Off'}</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57554F] mb-1">
              Promotion Label
            </label>
            <input
              type="text"
              value={draft.promoLabel}
              onChange={(e) => setDraft({ ...draft, promoLabel: e.target.value })}
              placeholder="Introductory Offer — FREE Gift Experience"
              className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#57554F] mb-1">
                Promo Price (PKR)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                step={1}
                value={draft.promoPricePkr}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    promoPricePkr: Math.max(
                      0,
                      Math.round(Number(e.target.value) || 0)
                    ),
                  })
                }
                className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md tabular-nums focus:outline-none focus:border-[#1C3D34]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57554F] mb-1">
                Promo End Date (optional)
              </label>
              <input
                type="date"
                value={draft.promoEndDate || ''}
                onChange={(e) =>
                  setDraft({ ...draft, promoEndDate: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
              />
            </div>
          </div>

          <p className="text-[11px] text-[#78756E] leading-relaxed">
            When the promotion is active and has not passed its end date (in Pakistan
            time), customers automatically receive the promo price. Set Promo Price to
            0 for a FREE introductory offer.
          </p>
        </div>
      </div>
    </div>
  );
}
