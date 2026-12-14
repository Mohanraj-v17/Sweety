import { SLOT_MAP } from '../utils/constants';

export default function SlotBadge({ slot }) {
  const meta = SLOT_MAP[slot] || {
    label: slot,
    badgeBg: 'bg-[#F3F4F8]',
    badgeText: 'text-ink-muted',
    badgeBorder: 'border-[#E5E5F0]',
    color: '#8175E5',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
    >
      <span
        className="h-2 w-2 rounded-full shrink-0"
        style={{ backgroundColor: meta.color }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}
