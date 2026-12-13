const chatbotService = require('./chatbot.service');
const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');

const resolveConversationId = (userId, provided) => provided || `conv_${userId}`;

const sendMessage = asyncHandler(async (req, res) => {
  const { message, conversationId } = req.body;
  const activeConversationId = resolveConversationId(req.user.sub, conversationId);
  const result = await chatbotService.handleMessage(req.user.sub, activeConversationId, message);

  res.status(200).json(
    new ApiResponse(200, {
      reply: result.reply,
      conversationId: activeConversationId,
    }, 'Message processed successfully')
  );
});

const getHistory = asyncHandler(async (req, res) => {
  const activeConversationId = resolveConversationId(req.user.sub, req.query.conversationId);
  const history = await chatbotService.getHistory(req.user.sub, activeConversationId);
  res.status(200).json(new ApiResponse(200, { messages: history, conversationId: activeConversationId }, 'History retrieved'));
});

const clearHistory = asyncHandler(async (req, res) => {
  const activeConversationId = resolveConversationId(req.user.sub, req.query.conversationId);
  const result = await chatbotService.clearHistory(req.user.sub, activeConversationId);
  res.status(200).json(new ApiResponse(200, null, result.message));
});

module.exports = {
  sendMessage,
  getHistory,
  clearHistory,
};
