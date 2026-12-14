import { createRequire } from 'node:module';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const require = createRequire(import.meta.url);
const request = require('supertest');

process.env.JWT_SECRET = 'test-secret-key-for-vitest-123456';
process.env.NODE_ENV = 'test';

const prisma = require('../utils/prisma');
const app = require('../app');
const { getTodayDateString } = require('../utils/dateUtils');

// Stateful in-memory Prisma store so Supertest exercises full Express routes,
// middleware, validators, controllers, services, transactions, and error handling.
function createInMemoryDb() {
  let users = [];
  let readings = [];
  let idSeq = 1;

  const nextId = (prefix) => `${prefix}_${idSeq++}`;

  const cloneReading = (r) => ({ ...r, date: new Date(r.date.getTime()) });

  const dbOps = {
    user: {
      findUnique: async ({ where, select }) => {
        const user = users.find((u) =>
          where.id ? u.id === where.id : u.email === where.email
        );
        if (!user) return null;
        if (!select) return { ...user };
        const picked = {};
        for (const key of Object.keys(select)) {
          if (select[key]) picked[key] = user[key];
        }
        return picked;
      },
      create: async ({ data }) => {
        if (users.some((u) => u.email === data.email)) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          err.meta = { target: ['email'] };
          throw err;
        }
        const now = new Date();
        const user = {
          id: nextId('usr'),
          name: data.name,
          email: data.email,
          password: data.password,
          createdAt: now,
          updatedAt: now,
        };
        users.push(user);
        return { ...user };
      },
      update: async ({ where, data }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) {
          const err = new Error('Record not found');
          err.code = 'P2025';
          throw err;
        }
        users[idx] = { ...users[idx], ...data, updatedAt: new Date() };
        return { ...users[idx] };
      },
    },
    reading: {
      findUnique: async ({ where }) => {
        const found = readings.find((r) => r.id === where.id);
        return found ? cloneReading(found) : null;
      },
      findMany: async ({ where = {} }) => {
        return readings
          .filter((r) => {
            if (where.userId && r.userId !== where.userId) return false;
            if (where.slot && r.slot !== where.slot) return false;
            if (where.date) {
              const rTime = r.date.getTime();
              if (where.date instanceof Date) {
                if (rTime !== where.date.getTime()) return false;
              } else {
                if (where.date.gte && rTime < where.date.gte.getTime()) return false;
                if (where.date.lte && rTime > where.date.lte.getTime()) return false;
              }
            }
            return true;
          })
          .map(cloneReading);
      },
      create: async ({ data }) => {
        const duplicate = readings.some(
          (r) =>
            r.userId === data.userId &&
            r.date.getTime() === data.date.getTime() &&
            r.slot === data.slot
        );
        if (duplicate) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          err.meta = { target: ['userId', 'date', 'slot'] };
          throw err;
        }
        const now = new Date();
        const reading = {
          id: nextId('rdg'),
          userId: data.userId,
          date: new Date(data.date.getTime()),
          slot: data.slot,
          value: data.value,
          createdAt: now,
          updatedAt: now,
        };
        readings.push(reading);
        return cloneReading(reading);
      },
      update: async ({ where, data }) => {
        const idx = readings.findIndex((r) => r.id === where.id);
        if (idx === -1) {
          const err = new Error('Record not found');
          err.code = 'P2025';
          throw err;
        }
        const target = { ...readings[idx], ...data, updatedAt: new Date() };
        const duplicate = readings.some(
          (r, i) =>
            i !== idx &&
            r.userId === target.userId &&
            r.date.getTime() === target.date.getTime() &&
            r.slot === target.slot
        );
        if (duplicate) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          err.meta = { target: ['userId', 'date', 'slot'] };
          throw err;
        }
        readings[idx] = target;
        return cloneReading(target);
      },
      delete: async ({ where }) => {
        const idx = readings.findIndex((r) => r.id === where.id);
        if (idx === -1) {
          const err = new Error('Record not found');
          err.code = 'P2025';
          throw err;
        }
        const [removed] = readings.splice(idx, 1);
        return cloneReading(removed);
      },
    },
  };

  return {
    reset: () => {
      users = [];
      readings = [];
      idSeq = 1;
    },
    dbOps,
  };
}

const memDb = createInMemoryDb();

function attachPrismaSpies() {
  vi.spyOn(prisma.user, 'findUnique').mockImplementation(memDb.dbOps.user.findUnique);
  vi.spyOn(prisma.user, 'create').mockImplementation(memDb.dbOps.user.create);
  vi.spyOn(prisma.user, 'update').mockImplementation(memDb.dbOps.user.update);

  vi.spyOn(prisma.reading, 'findUnique').mockImplementation(memDb.dbOps.reading.findUnique);
  vi.spyOn(prisma.reading, 'findMany').mockImplementation(memDb.dbOps.reading.findMany);
  vi.spyOn(prisma.reading, 'create').mockImplementation(memDb.dbOps.reading.create);
  vi.spyOn(prisma.reading, 'update').mockImplementation(memDb.dbOps.reading.update);
  vi.spyOn(prisma.reading, 'delete').mockImplementation(memDb.dbOps.reading.delete);

  vi.spyOn(prisma, '$transaction').mockImplementation(async (callback) => {
    return callback(memDb.dbOps);
  });
}

describe('Sweety Backend API', () => {
  beforeEach(() => {
    memDb.reset();
    attachPrismaSpies();
  });

  async function registerAndLogin(
    name = 'Alice Morgan',
    email = 'alice@sweety.health',
    password = 'Password123!'
  ) {
    const res = await request(app).post('/api/auth/register').send({
      name,
      email,
      password,
      confirmPassword: password,
    });
    return res.body.data;
  }

  describe('Health & Auth', () => {
    it('GET /api/health returns 200 OK', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });

    it('registers a user, prevents duplicate email, and logs in', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Maya Lin',
        email: 'maya@sweety.health',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
      expect(regRes.status).toBe(201);
      expect(regRes.body.data.token).toBeTruthy();
      expect(regRes.body.data.user.email).toBe('maya@sweety.health');
      expect(regRes.body.data.user.password).toBeUndefined();

      const dupRes = await request(app).post('/api/auth/register').send({
        name: 'Maya Lin',
        email: 'maya@sweety.health',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
      expect(dupRes.status).toBe(409);

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'maya@sweety.health',
        password: 'Password123!',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.token).toBeTruthy();

      const badLoginRes = await request(app).post('/api/auth/login').send({
        email: 'maya@sweety.health',
        password: 'WrongPassword!',
      });
      expect(badLoginRes.status).toBe(401);
    });

    it('protects /api/auth/me and updates profile and password', async () => {
      const unauth = await request(app).get('/api/auth/me');
      expect(unauth.status).toBe(401);

      const { token } = await registerAndLogin();
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe('alice@sweety.health');

      const updateRes = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Alice Updated', email: 'alice2@sweety.health' });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.user.name).toBe('Alice Updated');

      const pwdRes = await request(app)
        .put('/api/auth/password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: 'Password123!',
          newPassword: 'NewPassword456!',
          confirmPassword: 'NewPassword456!',
        });
      expect(pwdRes.status).toBe(200);

      const loginNew = await request(app).post('/api/auth/login').send({
        email: 'alice2@sweety.health',
        password: 'NewPassword456!',
      });
      expect(loginNew.status).toBe(200);
    });
  });

  describe('Readings CRUD & Validation', () => {
    it('validates whole numbers, range 40-600, slots, and no future dates', async () => {
      const { token } = await registerAndLogin();
      const today = getTodayDateString();

      const decimalRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 110.5 });
      expect(decimalRes.status).toBe(400);
      expect(decimalRes.body.errors.value).toMatch(/whole number/i);

      const lowRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 39 });
      expect(lowRes.status).toBe(400);

      const highRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 601 });
      expect(highRes.status).toBe(400);

      const futureDate = '2099-12-31';
      const futureRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: futureDate, slot: 'MORNING_FASTING', value: 105 });
      expect(futureRes.status).toBe(400);
      expect(futureRes.body.errors.date).toMatch(/future/i);

      // Slot-specific duplicate error check
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'AFTER_LUNCH', value: 130 });
      const dupSlotRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'AFTER_LUNCH', value: 135 });
      expect(dupSlotRes.status).toBe(409);
      expect(dupSlotRes.body.message).toBe(
        'You already have an After Lunch reading for this date.'
      );
    });

    it('enforces max 4 readings/day and 1 reading per slot even on concurrent requests', async () => {
      const { token } = await registerAndLogin();
      const today = getTodayDateString();

      const slots = [
        'MORNING_FASTING',
        'AFTER_BREAKFAST',
        'AFTER_LUNCH',
        'AFTER_DINNER',
      ];

      // Concurrent creation of all 4 slots + 1 duplicate slot
      const responses = await Promise.all([
        ...slots.map((slot, idx) =>
          request(app)
            .post('/api/readings')
            .set('Authorization', `Bearer ${token}`)
            .send({ date: today, slot, value: 100 + idx * 10 })
        ),
        request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date: today, slot: 'MORNING_FASTING', value: 115 }),
      ]);

      const created = responses.filter((r) => r.status === 201);
      const rejected = responses.filter((r) => r.status === 409 || r.status === 400);
      expect(created).toHaveLength(4);
      expect(rejected).toHaveLength(1);

      const listRes = await request(app)
        .get(`/api/readings?date=${today}`)
        .set('Authorization', `Bearer ${token}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.readings).toHaveLength(4);

      const pagedRes = await request(app)
        .get(`/api/readings?date=${today}&page=1&limit=2`)
        .set('Authorization', `Bearer ${token}`);
      expect(pagedRes.status).toBe(200);
      expect(pagedRes.body.data.readings).toHaveLength(2);
      expect(pagedRes.body.data.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 4,
        totalPages: 2,
      });
    });

    it('isolates readings per user and supports edit and delete', async () => {
      const userA = await registerAndLogin('User A', 'a@sweety.health');
      const userB = await registerAndLogin('User B', 'b@sweety.health');
      const today = getTodayDateString();

      const createRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 98 });
      expect(createRes.status).toBe(201);
      const readingId = createRes.body.data.reading.id;

      // User B cannot read, update, or delete User A's reading
      const getOther = await request(app)
        .get(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(getOther.status).toBe(403);

      const putOther = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.token}`)
        .send({ value: 120 });
      expect(putOther.status).toBe(403);

      const delOther = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.token}`);
      expect(delOther.status).toBe(403);

      // User A updates and deletes reading
      const putRes = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ value: 105, slot: 'AFTER_BREAKFAST' });
      expect(putRes.status).toBe(200);
      expect(putRes.body.data.reading.value).toBe(105);
      expect(putRes.body.data.reading.slot).toBe('AFTER_BREAKFAST');

      const delRes = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(delRes.status).toBe(200);
    });
  });

  describe('Reports', () => {
    it('computes daily, month-to-date, and previous monthly reports with 1-decimal averages', async () => {
      const { token } = await registerAndLogin();

      const seedEntries = [
        // Previous month (December 2025 when querying 2026-01-15)
        { date: '2025-12-05', slot: 'MORNING_FASTING', value: 95 },
        { date: '2025-12-20', slot: 'AFTER_LUNCH', value: 145 },
        // Month-to-date (Jan 2026 up to Jan 15)
        { date: '2026-01-02', slot: 'MORNING_FASTING', value: 101 },
        { date: '2026-01-15', slot: 'MORNING_FASTING', value: 100 },
        { date: '2026-01-15', slot: 'AFTER_BREAKFAST', value: 142 },
        { date: '2026-01-15', slot: 'AFTER_LUNCH', value: 130 },
        // Later in Jan (should NOT be in Jan 15 MTD)
        { date: '2026-01-20', slot: 'AFTER_DINNER', value: 200 },
      ];

      for (const entry of seedEntries) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send(entry);
        expect(res.status).toBe(201);
      }

      const dailyRes = await request(app)
        .get('/api/reports/daily?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);
      expect(dailyRes.status).toBe(200);
      expect(dailyRes.body.data.report).toMatchObject({
        date: '2026-01-15',
        highest: 142,
        lowest: 100,
        average: 124,
        total: 3,
      });

      const mtdRes = await request(app)
        .get('/api/reports/month-to-date?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);
      expect(mtdRes.status).toBe(200);
      // (101 + 100 + 142 + 130) / 4 = 118.25 -> 118.3
      expect(mtdRes.body.data.report).toMatchObject({
        startDate: '2026-01-01',
        endDate: '2026-01-15',
        highest: 142,
        lowest: 100,
        average: 118.3,
        total: 4,
      });

      const prevMonthRes = await request(app)
        .get('/api/reports/monthly?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);
      expect(prevMonthRes.status).toBe(200);
      expect(prevMonthRes.body.data.report).toMatchObject({
        month: '2025-12',
        monthLabel: 'December 2025',
        startDate: '2025-12-01',
        endDate: '2025-12-31',
        highest: 145,
        lowest: 95,
        average: 120,
        total: 2,
      });

      // Empty date report
      const emptyDaily = await request(app)
        .get('/api/reports/daily?date=2024-05-01')
        .set('Authorization', `Bearer ${token}`);
      expect(emptyDaily.status).toBe(200);
      expect(emptyDaily.body.data.report).toMatchObject({
        total: 0,
        highest: null,
        lowest: null,
        average: null,
      });
    });
  });
});
