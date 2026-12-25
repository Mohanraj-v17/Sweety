const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateChangePassword,
} = require('../validators/authValidator');

const router = express.Router();

router.post('/register', validateRegister, authController.register);
router.post('/login', validateLogin, authController.login);
router.get('/me', authenticate, authController.me);
router.put('/me', authenticate, validateUpdateProfile, authController.updateProfile);
router.put(
  '/password',
  authenticate,
  validateChangePassword,
  authController.changePassword
);
router.get('/doctors', authenticate, authController.getDoctors);
router.get('/care-notes', authenticate, authController.getCareNotes);

module.exports = router;
