import { apiRequest } from './api';
import { mapAuthUser } from './authService';

export async function getMyProfile() {
  const data = await apiRequest('/auth/me');
  const mapped = mapAuthUser(data.data);
  localStorage.setItem('uniride_user', JSON.stringify(mapped));
  return mapped;
}

export async function updateProfile(profileData) {
  const data = await apiRequest('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(profileData),
  });
  const mapped = mapAuthUser(data.data);
  localStorage.setItem('uniride_user', JSON.stringify(mapped));
  return mapped;
}

export async function getUserRatingSummary(userId) {
  const data = await apiRequest(`/users/${userId}/rating-summary`);
  return data.data;
}
