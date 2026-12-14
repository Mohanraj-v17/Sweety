const AppError = require('../utils/AppError');
const { isValidDateString, getTodayDateString } = require('../utils/dateUtils');

function validateReportQuery(req, res, next) {
  const { date } = req.query;
  const targetDate = date || getTodayDateString();

  if (!isValidDateString(targetDate)) {
    return next(
      new AppError('Invalid date parameter. Expected YYYY-MM-DD format.', 400, {
        date: 'Please provide a valid date in YYYY-MM-DD format.',
      })
    );
  }

  req.reportDate = targetDate;
  return next();
}

module.exports = {
  validateReportQuery,
};
