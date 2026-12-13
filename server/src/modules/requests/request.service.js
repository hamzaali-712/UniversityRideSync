const requestRepository = require('./request.repository');
const rideRepository = require('../rides/ride.repository');
const ApiError = require('../../utils/ApiError');
const ERROR = require('../../errors/errorCodes');
const { sendNotificationEmail } = require('../../utils/mailer');

const getRequestOrThrow = async (id) => {
  const request = await requestRepository.findRequestById(id);
  if (!request) {
    throw new ApiError(404, 'Ride request not found', ERROR.REQUEST_NOT_FOUND);
  }
  return request;
};

const getRideOrThrow = async (id) => {
  const ride = await rideRepository.findRideWithDriverEmail(id);
  if (!ride) {
    throw new ApiError(404, 'Ride not found', ERROR.RIDE_NOT_FOUND);
  }
  return ride;
};

const resolveDriverId = (ride) =>
  ride.driver._id ? ride.driver._id.toString() : ride.driver.toString();

const notifyOwnerOfNewRequest = async (ownerEmail, riderName, origin, destination) => {
  const subject = 'UniRideSync — New Join Request for Your Ride';
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #DFDFD6;border-radius:12px;">
      <h2 style="color:#141413;">New Ride Join Request</h2>
      <p><strong>${riderName}</strong> has requested to join your campus ride:</p>
      <p style="color:#0E7C5B;"><strong>${origin} → ${destination}</strong></p>
      <p>Open UniRideSync to accept or decline this request.</p>
    </div>
  `;
  await sendNotificationEmail(ownerEmail, subject, html);
};

const notifyRiderOfDecision = async (riderEmail, action, origin, destination) => {
  const accepted = action === 'accepted';
  const subject = accepted
    ? 'UniRideSync — Your Ride Request Was Accepted'
    : 'UniRideSync — Your Ride Request Was Declined';
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #DFDFD6;border-radius:12px;">
      <h2 style="color:#141413;">${accepted ? 'Seat Confirmed!' : 'Request Declined'}</h2>
      <p>Your request to join <strong>${origin} → ${destination}</strong> has been <strong>${accepted ? 'accepted' : 'declined'}</strong>.</p>
      <p>${accepted ? 'Coordinate your pickup spot in the ride chat.' : 'Check the dashboard for other student rides heading your way.'}</p>
    </div>
  `;
  await sendNotificationEmail(riderEmail, subject, html);
};

const sendRequest = async (riderId, rideId, riderInfo) => {
  const ride = await getRideOrThrow(rideId);

  if (ride.status !== 'open') {
    throw new ApiError(400, `Cannot request a ride with status '${ride.status}'`, ERROR.RIDE_NOT_OPEN);
  }
  if (new Date(ride.departureTime) <= new Date(Date.now() - 15 * 60 * 1000)) {
    throw new ApiError(400, 'Cannot request a ride that has already departed', ERROR.RIDE_CLOSED);
  }
  if (ride.availableSeats <= 0) {
    throw new ApiError(400, 'No seats available on this ride', ERROR.NO_SEATS_AVAILABLE);
  }
  if (resolveDriverId(ride) === riderId) {
    throw new ApiError(403, 'You cannot send a join request to your own ride', ERROR.CANNOT_REQUEST_OWN_RIDE);
  }

  const existing = await requestRepository.findExistingRequest(riderId, rideId);
  let request;
  if (existing) {
    if (existing.status === 'withdrawn') {
      request = await requestRepository.reopenWithdrawnRequest(existing._id);
    } else {
      throw new ApiError(409, 'You have already sent a join request for this ride', ERROR.DUPLICATE_REQUEST);
    }
  } else {
    request = await requestRepository.createRequest({ riderId, rideId });
  }

  if (ride.driver && ride.driver.email) {
    notifyOwnerOfNewRequest(
      ride.driver.email,
      riderInfo.name || 'A verified student',
      ride.origin,
      ride.destination
    ).catch(() => {});
  }

  return request;
};

const listRequestsForRide = async (rideId, userId, queryParams) => {
  const ride = await rideRepository.findRideById(rideId);
  if (!ride) {
    throw new ApiError(404, 'Ride not found', ERROR.RIDE_NOT_FOUND);
  }

  if (resolveDriverId(ride) !== userId) {
    throw new ApiError(403, 'Only the ride owner can view requests for this ride', ERROR.NOT_RIDE_OWNER);
  }

  const { status, page = 1, limit = 20 } = queryParams;
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  return requestRepository.listRequestsByRide(rideId, { status }, parsedPage, parsedLimit);
};

const updateRequestStatus = async (requestId, userId, action) => {
  const request = await getRequestOrThrow(requestId);
  const ride = request.rideId;
  if (!ride) {
    throw new ApiError(404, 'Associated ride not found', ERROR.RIDE_NOT_FOUND);
  }

  const driverId = ride.driver._id ? ride.driver._id.toString() : ride.driver.toString();
  if (driverId !== userId) {
    throw new ApiError(403, 'Only the ride owner can accept or decline requests', ERROR.NOT_RIDE_OWNER);
  }

  if (request.status !== 'pending') {
    throw new ApiError(400, `Cannot ${action} a request that is already '${request.status}'`, ERROR.REQUEST_NOT_PENDING);
  }

  if (['cancelled', 'completed', 'closed'].includes(ride.status)) {
    throw new ApiError(400, `Cannot modify requests for a ride that is '${ride.status}'`, ERROR.RIDE_CLOSED);
  }

  const newStatus = action === 'accept' ? 'accepted' : 'rejected';
  let updatedRide = null;

  if (action === 'accept') {
    updatedRide = await rideRepository.decrementAvailableSeatsAtomic(ride._id.toString());
    if (!updatedRide) {
      throw new ApiError(409, 'No seats available on this ride', ERROR.NO_SEATS_AVAILABLE);
    }
  }

  const updated = await requestRepository.claimPendingRequest(requestId, newStatus);
  if (!updated) {
    if (updatedRide) {
      await rideRepository.incrementAvailableSeatsAtomic(ride._id.toString());
    }
    throw new ApiError(409, 'Request was already processed concurrently', ERROR.REQUEST_NOT_PENDING);
  }

  if (updatedRide && updatedRide.availableSeats === 0) {
    await rideRepository.setRideStatus(ride._id.toString(), 'full');
  }

  const riderEmail = updated.riderId && updated.riderId.email;
  if (riderEmail) {
    notifyRiderOfDecision(riderEmail, newStatus, ride.origin, ride.destination).catch(() => {});
  }

  return updated;
};

const withdrawRequest = async (requestId, riderId) => {
  const request = await getRequestOrThrow(requestId);
  const requestRiderId = request.riderId._id ? request.riderId._id.toString() : request.riderId.toString();
  if (requestRiderId !== riderId) {
    throw new ApiError(403, 'Only the requester can withdraw this request', ERROR.FORBIDDEN);
  }

  if (!['pending', 'accepted'].includes(request.status)) {
    throw new ApiError(400, `Cannot withdraw a request with status '${request.status}'`, ERROR.REQUEST_NOT_PENDING);
  }

  const ride = request.rideId;
  if (ride && ['completed', 'cancelled'].includes(ride.status)) {
    throw new ApiError(400, `Cannot withdraw from a ${ride.status} ride`, ERROR.RIDE_CLOSED);
  }

  const previous = await requestRepository.claimWithdrawRequest(requestId, riderId);
  if (!previous) {
    throw new ApiError(409, 'Request is no longer active', ERROR.REQUEST_NOT_PENDING);
  }

  if (previous.status === 'accepted' && ride) {
    await rideRepository.incrementAvailableSeatsAtomic(ride._id.toString());
  }

  return { message: 'Ride request withdrawn successfully.' };
};

const getMyRequests = async (riderId, queryParams) => {
  const { status, page = 1, limit = 20 } = queryParams;
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  return requestRepository.listRequestsByRider(riderId, { status }, parsedPage, parsedLimit);
};

module.exports = {
  sendRequest,
  listRequestsForRide,
  updateRequestStatus,
  withdrawRequest,
  getMyRequests,
};
