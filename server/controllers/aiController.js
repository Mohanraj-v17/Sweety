const aiService = require('../services/aiService');

async function parseReading(req, res, next) {
  try {
    const parsed = await aiService.parseNaturalLanguageReading(req.body?.text);
    return res.status(200).json({
      success: true,
      data: { parsed },
    });
  } catch (err) {
    return next(err);
  }
}

async function askAssistant(req, res, next) {
  try {
    const result = await aiService.answerGlucoseQuestion(req.user, {
      question: req.body?.question,
      patientId: req.body?.patientId,
      history: req.body?.history,
    });
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  parseReading,
  askAssistant,
};
