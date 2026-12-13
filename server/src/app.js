const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');

const errorHandler = require('./middlewares/errorHandler');
const { CLIENT_URL, ALLOWED_ORIGIN_PATTERNS, NODE_ENV } = require('./config/env');

const authRoutes = require('./modules/auth/auth.routes');
const rideRoutes = require('./modules/rides/ride.routes');
const requestRoutes = require('./modules/requests/request.routes');
const messageRoutes = require('./modules/messages/message.routes');
const ratingRoutes = require('./modules/ratings/rating.routes');
const chatbotRoutes = require('./modules/chatbot/chatbot.routes');

const app = express();

// Render / reverse-proxy support so express-rate-limit uses real client IP
app.set('trust proxy', 1);

const allowedOrigins = (CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedPatterns = (ALLOWED_ORIGIN_PATTERNS || '')
  .split(',')
  .map((pattern) => pattern.trim())
  .filter(Boolean)
  .map((pattern) => new RegExp(pattern));

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server, healthchecks, and curl (no Origin header)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      if (allowedPatterns.some((regex) => regex.test(origin))) return callback(null, true);
      return callback(new Error('CORS policy: origin not allowed'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10kb' }));

/**
 * Recursively strips Mongo operator keys ($...) and dotted keys from objects/arrays
 * to neutralize NoSQL injection across Express 5 req.body, req.query, and req.params.
 */
const sanitizeObject = (value) => {
  if (Array.isArray(value)) {
    return value.map(sanitizeObject);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      clean[k] = sanitizeObject(v);
    }
    return clean;
  }
  return value;
};

app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanQuery = sanitizeObject(req.query);
    Object.defineProperty(req, 'query', {
      value: cleanQuery,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  next();
});

if (NODE_ENV !== 'test') {
  app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.get('/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  const status = dbConnected ? 200 : 503;
  res.status(status).json({
    success: dbConnected,
    message: dbConnected ? 'OK' : 'Database unavailable',
    db: dbConnected ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/rides', rideRoutes);
app.use('/api/v1', requestRoutes);
app.use('/api/v1', messageRoutes);
app.use('/api/v1', ratingRoutes);
app.use('/api/v1', chatbotRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;
