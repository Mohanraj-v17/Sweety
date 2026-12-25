require('dotenv').config();
const app = require('./app');
const prisma = require('./utils/prisma');
const { closeCache } = require('./utils/cache');
const { initReminderQueue, closeReminderQueue } = require('./jobs/reminderQueue');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();
    initReminderQueue();

    const server = app.listen(PORT, () => {
      console.log(`Sweety API server running on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      console.log('Shutting down gracefully...');
      server.close(async () => {
        await closeReminderQueue();
        await closeCache();
        await prisma.$disconnect();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
