const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/authMiddleware');
const { validateReportQuery } = require('../validators/reportValidator');

const router = express.Router();

router.use(authenticate);

router.get('/daily', validateReportQuery, reportController.getDailyReport);
router.get(
  '/month-to-date',
  validateReportQuery,
  reportController.getMonthToDateReport
);
router.get('/monthly', validateReportQuery, reportController.getMonthlyReport);
router.get('/insights', validateReportQuery, reportController.getInsightsReport);

module.exports = router;
