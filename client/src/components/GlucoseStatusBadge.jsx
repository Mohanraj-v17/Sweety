import { getGlucoseStatus } from '../utils/constants';

export default function GlucoseStatusBadge({ value, slot }) {
  const status = getGlucoseStatus(value, slot);

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${status.pillClass}`}
    >
      {status.label}
    </span>
  );
}
