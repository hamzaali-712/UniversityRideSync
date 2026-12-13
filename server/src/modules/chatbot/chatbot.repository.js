const ChatMessage = require('./chatbot.model');

const saveMessage = async (data) => {
  const msg = new ChatMessage(data);
  return msg.save();
};

const getConversationHistory = async (userId, conversationId, limit = 15) => {
  const messages = await ChatMessage.find({ userId, conversationId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return messages.reverse();
};

const clearConversationHistory = async (userId, conversationId) => {
  await ChatMessage.deleteMany({ userId, conversationId });
};

module.exports = {
  saveMessage,
  getConversationHistory,
  clearConversationHistory,
};
