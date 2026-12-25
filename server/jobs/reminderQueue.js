const { Queue, Worker } = require('bullmq');
const prisma = require('../utils/prisma');
const { parseDateOnly, getTodayDateString } = require('../utils/dateUtils');

const QUEUE_NAME = 'sweety-daily-reminders';

let reminderQueue = null;
let reminderWorker = null;

async function runDailyReminderScan(targetDateStr = getTodayDateString(), channel = 'bullmq') {
  const dateObj = parseDateOnly(targetDateStr);

  const patients = await prisma.user.findMany({
    where: { role: 'PATIENT' },
    select: {
      id: true,
      name: true,
      email: true,
      readings: {
        where: { date: dateObj },
        select: { id: true },
      },
    },
  });

  const createdLogs = [];

  for (const patient of patients) {
    const count = patient.readings.length;
    if (count < 4) {
      const remaining = 4 - count;
      const message = `Reminder for ${patient.name}: ${count}/4 readings logged on ${targetDateStr}. ${remaining} daily check-in${remaining === 1 ? '' : 's'} remaining.`;

      const log = await prisma.reminderLog.create({
        data: {
          userId: patient.id,
          date: dateObj,
          readingsCount: count,
          message,
          channel,
        },
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      createdLogs.push(log);
    }
  }

  return {
    date: targetDateStr,
    patientsChecked: patients.length,
    remindersSent: createdLogs.length,
    logs: createdLogs,
  };
}

function initReminderQueue() {
  if (process.env.NODE_ENV === 'test' || !process.env.REDIS_URL) {
    return null;
  }

  try {
    const redisUrl = process.env.REDIS_URL;
    const connection = {
      url: redisUrl,
      maxRetriesPerRequest: null,
      ...(redisUrl.startsWith('rediss://') ? { tls: {} } : {}),
    };

    reminderQueue = new Queue(QUEUE_NAME, { connection });
    reminderWorker = new Worker(
      QUEUE_NAME,
      async (job) => {
        const targetDate = job.data?.date || getTodayDateString();
        return runDailyReminderScan(targetDate, 'bullmq');
      },
      { connection }
    );

    reminderWorker.on('error', () => {
      // Redis offline in local dev without Docker — fallback execution still works
    });

    reminderQueue.on('error', () => {
      // Ignore transient queue connection warnings
    });

    // Schedule repeatable daily check at 20:00 if Redis is active
    reminderQueue
      .add(
        'daily-glucose-reminder',
        {},
        {
          repeat: { pattern: '0 20 * * *' },
          removeOnComplete: 20,
          removeOnFail: 20,
        }
      )
      .catch(() => {});
  } catch {
    reminderQueue = null;
    reminderWorker = null;
  }

  return reminderQueue;
}

async function triggerDailyReminderJob(targetDateStr = getTodayDateString()) {
  if (reminderQueue) {
    try {
      await reminderQueue.add(
        'manual-glucose-reminder',
        { date: targetDateStr },
        { removeOnComplete: 20, removeOnFail: 20 }
      );
      return runDailyReminderScan(targetDateStr, 'bullmq');
    } catch {
      // Fallback to direct scan when Redis is unavailable
    }
  }

  return runDailyReminderScan(targetDateStr, 'scheduler-fallback');
}

async function closeReminderQueue() {
  if (reminderWorker) {
    await reminderWorker.close().catch(() => {});
    reminderWorker = null;
  }
  if (reminderQueue) {
    await reminderQueue.close().catch(() => {});
    reminderQueue = null;
  }
}

module.exports = {
  QUEUE_NAME,
  initReminderQueue,
  runDailyReminderScan,
  triggerDailyReminderJob,
  closeReminderQueue,
};
