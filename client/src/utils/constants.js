export const TIME_SLOTS = [
  {
    value: 'MORNING_FASTING',
    label: 'Morning (Fasting)',
    shortLabel: 'Morning',
    color: '#0D9488',
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-700',
    badgeBorder: 'border-teal-200',
  },
  {
    value: 'AFTER_BREAKFAST',
    label: 'After Breakfast',
    shortLabel: 'Breakfast',
    color: '#4F46E5',
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-700',
    badgeBorder: 'border-indigo-200',
  },
  {
    value: 'AFTER_LUNCH',
    label: 'After Lunch',
    shortLabel: 'Lunch',
    color: '#0284C7',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-700',
    badgeBorder: 'border-sky-200',
  },
  {
    value: 'AFTER_DINNER',
    label: 'After Dinner',
    shortLabel: 'Dinner',
    color: '#F43F5E',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700',
    badgeBorder: 'border-rose-200',
  },
];

export const QUICK_NOTE_TAGS = [
  'Fasting check',
  '15 min post-meal walk',
  'Light balanced meal',
  'High-carb meal',
  'Medication taken',
];

export const SLOT_MAP = Object.fromEntries(
  TIME_SLOTS.map((slot) => [slot.value, slot])
);

export function getGlucoseStatus(value, slot, targets = {}) {
  if (value === null || value === undefined) {
    return { label: 'No data', tone: 'neutral' };
  }
  const fastingMin = targets.fastingMin ?? targets.fastingTargetMin ?? 70;
  const fastingMax = targets.fastingMax ?? targets.fastingTargetMax ?? 100;
  const postMealMax = targets.postMealMax ?? targets.postMealTargetMax ?? 140;

  if (value < fastingMin) {
    return {
      label: 'Low',
      tone: 'coral',
      pillClass: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  const highThreshold = slot === 'MORNING_FASTING' ? Math.max(fastingMax + 26, 126) : Math.max(postMealMax + 40, 180);
  const elevatedThreshold = slot === 'MORNING_FASTING' ? fastingMax : postMealMax;

  if (value >= highThreshold) {
    return {
      label: 'High',
      tone: 'coral',
      pillClass: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  if (value > elevatedThreshold) {
    return {
      label: 'Elevated',
      tone: 'amber',
      pillClass: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  return {
    label: 'In Range',
    tone: 'mint',
    pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
}
