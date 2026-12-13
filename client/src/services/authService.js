import { apiRequest, clearSessionStorage } from './api';

export function mapAuthUser(raw) {
  if (!raw) return null;
  return {
    id: raw._id || raw.id,
    name: raw.name || '',
    email: raw.email || '',
    phone: raw.phone || '',
    profilePhoto: raw.profilePhoto || null,
    university: raw.university || '',
    department: raw.department || '',
    graduationYear: raw.graduationYear || '',
    bio: raw.bio || '',
    vehicleDescription: raw.vehicleDescription || '',
    averageRating: raw.averageRating || 0,
    totalRatings: raw.totalRatings || 0,
    isVerified: Boolean(raw.isVerified),
    role: raw.role || 'student',
    createdAt: raw.createdAt || null,
  };
}

function saveSession(accessToken, refreshToken, user) {
  const mappedUser = mapAuthUser(user);
  localStorage.setItem('uniride_token', accessToken);
  localStorage.setItem('uniride_refresh_token', refreshToken);
  localStorage.setItem('uniride_user', JSON.stringify(mappedUser));
  return mappedUser;
}

export async function login(email, password) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const { accessToken, refreshToken, user } = data.data;
  const mappedUser = saveSession(accessToken, refreshToken, user);
  return { user: mappedUser, token: accessToken };
}

export async function register(payload) {
  const data = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (data.data?.accessToken && data.data?.user) {
    const mappedUser = saveSession(data.data.accessToken, data.data.refreshToken, data.data.user);
    return { ...data, user: mappedUser };
  }
  return data;
}

export async function verifyOtp(email, otp) {
  const data = await apiRequest('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });
  if (data.data?.accessToken && data.data?.user) {
    const mappedUser = saveSession(data.data.accessToken, data.data.refreshToken, data.data.user);
    return { ...data, user: mappedUser };
  }
  return data;
}

export async function resendOtp(email) {
  return apiRequest('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function forgotPassword(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(email, otp, newPassword) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, otp, newPassword }),
  });
}

export async function logout() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch {
    // Clear local session regardless of network failure
  } finally {
    clearSessionStorage();
  }
}

export function getCurrentUser() {
  try {
    const stored = localStorage.getItem('uniride_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}
