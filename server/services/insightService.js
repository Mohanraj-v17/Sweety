const prisma = require('../utils/prisma');
const {
  parseDateOnly,
  getTodayDateString,
  roundToOneDecimal,
  SLOT_LABELS,
} = require('../utils/dateUtils');

const DEFAULT_TARGETS = {
  fastingMin: 70,
  fastingMax: 100,
  postMealMax: 140,
};

function isReadingInRange(reading, targets = DEFAULT_TARGETS) {
  const fastingMin = targets.fastingMin ?? 70;
  const fastingMax = targets.fastingMax ?? 100;
  const postMealMax = targets.postMealMax ?? 140;

  if (reading.value < fastingMin) return false;
  if (reading.slot === 'MORNING_FASTING') {
    return reading.value <= fastingMax;
  }
  return reading.value <= postMealMax;
}

function shiftDateString(dateStr, daysDelta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysDelta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function computeLoggingStreak(readings, referenceDateStr) {
  if (!readings || readings.length === 0) return 0;
  const loggedDates = new Set(
    readings.map((r) => {
      const d = r.date instanceof Date ? r.date : new Date(r.date);
      const yy = d.getUTCFullYear();
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(d.getUTCDate()).padStart(2, '0');
      return `${yy}-${mm}-${dd}`;
    })
  );

  let streak = 0;
  let cursor = referenceDateStr;
  if (!loggedDates.has(cursor)) {
    cursor = shiftDateString(cursor, -1);
  }
  while (loggedDates.has(cursor)) {
    streak += 1;
    cursor = shiftDateString(cursor, -1);
  }
  return streak;
}

function buildClinicalInsights(
  readings,
  referenceDateStr = getTodayDateString(),
  targets = DEFAULT_TARGETS
) {
  if (!readings || readings.length === 0) {
    return {
      totalReadings30d: 0,
      average30d: null,
      estimatedA1c: null,
      timeInRangePct: null,
      fastingAverage: null,
      postMealAverage: null,
      streakDays: 0,
      slotAverages: [],
      highestSlot: null,
      noteCorrelations: [],
      targets,
      status: 'no-data',
      summary: 'Log readings across a few days to unlock personalized glycemic insights.',
      highlights: [],
    };
  }

  let sum = 0;
  let inRange = 0;
  const fastingValues = [];
  const postMealValues = [];
  const slotTotals = new Map();

  for (const r of readings) {
    sum += r.value;
    if (isReadingInRange(r, targets)) inRange += 1;

    if (r.slot === 'MORNING_FASTING') {
      fastingValues.push(r.value);
    } else {
      postMealValues.push(r.value);
    }

    if (!slotTotals.has(r.slot)) {
      slotTotals.set(r.slot, { sum: 0, count: 0 });
    }
    const entry = slotTotals.get(r.slot);
    entry.sum += r.value;
    entry.count += 1;
  }

  const average30d = roundToOneDecimal(sum / readings.length);
  const estimatedA1c = roundToOneDecimal((average30d + 46.7) / 28.7);
  const timeInRangePct = Math.round((inRange / readings.length) * 100);

  const fastingAverage = fastingValues.length
    ? roundToOneDecimal(
        fastingValues.reduce((a, b) => a + b, 0) / fastingValues.length
      )
    : null;

  const postMealAverage = postMealValues.length
    ? roundToOneDecimal(
        postMealValues.reduce((a, b) => a + b, 0) / postMealValues.length
      )
    : null;

  let highestSlot = null;
  let highestSlotAvg = -1;
  for (const [slot, info] of slotTotals.entries()) {
    const avg = info.sum / info.count;
    if (avg > highestSlotAvg) {
      highestSlotAvg = avg;
      highestSlot = {
        slot,
        label: SLOT_LABELS[slot] || slot,
        average: roundToOneDecimal(avg),
      };
    }
  }

  const highlights = [];

  if (timeInRangePct >= 75) {
    highlights.push({
      tone: 'mint',
      title: 'Strong Time-in-Range Consistency',
      detail: `${timeInRangePct}% of your last 30 days of readings stayed within healthy target bounds.`,
    });
  } else {
    highlights.push({
      tone: 'amber',
      title: 'Opportunity to Improve Time-in-Range',
      detail: `${timeInRangePct}% of recent readings were in target range (goal: 70%+). Focus on post-meal balance.`,
    });
  }

  if (fastingAverage !== null) {
    if (fastingAverage <= targets.fastingMax) {
      highlights.push({
        tone: 'mint',
        title: 'Fasting Baseline On Track',
        detail: `Morning fasting readings average ${fastingAverage} mg/dL (target ${targets.fastingMin}–${targets.fastingMax} mg/dL).`,
      });
    } else {
      highlights.push({
        tone: 'coral',
        title: 'Elevated Morning Fasting Trend',
        detail: `Morning fasting averages ${fastingAverage} mg/dL (target ≤ ${targets.fastingMax}). Review evening meal timing with your clinician.`,
      });
    }
  }

  if (highestSlot && highestSlot.average > targets.postMealMax) {
    highlights.push({
      tone: 'indigo',
      title: `Peak Window: ${highestSlot.label}`,
      detail: `Your highest average occurs at ${highestSlot.label} (${highestSlot.average} mg/dL). A 10–15 min walk after this meal can help flatten spikes.`,
    });
  }

  const status =
    timeInRangePct >= 75 ? 'stable' : timeInRangePct >= 50 ? 'moderate' : 'attention';

  const summary =
    status === 'stable'
      ? `Great glycemic stability over the past 30 days (${timeInRangePct}% in range, estimated A1C ${estimatedA1c}%).`
      : `Recent 30-day average is ${average30d} mg/dL (${timeInRangePct}% in range). Watch ${highestSlot?.label || 'post-meal'} peaks.`;

  const orderedSlots = [
    'MORNING_FASTING',
    'AFTER_BREAKFAST',
    'AFTER_LUNCH',
    'AFTER_DINNER',
  ];
  const slotAverages = orderedSlots
    .filter((slot) => slotTotals.has(slot))
    .map((slot) => {
      const info = slotTotals.get(slot);
      return {
        slot,
        label: SLOT_LABELS[slot] || slot,
        average: roundToOneDecimal(info.sum / info.count),
        count: info.count,
      };
    });

  const streakDays = computeLoggingStreak(readings, referenceDateStr);

  // Correlate lifestyle/meal keywords in reading notes against baseline readings
  const factorDefinitions = [
    {
      key: 'activity',
      label: 'Post-meal walk / activity',
      regex: /\b(walk|walked|walking|exercise|workout|gym|run|jog|yoga|swim|cycling|active)\b/i,
    },
    {
      key: 'balanced',
      label: 'Protein & high-fiber meals',
      regex: /\b(oatmeal|oats|salad|egg|eggs|chia|protein|sprout|sprouts|dal|fiber|grilled|soup|light)\b/i,
    },
    {
      key: 'carb_heavy',
      label: 'Refined carb / heavy meals',
      regex: /\b(rice|biryani|sweet|sweets|dessert|cake|sugar|pasta|bread|noodle|fried|pizza|late)\b/i,
    },
  ];

  const noteCorrelations = [];
  for (const factor of factorDefinitions) {
    const matched = readings.filter((r) => r.note && factor.regex.test(r.note));
    const others = readings.filter((r) => !r.note || !factor.regex.test(r.note));
    if (matched.length >= 1 && others.length >= 1) {
      const avgWithFactor = roundToOneDecimal(
        matched.reduce((a, b) => a + b.value, 0) / matched.length
      );
      const avgBaseline = roundToOneDecimal(
        others.reduce((a, b) => a + b.value, 0) / others.length
      );
      const delta = roundToOneDecimal(avgWithFactor - avgBaseline);
      noteCorrelations.push({
        key: factor.key,
        label: factor.label,
        count: matched.length,
        avgWithFactor,
        avgBaseline,
        delta,
      });
    }
  }

  const bestImpact = noteCorrelations
    .filter((c) => c.delta <= -5)
    .sort((a, b) => a.delta - b.delta)[0];
  if (bestImpact) {
    highlights.push({
      tone: 'mint',
      title: `Protective Habit: ${bestImpact.label}`,
      detail: `Readings tagged with ${bestImpact.label.toLowerCase()} average ${bestImpact.avgWithFactor} mg/dL (${bestImpact.delta} mg/dL vs baseline).`,
    });
  } else {
    const spikeTrigger = noteCorrelations
      .filter((c) => c.delta >= 8)
      .sort((a, b) => b.delta - a.delta)[0];
    if (spikeTrigger) {
      highlights.push({
        tone: 'amber',
        title: `Spike Pattern: ${spikeTrigger.label}`,
        detail: `Logs noting ${spikeTrigger.label.toLowerCase()} average ${spikeTrigger.avgWithFactor} mg/dL (+${spikeTrigger.delta} mg/dL above baseline).`,
      });
    }
  }

  return {
    totalReadings30d: readings.length,
    average30d,
    estimatedA1c,
    timeInRangePct,
    fastingAverage,
    postMealAverage,
    streakDays,
    slotAverages,
    highestSlot,
    noteCorrelations,
    targets,
    status,
    summary,
    highlights,
  };
}

async function getUserClinicalInsights(userId, referenceDateStr = getTodayDateString()) {
  const startDateStr = shiftDateString(referenceDateStr, -29);
  const [user, readings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        fastingTargetMin: true,
        fastingTargetMax: true,
        postMealTargetMax: true,
      },
    }),
    prisma.reading.findMany({
      where: {
        userId,
        date: {
          gte: parseDateOnly(startDateStr),
          lte: parseDateOnly(referenceDateStr),
        },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    }),
  ]);

  const targets = {
    fastingMin: user?.fastingTargetMin ?? 70,
    fastingMax: user?.fastingTargetMax ?? 100,
    postMealMax: user?.postMealTargetMax ?? 140,
  };

  return buildClinicalInsights(readings, referenceDateStr, targets);
}

module.exports = {
  buildClinicalInsights,
  getUserClinicalInsights,
  isReadingInRange,
  DEFAULT_TARGETS,
};
