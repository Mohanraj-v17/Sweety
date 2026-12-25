const reportService = require('../services/reportService');

function sendCachedReport(res, payloadKey, result) {
  res.setHeader('X-Cache', result.cache.hit ? 'HIT' : 'MISS');
  res.setHeader('X-Cache-Backend', result.cache.backend);
  return res.status(200).json({
    success: true,
    data: {
      [payloadKey]: result.report,
      cache: result.cache,
    },
  });
}

async function getDailyReport(req, res, next) {
  try {
    const result = await reportService.getDailyReport(
      req.user.id,
      req.reportDate
    );
    return sendCachedReport(res, 'report', result);
  } catch (err) {
    return next(err);
  }
}

async function getMonthToDateReport(req, res, next) {
  try {
    const result = await reportService.getMonthToDateReport(
      req.user.id,
      req.reportDate
    );
    return sendCachedReport(res, 'report', result);
  } catch (err) {
    return next(err);
  }
}

async function getMonthlyReport(req, res, next) {
  try {
    const result = await reportService.getPreviousMonthlyReport(
      req.user.id,
      req.reportDate
    );
    return sendCachedReport(res, 'report', result);
  } catch (err) {
    return next(err);
  }
}

async function getInsightsReport(req, res, next) {
  try {
    const result = await reportService.getInsightsReport(
      req.user.id,
      req.reportDate
    );
    return sendCachedReport(res, 'insights', result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
  getInsightsReport,
};
