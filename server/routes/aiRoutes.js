const express = require('express');
const aiController = require('../controllers/aiController');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate);

router.post('/parse-reading', aiController.parseReading);
router.post('/ask', aiController.askAssistant);

module.exports = router;
