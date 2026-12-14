import { SLOT_MAP, getGlucoseStatus } from '../utils/constants';
import { formatReadableDate } from '../utils/dateHelpers';

export function calculateTimeInRange(readings = []) {
  if (!readings || readings.length === 0) return null;
  const inRangeCount = readings.filter(
    (r) => getGlucoseStatus(r.value, r.slot).tone === 'mint'
  ).length;
  return Math.round((inRangeCount / readings.length) * 100);
}

export function exportReadingsToCsv(readings = [], filename = 'sweety-glucose-readings.csv') {
  if (!readings || readings.length === 0) return false;

  const headers = ['Date', 'Readable Date', 'Time Slot', 'Glucose (mg/dL)', 'Status'];
  const rows = readings.map((r) => {
    const slotLabel = SLOT_MAP[r.slot]?.label || r.slotLabel || r.slot;
    const status = getGlucoseStatus(r.value, r.slot).label;
    return [
      r.date,
      formatReadableDate(r.date),
      slotLabel,
      r.value,
      status,
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
