const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

const app = require('./app');
const connectDB = require('./config/db');
const { disconnectDB } = require('./config/db');
const { PORT, NODE_ENV, validateEnv } = require('./config/env');
const { initRideCronJobs } = require('./modules/rides/ride.cronJobs');

let httpServer = null;
let cronTask = null;

const shutdown = async (signal) => {
  console.log(`[Server] Received ${signal}. Starting graceful shutdown...`);
  if (cronTask && typeof cronTask.stop === 'function') {
    cronTask.stop();
  }
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
};

const startServer = async () => {
  try {
    validateEnv();
    await connectDB();

    if (NODE_ENV !== 'test') {
      cronTask = initRideCronJobs();
    }

    httpServer = app.listen(PORT, () => {
      console.log(`UniRideSync backend running on port ${PORT} (${NODE_ENV})`);
    });

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('[Server] Fatal startup error:', err.message);
    process.exit(1);
  }
};

process.on('unhandledRejection', (err) => {
  console.error('[Server] Unhandled Rejection:', err);
});

startServer();
