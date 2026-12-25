const AppError = require('../utils/AppError');
const {
  getTodayDateString,
  isValidDateString,
  parseDateOnly,
  formatDateOnly,
  SLOT_LABELS,
} = require('../utils/dateUtils');
const { getUserClinicalInsights } = require('./insightService');
const prisma = require('../utils/prisma');

const ALL_SLOTS = [
  'MORNING_FASTING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

function shiftDate(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function parseReadingLocally(inputText) {
  const raw = (inputText || '').trim();
  const lower = raw.toLowerCase();
  const today = getTodayDateString();

  const numberMatches = [...raw.matchAll(/(?<!\d)(\d{2,3})(?!\d)/g)].map((m) =>
    Number.parseInt(m[1], 10)
  );
  const value = numberMatches.find((n) => n >= 40 && n <= 600) ?? null;

  let slot = 'MORNING_FASTING';
  if (/(after\s+dinner|dinner|supper|night|evening\s+meal)/i.test(lower)) {
    slot = 'AFTER_DINNER';
  } else if (/(after\s+lunch|lunch|afternoon|noon)/i.test(lower)) {
    slot = 'AFTER_LUNCH';
  } else if (/(after\s+breakfast|breakfast|brunch)/i.test(lower)) {
    slot = 'AFTER_BREAKFAST';
  } else if (/(morning|fasting|empty\s+stomach|wake\s*up)/i.test(lower)) {
    slot = 'MORNING_FASTING';
  }

  let date = today;
  const isoMatch = raw.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch && isValidDateString(isoMatch[1]) && isoMatch[1] <= today) {
    date = isoMatch[1];
  } else if (/\byesterday\b/i.test(lower)) {
    date = shiftDate(today, -1);
  }

  let cleanedNote = raw
    .replace(/\b\d{4}-\d{2}-\d{2}\b/gi, '')
    .replace(
      /\b(after\s+breakfast|after\s+lunch|after\s+dinner|morning\s+fasting|morning|fasting|breakfast|lunch|dinner|supper|today|yesterday|mg\/dl|mgdl|glucose|sugar|reading|level|is|was|at|had|with)\b/gi,
      ' '
    )
    .replace(value !== null ? new RegExp(`\\b${value}\\b`, 'g') : /$^/, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanedNote.length > 0) {
    cleanedNote = cleanedNote.charAt(0).toUpperCase() + cleanedNote.slice(1);
    if (cleanedNote.length > 160) {
      cleanedNote = cleanedNote.slice(0, 160);
    }
  } else {
    cleanedNote = null;
  }

  if (value === null) {
    throw new AppError(
      'Could not detect a valid glucose number (40–600 mg/dL). Try e.g. "132 after lunch oatmeal".',
      400
    );
  }

  return {
    value,
    slot,
    slotLabel: SLOT_LABELS[slot],
    date,
    note: cleanedNote,
    source: 'smart-nlp',
  };
}

async function callGeminiJson(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function parseNaturalLanguageReading(text) {
  if (typeof text !== 'string' || text.trim().length < 2) {
    throw new AppError(
      'Please enter a reading description like "135 after lunch walked 15 mins".',
      400
    );
  }

  const today = getTodayDateString();
  const geminiResult = await callGeminiJson(
    `Extract blood glucose reading from: "${text.trim()}". Today's date is ${today}.
Return strict JSON with keys:
- value: integer between 40 and 600 (or null if missing)
- slot: one of "MORNING_FASTING", "AFTER_BREAKFAST", "AFTER_LUNCH", "AFTER_DINNER"
- date: "YYYY-MM-DD" (default "${today}", never future)
- note: short meal/activity string <= 160 chars (or null)`
  );

  if (
    geminiResult &&
    Number.isInteger(geminiResult.value) &&
    geminiResult.value >= 40 &&
    geminiResult.value <= 600 &&
    SLOT_LABELS[geminiResult.slot] &&
    isValidDateString(geminiResult.date) &&
    geminiResult.date <= today
  ) {
    return {
      value: geminiResult.value,
      slot: geminiResult.slot,
      slotLabel: SLOT_LABELS[geminiResult.slot],
      date: geminiResult.date,
      note: geminiResult.note ? String(geminiResult.note).slice(0, 160) : null,
      source: 'gemini',
    };
  }

  return parseReadingLocally(text);
}

function formatReadingLine(r) {
  const dateStr = formatDateOnly(r.date);
  const label = SLOT_LABELS[r.slot] || r.slot;
  return `${label}: ${r.value} mg/dL on ${dateStr}${r.note ? ` (${r.note})` : ''}`;
}

function detectMentionedSlots(q) {
  const slots = [];
  if (/(fasting|morning|empty\s+stomach)/i.test(q)) slots.push('MORNING_FASTING');
  if (/(breakfast|brunch|idli|dosa|oatmeal)/i.test(q)) slots.push('AFTER_BREAKFAST');
  if (/(lunch|afternoon|noon)/i.test(q)) slots.push('AFTER_LUNCH');
  if (/(dinner|supper|night|evening)/i.test(q)) slots.push('AFTER_DINNER');
  return slots;
}

function computeWindowSummary(list, fastingMin, fastingMax, postMealMax) {
  if (!list || list.length === 0) return null;
  const sum = list.reduce((acc, r) => acc + r.value, 0);
  const average = Number((sum / list.length).toFixed(1));
  const highest = Math.max(...list.map((r) => r.value));
  const lowest = Math.min(...list.map((r) => r.value));
  const inRange = list.filter((r) =>
    r.slot === 'MORNING_FASTING'
      ? r.value >= fastingMin && r.value <= fastingMax
      : r.value >= fastingMin && r.value <= postMealMax
  ).length;
  return {
    count: list.length,
    average,
    highest,
    lowest,
    timeInRangePct: Math.round((inRange / list.length) * 100),
  };
}

function synthesizeClinicalAnswer(question, context) {
  const {
    insights,
    readings = [],
    todayReadings = [],
    explicitDateReadings = null,
    explicitDateStr = null,
    latestDoctorNote = null,
    history = [],
    patientName,
    todayStr,
  } = context;

  const rawQ = (question || '').trim();
  const q = rawQ.toLowerCase();

  // Resolve conversational follow-up pronouns from the previous Q&A exchange
  const prevTurn = Array.isArray(history) && history.length > 0 ? history[history.length - 1] : null;
  const prevCombined = prevTurn
    ? `${prevTurn.question || ''} ${prevTurn.answer || ''}`.toLowerCase()
    : '';
  const prevSlots = prevCombined ? detectMentionedSlots(prevCombined) : [];
  const isFollowUp =
    Boolean(prevTurn) &&
    (/\b(that|it|this|those|same|more|why|explain|and\s+what\s+about|how\s+to\s+(reduce|lower|fix|improve)|compare\s+that)\b/i.test(
      q
    ) ||
      q.split(/\s+/).length <= 4);

  let effectiveQ = q;
  if (isFollowUp && detectMentionedSlots(q).length === 0 && prevSlots.length > 0) {
    const prevSlotHint =
      prevSlots[0] === 'MORNING_FASTING'
        ? 'morning fasting'
        : prevSlots[0] === 'AFTER_BREAKFAST'
        ? 'breakfast'
        : prevSlots[0] === 'AFTER_LUNCH'
        ? 'lunch'
        : 'dinner';
    effectiveQ = `${q} ${prevSlotHint}`;
  }

  const fastingMin = insights?.targets?.fastingMin ?? 70;
  const fastingMax = insights?.targets?.fastingMax ?? 100;
  const postMealMax = insights?.targets?.postMealMax ?? 140;

  const metricsSummary = insights?.totalReadings30d
    ? {
        average30d: insights.average30d,
        estimatedA1c: insights.estimatedA1c,
        timeInRangePct: insights.timeInRangePct,
        highestSlot: insights.highestSlot,
      }
    : null;

  // 1. Direct numeric evaluation (works even with 0 logged readings)
  const cleanForNum = q.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ').replace(/\b7\s*days?\b/g, ' ').replace(/\b30\s*days?\b/g, ' ');
  const numMatch = cleanForNum.match(/(?<!\d)(\d{2,3})(?!\d)/);
  if (
    numMatch &&
    !/(last|past|recent)\s+\d+\s+readings?/i.test(cleanForNum) &&
    (/(is|normal|high|low|good|bad|ok|okay|safe|check|mg\/dl|about|sugar|glucose|fasting|breakfast|lunch|dinner|level|why|ah)/i.test(
      cleanForNum
    ) || cleanForNum.trim().split(/\s+/).length <= 3)
  ) {
    const val = Number.parseInt(numMatch[1], 10);
    if (val >= 40 && val <= 600) {
      const isFastingQ = /(fasting|morning)/i.test(q);
      const upper = isFastingQ ? fastingMax : postMealMax;
      const contextLabel = isFastingQ ? 'Morning (Fasting)' : 'post-meal';
      let assessment = `within your healthy target range (${fastingMin}–${upper} mg/dL)`;
      if (val < fastingMin) {
        assessment = `below your low threshold (${fastingMin} mg/dL) — recheck soon and watch for hypoglycemia symptoms`;
      } else if (
        val >= (isFastingQ ? Math.max(upper + 26, 126) : Math.max(upper + 40, 180))
      ) {
        assessment = `significantly high for ${contextLabel} (target ≤ ${upper} mg/dL) — stay hydrated and monitor your next slot`;
      } else if (val > upper) {
        assessment = `slightly elevated for ${contextLabel} (target ≤ ${upper} mg/dL) — a 10–15 min walk can help bring it down`;
      }
      return {
        answer: `A glucose level of ${val} mg/dL for ${contextLabel} is ${assessment}.`,
        metrics: metricsSummary,
        source: 'clinical-engine',
      };
    }
  }

  // 2. General educational / greeting questions that don't require logged readings
  if (/^(hi|hello|hey|vanakkam|help|what can you do)\b/i.test(q)) {
    const statusBit =
      insights?.totalReadings30d > 0
        ? `You have ${insights.totalReadings30d} readings over the last 30 days (${insights.timeInRangePct}% in range, Est. A1C ${insights.estimatedA1c}%).`
        : 'Start logging readings in Smart Log or Quick Add to unlock personal insights.';
    return {
      answer: `Hi ${patientName}! ${statusBit} Ask me anything — like "What did I log today?", "Last 7 days average", "Is 165 high after lunch?", "What should I eat for breakfast?", or "Doctor care note?".`,
      metrics: metricsSummary,
      source: 'clinical-engine',
    };
  }

  if (/(normal\s+(sugar|glucose|level|blood\s+sugar|range|value)|target|threshold|goal|limit|hypo|hyper|am\s+i\s+(diabetic|ok|okay|normal)|what\s+is\s+a1c)/i.test(q)) {
    if (/(hypo)/i.test(q)) {
      return {
        answer: `Hypoglycemia generally means blood sugar below ${fastingMin} mg/dL. Keep fast-acting carbs handy and discuss repeated lows with your doctor.`,
        metrics: metricsSummary,
        source: 'clinical-engine',
      };
    }
    if (/(what\s+is\s+a1c)/i.test(q)) {
      return {
        answer: `Estimated A1C approximates your 2–3 month average blood sugar using (Avg + 46.7) / 28.7. A level below 5.7% is typically non-diabetic, 5.7–6.4% prediabetes, and < 7.0% is a common management target.${
          insights?.estimatedA1c ? ` Your current 30-day Est. A1C is ${insights.estimatedA1c}%.` : ''
        }`,
        metrics: metricsSummary,
        source: 'clinical-engine',
      };
    }
    const ownStatus =
      insights?.totalReadings30d > 0
        ? ` Your 30-day average is ${insights.average30d} mg/dL (${insights.timeInRangePct}% within target).`
        : '';
    return {
      answer: `Your personal targets are ${fastingMin}–${fastingMax} mg/dL for Morning (Fasting) and ≤ ${postMealMax} mg/dL for post-meal readings (Standard ADA fasting < 100 mg/dL, 2-hr post-meal < 140 mg/dL).${ownStatus}`,
      metrics: metricsSummary,
      source: 'clinical-engine',
    };
  }

  // 3. Readings required from here onward
  if (!insights || insights.totalReadings30d === 0) {
    return {
      answer: `${patientName} doesn't have any readings logged in the last 30 days yet. Add a reading on Overview or Smart Log (e.g. "118 after lunch") to unlock personalized answers.`,
      metrics: null,
      source: 'clinical-engine',
    };
  }

  const sortedByValueDesc = [...readings].sort((a, b) => b.value - a.value);
  const highestReading = sortedByValueDesc[0];
  const lowestReading = sortedByValueDesc[sortedByValueDesc.length - 1];
  const latestReading = readings[readings.length - 1];
  const yesterdayStr = shiftDate(todayStr, -1);
  const yesterdayReadings = readings.filter(
    (r) => formatDateOnly(r.date) === yesterdayStr
  );
  const sevenDaysStart = shiftDate(todayStr, -6);
  const last7DaysReadings = readings.filter(
    (r) => formatDateOnly(r.date) >= sevenDaysStart
  );
  const mentionedSlots = detectMentionedSlots(effectiveQ);
  const correlations = insights?.noteCorrelations || [];

  let answer;

  // Specific date lookup (YYYY-MM-DD)
  if (explicitDateStr && explicitDateReadings) {
    if (explicitDateReadings.length === 0) {
      answer = `No readings were recorded on ${explicitDateStr}. Your latest logged reading is ${formatReadingLine(latestReading)}.`;
    } else {
      const list = explicitDateReadings
        .map((r) => `${SLOT_LABELS[r.slot]}: ${r.value} mg/dL${r.note ? ` (${r.note})` : ''}`)
        .join(', ');
      const avg = (
        explicitDateReadings.reduce((s, r) => s + r.value, 0) /
        explicitDateReadings.length
      ).toFixed(1);
      answer = `On ${explicitDateStr}, you logged ${explicitDateReadings.length}/4 readings (Avg ${avg} mg/dL) — ${list}.`;
    }
  } else if (/(trigger|correlat|impact|effect|walk\s+help|habit|pattern)/i.test(effectiveQ)) {
    if (correlations.length > 0) {
      const summary = correlations
        .map((c) => {
          const sign = c.delta > 0 ? `+${c.delta}` : `${c.delta}`;
          return `${c.label}: avg ${c.avgWithFactor} mg/dL (${sign} mg/dL vs baseline across ${c.count} log${c.count === 1 ? '' : 's'})`;
        })
        .join(' · ');
      answer = `Based on your meal & activity notes over the last 30 days: ${summary}.`;
    } else {
      answer = `Add meal or walk context when logging (e.g. "walked 15 mins", "oatmeal", or "rice") across a few days to unlock personalized note correlations. Your 30-day average is ${insights.average30d} mg/dL.`;
    }
  } else if (/(doctor|care\s*note|physician|recommendation)/i.test(effectiveQ)) {
    answer = latestDoctorNote
      ? `Latest care note from ${latestDoctorNote.doctorName}: "${latestDoctorNote.message}"`
      : 'No care notes have been posted by your doctor yet. You can check or assign a doctor in Settings.';
  } else if (/(should\s+i\s+eat|what\s+to\s+eat|can\s+i\s+eat|diet|food|tip|tips|advice|walk|exercise|reduce|lower|improve|rice|sweet|sugar\s+intake|fruit|meal\s+plan)/i.test(effectiveQ)) {
    const targetSlot = mentionedSlots[0];
    const slotLabel = targetSlot ? SLOT_LABELS[targetSlot] : null;
    const slotAvg = targetSlot
      ? insights.slotAverages?.find((s) => s.slot === targetSlot)
      : null;

    if (targetSlot === 'AFTER_BREAKFAST' || /breakfast/i.test(effectiveQ)) {
      answer = `For balanced morning sugar, choose high-protein, high-fiber breakfasts (eggs, paneer/sprouts, oats with chia/nuts, or whole-grain idli/dosa paired with sambar) and limit sugary tea or refined carbs.${
        slotAvg ? ` Your 30-day ${slotLabel} average is ${slotAvg.average} mg/dL (target ≤ ${postMealMax} mg/dL).` : ''
      }`;
    } else if (targetSlot === 'MORNING_FASTING') {
      answer = `To improve Morning (Fasting) levels${
        insights.fastingAverage !== null ? ` (current avg ${insights.fastingAverage} mg/dL)` : ''
      }, keep dinner light and low in refined carbs at least 2–3 hours before sleep, stay hydrated, and take a 10–15 min evening walk.`;
    } else if (/(rice|sweet|fruit)/i.test(q)) {
      answer = `Favor small portions of complex carbs paired with protein/fiber (salad, dal, curd) and whole low-GI fruits (berries, guava, apple) over juices or sweets. Walking 10–15 minutes right after meals helps blunt glucose spikes (your 30-day Time-in-Range is ${insights.timeInRangePct}%).`;
    } else {
      const peak = insights.highestSlot;
      answer = `Based on ${insights.totalReadings30d} readings (${insights.timeInRangePct}% in range, Est. A1C ${insights.estimatedA1c}%), ${
        peak && peak.average > postMealMax
          ? `focus around ${peak.label} (avg ${peak.average} mg/dL): pair carbs with protein/vegetables and take a brisk 10–15 min post-meal walk.`
          : 'your control is solid! Keep meals balanced with fiber + protein, log all 4 slots consistently, and stay active after meals.'
      }`;
    }
  } else if (/(7\s*days?|seven\s*days?|this\s*week|last\s*week|weekly)/i.test(q)) {
    const w7 = computeWindowSummary(last7DaysReadings, fastingMin, fastingMax, postMealMax);
    answer = w7
      ? `Over the last 7 days (${sevenDaysStart} to ${todayStr}), you logged ${w7.count} reading${w7.count === 1 ? '' : 's'} with an average of ${w7.average} mg/dL (Highest: ${w7.highest} mg/dL, Lowest: ${w7.lowest} mg/dL, ${w7.timeInRangePct}% in range).`
      : `No readings logged in the last 7 days (${sevenDaysStart} to ${todayStr}). Your 30-day average is ${insights.average30d} mg/dL.`;
  } else if (/\byesterday\b/i.test(q)) {
    if (yesterdayReadings.length === 0) {
      answer = `No readings were logged yesterday (${yesterdayStr}). Latest earlier reading: ${formatReadingLine(latestReading)}.`;
    } else {
      const list = yesterdayReadings
        .map((r) => `${SLOT_LABELS[r.slot]}: ${r.value} mg/dL${r.note ? ` (${r.note})` : ''}`)
        .join(', ');
      answer = `Yesterday (${yesterdayStr}) you logged ${yesterdayReadings.length}/4 readings — ${list}.`;
    }
  } else if (/(today|remaining|left|missing|logged\s+today|slots?\s+today)/i.test(q)) {
    const loggedSet = new Set(todayReadings.map((r) => r.slot));
    const missing = ALL_SLOTS.filter((s) => !loggedSet.has(s)).map((s) => SLOT_LABELS[s]);
    if (todayReadings.length === 0) {
      answer = `No readings have been logged today (${todayStr}) yet. Remaining slots: ${missing.join(', ')}.`;
    } else {
      const list = todayReadings
        .map((r) => `${SLOT_LABELS[r.slot]}: ${r.value} mg/dL`)
        .join(', ');
      answer = `Today (${todayStr}) you logged ${todayReadings.length}/4 readings — ${list}.${
        missing.length > 0 ? ` Remaining slots: ${missing.join(', ')}.` : ' All 4 daily slots completed!'
      }`;
    }
  } else if (/(compare|vs\b|versus)/i.test(q) || mentionedSlots.length >= 2) {
    const slotsToCompare = mentionedSlots.length >= 2 ? mentionedSlots : ALL_SLOTS;
    const parts = slotsToCompare.map((s) => {
      const item = insights.slotAverages?.find((x) => x.slot === s);
      return item
        ? `${SLOT_LABELS[s]}: ${item.average} mg/dL (${item.count}x)`
        : `${SLOT_LABELS[s]}: no data`;
    });
    answer = `30-day slot comparison — ${parts.join(' · ')}. Overall Time-in-Range is ${insights.timeInRangePct}%.`;
  } else if (/(recent|latest|last\s+readings?|history|meal\s+notes?|what\s+did\s+i\s+log)/i.test(q)) {
    const recent = [...readings].reverse().slice(0, 4);
    answer = `Your ${recent.length} most recent readings: ${recent
      .map((r) => formatReadingLine(r))
      .join(' | ')}.`;
  } else if (mentionedSlots.length === 1 && !/(highest|lowest|max|min|spike|peak|worst)/i.test(q)) {
    const targetSlot = mentionedSlots[0];
    const slotLabel = SLOT_LABELS[targetSlot];
    const slotAvg = insights.slotAverages?.find((s) => s.slot === targetSlot);
    const todayMatch = todayReadings.find((r) => r.slot === targetSlot);
    const upper = targetSlot === 'MORNING_FASTING' ? fastingMax : postMealMax;

    if (!slotAvg && !todayMatch) {
      answer = `You haven't logged any ${slotLabel} readings in the last 30 days yet.`;
    } else {
      const parts = [];
      if (todayMatch) {
        parts.push(
          `Today's ${slotLabel} reading is ${todayMatch.value} mg/dL${todayMatch.note ? ` (${todayMatch.note})` : ''}.`
        );
      }
      if (slotAvg) {
        const statusNote =
          slotAvg.average <= upper
            ? 'which is within your target range'
            : `slightly above your ≤ ${upper} mg/dL target`;
        parts.push(
          `Your 30-day ${slotLabel} average is ${slotAvg.average} mg/dL across ${slotAvg.count} reading${slotAvg.count === 1 ? '' : 's'}, ${statusNote}.`
        );
      }
      answer = parts.join(' ');
    }
  } else if (/(lowest|minimum|min\b|best\b)/i.test(q)) {
    answer = `Your lowest reading in the last 30 days was ${formatReadingLine(lowestReading)}.`;
  } else if (/(highest|maximum|max\b|spike|peak|worst)/i.test(q)) {
    if (/(meal|slot|window|which)/i.test(q) && insights.highestSlot) {
      const peak = insights.highestSlot;
      const limit = peak.slot === 'MORNING_FASTING' ? fastingMax : postMealMax;
      answer =
        peak.average <= limit
          ? `Your highest average window is ${peak.label} at ${peak.average} mg/dL, which is still comfortably within target (Time-in-Range ${insights.timeInRangePct}%).`
          : `Your highest meal window is ${peak.label} at ${peak.average} mg/dL (target ≤ ${limit} mg/dL). A 10–15 min walk or extra fiber around ${peak.label.toLowerCase()} helps smooth spikes.`;
    } else {
      answer = `Your highest individual reading in the last 30 days was ${formatReadingLine(highestReading)}.${
        insights.highestSlot ? ` Highest average slot: ${insights.highestSlot.label} (${insights.highestSlot.average} mg/dL).` : ''
      }`;
    }
  } else if (/(a1c|range|summary|control|overall|trend|average|mean|streak|status|health|report|sugar|glucose|reading)/i.test(q)) {
    const w7 = computeWindowSummary(last7DaysReadings, fastingMin, fastingMax, postMealMax);
    answer = `30-day summary (${insights.totalReadings30d} readings): Average ${insights.average30d} mg/dL, Est. A1C ${insights.estimatedA1c}%, Time-in-Range ${insights.timeInRangePct}% (High: ${highestReading.value}, Low: ${lowestReading.value} mg/dL).${
      w7 ? ` Last 7 days avg: ${w7.average} mg/dL (${w7.count} readings).` : ''
    }${insights.streakDays > 1 ? ` Current streak: ${insights.streakDays} days.` : ''}`;
  } else {
    answer = `Here is your snapshot (${insights.totalReadings30d} readings in 30 days): Average ${insights.average30d} mg/dL, Est. A1C ${insights.estimatedA1c}%, ${insights.timeInRangePct}% in range, Today: ${todayReadings.length}/4 logged. Latest: ${formatReadingLine(latestReading)}. Try asking about today's slots, last 7 days, food tips, targets, or doctor notes!`;
  }

  return {
    answer,
    metrics: metricsSummary,
    source: 'clinical-engine',
  };
}

async function answerGlucoseQuestion(requestingUser, { question, patientId, history = [] }) {
  if (typeof question !== 'string' || question.trim().length < 2) {
    throw new AppError('Please enter a question about your glucose data.', 400);
  }

  let targetUserId = requestingUser.id;
  let targetName = requestingUser.name;

  if (patientId && patientId !== requestingUser.id) {
    if (requestingUser.role !== 'DOCTOR') {
      throw new AppError('You can only query your own glucose records.', 403);
    }
    const patient = await prisma.user.findUnique({
      where: { id: patientId },
      select: { id: true, name: true, doctorId: true, role: true },
    });
    if (!patient || patient.role !== 'PATIENT') {
      throw new AppError('Patient not found.', 404);
    }
    if (patient.doctorId !== requestingUser.id) {
      throw new AppError('You are not assigned to this patient.', 403);
    }
    targetUserId = patient.id;
    targetName = patient.name;
  }

  const todayStr = getTodayDateString();
  const startDateStr = shiftDate(todayStr, -29);
  const todayObj = parseDateOnly(todayStr);

  // Check if user asked about a specific YYYY-MM-DD date
  const explicitMatch = question.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  const explicitDateStr =
    explicitMatch && isValidDateString(explicitMatch[1]) ? explicitMatch[1] : null;

  const [insights, readings, notes, explicitDateReadings] = await Promise.all([
    getUserClinicalInsights(targetUserId, todayStr),
    prisma.reading.findMany({
      where: {
        userId: targetUserId,
        date: {
          gte: parseDateOnly(startDateStr),
          lte: todayObj,
        },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.doctorNote
      ? prisma.doctorNote
          .findMany({
            where: { patientId: targetUserId },
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { doctor: { select: { name: true } } },
          })
          .catch(() => [])
      : Promise.resolve([]),
    explicitDateStr
      ? prisma.reading.findMany({
          where: {
            userId: targetUserId,
            date: parseDateOnly(explicitDateStr),
          },
          orderBy: { createdAt: 'asc' },
        })
      : Promise.resolve(null),
  ]);

  const todayReadings = readings.filter(
    (r) => formatDateOnly(r.date) === todayStr
  );
  const latestDoctorNote = notes[0]
    ? {
        message: notes[0].message,
        doctorName: notes[0].doctor?.name || 'Your Care Doctor',
      }
    : null;

  const recentHistory = Array.isArray(history) ? history.slice(-4) : [];

  if (process.env.GEMINI_API_KEY && insights.totalReadings30d > 0) {
    const geminiReply = await callGeminiJson(
      `You are a concise, empathetic diabetes care assistant. Do NOT diagnose. Use ONLY these verified patient metrics for ${targetName}:
${JSON.stringify({ insights, todayCount: todayReadings.length, latestDoctorNote })}
Recent conversation: ${JSON.stringify(recentHistory)}
Question: "${question.trim()}"
Return strict JSON: { "answer": "2-3 sentence helpful response citing exact numbers" }`
    );

    if (geminiReply && typeof geminiReply.answer === 'string' && geminiReply.answer.trim()) {
      return {
        answer: geminiReply.answer.trim(),
        metrics: {
          average30d: insights.average30d,
          estimatedA1c: insights.estimatedA1c,
          timeInRangePct: insights.timeInRangePct,
          highestSlot: insights.highestSlot,
        },
        source: 'gemini',
      };
    }
  }

  return synthesizeClinicalAnswer(question, {
    insights,
    readings,
    todayReadings,
    explicitDateReadings,
    explicitDateStr,
    latestDoctorNote,
    history: recentHistory,
    patientName: targetName,
    todayStr,
  });
}

module.exports = {
  parseNaturalLanguageReading,
  parseReadingLocally,
  answerGlucoseQuestion,
};
