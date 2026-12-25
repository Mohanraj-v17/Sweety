import { Sparkles, ShieldCheck, AlertCircle, Activity } from 'lucide-react';
import { SLOT_MAP } from '../utils/constants';

export default function ClinicalInsightsCard({
  insights,
  title = '30-Day Glycemic Intelligence',
}) {
  if (!insights || insights.status === 'no-data') {
    return (
      <div className="bg-white rounded-[18px] border border-slate-200/80 p-5 sm:p-6 shadow-card h-full flex flex-col justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-[11px] bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500">Automated pattern analysis</p>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4">
          <div className="h-12 w-12 rounded-[14px] bg-teal-50 text-teal-600 flex items-center justify-center mb-3">
            <Activity className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            Insights unlock with your first readings
          </p>
          <p className="mt-1.5 text-xs text-slate-500 max-w-xs leading-relaxed">
            {insights?.summary ||
              'Log readings across a few days to see Estimated A1C, Time-in-Range, and meal pattern feedback.'}
          </p>
        </div>
      </div>
    );
  }

  const tir = insights.timeInRangePct ?? 0;
  const tirColor =
    tir >= 75 ? 'bg-emerald-500' : tir >= 50 ? 'bg-amber-500' : 'bg-rose-500';

  const toneBadge = {
    mint: 'bg-emerald-50 border-emerald-200/80 text-emerald-800',
    amber: 'bg-amber-50 border-amber-200/80 text-amber-800',
    coral: 'bg-rose-50 border-rose-200/80 text-rose-800',
    indigo: 'bg-indigo-50 border-indigo-200/80 text-indigo-800',
  };

  return (
    <div className="bg-white rounded-[18px] border border-slate-200/80 p-5 sm:p-6 shadow-card h-full flex flex-col justify-between space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-[11px] bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500">
              Based on {insights.totalReadings30d} reading
              {insights.totalReadings30d === 1 ? '' : 's'} (last 30 days)
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
            insights.status === 'stable'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : insights.status === 'moderate'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {insights.status === 'stable' ? (
            <ShieldCheck className="h-3.5 w-3.5" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5" />
          )}
          {insights.status === 'stable'
            ? 'Well Managed'
            : insights.status === 'moderate'
            ? 'Watch Trends'
            : 'Needs Attention'}
        </span>
      </div>

      {/* Key Metrics Row */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="rounded-[14px] bg-slate-50 border border-slate-100 p-3">
          <p className="text-[11px] font-semibold text-slate-500">Est. A1C</p>
          <p className="mt-1 text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            {insights.estimatedA1c !== null ? `${insights.estimatedA1c}%` : '—'}
          </p>
        </div>
        <div className="rounded-[14px] bg-slate-50 border border-slate-100 p-3">
          <p className="text-[11px] font-semibold text-slate-500">Fasting Avg</p>
          <p className="mt-1 text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            {insights.fastingAverage !== null ? insights.fastingAverage : '—'}
            <span className="text-[10px] font-medium text-slate-400 ml-0.5">
              {insights.fastingAverage !== null ? 'mg/dL' : ''}
            </span>
          </p>
        </div>
        <div className="rounded-[14px] bg-slate-50 border border-slate-100 p-3">
          <p className="text-[11px] font-semibold text-slate-500">Post-Meal</p>
          <p className="mt-1 text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            {insights.postMealAverage !== null ? insights.postMealAverage : '—'}
            <span className="text-[10px] font-medium text-slate-400 ml-0.5">
              {insights.postMealAverage !== null ? 'mg/dL' : ''}
            </span>
          </p>
        </div>
      </div>

      {/* Time in Range Bar */}
      <div>
        <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
          <span className="text-slate-600 flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-teal-600" />
            Time in Target Range
          </span>
          <span className="text-slate-900 tabular-nums">{tir}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${tirColor}`}
            style={{ width: `${Math.min(100, Math.max(0, tir))}%` }}
          />
        </div>
      </div>

      {/* Meal Window Averages */}
      {insights.slotAverages?.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2">
          {insights.slotAverages.map((item) => {
            const meta = SLOT_MAP[item.slot] || {};
            return (
              <div
                key={item.slot}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-slate-50 border border-slate-100 text-xs"
              >
                <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium truncate">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.color || '#0D9488' }}
                  />
                  {meta.shortLabel || item.label}
                </span>
                <span className="font-bold text-slate-900 tabular-nums shrink-0">
                  {item.average}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Highlights */}
      {insights.highlights?.length > 0 && (
        <div className="space-y-2">
          {insights.highlights.slice(0, 3).map((item, idx) => (
            <div
              key={idx}
              className={`rounded-[12px] border px-3.5 py-2.5 ${
                toneBadge[item.tone] || toneBadge.indigo
              }`}
            >
              <p className="text-xs font-bold">{item.title}</p>
              <p className="text-[11px] opacity-90 mt-0.5 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
