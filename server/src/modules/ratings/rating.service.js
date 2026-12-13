const ratingRepository = require('./rating.repository');
const rideRepository = require('../rides/ride.repository');
const requestRepository = require('../requests/request.repository');
const authRepository = require('../auth/auth.repository');
const { checkParticipant } = require('../../utils/participant.util');
const ApiError = require('../../utils/ApiError');
const ERROR = require('../../errors/errorCodes');

const submitRating = async (rideId, raterId, rateeId, score, comment) => {
  if (raterId.toString() === rateeId.toString()) {
    throw new ApiError(400, 'You cannot rate yourself', ERROR.CANNOT_RATE_SELF);
  }

  const ride = await rideRepository.findRideById(rideId);
  if (!ride) {
    throw new ApiError(404, 'Ride not found', ERROR.RIDE_NOT_FOUND);
  }
  if (ride.status !== 'completed') {
    throw new ApiError(400, 'Cannot rate a ride that is not completed', ERROR.RIDE_NOT_COMPLETED);
  }

  const [isRaterParticipant, isRateeParticipant] = await Promise.all([
    checkParticipant(rideId, raterId),
    checkParticipant(rideId, rateeId),
  ]);

  if (!isRaterParticipant || !isRateeParticipant) {
    throw new ApiError(
      403,
      'Both rater and ratee must be participants of the ride',
      ERROR.NOT_RIDE_PARTICIPANT_RATING
    );
  }

  const existing = await ratingRepository.findExistingRating(rideId, raterId, rateeId);
  if (existing) {
    throw new ApiError(409, 'Rating already submitted for this user on this ride', ERROR.DUPLICATE_RATING);
  }

  const rating = await ratingRepository.createRating({
    rideId,
    raterId,
    rateeId,
    score,
    comment,
  });

  const { averageScore, count } = await ratingRepository.getAggregateRating(rateeId);
  await authRepository.updateUserById(rateeId, {
    averageRating: averageScore,
    totalRatings: count,
  });

  return rating;
};

const getUserProfile = async (userId) => {
  const user = await authRepository.getPublicProfile(userId);
  if (!user) {
    throw new ApiError(404, 'User not found', ERROR.NOT_FOUND);
  }

  const [{ ratings: recentRatings }, acceptedRideIds] = await Promise.all([
    ratingRepository.getRatingsForUser(userId, { page: 1, limit: 10 }),
    requestRepository.getAcceptedRideIdsForRider(userId),
  ]);

  const pastRideCount = await rideRepository.countCompletedTrips(userId, acceptedRideIds);

  return {
    user: {
      _id: user._id,
      name: user.name,
      university: user.university || null,
      department: user.department || null,
      graduationYear: user.graduationYear || null,
      bio: user.bio || null,
      vehicleDescription: user.vehicleDescription || null,
      averageRating: user.averageRating || 0,
      totalRatings: user.totalRatings || 0,
      profilePhoto: user.profilePhoto || null,
      isVerified: Boolean(user.isVerified),
      createdAt: user.createdAt,
    },
    recentRatings,
    pastRideCount,
  };
};

const getRideHistory = async (userId, { page = 1, limit = 20 }) => {
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const acceptedRideIds = await requestRepository.getAcceptedRideIdsForRider(userId);
  const { rides, total } = await rideRepository.findHistoryRides(
    userId,
    acceptedRideIds,
    skip,
    parsedLimit
  );

  const rideIds = rides.map((r) => r._id);
  const submittedRatings = await ratingRepository.getSubmittedRatingsForRides(userId, rideIds);
  const ratingsByRideId = submittedRatings.reduce((acc, r) => {
    const key = r.rideId.toString();
    if (!acc[key]) acc[key] = [];
    acc[key].push(r);
    return acc;
  }, {});

  const enrichedRides = rides.map((ride) => ({
    ...ride,
    mySubmittedRatings: ratingsByRideId[ride._id.toString()] || [],
  }));

  return {
    rides: enrichedRides,
    total,
    page: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
  };
};

module.exports = {
  submitRating,
  getUserProfile,
  getRideHistory,
};
