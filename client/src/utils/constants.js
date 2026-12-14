export const TIME_SLOTS = [
  {
    value: 'MORNING_FASTING',
    label: 'Morning (Fasting)',
    shortLabel: 'Morning',
    color: '#8175E5',
    badgeBg: 'bg-lavender-50',
    badgeText: 'text-lavender-700',
    badgeBorder: 'border-lavender-200',
  },
  {
    value: 'AFTER_BREAKFAST',
    label: 'After Breakfast',
    shortLabel: 'Breakfast',
    color: '#38B287',
    badgeBg: 'bg-mint-100',
    badgeText: 'text-mint-700',
    badgeBorder: 'border-mint-200',
  },
  {
    value: 'AFTER_LUNCH',
    label: 'After Lunch',
    shortLabel: 'Lunch',
    color: '#5B8DEF',
    badgeBg: 'bg-[#EEF4FF]',
    badgeText: 'text-[#2D5FBF]',
    badgeBorder: 'border-[#D4E2FF]',
  },
  {
    value: 'AFTER_DINNER',
    label: 'After Dinner',
    shortLabel: 'Dinner',
    color: '#FF8F87',
    badgeBg: 'bg-coral-50',
    badgeText: 'text-coral-600',
    badgeBorder: 'border-coral-100',
  },
];

export const SLOT_MAP = Object.fromEntries(
  TIME_SLOTS.map((slot) => [slot.value, slot])
);

export function getGlucoseStatus(value, slot) {
  if (value === null || value === undefined) {
    return { label: 'No data', tone: 'neutral' };
  }
  if (value < 70) {
    return {
      label: 'Low',
      tone: 'coral',
      pillClass: 'bg-coral-50 text-coral-600 border-coral-100',
    };
  }
  const highThreshold = slot === 'MORNING_FASTING' ? 126 : 180;
  const elevatedThreshold = slot === 'MORNING_FASTING' ? 100 : 140;

  if (value >= highThreshold) {
    return {
      label: 'High',
      tone: 'coral',
      pillClass: 'bg-coral-50 text-coral-600 border-coral-100',
    };
  }
  if (value > elevatedThreshold) {
    return {
      label: 'Elevated',
      tone: 'lavender',
      pillClass: 'bg-lavender-50 text-lavender-700 border-lavender-200',
    };
  }
  return {
    label: 'In Range',
    tone: 'mint',
    pillClass: 'bg-mint-100 text-mint-700 border-mint-200',
  };
}
