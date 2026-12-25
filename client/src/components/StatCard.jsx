export default function StatCard({
  title,
  value,
  unit = '',
  subtitle,
  icon: Icon,
  tone = 'lavender',
}) {
  const toneStyles = {
    lavender: {
      iconBg: 'bg-teal-50 text-teal-600',
    },
    mint: {
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    coral: {
      iconBg: 'bg-rose-50 text-rose-600',
    },
    indigo: {
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    neutral: {
      iconBg: 'bg-slate-100 text-slate-600',
    },
  };

  const style = toneStyles[tone] || toneStyles.lavender;

  return (
    <div className="h-full flex flex-col justify-between bg-white rounded-[16px] border border-slate-200/80 p-4 shadow-card transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 truncate">
            {title}
          </p>
        </div>
        {Icon && (
          <div
            className={`h-9 w-9 rounded-[10px] flex items-center justify-center shrink-0 ${style.iconBg}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline gap-1.5">
        <span className="text-2xl leading-tight font-bold tracking-tight text-slate-900 tabular-nums">
          {value !== null && value !== undefined ? value : '—'}
        </span>
        {unit && value !== null && value !== undefined && (
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
            {unit}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1.5 text-[11px] font-medium text-slate-500 truncate">
          {subtitle}
        </p>
      )}
    </div>
  );
}
