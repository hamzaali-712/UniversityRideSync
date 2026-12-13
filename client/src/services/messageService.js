import { apiRequest } from './api';

export async function getMessages(rideId, { page = 1, limit = 50, after } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (after) params.append('after', after);
  const data = await apiRequest(`/rides/${rideId}/messages?${params.toString()}`);
  return data.data;
}

export async function sendMessage(rideId, text) {
  const data = await apiRequest(`/rides/${rideId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
  return data.data;
}
