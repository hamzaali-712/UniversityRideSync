const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

const messageController = require('./message.controller');
const validate = require('../../middlewares/validate');
const authenticate = require('../../middlewares/authenticate');

const {
  rideIdParamSchema,
  createMessageSchema,
  getThreadSchema,
} = require('./message.validator');

const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  message: { success: false, message: 'Too many messages sent. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user.sub,
});

router.post(
  '/rides/:rideId/messages',
  authenticate,
  validate(rideIdParamSchema, 'params'),
  messageLimiter,
  validate(createMessageSchema),
  messageController.sendMessage
);

router.get(
  '/rides/:rideId/messages',
  authenticate,
  validate(rideIdParamSchema, 'params'),
  validate(getThreadSchema, 'query'),
  messageController.getThread
);

module.exports = router;
