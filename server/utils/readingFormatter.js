const { SLOT_LABELS, SLOT_ORDER, formatDateOnly } = require('./dateUtils');

function formatReading(reading) {
  if (!reading) return null;
  return {
    id: reading.id,
    userId: reading.userId,
    date: formatDateOnly(reading.date),
    slot: reading.slot,
    slotLabel: SLOT_LABELS[reading.slot] || reading.slot,
    value: reading.value,
    note: reading.note || null,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

function sortReadingsChronologically(readings) {
  return [...readings].sort((a, b) => {
    const dateA = typeof a.date === 'string' ? a.date : formatDateOnly(a.date);
    const dateB = typeof b.date === 'string' ? b.date : formatDateOnly(b.date);
    if (dateA !== dateB) {
      return dateA < dateB ? 1 : -1;
    }
    return (SLOT_ORDER[a.slot] || 99) - (SLOT_ORDER[b.slot] || 99);
  });
}

function sortReadingsAscending(readings) {
  return [...readings].sort((a, b) => {
    const dateA = typeof a.date === 'string' ? a.date : formatDateOnly(a.date);
    const dateB = typeof b.date === 'string' ? b.date : formatDateOnly(b.date);
    if (dateA !== dateB) {
      return dateA < dateB ? -1 : 1;
    }
    return (SLOT_ORDER[a.slot] || 99) - (SLOT_ORDER[b.slot] || 99);
  });
}

module.exports = {
  formatReading,
  sortReadingsChronologically,
  sortReadingsAscending,
};
