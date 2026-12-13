const RideRequest = require('./rideRequest.model');

const createRequest = async ({ riderId, rideId }) => {
  const request = new RideRequest({
    riderId,
    rideId,
    status: 'pending',
    statusHistory: [{ status: 'pending', changedAt: new Date() }],
  });
  return request.save();
};

const reopenWithdrawnRequest = async (id) => {
  return RideRequest.findOneAndUpdate(
    { _id: id, status: 'withdrawn' },
    {
      $set: { status: 'pending', requestedAt: new Date() },
      $push: { statusHistory: { status: 'pending', changedAt: new Date() } },
    },
    { new: true }
  );
};

const findRequestById = async (id) => {
  return RideRequest.findById(id)
    .populate('riderId', 'name email')
    .populate('rideId', 'origin destination departureTime driver availableSeats status');
};

const findExistingRequest = async (riderId, rideId) => {
  return RideRequest.findOne({ riderId, rideId });
};

const listRequestsByRide = async (rideId, filters = {}, page = 1, limit = 20) => {
  const query = { rideId };
  if (filters.status) query.status = filters.status;

  const skip = (page - 1) * limit;

  const [requests, total] = await Promise.all([
    RideRequest.find(query)
      .populate('riderId', 'name university department profilePhoto averageRating totalRatings')
      .sort({ requestedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RideRequest.countDocuments(query),
  ]);

  return { requests, total, page, totalPages: Math.ceil(total / limit) };
};

const listRequestsByRider = async (riderId, filters = {}, page = 1, limit = 20) => {
  const query = { riderId };
  if (filters.status) query.status = filters.status;

  const skip = (page - 1) * limit;

  const [requests, total] = await Promise.all([
    RideRequest.find(query)
      .populate({
        path: 'rideId',
        select: 'origin destination departureTime driver availableSeats totalSeats costShare ridePreference vehicleDescription status',
        populate: {
          path: 'driver',
          select: 'name university department averageRating totalRatings profilePhoto',
        },
      })
      .sort({ requestedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RideRequest.countDocuments(query),
  ]);

  return { requests, total, page, totalPages: Math.ceil(total / limit) };
};

/**
 * Atomically transitions a 'pending' request to 'accepted' or 'rejected'.
 * Returns null if another concurrent operation already changed its status.
 */
const claimPendingRequest = async (id, status) => {
  return RideRequest.findOneAndUpdate(
    { _id: id, status: 'pending' },
    {
      $set: { status },
      $push: { statusHistory: { status, changedAt: new Date() } },
    },
    { new: true, runValidators: true }
  )
    .populate('riderId', 'name email')
    .populate('rideId', 'origin destination departureTime driver availableSeats status');
};

/**
 * Atomically transitions a rider's own 'pending' or 'accepted' request to 'withdrawn'.
 */
const claimWithdrawRequest = async (id, riderId) => {
  return RideRequest.findOneAndUpdate(
    { _id: id, riderId, status: { $in: ['pending', 'accepted'] } },
    {
      $set: { status: 'withdrawn' },
      $push: { statusHistory: { status: 'withdrawn', changedAt: new Date() } },
    },
    { new: false }
  );
};

/**
 * When a ride is cancelled, reject all pending/accepted requests and return accepted rider emails.
 */
const cancelRequestsForRide = async (rideId) => {
  const accepted = await RideRequest.find({ rideId, status: 'accepted' })
    .populate('riderId', 'email')
    .lean();
  const emails = accepted.map((r) => r.riderId?.email).filter(Boolean);

  await RideRequest.updateMany(
    { rideId, status: { $in: ['pending', 'accepted'] } },
    {
      $set: { status: 'rejected' },
      $push: { statusHistory: { status: 'rejected', changedAt: new Date() } },
    }
  );

  return emails;
};

const getAcceptedRideIdsForRider = async (riderId) => {
  const accepted = await RideRequest.find({ riderId, status: 'accepted' })
    .select('rideId')
    .lean();
  return accepted.map((r) => r.rideId);
};

module.exports = {
  createRequest,
  reopenWithdrawnRequest,
  findRequestById,
  findExistingRequest,
  listRequestsByRide,
  listRequestsByRider,
  claimPendingRequest,
  claimWithdrawRequest,
  cancelRequestsForRide,
  getAcceptedRideIdsForRider,
};
