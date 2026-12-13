const rideRepository = require('./ride.repository');
const requestRepository = require('../requests/request.repository');
const ApiError = require('../../utils/ApiError');
const ERROR = require('../../errors/errorCodes');
const { sendNotificationEmail } = require('../../utils/mailer');

const getRideOrThrow = async (id, populateDriver = false) => {
  const ride = await rideRepository.findRideById(id, populateDriver);
  if (!ride) {
    throw new ApiError(404, 'Ride not found', ERROR.RIDE_NOT_FOUND);
  }
  return ride;
};

const assertIsDriver = (ride, userId) => {
  const driverId = ride.driver._id ? ride.driver._id.toString() : ride.driver.toString();
  if (driverId !== userId) {
    throw new ApiError(403, 'Only the ride driver can perform this action', ERROR.NOT_RIDE_OWNER);
  }
};

const assertRideIsOpen = (ride) => {
  if (ride.status !== 'open') {
    throw new ApiError(400, `Ride is ${ride.status} and cannot be modified`, ERROR.RIDE_NOT_OPEN);
  }
};

const createRide = async (driverId, data, driverEmail = '') => {
  if (new Date(data.departureTime) <= new Date()) {
    throw new ApiError(400, 'Departure time must be in the future', ERROR.VALIDATION_ERROR);
  }

  const universityDomain = driverEmail.includes('@') ? driverEmail.split('@')[1].toLowerCase() : null;
  const ride = await rideRepository.createRide({
    driver: driverId,
    universityDomain,
    ...data,
  });
  return rideRepository.findRideById(ride._id, true);
};

const listRides = async (query) => {
  const {
    status,
    origin,
    destination,
    date,
    timeOfDay,
    minSeats,
    maxCostShare,
    ridePreference,
    sort = 'departure_asc',
    page = 1,
    limit = 20,
  } = query;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  return rideRepository.listRides(
    { status, origin, destination, date, timeOfDay, minSeats, maxCostShare, ridePreference, sort },
    parsedPage,
    parsedLimit
  );
};

const getRideById = async (rideId, viewerId = null) => {
  const ride = await getRideOrThrow(rideId, true);
  const rideObj = ride.toObject ? ride.toObject() : ride;

  if (!viewerId) return rideObj;

  const driverId = rideObj.driver?._id ? rideObj.driver._id.toString() : rideObj.driver?.toString();
  const isDriver = driverId === viewerId.toString();

  let myRequest = null;
  if (!isDriver && typeof requestRepository.findExistingRequest === 'function') {
    myRequest = await requestRepository.findExistingRequest(viewerId, rideId);
  }

  let participants = [];
  const isAcceptedRider = myRequest && myRequest.status === 'accepted';
  if ((isDriver || isAcceptedRider) && typeof requestRepository.listRequestsByRide === 'function') {
    const accepted = await requestRepository.listRequestsByRide(rideId, { status: 'accepted' }, 1, 50);
    participants = accepted.requests || [];
  }

  return {
    ...rideObj,
    myRequest: myRequest ? { _id: myRequest._id, status: myRequest.status } : null,
    participants,
  };
};

const updateRide = async (rideId, userId, updates) => {
  const ride = await getRideOrThrow(rideId);
  assertIsDriver(ride, userId);
  assertRideIsOpen(ride);

  if (updates.totalSeats !== undefined) {
    const seatsTaken = ride.totalSeats - ride.availableSeats;
    if (updates.totalSeats < seatsTaken) {
      throw new ApiError(
        400,
        `Cannot reduce seats below ${seatsTaken} (already filled)`,
        ERROR.VALIDATION_ERROR
      );
    }
    const nextAvailable = updates.totalSeats - seatsTaken;
    updates.availableSeats = nextAvailable;
    updates.status = nextAvailable === 0 ? 'full' : 'open';
  }

  if (updates.departureTime && new Date(updates.departureTime) <= new Date()) {
    throw new ApiError(400, 'Departure time must be in the future', ERROR.VALIDATION_ERROR);
  }

  return rideRepository.updateRideById(rideId, updates);
};

const cancelRide = async (rideId, userId) => {
  const ride = await getRideOrThrow(rideId);
  assertIsDriver(ride, userId);

  if (ride.status === 'cancelled') {
    throw new ApiError(400, 'Ride is already cancelled', ERROR.RIDE_CLOSED);
  }
  if (ride.status === 'completed') {
    throw new ApiError(400, 'Cannot cancel a completed ride', ERROR.RIDE_CLOSED);
  }

  await rideRepository.setRideStatus(rideId, 'cancelled');

  // Cascade-reject pending/accepted requests and notify affected riders
  if (typeof requestRepository.cancelRequestsForRide === 'function') {
    const affectedRiders = await requestRepository.cancelRequestsForRide(rideId);
    for (const email of affectedRiders) {
      sendNotificationEmail(
        email,
        'UniRideSync — Ride Cancelled',
        `<p>The ride <strong>${ride.origin} → ${ride.destination}</strong> has been cancelled by the driver. Please browse other available campus rides.</p>`
      ).catch(() => {});
    }
  }

  return { message: 'Ride cancelled successfully.' };
};

const completeRide = async (rideId, userId) => {
  const ride = await getRideOrThrow(rideId);
  assertIsDriver(ride, userId);

  if (ride.status === 'cancelled') {
    throw new ApiError(400, 'Cannot complete a cancelled ride', ERROR.RIDE_CLOSED);
  }
  if (ride.status === 'completed') {
    throw new ApiError(400, 'Ride is already marked as completed', ERROR.RIDE_CLOSED);
  }

  await rideRepository.setRideStatus(rideId, 'completed');
  return { message: 'Ride marked as completed.' };
};

const getMyRides = async (driverId) => {
  return rideRepository.findRidesByDriver(driverId);
};

module.exports = {
  createRide,
  listRides,
  getRideById,
  updateRide,
  cancelRide,
  completeRide,
  getMyRides,
};
