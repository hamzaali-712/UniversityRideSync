const { findRideById } = require('../modules/rides/ride.repository');
const { findExistingRequest } = require('../modules/requests/request.repository');

const checkParticipant = async (rideId, userId, { allowCancelled = true } = {}) => {
  const ride = await findRideById(rideId);
  if (!ride) return false;
  if (!allowCancelled && ride.status === 'cancelled') return false;

  if (ride.driver.toString() === userId.toString()) {
    return true;
  }

  const request = await findExistingRequest(userId, rideId);
  return Boolean(request && request.status === 'accepted');
};

module.exports = {
  checkParticipant,
};
