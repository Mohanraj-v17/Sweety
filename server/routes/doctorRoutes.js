const express = require('express');
const doctorController = require('../controllers/doctorController');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { validateReportQuery } = require('../validators/reportValidator');

const router = express.Router();

router.use(authenticate, requireRole('DOCTOR'));

router.get('/patients', doctorController.getPatients);
router.get(
  '/patients/:patientId/reports',
  validateReportQuery,
  doctorController.getPatientReports
);
router.post('/patients/:patientId/notes', doctorController.createPatientNote);
router.put('/patients/:patientId/targets', doctorController.updatePatientTargets);
router.get('/reminders', doctorController.getReminders);
router.post('/reminders/run', validateReportQuery, doctorController.triggerReminders);

module.exports = router;
