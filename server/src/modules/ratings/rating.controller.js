const ratingService = require('./rating.service');
const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const ERROR = require('../../errors/errorCodes');

const submitRating = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const { rateeId, score, comment } = req.body;
  const raterId = req.user.sub;

  const rating = await ratingService.submitRating(rideId, raterId, rateeId, score, comment);
  res.status(201).json(new ApiResponse(201, rating, 'Rating submitted successfully'));
});

const getUserProfile = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const profile = await ratingService.getUserProfile(userId);
  res.status(200).json(new ApiResponse(200, profile, 'User profile fetched successfully'));
});

const getRideHistory = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { page, limit } = req.query;

  if (req.user.sub !== userId) {
    throw new ApiError(403, "You are not authorized to view this user's ride history", ERROR.FORBIDDEN);
  }

  const history = await ratingService.getRideHistory(userId, { page, limit });
  res.status(200).json(new ApiResponse(200, history, 'Ride history fetched successfully'));
});

module.exports = {
  submitRating,
  getUserProfile,
  getRideHistory,
};
