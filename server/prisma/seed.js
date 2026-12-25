require('dotenv').config();
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function toUtcDate(year, monthIndex, day) {
  return new Date(Date.UTC(year, monthIndex, day));
}

async function seedPatientReadings(userId, todayConfig, mtdPatterns, notesPool) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDay = now.getDate();

  const readingsToInsert = [];
  const slots = [
    'MORNING_FASTING',
    'AFTER_BREAKFAST',
    'AFTER_LUNCH',
    'AFTER_DINNER',
  ];

  const todayUtc = toUtcDate(currentYear, currentMonth, currentDay);
  for (const item of todayConfig) {
    readingsToInsert.push({
      userId,
      date: todayUtc,
      slot: item.slot,
      value: item.value,
      note: item.note || null,
    });
  }

  let patternIdx = 0;
  for (let day = 1; day < currentDay; day++) {
    if (day % 2 === 1 || currentDay - day <= 6) {
      const pattern = mtdPatterns[patternIdx % mtdPatterns.length];
      patternIdx += 1;
      const dateObj = toUtcDate(currentYear, currentMonth, day);
      for (let s = 0; s < slots.length; s++) {
        readingsToInsert.push({
          userId,
          date: dateObj,
          slot: slots[s],
          value: pattern[s],
          note: s === 0 ? notesPool[day % notesPool.length] : null,
        });
      }
    }
  }

  let prevYear = currentYear;
  let prevMonth = currentMonth - 1;
  if (prevMonth < 0) {
    prevMonth = 11;
    prevYear -= 1;
  }
  const daysInPrevMonth = new Date(
    Date.UTC(prevYear, prevMonth + 1, 0)
  ).getUTCDate();

  for (let day = 1; day <= daysInPrevMonth; day += 2) {
    const pattern = mtdPatterns[day % mtdPatterns.length];
    const dateObj = toUtcDate(prevYear, prevMonth, day);
    for (let s = 0; s < slots.length; s++) {
      readingsToInsert.push({
        userId,
        date: dateObj,
        slot: slots[s],
        value: pattern[s] + ((day % 3) - 1) * 4,
        note: null,
      });
    }
  }

  await prisma.reading.createMany({
    data: readingsToInsert,
    skipDuplicates: true,
  });

  return readingsToInsert.length;
}

async function main() {
  console.log('Seeding Sweety database...');

  const hashedPassword = await bcrypt.hash('Password123!', 10);

  const doctor = await prisma.user.upsert({
    where: { email: 'doctor@sweety.health' },
    update: {
      name: 'Dr. Aarav Nair',
      password: hashedPassword,
      role: 'DOCTOR',
    },
    create: {
      name: 'Dr. Aarav Nair',
      email: 'doctor@sweety.health',
      password: hashedPassword,
      role: 'DOCTOR',
    },
  });

  const demoPatient = await prisma.user.upsert({
    where: { email: 'demo@sweety.health' },
    update: {
      name: 'Maya Lin',
      password: hashedPassword,
      role: 'PATIENT',
      doctorId: doctor.id,
      fastingTargetMin: 70,
      fastingTargetMax: 100,
      postMealTargetMax: 140,
    },
    create: {
      name: 'Maya Lin',
      email: 'demo@sweety.health',
      password: hashedPassword,
      role: 'PATIENT',
      doctorId: doctor.id,
      fastingTargetMin: 70,
      fastingTargetMax: 100,
      postMealTargetMax: 140,
    },
  });

  const rohan = await prisma.user.upsert({
    where: { email: 'rohan@sweety.health' },
    update: {
      name: 'Rohan Verma',
      password: hashedPassword,
      role: 'PATIENT',
      doctorId: doctor.id,
      fastingTargetMin: 70,
      fastingTargetMax: 105,
      postMealTargetMax: 145,
    },
    create: {
      name: 'Rohan Verma',
      email: 'rohan@sweety.health',
      password: hashedPassword,
      role: 'PATIENT',
      doctorId: doctor.id,
      fastingTargetMin: 70,
      fastingTargetMax: 105,
      postMealTargetMax: 145,
    },
  });

  const ananya = await prisma.user.upsert({
    where: { email: 'ananya@sweety.health' },
    update: {
      name: 'Ananya Iyer',
      password: hashedPassword,
      role: 'PATIENT',
      doctorId: doctor.id,
      fastingTargetMin: 70,
      fastingTargetMax: 100,
      postMealTargetMax: 140,
    },
    create: {
      name: 'Ananya Iyer',
      email: 'ananya@sweety.health',
      password: hashedPassword,
      role: 'PATIENT',
      doctorId: doctor.id,
      fastingTargetMin: 70,
      fastingTargetMax: 100,
      postMealTargetMax: 140,
    },
  });

  const patientIds = [demoPatient.id, rohan.id, ananya.id];
  await prisma.reading.deleteMany({ where: { userId: { in: patientIds } } });
  await prisma.reminderLog.deleteMany({ where: { userId: { in: patientIds } } });
  await prisma.doctorNote.deleteMany({ where: { patientId: { in: patientIds } } });

  const mayaCount = await seedPatientReadings(
    demoPatient.id,
    [
      { slot: 'MORNING_FASTING', value: 94, note: 'Slept 7.5 hrs, hydrated' },
      { slot: 'AFTER_BREAKFAST', value: 132, note: 'Oatmeal + chia seeds' },
      { slot: 'AFTER_LUNCH', value: 126, note: '15 min brisk walk after lunch' },
    ],
    [
      [92, 134, 126, 118],
      [98, 142, 130, 121],
      [89, 128, 119, 112],
      [101, 149, 136, 125],
      [94, 136, 124, 115],
    ],
    ['Morning walk', 'Light dinner last night', 'Rested well', null]
  );

  const rohanCount = await seedPatientReadings(
    rohan.id,
    [
      { slot: 'MORNING_FASTING', value: 108, note: 'Late dinner yesterday' },
      { slot: 'AFTER_BREAKFAST', value: 156, note: 'Toast + coffee' },
    ],
    [
      [106, 158, 148, 138],
      [112, 165, 152, 142],
      [102, 149, 139, 132],
    ],
    ['Busy workday', null]
  );

  const ananyaCount = await seedPatientReadings(
    ananya.id,
    [{ slot: 'MORNING_FASTING', value: 132, note: 'Skipped evening medication' }],
    [
      [128, 192, 184, 168],
      [135, 204, 189, 174],
      [122, 178, 166, 158],
    ],
    ['High carb meal', 'Stressful morning']
  );

  const now = new Date();
  const todayUtc = toUtcDate(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  await prisma.reminderLog.createMany({
    data: [
      {
        userId: demoPatient.id,
        date: todayUtc,
        readingsCount: 3,
        message: `Reminder for Maya Lin: 3/4 readings logged on ${todayStr}. 1 daily check-in remaining.`,
        channel: 'bullmq',
      },
      {
        userId: rohan.id,
        date: todayUtc,
        readingsCount: 2,
        message: `Reminder for Rohan Verma: 2/4 readings logged on ${todayStr}. 2 daily check-ins remaining.`,
        channel: 'bullmq',
      },
      {
        userId: ananya.id,
        date: todayUtc,
        readingsCount: 1,
        message: `Reminder for Ananya Iyer: 1/4 readings logged on ${todayStr}. 3 daily check-ins remaining.`,
        channel: 'bullmq',
      },
    ],
  });

  await prisma.doctorNote.createMany({
    data: [
      {
        doctorId: doctor.id,
        patientId: demoPatient.id,
        message:
          'Great fasting stability this month! Keep up the 15-minute walk after lunch.',
      },
      {
        doctorId: doctor.id,
        patientId: rohan.id,
        message:
          'Post-breakfast values are slightly elevated. Try pairing toast with protein.',
      },
      {
        doctorId: doctor.id,
        patientId: ananya.id,
        message:
          'Morning fasting is trending above target. Please log all 4 slots this week for medication review.',
      },
    ],
  });

  console.log(
    `Seeded Doctor (doctor@sweety.health / Password123!) and 3 Patients:`
  );
  console.log(`- Maya Lin (demo@sweety.health / Password123!): ${mayaCount} readings`);
  console.log(`- Rohan Verma (rohan@sweety.health / Password123!): ${rohanCount} readings`);
  console.log(`- Ananya Iyer (ananya@sweety.health / Password123!): ${ananyaCount} readings`);
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = { main };
