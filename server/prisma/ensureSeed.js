require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { main: runSeed } = require('./seed');

const prisma = new PrismaClient();

async function ensureSeed() {
  const userCount = await prisma.user.count();
  if (userCount === 0) {
    console.log('Empty database detected — running initial demo seed...');
    await runSeed();
  } else {
    console.log(`Database already has ${userCount} user(s) — skipping demo seed.`);
  }
}

ensureSeed()
  .catch((err) => {
    console.error('Ensure seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
