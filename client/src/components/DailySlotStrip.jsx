import { CheckCircle2, PlusCircle } from 'lucide-react';
import { TIME_SLOTS, getGlucoseStatus } from '../utils/constants';

export default function DailySlotStrip({
  readings = [],
  onSelectEmptySlot,
  onSelectFilledSlot,
}) {
  const readingBySlot = Object.fromEntries(readings.map((r) => [r.slot, r]));

  return (
    <section
      aria-label="Daily meal slot checklist"
      className="bg-white rounded-[18px] border border-[#ECECF4] shadow-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div>
          <h2 className="text-sm font-bold text-ink">Today&apos;s 4-Slot Check-in</h2>
          <p className="text-xs text-ink-muted">
            Tap any slot below to quickly log or update your reading
          </p>
        </div>
        <span className="text-xs font-semibold text-lavender-600 bg-lavender-50 px-2.5 py-1 rounded-full">
          {readings.length} / 4 Complete
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {TIME_SLOTS.map((slot) => {
          const item = readingBySlot[slot.value];
          const status = item ? getGlucoseStatus(item.value, slot.value) : null;

          if (item) {
            return (
              <button
                key={slot.value}
                type="button"
                onClick={() => onSelectFilledSlot?.(item)}
                className="text-left rounded-[14px] border border-[#EAEAF3] bg-[#FAFBFD] hover:bg-lavender-50/40 hover:border-lavender-200 p-3.5 transition-all flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: slot.color }}
                    />
                    <span className="text-xs font-semibold text-ink-muted truncate">
                      {slot.label}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                    <span className="text-lg font-bold text-ink tabular-nums">
                      {item.value}
                    </span>
                    <span className="text-[11px] font-medium text-ink-subtle">
                      mg/dL
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${status.pillClass}`}
                    >
                      {status.label}
                    </span>
                  </div>
                </div>
                <CheckCircle2
                  className="h-5 w-5 text-mint-600 shrink-0 group-hover:scale-105 transition-transform"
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
              className="text-left rounded-[14px] border border-dashed border-[#DCDCEB] bg-white hover:bg-lavender-50/50 hover:border-lavender-400 p-3.5 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full opacity-60 shrink-0"
                    style={{ backgroundColor: slot.color }}
                  />
                  <span className="text-xs font-semibold text-ink truncate">
                    {slot.label}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-medium text-lavender-600">
                  + Tap to log reading
                </p>
              </div>
              <PlusCircle
                className="h-5 w-5 text-lavender-400 group-hover:text-lavender-600 shrink-0 transition-colors"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
