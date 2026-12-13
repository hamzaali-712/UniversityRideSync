const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

const chatbotController = require('./chatbot.controller');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');
const { sendMessageSchema } = require('./chatbot.validator');

const chatLimiter = rateLimit({
  windowMs: 2 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many queries to the AI Assistant. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user.sub,
});

router.post(
  '/chatbot/message',
  authenticate,
  chatLimiter,
  validate(sendMessageSchema, 'body'),
  chatbotController.sendMessage
);

router.get('/chatbot/history', authenticate, chatbotController.getHistory);
router.delete('/chatbot/history', authenticate, chatbotController.clearHistory);

module.exports = router;
