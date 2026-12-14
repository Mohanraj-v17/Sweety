const TIME_SLOTS = [
  'MORNING_FASTING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

const SLOT_LABELS = {
  MORNING_FASTING: 'Morning (Fasting)',
  AFTER_BREAKFAST: 'After Breakfast',
  AFTER_LUNCH: 'After Lunch',
  AFTER_DINNER: 'After Dinner',
};

const SLOT_ORDER = {
  MORNING_FASTING: 1,
  AFTER_BREAKFAST: 2,
  AFTER_LUNCH: 3,
  AFTER_DINNER: 4,
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseDateOnly(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDateOnly(date) {
  if (!date) return null;
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isFutureDate(dateStr) {
  return dateStr > getTodayDateString();
}

function getMonthToDateRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  const startStr = `${year}-${String(month).padStart(2, '0')}-01`;
  return {
    startDateStr: startStr,
    endDateStr: dateStr,
    startDate: parseDateOnly(startStr),
    endDate: parseDateOnly(dateStr),
  };
}

function getPreviousMonthRange(dateStr) {
  const [year, month] = dateStr.split('-').map(Number);
  let prevYear = year;
  let prevMonth = month - 1;
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear -= 1;
  }
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  const monthStr = String(prevMonth).padStart(2, '0');
  const startStr = `${prevYear}-${monthStr}-01`;
  const endStr = `${prevYear}-${monthStr}-${String(lastDay).padStart(2, '0')}`;

  return {
    month: `${prevYear}-${monthStr}`,
    monthLabel: `${MONTH_NAMES[prevMonth - 1]} ${prevYear}`,
    startDateStr: startStr,
    endDateStr: endStr,
    startDate: parseDateOnly(startStr),
    endDate: parseDateOnly(endStr),
  };
}

function roundToOneDecimal(num) {
  if (num === null || num === undefined || Number.isNaN(num)) return null;
  return Math.round(num * 10) / 10;
}

module.exports = {
  TIME_SLOTS,
  SLOT_LABELS,
  SLOT_ORDER,
  isValidDateString,
  parseDateOnly,
  formatDateOnly,
  getTodayDateString,
  isFutureDate,
  getMonthToDateRange,
  getPreviousMonthRange,
  roundToOneDecimal,
};
