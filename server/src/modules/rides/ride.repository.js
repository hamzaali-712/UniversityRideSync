const Ride = require('./ride.model');

const PUBLIC_DRIVER_FIELDS = 'name university department averageRating totalRatings profilePhoto vehicleDescription';

const createRide = async (data) => {
  const ride = new Ride(data);
  return ride.save();
};

const findRideById = async (id, populateDriver = false) => {
  const query = Ride.findById(id);
  if (populateDriver) {
    query.populate('driver', PUBLIC_DRIVER_FIELDS);
  }
  return query.exec();
};

const findRideWithDriverEmail = async (id) => {
  return Ride.findById(id).populate('driver', `${PUBLIC_DRIVER_FIELDS} email`).exec();
};

const listRides = async (filters = {}, page = 1, limit = 20) => {
  const query = {};
  const graceCutoff = new Date(Date.now() - 15 * 60 * 1000);

  query.status = filters.status || { $in: ['open', 'full'] };

  if (filters.origin) {
    const escaped = filters.origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.origin = { $regex: escaped, $options: 'i' };
  }
  if (filters.destination) {
    const escaped = filters.destination.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.destination = { $regex: escaped, $options: 'i' };
  }
  if (filters.ridePreference && filters.ridePreference !== 'any') {
    query.ridePreference = filters.ridePreference;
  }
  if (filters.maxCostShare !== undefined && filters.maxCostShare !== null && filters.maxCostShare !== '') {
    query.costShare = { $lte: Number(filters.maxCostShare) };
  }

  if (filters.date) {
    const start = new Date(filters.date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(filters.date);
    end.setHours(23, 59, 59, 999);
    query.departureTime = { $gte: start, $lte: end };
  } else if (!filters.status || ['open', 'full'].includes(filters.status)) {
    query.departureTime = { $gte: graceCutoff };
  }

  if (filters.timeOfDay) {
    const hourRanges = {
      morning: [5, 11],
      afternoon: [12, 16],
      evening: [17, 23],
    };
    const range = hourRanges[filters.timeOfDay];
    if (range) {
      query.$expr = {
        $and: [
          { $gte: [{ $hour: '$departureTime' }, range[0]] },
          { $lte: [{ $hour: '$departureTime' }, range[1]] },
        ],
      };
    }
  }

  if (filters.minSeats) {
    query.availableSeats = { $gte: Number(filters.minSeats) };
  }

  const sortMap = {
    latest: { createdAt: -1 },
    cost_asc: { costShare: 1, departureTime: 1 },
    departure_asc: { departureTime: 1 },
  };
  const sortOption = sortMap[filters.sort] || sortMap.departure_asc;

  const skip = (page - 1) * limit;

  const [rides, total] = await Promise.all([
    Ride.find(query)
      .populate('driver', PUBLIC_DRIVER_FIELDS)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean(),
    Ride.countDocuments(query),
  ]);

  return {
    rides,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

const updateRideById = async (id, updateFields) => {
  return Ride.findByIdAndUpdate(id, updateFields, {
    new: true,
    runValidators: true,
  }).populate('driver', PUBLIC_DRIVER_FIELDS);
};

const decrementAvailableSeatsAtomic = async (id) => {
  return Ride.findOneAndUpdate(
    { _id: id, status: 'open', availableSeats: { $gt: 0 } },
    { $inc: { availableSeats: -1 } },
    { new: true }
  );
};

const incrementAvailableSeatsAtomic = async (id) => {
  return Ride.findOneAndUpdate(
    { _id: id, status: { $in: ['open', 'full'] } },
    [
      {
        $set: {
          availableSeats: {
            $min: ['$totalSeats', { $add: ['$availableSeats', 1] }],
          },
          status: {
            $cond: [{ $eq: ['$status', 'full'] }, 'open', '$status'],
          },
        },
      },
    ],
    { new: true }
  );
};

const setRideStatus = async (id, status) => {
  return Ride.findByIdAndUpdate(id, { status }, { new: true });
};

const findRidesByDriver = async (driverId, limit = 100) => {
  return Ride.find({ driver: driverId })
    .populate('driver', PUBLIC_DRIVER_FIELDS)
    .sort({ departureTime: -1 })
    .limit(limit)
    .lean();
};

const countCompletedByDriver = async (driverId) => {
  return Ride.countDocuments({
    driver: driverId,
    status: { $in: ['closed', 'completed'] },
  });
};

const countCompletedTrips = async (userId, acceptedRideIds) => {
  return Ride.countDocuments({
    $or: [{ driver: userId }, { _id: { $in: acceptedRideIds } }],
    status: { $in: ['closed', 'completed'] },
  });
};

const findHistoryRides = async (userId, acceptedRideIds, skip, limit) => {
  const query = {
    $or: [{ driver: userId }, { _id: { $in: acceptedRideIds } }],
    status: { $in: ['closed', 'completed'] },
  };

  const [rides, total] = await Promise.all([
    Ride.find(query)
      .populate('driver', PUBLIC_DRIVER_FIELDS)
      .sort({ departureTime: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Ride.countDocuments(query),
  ]);

  return { rides, total };
};

const closeExpiredRides = async (currentTime) => {
  const result = await Ride.updateMany(
    {
      status: { $in: ['open', 'full'] },
      departureTime: { $lt: currentTime },
    },
    { $set: { status: 'closed' } }
  );
  return result.modifiedCount;
};

const completeClosedRides = async (currentTime, bufferHours) => {
  const cutoffTime = new Date(currentTime.getTime() - Number(bufferHours) * 60 * 60 * 1000);
  const result = await Ride.updateMany(
    {
      status: 'closed',
      departureTime: { $lt: cutoffTime },
    },
    { $set: { status: 'completed' } }
  );
  return result.modifiedCount;
};

module.exports = {
  createRide,
  findRideById,
  findRideWithDriverEmail,
  listRides,
  updateRideById,
  decrementAvailableSeatsAtomic,
  incrementAvailableSeatsAtomic,
  setRideStatus,
  findRidesByDriver,
  countCompletedByDriver,
  countCompletedTrips,
  findHistoryRides,
  closeExpiredRides,
  completeClosedRides,
};
