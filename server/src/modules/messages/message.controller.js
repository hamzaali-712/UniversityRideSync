const messageService = require('./message.service');
const ApiResponse = require('../../utils/ApiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const sendMessage = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const { text } = req.body;
  const userId = req.user.sub;

  const message = await messageService.sendMessage(rideId, userId, text);

  return res
    .status(201)
    .json(new ApiResponse(201, message, 'Message sent successfully'));
});

const getThread = asyncHandler(async (req, res) => {
  const { rideId } = req.params;
  const userId = req.user.sub;
  const { page, limit, after } = req.query;

  const result = await messageService.getThread(rideId, userId, { page, limit, after });

  return res
    .status(200)
    .json(new ApiResponse(200, result, 'Thread retrieved successfully'));
});

module.exports = {
  sendMessage,
  getThread,
};
