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
      iconBg: 'bg-lavender-50 text-lavender-600',
      badge: 'text-lavender-700 bg-lavender-50',
    },
    mint: {
      iconBg: 'bg-mint-100 text-mint-700',
      badge: 'text-mint-700 bg-mint-100',
    },
    coral: {
      iconBg: 'bg-coral-50 text-coral-600',
      badge: 'text-coral-600 bg-coral-50',
    },
    neutral: {
      iconBg: 'bg-[#F3F4F8] text-ink-muted',
      badge: 'text-ink-muted bg-[#F3F4F8]',
    },
  };

  const style = toneStyles[tone] || toneStyles.lavender;

  return (
    <div className="h-full flex flex-col justify-between bg-white rounded-[18px] border border-[#ECECF4] p-5 shadow-card transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ink-muted truncate">
            {title}
          </p>
        </div>
        {Icon && (
          <div
            className={`h-10 w-10 rounded-[12px] flex items-center justify-center shrink-0 ${style.iconBg}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="text-[28px] leading-tight font-bold tracking-tight text-ink tabular-nums">
          {value !== null && value !== undefined ? value : '—'}
        </span>
        {unit && value !== null && value !== undefined && (
          <span className="text-xs font-semibold text-ink-subtle uppercase tracking-wide">
            {unit}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-2.5 text-xs font-medium text-ink-muted truncate">
          {subtitle}
        </p>
      )}
    </div>
  );
}
