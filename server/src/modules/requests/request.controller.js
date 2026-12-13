const requestService = require('./request.service');
const ApiResponse = require('../../utils/ApiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const sendRequest = asyncHandler(async (req, res) => {
  const riderInfo = { name: req.user.name, email: req.user.email };
  const request = await requestService.sendRequest(req.user.sub, req.params.rideId, riderInfo);
  res.status(201).json(new ApiResponse(201, request, 'Join request sent successfully'));
});

const listRequestsForRide = asyncHandler(async (req, res) => {
  const result = await requestService.listRequestsForRide(req.params.rideId, req.user.sub, req.query);
  res.status(200).json(new ApiResponse(200, result, 'Ride requests retrieved'));
});

const updateRequestStatus = asyncHandler(async (req, res) => {
  const updated = await requestService.updateRequestStatus(
    req.params.id,
    req.user.sub,
    req.body.action
  );
  res.status(200).json(new ApiResponse(200, updated, `Request ${req.body.action}ed successfully`));
});

const withdrawRequest = asyncHandler(async (req, res) => {
  const result = await requestService.withdrawRequest(req.params.id, req.user.sub);
  res.status(200).json(new ApiResponse(200, null, result.message));
});

const getMyRequests = asyncHandler(async (req, res) => {
  const result = await requestService.getMyRequests(req.user.sub, req.query);
  res.status(200).json(new ApiResponse(200, result, 'Your ride requests retrieved'));
});

module.exports = {
  sendRequest,
  listRequestsForRide,
  updateRequestStatus,
  withdrawRequest,
  getMyRequests,
};
