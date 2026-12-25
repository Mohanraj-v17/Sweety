const readingService = require('../services/readingService');

async function createReading(req, res, next) {
  try {
    const reading = await readingService.createReading(
      req.user.id,
      req.validatedBody
    );
    return res.status(201).json({
      success: true,
      message: 'Reading recorded successfully.',
      data: { reading },
    });
  } catch (err) {
    return next(err);
  }
}

async function getReadings(req, res, next) {
  try {
    const { date, startDate, endDate, slot, page, limit } = req.query;
    const result = await readingService.getReadings(req.user.id, {
      date: date || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      slot: slot || undefined,
      page: page || undefined,
      limit: limit || undefined,
    });
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function getReadingById(req, res, next) {
  try {
    const reading = await readingService.getReadingById(
      req.user.id,
      req.params.id
    );
    return res.status(200).json({
      success: true,
      data: { reading },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateReading(req, res, next) {
  try {
    const reading = await readingService.updateReading(
      req.user.id,
      req.params.id,
      req.validatedBody
    );
    return res.status(200).json({
      success: true,
      message: 'Reading updated successfully.',
      data: { reading },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteReading(req, res, next) {
  try {
    await readingService.deleteReading(req.user.id, req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Reading deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function importReadings(req, res, next) {
  try {
    const result = await readingService.importReadingsBulk(
      req.user.id,
      req.body?.readings
    );
    return res.status(200).json({
      success: true,
      message: `Imported ${result.importedCount} reading(s).`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
  importReadings,
};
