const prisma = require('../utils/prisma');
const {
  parseDateOnly,
  formatDateOnly,
  getMonthToDateRange,
  getPreviousMonthRange,
  roundToOneDecimal,
} = require('../utils/dateUtils');
const {
  formatReading,
  sortReadingsAscending,
} = require('../utils/readingFormatter');
const {
  buildReportCacheKey,
  getCachedValue,
  setCachedValue,
} = require('../utils/cache');
const { getUserClinicalInsights } = require('./insightService');

function computeStats(readings) {
  if (!readings || readings.length === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      total: 0,
    };
  }

  let highest = readings[0].value;
  let lowest = readings[0].value;
  let sum = 0;

  for (const r of readings) {
    if (r.value > highest) highest = r.value;
    if (r.value < lowest) lowest = r.value;
    sum += r.value;
  }

  return {
    highest,
    lowest,
    average: roundToOneDecimal(sum / readings.length),
    total: readings.length,
  };
}

function buildDailyBreakdown(readings) {
  const byDate = new Map();

  for (const r of readings) {
    const dateKey = formatDateOnly(r.date);
    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, []);
    }
    byDate.get(dateKey).push(r);
  }

  const breakdown = [];
  for (const [dateKey, dayReadings] of byDate.entries()) {
    const stats = computeStats(dayReadings);
    const fasting = dayReadings.find((r) => r.slot === 'MORNING_FASTING')?.value ?? null;
    const postMeals = dayReadings.filter((r) => r.slot !== 'MORNING_FASTING');
    const postMealAvg = postMeals.length
      ? roundToOneDecimal(
          postMeals.reduce((acc, item) => acc + item.value, 0) / postMeals.length
        )
      : null;

    breakdown.push({
      date: dateKey,
      average: stats.average,
      fasting,
      postMealAvg,
      highest: stats.highest,
      lowest: stats.lowest,
      total: stats.total,
    });
  }

  return breakdown.sort((a, b) => (a.date < b.date ? -1 : 1));
}

async function withReportCache(userId, type, dateStr, computeFn) {
  const cacheKey = buildReportCacheKey(userId, type, dateStr);
  const cached = await getCachedValue(cacheKey);
  if (cached.hit) {
    return {
      report: cached.value,
      cache: { hit: true, backend: cached.backend },
    };
  }

  const report = await computeFn();
  await setCachedValue(cacheKey, report);

  return {
    report,
    cache: { hit: false, backend: cached.backend },
  };
}

async function getDailyReport(userId, dateStr) {
  return withReportCache(userId, 'daily', dateStr, async () => {
    const dateObj = parseDateOnly(dateStr);
    const rawReadings = await prisma.reading.findMany({
      where: {
        userId,
        date: dateObj,
      },
    });

    const sorted = sortReadingsAscending(rawReadings);
    const stats = computeStats(sorted);

    return {
      date: dateStr,
      ...stats,
      readings: sorted.map(formatReading),
    };
  });
}

async function getMonthToDateReport(userId, dateStr) {
  return withReportCache(userId, 'mtd', dateStr, async () => {
    const { startDateStr, endDateStr, startDate, endDate } =
      getMonthToDateRange(dateStr);

    const rawReadings = await prisma.reading.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const sorted = sortReadingsAscending(rawReadings);
    const stats = computeStats(sorted);

    return {
      startDate: startDateStr,
      endDate: endDateStr,
      ...stats,
      dailyBreakdown: buildDailyBreakdown(sorted),
      readings: sorted.map(formatReading),
    };
  });
}

async function getPreviousMonthlyReport(userId, dateStr) {
  return withReportCache(userId, 'monthly', dateStr, async () => {
    const { month, monthLabel, startDateStr, endDateStr, startDate, endDate } =
      getPreviousMonthRange(dateStr);

    const rawReadings = await prisma.reading.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const sorted = sortReadingsAscending(rawReadings);
    const stats = computeStats(sorted);

    return {
      month,
      monthLabel,
      startDate: startDateStr,
      endDate: endDateStr,
      ...stats,
      dailyBreakdown: buildDailyBreakdown(sorted),
      readings: sorted.map(formatReading),
    };
  });
}

async function getInsightsReport(userId, dateStr) {
  return withReportCache(userId, 'insights', dateStr, async () => {
    return getUserClinicalInsights(userId, dateStr);
  });
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthlyReport,
  getInsightsReport,
  computeStats,
};
