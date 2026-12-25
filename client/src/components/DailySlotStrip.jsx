import { CheckCircle2, PlusCircle } from 'lucide-react';
import { TIME_SLOTS, getGlucoseStatus } from '../utils/constants';

export default function DailySlotStrip({
  readings = [],
  onSelectEmptySlot,
  onSelectFilledSlot,
  layout = 'grid',
  targets = null,
}) {
  const readingBySlot = Object.fromEntries(readings.map((r) => [r.slot, r]));
  const isVertical = layout === 'vertical';

  return (
    <section
      aria-label="Daily meal slot checklist"
      className="bg-white rounded-[18px] border border-slate-200/80 shadow-card p-4 sm:p-5 h-full flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Today&apos;s 4-Slot Check-in
          </h2>
          <p className="text-xs text-slate-500">
            Tap any slot to log or edit
          </p>
        </div>
        <span className="text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
          {readings.length} / 4 Complete
        </span>
      </div>

      <div
        className={
          isVertical
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 flex-1'
            : 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3'
        }
      >
        {TIME_SLOTS.map((slot) => {
          const item = readingBySlot[slot.value];
          const status = item
            ? getGlucoseStatus(item.value, slot.value, targets || {})
            : null;

          if (item) {
            return (
              <button
                key={slot.value}
                type="button"
                onClick={() => onSelectFilledSlot?.(item)}
                className="text-left rounded-[12px] border border-slate-200/80 bg-slate-50/70 hover:bg-teal-50/40 hover:border-teal-200 px-3.5 py-2.5 transition-all flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0 flex items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slot.color }}
                  />
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-600 truncate">
                      {slot.label}
                    </span>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                      <span className="text-base font-bold text-slate-900 tabular-nums">
                        {item.value}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        mg/dL
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${status.pillClass}`}
                      >
                        {status.label}
                      </span>
                    </div>
                  </div>
                </div>
                <CheckCircle2
                  className="h-4 w-4 text-emerald-600 shrink-0 group-hover:scale-105 transition-transform"
                  aria-hidden="true"
                />
              </button>
            );
          }

          return (
            <button
              key={slot.value}
              type="button"
              onClick={() => onSelectEmptySlot?.(slot.value)}
              className="text-left rounded-[12px] border border-dashed border-slate-300 bg-white hover:bg-teal-50/40 hover:border-teal-500 px-3.5 py-2.5 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="min-w-0 flex items-center gap-3">
                <span
                  className="h-2.5 w-2.5 rounded-full opacity-60 shrink-0"
                  style={{ backgroundColor: slot.color }}
                />
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-800 truncate">
                    {slot.label}
                  </span>
                  <span className="block text-[11px] font-semibold text-teal-600">
                    + Tap to log reading
                  </span>
                </div>
              </div>
              <PlusCircle
                className="h-4 w-4 text-teal-400 group-hover:text-teal-600 shrink-0 transition-colors"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
