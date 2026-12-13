const cron = require('node-cron');
const rideRepository = require('./ride.repository');
const { RIDE_COMPLETION_BUFFER_HOURS } = require('../../config/env');

const initRideCronJobs = () => {
  const task = cron.schedule('*/15 * * * *', async () => {
    try {
      const closedCount = await rideRepository.closeExpiredRides(new Date());
      if (closedCount > 0) {
        console.log(`[Cron] Closed ${closedCount} expired ride(s).`);
      }

      const completedCount = await rideRepository.completeClosedRides(
        new Date(),
        RIDE_COMPLETION_BUFFER_HOURS
      );
      if (completedCount > 0) {
        console.log(`[Cron] Completed ${completedCount} closed ride(s).`);
      }
    } catch (error) {
      console.error('[Cron Error] Failed to execute ride lifecycle job:', error);
    }
  });

  console.log('[Cron] Ride lifecycle job initialized (runs every 15 mins)');
  return task;
};

module.exports = {
  initRideCronJobs,
};
