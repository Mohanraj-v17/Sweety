const doctorService = require('../services/doctorService');

async function getPatients(req, res, next) {
  try {
    const patients = await doctorService.getAssignedPatients(req.user.id);
    return res.status(200).json({
      success: true,
      data: { patients },
    });
  } catch (err) {
    return next(err);
  }
}

async function getPatientReports(req, res, next) {
  try {
    const data = await doctorService.getAssignedPatientReports(
      req.user.id,
      req.params.patientId,
      req.reportDate
    );
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function createPatientNote(req, res, next) {
  try {
    const note = await doctorService.addPatientCareNote(
      req.user.id,
      req.params.patientId,
      req.body?.message
    );
    return res.status(201).json({
      success: true,
      message: 'Care recommendation sent to patient.',
      data: { note },
    });
  } catch (err) {
    return next(err);
  }
}

async function updatePatientTargets(req, res, next) {
  try {
    const targets = await doctorService.updatePatientTargets(
      req.user.id,
      req.params.patientId,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: 'Patient glycemic targets updated.',
      data: { targets },
    });
  } catch (err) {
    return next(err);
  }
}

async function getReminders(req, res, next) {
  try {
    const reminders = await doctorService.getDoctorReminders(req.user.id);
    return res.status(200).json({
      success: true,
      data: { reminders },
    });
  } catch (err) {
    return next(err);
  }
}

async function triggerReminders(req, res, next) {
  try {
    const result = await doctorService.runDoctorReminderCheck(
      req.user.id,
      req.reportDate
    );
    return res.status(200).json({
      success: true,
      message: `Daily reminder check completed (${result.remindersSent} patient${result.remindersSent === 1 ? '' : 's'} notified).`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPatients,
  getPatientReports,
  createPatientNote,
  updatePatientTargets,
  getReminders,
  triggerReminders,
};
