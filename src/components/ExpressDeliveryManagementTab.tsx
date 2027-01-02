import { useEffect, useMemo, useState } from 'react';
import { Check, Clock, PauseCircle, Save, Zap } from 'lucide-react';
import {
  DAY_OF_WEEK_LABELS,
  DEFAULT_EXPRESS_DELIVERY_CONFIG,
  evaluateExpressDeliveryAvailability,
  ExpressDeliveryConfig,
  formatPrice,
} from '../types';

interface ExpressDeliveryManagementTabProps {
  token: string;
  config: ExpressDeliveryConfig;
  onSaved: (nextConfig: ExpressDeliveryConfig) => void;
}

export function ExpressDeliveryManagementTab({
  token,
  config,
  onSaved,
}: ExpressDeliveryManagementTabProps) {
  const [draft, setDraft] = useState<ExpressDeliveryConfig>(
    config || DEFAULT_EXPRESS_DELIVERY_CONFIG
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    setDraft(config || DEFAULT_EXPRESS_DELIVERY_CONFIG);
  }, [config]);

  const liveStatus = useMemo(
    () => evaluateExpressDeliveryAvailability(draft),
    [draft]
  );

  const handleApplyDefaultTimesToAll = () => {
    const nextSchedule = { ...draft.schedule };
    for (const { key } of DAY_OF_WEEK_LABELS) {
      nextSchedule[key] = {
        ...nextSchedule[key],
        startTime: draft.defaultStartTime,
        endTime: draft.defaultEndTime,
      };
    }
    setDraft({ ...draft, schedule: nextSchedule });
    setFeedback({
      type: 'ok',
      text: `Applied ${draft.defaultStartTime}–${draft.defaultEndTime} to every day. Remember to click Save Express Settings.`,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/express-delivery-config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = (await res.json()) as {
        expressDeliveryConfig?: ExpressDeliveryConfig;
        error?: string;
      };
      if (!res.ok || !data.expressDeliveryConfig) {
        setFeedback({
          type: 'err',
          text: data.error || 'Could not save Express Delivery settings.',
        });
        return;
      }
      setDraft(data.expressDeliveryConfig);
      onSaved(data.expressDeliveryConfig);
      setFeedback({
        type: 'ok',
        text: 'Express Delivery settings saved and live across checkout.',
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Network error while saving Express Delivery settings.',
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
            Pakistan Standard Time (PKT)
          </p>
          <h2 className="font-editorial text-2xl font-medium text-[#141413]">
            Express Delivery Management
          </h2>
          <p className="mt-1 text-xs text-[#57554F] max-w-2xl">
            Control when Express Delivery (target 1–2 hours preparation &amp; dispatch
            after order acceptance) is selectable at checkout. When turned OFF, paused,
            or outside your configured hours, customers still see Express Delivery
            disabled as &ldquo;Express Delivery Currently Unavailable&rdquo;.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving…' : 'Save Express Settings'}</span>
        </button>
      </div>

      {/* Live Preview Banner */}
      <div
        className={`p-4 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
          liveStatus.available
            ? 'bg-[#ECF5F1] border-[#1C3D34]/25 text-[#141413]'
            : 'bg-[#FAF6EE] border-[#8C5E2A]/25 text-[#141413]'
        }`}
      >
        <div className="flex items-start gap-3">
          {liveStatus.available ? (
            <Zap className="w-5 h-5 text-[#1C3D34] shrink-0 mt-0.5" />
          ) : (
            <PauseCircle className="w-5 h-5 text-[#8C5E2A] shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-sm font-semibold">
              Live Checkout Status:{' '}
              <span className={liveStatus.available ? 'text-[#1C3D34]' : 'text-[#9A3412]'}>
                {liveStatus.available ? 'AVAILABLE NOW' : 'CURRENTLY UNAVAILABLE'}
              </span>
            </p>
            <p className="text-xs text-[#57554F] mt-0.5">
              {liveStatus.available
                ? `Express Delivery (${formatPrice(draft.feePkr)}) · ${draft.dispatchWindowLabel}`
                : liveStatus.reason || 'Express Delivery Currently Unavailable'}
            </p>
          </div>
        </div>
        <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-white border border-[#141413]/10 text-[#45433E]">
          PKT: {liveStatus.currentTimePkt} ({liveStatus.scheduleSummary})
        </span>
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

      {/* Master Switches */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#141413]/10 rounded-lg p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">
                Express Delivery Master Switch
              </h3>
              <p className="text-xs text-[#57554F] mt-0.5">
                Turning this OFF always overrides the daily schedule immediately.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                className="w-4 h-4 accent-[#1C3D34]"
              />
              <span>{draft.enabled ? 'ON' : 'OFF'}</span>
            </label>
          </div>

          <div className="pt-3 border-t border-[#141413]/10 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">
                Temporary Pause
              </h3>
              <p className="text-xs text-[#57554F] mt-0.5">
                Pause Express Delivery during high studio workload without editing hours.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={draft.temporarilyDisabled}
                onChange={(e) =>
                  setDraft({ ...draft, temporarilyDisabled: e.target.checked })
                }
                className="w-4 h-4 accent-[#9A3412]"
              />
              <span>{draft.temporarilyDisabled ? 'Paused' : 'Open'}</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57554F] mb-1">
              Optional Customer Message (when paused)
            </label>
            <input
              type="text"
              value={draft.temporaryMessage || ''}
              onChange={(e) =>
                setDraft({ ...draft, temporaryMessage: e.target.value })
              }
              placeholder="e.g., Express Delivery Currently Unavailable — back at 4:00 PM PKT."
              className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
            />
          </div>
        </div>

        {/* Fee & Text */}
        <div className="bg-white border border-[#141413]/10 rounded-lg p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#57554F] mb-1">
              Express Delivery Fee (PKR)
            </label>
            <input
              type="number"
              min={0}
              max={10000}
              step={1}
              value={draft.feePkr}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  feePkr: Math.max(0, Math.round(Number(e.target.value) || 0)),
                })
              }
              className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md tabular-nums focus:outline-none focus:border-[#1C3D34]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57554F] mb-1">
              Preparation &amp; Dispatch Text (shown to customers)
            </label>
            <input
              type="text"
              value={draft.dispatchWindowLabel}
              onChange={(e) =>
                setDraft({ ...draft, dispatchWindowLabel: e.target.value })
              }
              placeholder="Target preparation & dispatch within 1–2 hours after order acceptance"
              className="w-full px-3 py-2 text-xs border border-[#141413]/15 rounded-md focus:outline-none focus:border-[#1C3D34]"
            />
          </div>

          <div className="pt-2 border-t border-[#141413]/10 space-y-2">
            <p className="text-xs font-semibold text-[#141413]">
              Default Start &amp; End Times (PKT)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="time"
                value={draft.defaultStartTime}
                onChange={(e) =>
                  setDraft({ ...draft, defaultStartTime: e.target.value })
                }
                className="px-2.5 py-1.5 text-xs border border-[#141413]/15 rounded-md"
              />
              <span className="text-xs text-[#78756E]">to</span>
              <input
                type="time"
                value={draft.defaultEndTime}
                onChange={(e) =>
                  setDraft({ ...draft, defaultEndTime: e.target.value })
                }
                className="px-2.5 py-1.5 text-xs border border-[#141413]/15 rounded-md"
              />
              <button
                type="button"
                onClick={handleApplyDefaultTimesToAll}
                className="px-3 py-1.5 text-[11px] font-medium border border-[#1C3D34] text-[#1C3D34] rounded-md hover:bg-[#1C3D34]/5 cursor-pointer"
              >
                Apply to All Days
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Individual Mon–Sun Schedule */}
      <div className="bg-white border border-[#141413]/10 rounded-lg p-5">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-[#1C3D34]" />
          <h3 className="text-sm font-semibold text-[#141413]">
            Weekly Availability Schedule (Pakistan Standard Time)
          </h3>
        </div>

        <div className="divide-y divide-[#141413]/8">
          {DAY_OF_WEEK_LABELS.map(({ key, label }) => {
            const sched = draft.schedule[key];
            return (
              <div
                key={key}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-[160px]">
                  <input
                    type="checkbox"
                    id={`express-day-${key}`}
                    checked={sched.enabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        schedule: {
                          ...draft.schedule,
                          [key]: { ...sched, enabled: e.target.checked },
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#1C3D34]"
                  />
                  <label
                    htmlFor={`express-day-${key}`}
                    className={`text-sm font-medium cursor-pointer ${
                      sched.enabled ? 'text-[#141413]' : 'text-[#78756E] line-through'
                    }`}
                  >
                    {label}
                  </label>
                </div>

                {sched.enabled ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={sched.startTime}
                      aria-label={`${label} start time`}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: {
                            ...draft.schedule,
                            [key]: { ...sched, startTime: e.target.value },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 text-xs border border-[#141413]/15 rounded-md tabular-nums"
                    />
                    <span className="text-xs text-[#78756E]">to</span>
                    <input
                      type="time"
                      value={sched.endTime}
                      aria-label={`${label} end time`}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          schedule: {
                            ...draft.schedule,
                            [key]: { ...sched, endTime: e.target.value },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 text-xs border border-[#141413]/15 rounded-md tabular-nums"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-[#9A3412] font-medium">
                    Unavailable all day
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
