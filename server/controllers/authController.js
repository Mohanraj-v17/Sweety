const authService = require('../services/authService');

async function register(req, res, next) {
  try {
    const result = await authService.registerUser(req.validatedBody);
    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.validatedBody);
    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await authService.updateUserProfile(
      req.user.id,
      req.validatedBody
    );
    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user },
    });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const result = await authService.changeUserPassword(
      req.user.id,
      req.validatedBody
    );
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    return next(err);
  }
}

async function getDoctors(req, res, next) {
  try {
    const doctors = await authService.listDoctors();
    return res.status(200).json({
      success: true,
      data: { doctors },
    });
  } catch (err) {
    return next(err);
  }
}

async function getCareNotes(req, res, next) {
  try {
    const notes = await authService.getPatientCareNotes(req.user.id);
    return res.status(200).json({
      success: true,
      data: { notes },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  me,
  updateProfile,
  changePassword,
  getDoctors,
  getCareNotes,
};
