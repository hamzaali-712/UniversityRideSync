import { apiRequest } from './api';

export async function sendChatbotMessage(message, conversationId) {
  const res = await apiRequest('/chatbot/message', {
    method: 'POST',
    body: JSON.stringify({ message, conversationId }),
  });
  return res.data;
}

export async function getChatbotHistory(conversationId) {
  const query = conversationId ? `?conversationId=${encodeURIComponent(conversationId)}` : '';
  const res = await apiRequest(`/chatbot/history${query}`);
  return res.data;
}

export async function clearChatbotHistory(conversationId) {
  const query = conversationId ? `?conversationId=${encodeURIComponent(conversationId)}` : '';
  return apiRequest(`/chatbot/history${query}`, { method: 'DELETE' });
}
