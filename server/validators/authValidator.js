const AppError = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = ['PATIENT', 'DOCTOR'];

function validateRegister(req, res, next) {
  const { name, email, password, confirmPassword, role } = req.body || {};
  const errors = {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters long.';
  } else if (name.trim().length > 100) {
    errors.name = 'Full name must not exceed 100 characters.';
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  if (typeof password !== 'string' || password.length < 6) {
    errors.password = 'Password must be at least 6 characters long.';
  } else if (password.length > 128) {
    errors.password = 'Password must not exceed 128 characters.';
  }

  if (confirmPassword !== undefined && confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (role !== undefined && !VALID_ROLES.includes(role)) {
    errors.role = 'Role must be either PATIENT or DOCTOR.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role: role || 'PATIENT',
  };

  return next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body || {};
  const errors = {};

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    email: email.trim().toLowerCase(),
    password,
  };

  return next();
}

function validateTargetFields(body, errors, validated) {
  const { fastingTargetMin, fastingTargetMax, postMealTargetMax } = body || {};

  if (fastingTargetMin !== undefined) {
    const min = Number(fastingTargetMin);
    if (!Number.isInteger(min) || min < 50 || min > 120) {
      errors.fastingTargetMin =
        'Fasting minimum target must be a whole number between 50 and 120 mg/dL.';
    } else {
      validated.fastingTargetMin = min;
    }
  }

  if (fastingTargetMax !== undefined) {
    const max = Number(fastingTargetMax);
    if (!Number.isInteger(max) || max < 80 || max > 180) {
      errors.fastingTargetMax =
        'Fasting maximum target must be a whole number between 80 and 180 mg/dL.';
    } else {
      validated.fastingTargetMax = max;
    }
  }

  if (
    validated.fastingTargetMin !== undefined &&
    validated.fastingTargetMax !== undefined &&
    validated.fastingTargetMin >= validated.fastingTargetMax
  ) {
    errors.fastingTargetMax =
      'Fasting maximum target must be greater than fasting minimum.';
  }

  if (postMealTargetMax !== undefined) {
    const pm = Number(postMealTargetMax);
    if (!Number.isInteger(pm) || pm < 100 || pm > 260) {
      errors.postMealTargetMax =
        'Post-meal maximum target must be a whole number between 100 and 260 mg/dL.';
    } else {
      validated.postMealTargetMax = pm;
    }
  }
}

function validateUpdateProfile(req, res, next) {
  const { name, email, doctorId } = req.body || {};
  const errors = {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters long.';
  } else if (name.trim().length > 100) {
    errors.name = 'Full name must not exceed 100 characters.';
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  if (doctorId !== undefined && doctorId !== null && typeof doctorId !== 'string') {
    errors.doctorId = 'Invalid doctor assignment.';
  }

  const validated = {
    name: typeof name === 'string' ? name.trim() : '',
    email: typeof email === 'string' ? email.trim().toLowerCase() : '',
    ...(doctorId !== undefined ? { doctorId: doctorId || null } : {}),
  };

  validateTargetFields(req.body, errors, validated);

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = validated;
  return next();
}

function validateChangePassword(req, res, next) {
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  const errors = {};

  if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
    errors.currentPassword = 'Current password is required.';
  }

  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    errors.newPassword = 'New password must be at least 6 characters long.';
  } else if (newPassword.length > 128) {
    errors.newPassword = 'New password must not exceed 128 characters.';
  }

  if (confirmPassword !== undefined && confirmPassword !== newPassword) {
    errors.confirmPassword = 'New passwords do not match.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    currentPassword,
    newPassword,
  };

  return next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateChangePassword,
  validateTargetFields,
};
