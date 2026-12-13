const Rating = require('./rating.model');
const mongoose = require('mongoose');

const createRating = async (data) => {
  const rating = new Rating(data);
  return rating.save();
};

const getRatingsForUser = async (userId, { page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  const [ratings, total] = await Promise.all([
    Rating.find({ rateeId: userId })
      .populate('raterId', 'name profilePhoto university')
      .populate('rideId', 'origin destination departureTime')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit, 10) || 20)
      .lean(),
    Rating.countDocuments({ rateeId: userId }),
  ]);

  return {
    ratings,
    total,
    page: parseInt(page, 10) || 1,
    totalPages: Math.ceil(total / (parseInt(limit, 10) || 20)),
  };
};

const getAggregateRating = async (userId) => {
  const aggregateResult = await Rating.aggregate([
    { $match: { rateeId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: '$rateeId',
        averageScore: { $avg: '$score' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (aggregateResult.length > 0) {
    return {
      averageScore: Number(aggregateResult[0].averageScore.toFixed(2)),
      count: aggregateResult[0].count,
    };
  }

  return { averageScore: 0, count: 0 };
};

const findExistingRating = async (rideId, raterId, rateeId) => {
  return Rating.findOne({ rideId, raterId, rateeId }).exec();
};

const getSubmittedRatingsForRides = async (raterId, rideIds) => {
  if (!rideIds || rideIds.length === 0) return [];
  return Rating.find({ raterId, rideId: { $in: rideIds } }).lean();
};

module.exports = {
  createRating,
  getRatingsForUser,
  getAggregateRating,
  findExistingRating,
  getSubmittedRatingsForRides,
};
