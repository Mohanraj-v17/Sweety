const AppError = require('../utils/AppError');
const {
  TIME_SLOTS,
  isValidDateString,
  isFutureDate,
} = require('../utils/dateUtils');

function parseWholeGlucoseValue(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return { error: 'Please enter a glucose value.' };
  }

  if (typeof rawValue === 'boolean') {
    return { error: 'Value must be a whole number between 40 and 600 mg/dL.' };
  }

  let parsed;
  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
      return { error: 'Value must be a whole number between 40 and 600 mg/dL.' };
    }
    parsed = rawValue;
  } else if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      return { error: 'Value must be a whole number between 40 and 600 mg/dL.' };
    }
    parsed = Number.parseInt(trimmed, 10);
  } else {
    return { error: 'Value must be a whole number between 40 and 600 mg/dL.' };
  }

  if (parsed < 40 || parsed > 600) {
    return { error: 'Value must be between 40 and 600 mg/dL.' };
  }

  return { value: parsed };
}

function parseNote(rawNote) {
  if (rawNote === undefined || rawNote === null) {
    return { note: null };
  }
  if (typeof rawNote !== 'string') {
    return { error: 'Note must be text.' };
  }
  const trimmed = rawNote.trim();
  if (trimmed.length > 160) {
    return { error: 'Note must not exceed 160 characters.' };
  }
  return { note: trimmed || null };
}

function validateCreateReading(req, res, next) {
  const { date, slot, value, note } = req.body || {};
  const errors = {};

  if (!date || !isValidDateString(date)) {
    errors.date = 'Please provide a valid date in YYYY-MM-DD format.';
  } else if (isFutureDate(date)) {
    errors.date = 'Date cannot be in the future.';
  }

  if (!slot || !TIME_SLOTS.includes(slot)) {
    errors.slot =
      'Time slot must be one of MORNING_FASTING, AFTER_BREAKFAST, AFTER_LUNCH, or AFTER_DINNER.';
  }

  const parsedValue = parseWholeGlucoseValue(value);
  if (parsedValue.error) {
    errors.value = parsedValue.error;
  }

  const parsedNote = parseNote(note);
  if (parsedNote.error) {
    errors.note = parsedNote.error;
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    date,
    slot,
    value: parsedValue.value,
    note: parsedNote.note,
  };

  return next();
}

function validateUpdateReading(req, res, next) {
  const { date, slot, value, note } = req.body || {};
  const errors = {};
  const validated = {};

  if (date === undefined && slot === undefined && value === undefined && note === undefined) {
    return next(
      new AppError('At least one field (date, slot, value, or note) must be provided.', 400)
    );
  }

  if (date !== undefined) {
    if (!isValidDateString(date)) {
      errors.date = 'Please provide a valid date in YYYY-MM-DD format.';
    } else if (isFutureDate(date)) {
      errors.date = 'Date cannot be in the future.';
    } else {
      validated.date = date;
    }
  }

  if (slot !== undefined) {
    if (!TIME_SLOTS.includes(slot)) {
      errors.slot =
        'Time slot must be one of MORNING_FASTING, AFTER_BREAKFAST, AFTER_LUNCH, or AFTER_DINNER.';
    } else {
      validated.slot = slot;
    }
  }

  if (value !== undefined) {
    const parsedValue = parseWholeGlucoseValue(value);
    if (parsedValue.error) {
      errors.value = parsedValue.error;
    } else {
      validated.value = parsedValue.value;
    }
  }

  if (note !== undefined) {
    const parsedNote = parseNote(note);
    if (parsedNote.error) {
      errors.note = parsedNote.error;
    } else {
      validated.note = parsedNote.note;
    }
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = validated;
  return next();
}

function validateReadingQuery(req, res, next) {
  const { date, startDate, endDate, slot, page, limit } = req.query;
  const errors = {};

  if (date !== undefined && date !== '' && !isValidDateString(date)) {
    errors.date = 'Invalid date filter. Expected YYYY-MM-DD.';
  }
  if (startDate !== undefined && startDate !== '' && !isValidDateString(startDate)) {
    errors.startDate = 'Invalid startDate filter. Expected YYYY-MM-DD.';
  }
  if (endDate !== undefined && endDate !== '' && !isValidDateString(endDate)) {
    errors.endDate = 'Invalid endDate filter. Expected YYYY-MM-DD.';
  }
  if (slot !== undefined && slot !== '' && !TIME_SLOTS.includes(slot)) {
    errors.slot = 'Invalid time slot filter.';
  }
  if (page !== undefined && page !== '') {
    if (!/^\d+$/.test(String(page)) || Number.parseInt(page, 10) < 1) {
      errors.page = 'Page must be a positive integer.';
    }
  }
  if (limit !== undefined && limit !== '') {
    const parsedLimit = Number.parseInt(limit, 10);
    if (!/^\d+$/.test(String(limit)) || parsedLimit < 1 || parsedLimit > 100) {
      errors.limit = 'Limit must be an integer between 1 and 100.';
    }
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Invalid query parameters', 400, errors));
  }

  return next();
}

module.exports = {
  validateCreateReading,
  validateUpdateReading,
  validateReadingQuery,
  parseWholeGlucoseValue,
};
