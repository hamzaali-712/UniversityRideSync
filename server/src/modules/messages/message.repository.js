const Message = require('./message.model');

const createMessage = async (data) => {
  const message = new Message(data);
  const saved = await message.save();
  return Message.findById(saved._id).populate('senderId', 'name profilePhoto').lean();
};

const getMessagesByRide = async (rideId, { page = 1, limit = 50, after } = {}) => {
  const query = { rideId };
  if (after) {
    query.createdAt = { $gt: new Date(after) };
  }

  const skip = after ? 0 : (page - 1) * limit;

  const [messages, total] = await Promise.all([
    Message.find(query)
      .populate('senderId', 'name profilePhoto')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Message.countDocuments({ rideId }),
  ]);

  return { messages, total, page, totalPages: Math.ceil(total / limit) };
};

module.exports = {
  createMessage,
  getMessagesByRide,
};
