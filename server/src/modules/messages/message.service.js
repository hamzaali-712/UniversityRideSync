const messageRepository = require('./message.repository');
const ApiError = require('../../utils/ApiError');
const errorCodes = require('../../errors/errorCodes');
const { checkParticipant } = require('../../utils/participant.util');

const sendMessage = async (rideId, senderId, text) => {
  const isParticipant = await checkParticipant(rideId, senderId, { allowCancelled: false });
  if (!isParticipant) {
    throw new ApiError(404, 'Thread not found', errorCodes.THREAD_NOT_FOUND);
  }

  return messageRepository.createMessage({ rideId, senderId, text });
};

const getThread = async (rideId, userId, { page = 1, limit = 50, after } = {}) => {
  const isParticipant = await checkParticipant(rideId, userId, { allowCancelled: true });
  if (!isParticipant) {
    throw new ApiError(404, 'Thread not found', errorCodes.THREAD_NOT_FOUND);
  }

  return messageRepository.getMessagesByRide(rideId, {
    page: parseInt(page, 10) || 1,
    limit: parseInt(limit, 10) || 50,
    after,
  });
};

module.exports = {
  sendMessage,
  getThread,
};
