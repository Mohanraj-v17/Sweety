const AppError = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegister(req, res, next) {
  const { name, email, password, confirmPassword } = req.body || {};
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

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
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

function validateUpdateProfile(req, res, next) {
  const { name, email } = req.body || {};
  const errors = {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters long.';
  } else if (name.trim().length > 100) {
    errors.name = 'Full name must not exceed 100 characters.';
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Validation failed', 400, errors));
  }

  req.validatedBody = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
  };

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
};
