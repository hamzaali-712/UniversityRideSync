const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const errorHandler = require('./middlewares/errorHandler');
const { healthCheck } = require('./config/db');
const { CLIENT_URL, ALLOWED_ORIGIN_PATTERNS, NODE_ENV } = require('./config/env');

const authRoutes = require('./modules/auth/auth.routes');
const rideRoutes = require('./modules/rides/ride.routes');
const requestRoutes = require('./modules/requests/request.routes');
const messageRoutes = require('./modules/messages/message.routes');
const ratingRoutes = require('./modules/ratings/rating.routes');
const chatbotRoutes = require('./modules/chatbot/chatbot.routes');

const app = express();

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
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      if (allowedPatterns.some((regex) => regex.test(origin))) return callback(null, true);
      return callback(new Error('CORS policy: origin not allowed'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10kb' }));

if (NODE_ENV !== 'test') {
  app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.get('/health', async (req, res) => {
  const dbConnected = await healthCheck();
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
