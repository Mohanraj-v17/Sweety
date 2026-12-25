const prisma = require('../utils/prisma');
const AppError = require('../utils/AppError');
const { getTodayDateString, formatDateOnly } = require('../utils/dateUtils');
const reportService = require('./reportService');
const { getUserClinicalInsights } = require('./insightService');
const { triggerDailyReminderJob } = require('../jobs/reminderQueue');
const { invalidateUserReportCache } = require('../utils/cache');
const { validateTargetFields } = require('../validators/authValidator');

async function verifyDoctorPatientAccess(doctorId, patientId) {
  const patient = await prisma.user.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      doctorId: true,
      fastingTargetMin: true,
      fastingTargetMax: true,
      postMealTargetMax: true,
      createdAt: true,
    },
  });

  if (!patient || patient.role !== 'PATIENT') {
    throw new AppError('Patient not found.', 404);
  }

  if (patient.doctorId !== doctorId) {
    throw new AppError(
      'You are not assigned to view this patient’s reports.',
      403
    );
  }

  return patient;
}

async function getAssignedPatients(doctorId) {
  const todayStr = getTodayDateString();
  const patients = await prisma.user.findMany({
    where: {
      role: 'PATIENT',
      doctorId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      fastingTargetMin: true,
      fastingTargetMax: true,
      postMealTargetMax: true,
      createdAt: true,
    },
    orderBy: { name: 'asc' },
  });

  const enriched = [];

  for (const patient of patients) {
    const [dailyResult, insights] = await Promise.all([
      reportService.getDailyReport(patient.id, todayStr),
      getUserClinicalInsights(patient.id, todayStr),
    ]);

    const dailyReadings = dailyResult.report?.readings || [];
    const latestReading = dailyReadings.length
      ? dailyReadings[dailyReadings.length - 1]
      : null;

    enriched.push({
      ...patient,
      todayCount: dailyResult.report?.total || 0,
      todayAverage: dailyResult.report?.average ?? null,
      latestReading,
      insights,
    });
  }

  return enriched;
}

async function getAssignedPatientReports(doctorId, patientId, dateStr) {
  const patient = await verifyDoctorPatientAccess(doctorId, patientId);

  const [daily, monthToDate, monthly, insights, notes] = await Promise.all([
    reportService.getDailyReport(patient.id, dateStr),
    reportService.getMonthToDateReport(patient.id, dateStr),
    reportService.getPreviousMonthlyReport(patient.id, dateStr),
    reportService.getInsightsReport(patient.id, dateStr),
    prisma.doctorNote.findMany({
      where: { patientId: patient.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        doctor: { select: { id: true, name: true } },
      },
    }),
  ]);

  return {
    patient: {
      id: patient.id,
      name: patient.name,
      email: patient.email,
      fastingTargetMin: patient.fastingTargetMin ?? 70,
      fastingTargetMax: patient.fastingTargetMax ?? 100,
      postMealTargetMax: patient.postMealTargetMax ?? 140,
      createdAt: patient.createdAt,
    },
    daily: daily.report,
    monthToDate: monthToDate.report,
    monthly: monthly.report,
    insights: insights.report,
    notes: notes.map((n) => ({
      id: n.id,
      message: n.message,
      doctorName: n.doctor?.name || 'Clinician',
      createdAt: n.createdAt,
    })),
  };
}

async function addPatientCareNote(doctorId, patientId, rawMessage) {
  await verifyDoctorPatientAccess(doctorId, patientId);

  if (typeof rawMessage !== 'string' || rawMessage.trim().length < 3) {
    throw new AppError('Care note must be at least 3 characters long.', 400, {
      message: 'Please write a short clinical recommendation.',
    });
  }

  const trimmed = rawMessage.trim();
  if (trimmed.length > 300) {
    throw new AppError('Care note must not exceed 300 characters.', 400, {
      message: 'Maximum 300 characters allowed.',
    });
  }

  const created = await prisma.doctorNote.create({
    data: {
      doctorId,
      patientId,
      message: trimmed,
    },
    include: {
      doctor: { select: { id: true, name: true } },
    },
  });

  return {
    id: created.id,
    message: created.message,
    doctorName: created.doctor?.name || 'Clinician',
    createdAt: created.createdAt,
  };
}

async function updatePatientTargets(doctorId, patientId, body) {
  await verifyDoctorPatientAccess(doctorId, patientId);

  const errors = {};
  const validated = {};
  validateTargetFields(body, errors, validated);

  if (Object.keys(validated).length === 0 && Object.keys(errors).length === 0) {
    throw new AppError('Please provide target thresholds to update.', 400);
  }
  if (Object.keys(errors).length > 0) {
    throw new AppError('Validation failed', 400, errors);
  }

  const updated = await prisma.user.update({
    where: { id: patientId },
    data: validated,
    select: {
      id: true,
      name: true,
      fastingTargetMin: true,
      fastingTargetMax: true,
      postMealTargetMax: true,
    },
  });

  await invalidateUserReportCache(patientId);
  return updated;
}

async function getDoctorReminders(doctorId) {
  const patients = await prisma.user.findMany({
    where: { role: 'PATIENT', doctorId },
    select: { id: true },
  });
  const patientIds = patients.map((p) => p.id);

  if (patientIds.length === 0) {
    return [];
  }

  const logs = await prisma.reminderLog.findMany({
    where: { userId: { in: patientIds } },
    orderBy: { createdAt: 'desc' },
    take: 25,
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return logs.map((log) => ({
    id: log.id,
    userId: log.userId,
    patientName: log.user?.name,
    patientEmail: log.user?.email,
    date: formatDateOnly(log.date),
    readingsCount: log.readingsCount,
    message: log.message,
    channel: log.channel,
    createdAt: log.createdAt,
  }));
}

async function runDoctorReminderCheck(doctorId, dateStr = getTodayDateString()) {
  const result = await triggerDailyReminderJob(dateStr);

  const assignedPatients = await prisma.user.findMany({
    where: { role: 'PATIENT', doctorId },
    select: { id: true },
  });
  const assignedIds = new Set(assignedPatients.map((p) => p.id));
  const filteredLogs = (result.logs || []).filter((l) => assignedIds.has(l.userId));

  return {
    date: result.date,
    patientsChecked: assignedIds.size,
    remindersSent: filteredLogs.length,
    logs: filteredLogs.map((log) => ({
      id: log.id,
      userId: log.userId,
      patientName: log.user?.name,
      patientEmail: log.user?.email,
      date: formatDateOnly(log.date),
      readingsCount: log.readingsCount,
      message: log.message,
      channel: log.channel,
      createdAt: log.createdAt,
    })),
  };
}

module.exports = {
  getAssignedPatients,
  getAssignedPatientReports,
  addPatientCareNote,
  updatePatientTargets,
  getDoctorReminders,
  runDoctorReminderCheck,
};
