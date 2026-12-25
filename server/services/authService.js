const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../utils/prisma');
const AppError = require('../utils/AppError');
const { invalidateUserReportCache } = require('../utils/cache');

const SALT_ROUNDS = 10;

function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'sweety-dev-secret-change-in-production';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    secret,
    { expiresIn }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'PATIENT',
    doctorId: user.doctorId || null,
    doctor: user.doctor || null,
    fastingTargetMin: user.fastingTargetMin ?? 70,
    fastingTargetMax: user.fastingTargetMax ?? 100,
    postMealTargetMax: user.postMealTargetMax ?? 140,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function registerUser({ name, email, password, role = 'PATIENT' }) {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409, {
      email: 'Email is already registered.',
    });
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role,
    },
  });

  const token = generateToken(user);
  return {
    user: sanitizeUser(user),
    token,
  };
}

async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      doctor: {
        select: { id: true, name: true, email: true },
      },
    },
  });
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = generateToken(user);
  return {
    user: sanitizeUser(user),
    token,
  };
}

async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      doctor: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  return sanitizeUser(user);
}

async function updateUserProfile(
  userId,
  { name, email, doctorId, fastingTargetMin, fastingTargetMax, postMealTargetMax }
) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.id !== userId) {
    throw new AppError('This email is already in use by another account.', 409, {
      email: 'Email is already in use.',
    });
  }

  const data = { name, email };

  if (fastingTargetMin !== undefined) data.fastingTargetMin = fastingTargetMin;
  if (fastingTargetMax !== undefined) data.fastingTargetMax = fastingTargetMax;
  if (postMealTargetMax !== undefined) data.postMealTargetMax = postMealTargetMax;

  if (doctorId !== undefined) {
    if (doctorId === null) {
      data.doctorId = null;
    } else {
      const doctor = await prisma.user.findUnique({ where: { id: doctorId } });
      if (!doctor || doctor.role !== 'DOCTOR') {
        throw new AppError('Selected doctor was not found.', 400, {
          doctorId: 'Please select a valid doctor.',
        });
      }
      data.doctorId = doctorId;
    }
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
    include: {
      doctor: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  await invalidateUserReportCache(userId);
  return sanitizeUser(updated);
}

async function getPatientCareNotes(patientId) {
  const notes = await prisma.doctorNote.findMany({
    where: { patientId },
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: {
      doctor: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return notes.map((n) => ({
    id: n.id,
    message: n.message,
    doctorName: n.doctor?.name || 'Your Care Doctor',
    doctorEmail: n.doctor?.email || null,
    createdAt: n.createdAt,
  }));
}

async function listDoctors() {
  return prisma.user.findMany({
    where: { role: 'DOCTOR' },
    select: {
      id: true,
      name: true,
      email: true,
    },
    orderBy: { name: 'asc' },
  });
}

async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400, {
      currentPassword: 'Current password is incorrect.',
    });
  }

  const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  return { message: 'Password updated successfully.' };
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  updateUserProfile,
  changeUserPassword,
  listDoctors,
  getPatientCareNotes,
};
