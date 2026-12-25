const express = require('express');
const readingController = require('../controllers/readingController');
const { authenticate } = require('../middleware/authMiddleware');
const {
  validateCreateReading,
  validateUpdateReading,
  validateReadingQuery,
} = require('../validators/readingValidator');

const router = express.Router();

router.use(authenticate);

router.post('/', validateCreateReading, readingController.createReading);
router.post('/import', readingController.importReadings);
router.get('/', validateReadingQuery, readingController.getReadings);
router.get('/:id', readingController.getReadingById);
router.put('/:id', validateUpdateReading, readingController.updateReading);
router.delete('/:id', readingController.deleteReading);

module.exports = router;
