import { createRequire } from 'node:module';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const require = createRequire(import.meta.url);
const request = require('supertest');

process.env.JWT_SECRET = 'test-secret-key-for-vitest-123456';
process.env.NODE_ENV = 'test';

const prisma = require('../utils/prisma');
const app = require('../app');
const { getTodayDateString } = require('../utils/dateUtils');
const { clearMemoryCache } = require('../utils/cache');

// Stateful in-memory Prisma store so Supertest exercises full Express routes,
// middleware, validators, controllers, services, transactions, caching, RBAC, and reminders.
function createInMemoryDb() {
  let users = [];
  let readings = [];
  let reminderLogs = [];
  let doctorNotes = [];
  let idSeq = 1;

  const nextId = (prefix) => `${prefix}_${idSeq++}`;
  const cloneReading = (r) => ({ ...r, date: new Date(r.date.getTime()) });

  const pickUserFields = (user, select, include) => {
    if (!user) return null;
    let base = { ...user };
    if (select) {
      base = {};
      for (const key of Object.keys(select)) {
        if (key === 'readings' && select.readings) {
          base.readings = readings
            .filter((r) => {
              if (r.userId !== user.id) return false;
              if (select.readings.where?.date) {
                return r.date.getTime() === select.readings.where.date.getTime();
              }
              return true;
            })
            .map(cloneReading);
        } else if (select[key]) {
          base[key] = user[key];
        }
      }
    }
    if (include?.doctor) {
      const doc = users.find((u) => u.id === user.doctorId) || null;
      base.doctor = doc
        ? { id: doc.id, name: doc.name, email: doc.email }
        : null;
    }
    return base;
  };

  const dbOps = {
    user: {
      findUnique: async ({ where, select, include }) => {
        const user = users.find((u) =>
          where.id ? u.id === where.id : u.email === where.email
        );
        return pickUserFields(user, select, include);
      },
      findMany: async ({ where = {}, select }) => {
        return users
          .filter((u) => {
            if (where.role && u.role !== where.role) return false;
            if (where.doctorId !== undefined && u.doctorId !== where.doctorId) {
              return false;
            }
            return true;
          })
          .map((u) => pickUserFields(u, select));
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
          role: data.role || 'PATIENT',
          doctorId: data.doctorId || null,
          fastingTargetMin: data.fastingTargetMin ?? 70,
          fastingTargetMax: data.fastingTargetMax ?? 100,
          postMealTargetMax: data.postMealTargetMax ?? 140,
          createdAt: now,
          updatedAt: now,
        };
        users.push(user);
        return { ...user };
      },
      update: async ({ where, data, include }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) {
          const err = new Error('Record not found');
          err.code = 'P2025';
          throw err;
        }
        users[idx] = { ...users[idx], ...data, updatedAt: new Date() };
        return pickUserFields(users[idx], null, include);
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
          note: data.note || null,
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
    reminderLog: {
      create: async ({ data, include }) => {
        const log = {
          id: nextId('rem'),
          userId: data.userId,
          date: new Date(data.date.getTime()),
          readingsCount: data.readingsCount,
          message: data.message,
          channel: data.channel || 'bullmq',
          createdAt: new Date(),
        };
        reminderLogs.push(log);
        const user = include?.user
          ? users.find((u) => u.id === data.userId)
          : null;
        return {
          ...log,
          ...(user ? { user: { id: user.id, name: user.name, email: user.email } } : {}),
        };
      },
      findMany: async ({ where = {}, include }) => {
        return reminderLogs
          .filter((l) => {
            if (where.userId?.in && !where.userId.in.includes(l.userId)) {
              return false;
            }
            return true;
          })
          .map((l) => {
            const user = include?.user
              ? users.find((u) => u.id === l.userId)
              : null;
            return {
              ...l,
              ...(user
                ? { user: { id: user.id, name: user.name, email: user.email } }
                : {}),
            };
          });
      },
    },
    doctorNote: {
      create: async ({ data, include }) => {
        const note = {
          id: nextId('dn'),
          doctorId: data.doctorId,
          patientId: data.patientId,
          message: data.message,
          createdAt: new Date(),
        };
        doctorNotes.push(note);
        const doctor = include?.doctor
          ? users.find((u) => u.id === data.doctorId)
          : null;
        return {
          ...note,
          ...(doctor
            ? { doctor: { id: doctor.id, name: doctor.name, email: doctor.email } }
            : {}),
        };
      },
      findMany: async ({ where = {}, include }) => {
        return doctorNotes
          .filter((n) => !where.patientId || n.patientId === where.patientId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((n) => {
            const doctor = include?.doctor
              ? users.find((u) => u.id === n.doctorId)
              : null;
            return {
              ...n,
              ...(doctor
                ? { doctor: { id: doctor.id, name: doctor.name, email: doctor.email } }
                : {}),
            };
          });
      },
    },
  };

  return {
    reset: () => {
      users = [];
      readings = [];
      reminderLogs = [];
      doctorNotes = [];
      idSeq = 1;
    },
    dbOps,
  };
}

const memDb = createInMemoryDb();

function attachPrismaSpies() {
  vi.spyOn(prisma.user, 'findUnique').mockImplementation(memDb.dbOps.user.findUnique);
  vi.spyOn(prisma.user, 'findMany').mockImplementation(memDb.dbOps.user.findMany);
  vi.spyOn(prisma.user, 'create').mockImplementation(memDb.dbOps.user.create);
  vi.spyOn(prisma.user, 'update').mockImplementation(memDb.dbOps.user.update);

  vi.spyOn(prisma.reading, 'findUnique').mockImplementation(memDb.dbOps.reading.findUnique);
  vi.spyOn(prisma.reading, 'findMany').mockImplementation(memDb.dbOps.reading.findMany);
  vi.spyOn(prisma.reading, 'create').mockImplementation(memDb.dbOps.reading.create);
  vi.spyOn(prisma.reading, 'update').mockImplementation(memDb.dbOps.reading.update);
  vi.spyOn(prisma.reading, 'delete').mockImplementation(memDb.dbOps.reading.delete);

  vi.spyOn(prisma.reminderLog, 'create').mockImplementation(memDb.dbOps.reminderLog.create);
  vi.spyOn(prisma.reminderLog, 'findMany').mockImplementation(memDb.dbOps.reminderLog.findMany);

  if (prisma.doctorNote) {
    vi.spyOn(prisma.doctorNote, 'create').mockImplementation(memDb.dbOps.doctorNote.create);
    vi.spyOn(prisma.doctorNote, 'findMany').mockImplementation(memDb.dbOps.doctorNote.findMany);
  } else {
    prisma.doctorNote = memDb.dbOps.doctorNote;
  }

  vi.spyOn(prisma, '$transaction').mockImplementation(async (callback) => {
    return callback(memDb.dbOps);
  });
}

describe('Sweety Backend API', () => {
  beforeEach(() => {
    memDb.reset();
    clearMemoryCache();
    attachPrismaSpies();
  });

  async function registerAndLogin(
    name = 'Alice Morgan',
    email = 'alice@sweety.health',
    password = 'Password123!',
    role = 'PATIENT'
  ) {
    const res = await request(app).post('/api/auth/register').send({
      name,
      email,
      password,
      confirmPassword: password,
      role,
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
      expect(regRes.body.data.user.role).toBe('PATIENT');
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
    it('validates whole numbers, range 40-600, slots, notes, and no future dates', async () => {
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

      // Slot-specific duplicate error + optional note check
      const createdLunch = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({
          date: today,
          slot: 'AFTER_LUNCH',
          value: 130,
          note: 'Brown rice bowl',
        });
      expect(createdLunch.status).toBe(201);
      expect(createdLunch.body.data.reading.note).toBe('Brown rice bowl');

      const dupSlotRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'AFTER_LUNCH', value: 135 });
      expect(dupSlotRes.status).toBe(409);
      expect(dupSlotRes.body.message).toBe(
        'You already have an After Lunch reading for this date.'
      );
    });

    it('enforces max 4 readings/day, concurrent limits, and pagination', async () => {
      const { token } = await registerAndLogin();
      const today = getTodayDateString();

      const slots = [
        'MORNING_FASTING',
        'AFTER_BREAKFAST',
        'AFTER_LUNCH',
        'AFTER_DINNER',
      ];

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

  describe('Reports, Caching & Clinical Insights', () => {
    it('computes daily, month-to-date, monthly reports, insights, and invalidates cache on mutation', async () => {
      const { token } = await registerAndLogin();

      const seedEntries = [
        { date: '2025-12-05', slot: 'MORNING_FASTING', value: 95 },
        { date: '2025-12-20', slot: 'AFTER_LUNCH', value: 145 },
        { date: '2026-01-02', slot: 'MORNING_FASTING', value: 101 },
        { date: '2026-01-15', slot: 'MORNING_FASTING', value: 100 },
        { date: '2026-01-15', slot: 'AFTER_BREAKFAST', value: 142 },
        { date: '2026-01-15', slot: 'AFTER_LUNCH', value: 130 },
        { date: '2026-01-20', slot: 'AFTER_DINNER', value: 200 },
      ];

      for (const entry of seedEntries) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send(entry);
        expect(res.status).toBe(201);
      }

      // First hit -> MISS, second hit -> HIT
      const dailyMiss = await request(app)
        .get('/api/reports/daily?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);
      expect(dailyMiss.status).toBe(200);
      expect(dailyMiss.headers['x-cache']).toBe('MISS');
      expect(dailyMiss.body.data.report).toMatchObject({
        date: '2026-01-15',
        highest: 142,
        lowest: 100,
        average: 124,
        total: 3,
      });

      const dailyHit = await request(app)
        .get('/api/reports/daily?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);
      expect(dailyHit.status).toBe(200);
      expect(dailyHit.headers['x-cache']).toBe('HIT');

      // Mutating a reading clears report cache for this user
      const addFourth = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-01-15', slot: 'AFTER_DINNER', value: 120 });
      expect(addFourth.status).toBe(201);

      const dailyAfterInvalidate = await request(app)
        .get('/api/reports/daily?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);
      expect(dailyAfterInvalidate.headers['x-cache']).toBe('MISS');
      expect(dailyAfterInvalidate.body.data.report.total).toBe(4);

      const mtdRes = await request(app)
        .get('/api/reports/month-to-date?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);
      expect(mtdRes.status).toBe(200);
      // (101 + 100 + 142 + 130 + 120) / 5 = 118.6
      expect(mtdRes.body.data.report).toMatchObject({
        startDate: '2026-01-01',
        endDate: '2026-01-15',
        highest: 142,
        lowest: 100,
        average: 118.6,
        total: 5,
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

      const insightsRes = await request(app)
        .get('/api/reports/insights?date=2026-01-15')
        .set('Authorization', `Bearer ${token}`);
      expect(insightsRes.status).toBe(200);
      expect(insightsRes.body.data.insights.estimatedA1c).toBeGreaterThan(0);
      expect(insightsRes.body.data.insights.timeInRangePct).toBeTypeOf('number');
    });
  });

  describe('Doctor Role & Reminder Job', () => {
    it('enforces doctor RBAC, patient assignment isolation, and daily reminder scan', async () => {
      const doctorA = await registerAndLogin(
        'Dr. Aarav',
        'dr.aarav@sweety.health',
        'Password123!',
        'DOCTOR'
      );
      const doctorB = await registerAndLogin(
        'Dr. Meera',
        'dr.meera@sweety.health',
        'Password123!',
        'DOCTOR'
      );
      const patient = await registerAndLogin(
        'Maya Lin',
        'maya.p@sweety.health',
        'Password123!',
        'PATIENT'
      );

      // Patient cannot access doctor portal routes
      const patientForbidden = await request(app)
        .get('/api/doctor/patients')
        .set('Authorization', `Bearer ${patient.token}`);
      expect(patientForbidden.status).toBe(403);

      // Patient assigns Doctor A via profile
      const assignRes = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${patient.token}`)
        .send({
          name: 'Maya Lin',
          email: 'maya.p@sweety.health',
          doctorId: doctorA.user.id,
        });
      expect(assignRes.status).toBe(200);
      expect(assignRes.body.data.user.doctorId).toBe(doctorA.user.id);

      // Patient logs 1 reading today (< 4)
      const today = getTodayDateString();
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${patient.token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 94 });

      // Doctor A sees Maya and her reports
      const docPatients = await request(app)
        .get('/api/doctor/patients')
        .set('Authorization', `Bearer ${doctorA.token}`);
      expect(docPatients.status).toBe(200);
      expect(docPatients.body.data.patients).toHaveLength(1);
      expect(docPatients.body.data.patients[0].todayCount).toBe(1);

      const docReport = await request(app)
        .get(`/api/doctor/patients/${patient.user.id}/reports?date=${today}`)
        .set('Authorization', `Bearer ${doctorA.token}`);
      expect(docReport.status).toBe(200);
      expect(docReport.body.data.daily.total).toBe(1);

      // Doctor B is NOT assigned to Maya -> 403 Forbidden
      const docBForbidden = await request(app)
        .get(`/api/doctor/patients/${patient.user.id}/reports?date=${today}`)
        .set('Authorization', `Bearer ${doctorB.token}`);
      expect(docBForbidden.status).toBe(403);

      // Trigger daily reminder scan for Doctor A's patients (< 4 readings)
      const runRem = await request(app)
        .post(`/api/doctor/reminders/run?date=${today}`)
        .set('Authorization', `Bearer ${doctorA.token}`);
      expect(runRem.status).toBe(200);
      expect(runRem.body.data.remindersSent).toBe(1);
      expect(runRem.body.data.logs[0].readingsCount).toBe(1);

      // Doctor A sends care note & updates custom targets; Doctor B blocked
      const noteRes = await request(app)
        .post(`/api/doctor/patients/${patient.user.id}/notes`)
        .set('Authorization', `Bearer ${doctorA.token}`)
        .send({ message: 'Keep up morning walks.' });
      expect(noteRes.status).toBe(201);

      const patientNotes = await request(app)
        .get('/api/auth/care-notes')
        .set('Authorization', `Bearer ${patient.token}`);
      expect(patientNotes.status).toBe(200);
      expect(patientNotes.body.data.notes[0].message).toBe(
        'Keep up morning walks.'
      );

      const targetRes = await request(app)
        .put(`/api/doctor/patients/${patient.user.id}/targets`)
        .set('Authorization', `Bearer ${doctorA.token}`)
        .send({
          fastingTargetMin: 75,
          fastingTargetMax: 110,
          postMealTargetMax: 150,
        });
      expect(targetRes.status).toBe(200);
      expect(targetRes.body.data.targets.fastingTargetMax).toBe(110);

      const docBNoteForbidden = await request(app)
        .post(`/api/doctor/patients/${patient.user.id}/notes`)
        .set('Authorization', `Bearer ${doctorB.token}`)
        .send({ message: 'Unauthorized note' });
      expect(docBNoteForbidden.status).toBe(403);
    });
  });

  describe('AI Smart Logger & Clinical Q&A', () => {
    it('parses natural language glucose input and answers patient questions', async () => {
      const { token } = await registerAndLogin('Maya AI', 'ai@sweety.health');
      const today = getTodayDateString();

      const parseRes = await request(app)
        .post('/api/ai/parse-reading')
        .set('Authorization', `Bearer ${token}`)
        .send({ text: '138 after lunch brown rice and walk' });
      expect(parseRes.status).toBe(200);
      expect(parseRes.body.data.parsed).toMatchObject({
        value: 138,
        slot: 'AFTER_LUNCH',
        date: today,
      });

      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'MORNING_FASTING', value: 92 });

      const askRes = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${token}`)
        .send({ question: 'How is my fasting trend?' });
      expect(askRes.status).toBe(200);
      expect(askRes.body.data.answer).toMatch(/92 mg\/dL/);

      const evalNumRes = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${token}`)
        .send({ question: 'Is 165 normal after lunch?' });
      expect(evalNumRes.status).toBe(200);
      expect(evalNumRes.body.data.answer).toMatch(/165 mg\/dL.*elevated/i);

      const todayAskRes = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${token}`)
        .send({ question: 'How many readings did I log today?' });
      expect(todayAskRes.status).toBe(200);
      expect(todayAskRes.body.data.answer).toMatch(/1\/4 readings/);

      const foodAskRes = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${token}`)
        .send({ question: 'What should I eat for breakfast?' });
      expect(foodAskRes.status).toBe(200);
      expect(foodAskRes.body.data.answer).toMatch(/protein|fiber|idli|oats/i);

      const normalAskRes = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${token}`)
        .send({ question: 'What is normal sugar level?' });
      expect(normalAskRes.status).toBe(200);
      expect(normalAskRes.body.data.answer).toMatch(/70–100 mg\/dL/);

      const weekAskRes = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${token}`)
        .send({ question: 'Last 7 days average' });
      expect(weekAskRes.status).toBe(200);
      expect(weekAskRes.body.data.answer).toMatch(/last 7 days.*92 mg\/dL/i);

      // Follow-up conversational memory resolving "that" from prior turn
      const firstSlotTurn = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${token}`)
        .send({ question: 'How is my morning fasting average?' });
      expect(firstSlotTurn.status).toBe(200);

      const followUpRes = await request(app)
        .post('/api/ai/ask')
        .set('Authorization', `Bearer ${token}`)
        .send({
          question: 'How do I lower that?',
          history: [
            {
              question: 'How is my morning fasting average?',
              answer: firstSlotTurn.body.data.answer,
            },
          ],
        });
      expect(followUpRes.status).toBe(200);
      expect(followUpRes.body.data.answer).toMatch(/Morning \(Fasting\)/i);
    });
  });

  describe('Swagger Docs & Bulk CSV Import', () => {
    it('serves OpenAPI specification and imports valid batch readings with deduplication', async () => {
      const specRes = await request(app).get('/api/openapi.json');
      expect(specRes.status).toBe(200);
      expect(specRes.body.openapi).toBe('3.0.3');

      const docsRes = await request(app).get('/api/docs/');
      expect(docsRes.status).toBe(200);

      const { token } = await registerAndLogin('Bulk User', 'bulk@sweety.health');
      const today = getTodayDateString();

      const importRes = await request(app)
        .post('/api/readings/import')
        .set('Authorization', `Bearer ${token}`)
        .send({
          readings: [
            { date: today, slot: 'Morning (Fasting)', value: 94, note: 'Walked 20 mins' },
            { date: today, slot: 'After Lunch', value: 138, note: 'White rice' },
            { date: today, slot: 'Morning (Fasting)', value: 99, note: 'Duplicate slot' },
            { date: today, slot: 'After Dinner', value: 900, note: 'Invalid value' },
          ],
        });

      expect(importRes.status).toBe(200);
      expect(importRes.body.data.importedCount).toBe(2);
      expect(importRes.body.data.skippedCount).toBe(2);

      const insightsRes = await request(app)
        .get(`/api/reports/insights?date=${today}`)
        .set('Authorization', `Bearer ${token}`);
      expect(insightsRes.status).toBe(200);
      expect(insightsRes.body.data.insights.noteCorrelations.length).toBeGreaterThan(0);
    });
  });
});
