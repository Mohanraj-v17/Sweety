const prisma = require('../utils/prisma');
const AppError = require('../utils/AppError');
const {
  SLOT_LABELS,
  parseDateOnly,
  formatDateOnly,
} = require('../utils/dateUtils');
const {
  formatReading,
  sortReadingsChronologically,
} = require('../utils/readingFormatter');

function duplicateSlotMessage(slot) {
  const label = SLOT_LABELS[slot] || slot;
  const article = /^[AEIOU]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

async function createReading(userId, { date, slot, value }) {
  const dateObj = parseDateOnly(date);

  try {
    const reading = await prisma.$transaction(async (tx) => {
      const existingForDay = await tx.reading.findMany({
        where: { userId, date: dateObj },
      });

      const duplicateSlot = existingForDay.find((item) => item.slot === slot);
      if (duplicateSlot) {
        throw new AppError(duplicateSlotMessage(slot), 409, {
          slot: duplicateSlotMessage(slot),
        });
      }

      if (existingForDay.length >= 4) {
        throw new AppError('You can add only 4 readings per day.', 400, {
          date: 'You can add only 4 readings per day.',
        });
      }

      return tx.reading.create({
        data: {
          userId,
          date: dateObj,
          slot,
          value,
        },
      });
    });

    return formatReading(reading);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (err.code === 'P2002') {
      throw new AppError(duplicateSlotMessage(slot), 409, {
        slot: duplicateSlotMessage(slot),
      });
    }
    throw err;
  }
}

async function getReadings(userId, filters = {}) {
  const { date, startDate, endDate, slot, page, limit } = filters;
  const where = { userId };

  if (date) {
    where.date = parseDateOnly(date);
  } else if (startDate || endDate) {
    where.date = {};
    if (startDate) {
      where.date.gte = parseDateOnly(startDate);
    }
    if (endDate) {
      where.date.lte = parseDateOnly(endDate);
    }
  }

  if (slot) {
    where.slot = slot;
  }

  const rawReadings = await prisma.reading.findMany({
    where,
    orderBy: [{ date: 'desc' }, { createdAt: 'asc' }],
  });

  const sorted = sortReadingsChronologically(rawReadings).map(formatReading);
  const total = sorted.length;

  const hasPagination = page !== undefined || limit !== undefined;
  const parsedPage = page ? Number.parseInt(page, 10) : 1;
  const parsedLimit = limit ? Number.parseInt(limit, 10) : 20;

  if (hasPagination) {
    const start = (parsedPage - 1) * parsedLimit;
    const paginated = sorted.slice(start, start + parsedLimit);
    return {
      readings: paginated,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / parsedLimit)),
      },
    };
  }

  return {
    readings: sorted,
    pagination: {
      page: 1,
      limit: total || 20,
      total,
      totalPages: 1,
    },
  };
}

async function getReadingById(userId, readingId) {
  const reading = await prisma.reading.findUnique({
    where: { id: readingId },
  });

  if (!reading) {
    throw new AppError('Reading not found.', 404);
  }

  if (reading.userId !== userId) {
    throw new AppError('You do not have permission to access this reading.', 403);
  }

  return formatReading(reading);
}

async function updateReading(userId, readingId, updates) {
  const existing = await prisma.reading.findUnique({
    where: { id: readingId },
  });

  if (!existing) {
    throw new AppError('Reading not found.', 404);
  }

  if (existing.userId !== userId) {
    throw new AppError('You do not have permission to modify this reading.', 403);
  }

  const targetDateStr = updates.date || formatDateOnly(existing.date);
  const targetDateObj = parseDateOnly(targetDateStr);
  const targetSlot = updates.slot || existing.slot;
  const targetValue = updates.value !== undefined ? updates.value : existing.value;

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const readingsOnTargetDate = await tx.reading.findMany({
        where: { userId, date: targetDateObj },
      });

      const otherReadingsOnDay = readingsOnTargetDate.filter(
        (r) => r.id !== readingId
      );

      if (otherReadingsOnDay.some((r) => r.slot === targetSlot)) {
        throw new AppError(duplicateSlotMessage(targetSlot), 409, {
          slot: duplicateSlotMessage(targetSlot),
        });
      }

      if (otherReadingsOnDay.length >= 4) {
        throw new AppError('You can add only 4 readings per day.', 400, {
          date: 'You can add only 4 readings per day.',
        });
      }

      return tx.reading.update({
        where: { id: readingId },
        data: {
          date: targetDateObj,
          slot: targetSlot,
          value: targetValue,
        },
      });
    });

    return formatReading(updated);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (err.code === 'P2002') {
      throw new AppError(duplicateSlotMessage(targetSlot), 409, {
        slot: duplicateSlotMessage(targetSlot),
      });
    }
    throw err;
  }
}

async function deleteReading(userId, readingId) {
  const existing = await prisma.reading.findUnique({
    where: { id: readingId },
  });

  if (!existing) {
    throw new AppError('Reading not found.', 404);
  }

  if (existing.userId !== userId) {
    throw new AppError('You do not have permission to delete this reading.', 403);
  }

  await prisma.reading.delete({
    where: { id: readingId },
  });

  return { id: readingId };
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
};
