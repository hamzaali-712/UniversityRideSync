const rideService = require('./ride.service');
const ApiResponse = require('../../utils/ApiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const createRide = asyncHandler(async (req, res) => {
  const ride = await rideService.createRide(req.user.sub, req.body, req.user.email);
  res.status(201).json(new ApiResponse(201, ride, 'Ride created successfully'));
});

const listRides = asyncHandler(async (req, res) => {
  const result = await rideService.listRides(req.query);
  res.status(200).json(new ApiResponse(200, result, 'Rides retrieved'));
});

const getMyRides = asyncHandler(async (req, res) => {
  const rides = await rideService.getMyRides(req.user.sub);
  res.status(200).json(new ApiResponse(200, rides, 'Your rides retrieved'));
});

const getRideById = asyncHandler(async (req, res) => {
  const ride = await rideService.getRideById(req.params.id, req.user.sub);
  res.status(200).json(new ApiResponse(200, ride, 'Ride retrieved'));
});

const updateRide = asyncHandler(async (req, res) => {
  const ride = await rideService.updateRide(req.params.id, req.user.sub, req.body);
  res.status(200).json(new ApiResponse(200, ride, 'Ride updated successfully'));
});

const cancelRide = asyncHandler(async (req, res) => {
  const result = await rideService.cancelRide(req.params.id, req.user.sub);
  res.status(200).json(new ApiResponse(200, null, result.message));
});

const completeRide = asyncHandler(async (req, res) => {
  const result = await rideService.completeRide(req.params.id, req.user.sub);
  res.status(200).json(new ApiResponse(200, null, result.message));
});

module.exports = {
  createRide,
  listRides,
  getMyRides,
  getRideById,
  updateRide,
  cancelRide,
  completeRide,
};
