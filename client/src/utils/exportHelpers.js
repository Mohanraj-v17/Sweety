import { jsPDF } from 'jspdf';
import { SLOT_MAP, getGlucoseStatus } from '../utils/constants';
import { formatReadableDate, getTodayString } from '../utils/dateHelpers';

export function calculateTimeInRange(readings = []) {
  if (!readings || readings.length === 0) return null;
  const inRangeCount = readings.filter(
    (r) => getGlucoseStatus(r.value, r.slot).tone === 'mint'
  ).length;
  return Math.round((inRangeCount / readings.length) * 100);
}

export function exportReadingsToCsv(readings = [], filename = 'sweety-glucose-readings.csv') {
  if (!readings || readings.length === 0) return false;

  const headers = ['Date', 'Readable Date', 'Time Slot', 'Glucose (mg/dL)', 'Status', 'Note'];
  const rows = readings.map((r) => {
    const slotLabel = SLOT_MAP[r.slot]?.label || r.slotLabel || r.slot;
    const status = getGlucoseStatus(r.value, r.slot).label;
    return [
      r.date,
      formatReadableDate(r.date),
      slotLabel,
      r.value,
      status,
      r.note || '',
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

export function exportClinicalReportPdf({
  reportTitle = 'Clinical Glucose Report',
  periodLabel = '',
  patientName = 'Patient',
  patientEmail = '',
  summary = {},
  insights = null,
  targets = null,
  readings = [],
  filename = 'sweety-clinical-report.pdf',
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  // Clinical Header Banner
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 0, pageWidth, 82, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Sweety - Blood Glucose Clinical Report', margin, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${reportTitle}${periodLabel ? ` | ${periodLabel}` : ''}`, margin, 56);
  doc.text(`Generated: ${formatReadableDate(getTodayString())}`, pageWidth - margin, 56, {
    align: 'right',
  });

  let y = 108;

  // Patient & Target Metadata Card
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 56, 8, 8, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Patient: ${patientName}`, margin + 14, y + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  if (patientEmail) {
    doc.text(patientEmail, margin + 14, y + 39);
  }

  const fMin = targets?.fastingMin ?? targets?.fastingTargetMin ?? 70;
  const fMax = targets?.fastingMax ?? targets?.fastingTargetMax ?? 100;
  const pMax = targets?.postMealMax ?? targets?.postMealTargetMax ?? 140;
  doc.text(
    `Targets: Fasting ${fMin}-${fMax} mg/dL | Post-Meal <= ${pMax} mg/dL`,
    pageWidth - margin - 14,
    y + 22,
    { align: 'right' }
  );

  const tirPct = calculateTimeInRange(readings);
  if (insights?.estimatedA1c !== null && insights?.estimatedA1c !== undefined) {
    doc.text(
      `30d Est. A1C: ${insights.estimatedA1c}% | 30d Time-in-Range: ${insights.timeInRangePct}%`,
      pageWidth - margin - 14,
      y + 39,
      { align: 'right' }
    );
  } else if (tirPct !== null) {
    doc.text(`Period Time-in-Range: ${tirPct}%`, pageWidth - margin - 14, y + 39, {
      align: 'right',
    });
  }

  y += 74;

  // 4 Summary Metric Boxes
  const avgVal =
    summary?.average !== null && summary?.average !== undefined
      ? `${Number(summary.average).toFixed(1)} mg/dL`
      : '--';
  const highVal =
    summary?.highest !== null && summary?.highest !== undefined
      ? `${summary.highest} mg/dL`
      : '--';
  const lowVal =
    summary?.lowest !== null && summary?.lowest !== undefined
      ? `${summary.lowest} mg/dL`
      : '--';

  const boxes = [
    { label: 'TOTAL READINGS', value: String(summary?.total ?? readings.length ?? 0) },
    { label: 'AVERAGE', value: avgVal },
    { label: 'HIGHEST', value: highVal },
    { label: 'LOWEST', value: lowVal },
  ];

  const boxGap = 10;
  const boxW = (contentWidth - boxGap * 3) / 4;
  boxes.forEach((box, idx) => {
    const bx = margin + idx * (boxW + boxGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(bx, y, boxW, 52, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(box.label, bx + 10, y + 18);
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(box.value, bx + 10, y + 38);
  });

  y += 74;

  // Readings Table Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Recorded Measurements (${readings.length})`, margin, y);
  y += 12;

  const drawTableHeader = (topY) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, topY, contentWidth, 24, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('DATE', margin + 8, topY + 15);
    doc.text('TIME SLOT', margin + 96, topY + 15);
    doc.text('VALUE', margin + 225, topY + 15);
    doc.text('STATUS', margin + 295, topY + 15);
    doc.text('NOTE', margin + 375, topY + 15);
    return topY + 24;
  };

  if (!readings || readings.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('No blood glucose readings recorded in this reporting window.', margin, y + 20);
  } else {
    y = drawTableHeader(y);
    const maxRows = readings.slice(0, 120);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);

    maxRows.forEach((r, index) => {
      if (y > pageHeight - 60) {
        doc.addPage();
        y = 44;
        y = drawTableHeader(y);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
      }

      if (index % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 22, 'F');
      }

      const slotLabel = SLOT_MAP[r.slot]?.label || r.slotLabel || r.slot;
      const status = getGlucoseStatus(r.value, r.slot).label;
      const noteText = r.note ? String(r.note).slice(0, 32) : '-';

      doc.setTextColor(15, 23, 42);
      doc.text(String(r.date || ''), margin + 8, y + 14);
      doc.text(slotLabel, margin + 96, y + 14);
      doc.setFont('helvetica', 'bold');
      doc.text(`${r.value} mg/dL`, margin + 225, y + 14);
      doc.setFont('helvetica', 'normal');
      doc.text(status, margin + 295, y + 14);
      doc.setTextColor(71, 85, 105);
      doc.text(noteText, margin + 375, y + 14);

      y += 22;
    });
  }

  // Clinical Footer Disclaimer
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Sweety Wellness Summary - Informational glucose tracking report; consult a physician for clinical decisions.',
    margin,
    pageHeight - 24
  );

  doc.save(filename);
  return true;
}

function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseReadingsCsv(csvText = '') {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h === 'date');
  const slotIdx = headers.findIndex((h) => h.includes('slot'));
  const valueIdx = headers.findIndex(
    (h) => h.includes('glucose') || h.includes('value') || h.includes('mg')
  );
  const noteIdx = headers.findIndex((h) => h.includes('note'));

  const dCol = dateIdx >= 0 ? dateIdx : 0;
  const sCol = slotIdx >= 0 ? slotIdx : 1;
  const vCol = valueIdx >= 0 ? valueIdx : 2;

  const parsed = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 3) continue;
    const rawVal = Number.parseInt(cols[vCol], 10);
    if (!cols[dCol] || !cols[sCol] || Number.isNaN(rawVal)) continue;
    parsed.push({
      date: cols[dCol],
      slot: cols[sCol],
      value: rawVal,
      note: noteIdx >= 0 && cols[noteIdx] ? cols[noteIdx] : null,
    });
  }
  return parsed;
}
