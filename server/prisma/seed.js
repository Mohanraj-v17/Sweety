require('dotenv').config();
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function toUtcDate(year, monthIndex, day) {
  return new Date(Date.UTC(year, monthIndex, day));
}

async function main() {
  console.log('Seeding Sweety database...');

  const demoEmail = 'demo@sweety.health';
  const hashedPassword = await bcrypt.hash('Password123!', 10);

  const demoUser = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {
      name: 'Maya Lin',
      password: hashedPassword,
    },
    create: {
      name: 'Maya Lin',
      email: demoEmail,
      password: hashedPassword,
    },
  });

  // Reset demo user readings for idempotent seeding
  await prisma.reading.deleteMany({
    where: { userId: demoUser.id },
  });

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDay = now.getDate();

  const readingsToInsert = [];

  // 1. Today's readings (3 slots filled so user can test adding the 4th slot right away)
  const todayUtc = toUtcDate(currentYear, currentMonth, currentDay);
  readingsToInsert.push(
    { userId: demoUser.id, date: todayUtc, slot: 'MORNING_FASTING', value: 96 },
    { userId: demoUser.id, date: todayUtc, slot: 'AFTER_BREAKFAST', value: 138 },
    { userId: demoUser.id, date: todayUtc, slot: 'AFTER_LUNCH', value: 129 }
  );

  // 2. Earlier days in current month
  const mtdPatterns = [
    [92, 134, 126, 118],
    [98, 146, 132, 122],
    [89, 128, 119, 112],
    [104, 158, 144, 131],
    [94, 136, 124, 115],
  ];
  const slots = [
    'MORNING_FASTING',
    'AFTER_BREAKFAST',
    'AFTER_LUNCH',
    'AFTER_DINNER',
  ];

  let patternIdx = 0;
  for (let day = 1; day < currentDay; day++) {
    // Seed most days in the month for realistic charts
    if (day % 2 === 1 || currentDay - day <= 5) {
      const pattern = mtdPatterns[patternIdx % mtdPatterns.length];
      patternIdx += 1;
      const dateObj = toUtcDate(currentYear, currentMonth, day);
      for (let s = 0; s < slots.length; s++) {
        readingsToInsert.push({
          userId: demoUser.id,
          date: dateObj,
          slot: slots[s],
          value: pattern[s],
        });
      }
    }
  }

  // 3. Entire previous calendar month (sample across the month)
  let prevYear = currentYear;
  let prevMonth = currentMonth - 1;
  if (prevMonth < 0) {
    prevMonth = 11;
    prevYear -= 1;
  }
  const daysInPrevMonth = new Date(Date.UTC(prevYear, prevMonth + 1, 0)).getUTCDate();

  for (let day = 1; day <= daysInPrevMonth; day += 2) {
    const pattern = mtdPatterns[day % mtdPatterns.length];
    const dateObj = toUtcDate(prevYear, prevMonth, day);
    for (let s = 0; s < slots.length; s++) {
      readingsToInsert.push({
        userId: demoUser.id,
        date: dateObj,
        slot: slots[s],
        value: pattern[s] + ((day % 3) - 1) * 4,
      });
    }
  }

  await prisma.reading.createMany({
    data: readingsToInsert,
    skipDuplicates: true,
  });

  console.log(
    `Seeded demo user (${demoEmail} / Password123!) with ${readingsToInsert.length} readings.`
  );
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
