const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1')
  .replace(/^\uFEFF/, '')
  .trim()
  .replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 20000;

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

const clearSessionStorage = () => {
  localStorage.removeItem('uniride_token');
  localStorage.removeItem('uniride_refresh_token');
  localStorage.removeItem('uniride_user');
};

const parseResponseBody = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
};

const extractErrorMessage = (payload, status) => {
  if (Array.isArray(payload?.details) && payload.details.length > 0) {
    return payload.details[0];
  }
  return payload?.message || `Request failed (HTTP ${status})`;
};

const fetchWithTimeout = async (url, config) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...config, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. The server may be waking up — please try again.', {
        cause: err,
      });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
};

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('uniride_token');

  const buildConfig = (bearerToken) => ({
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(bearerToken && { Authorization: `Bearer ${bearerToken}` }),
      ...options.headers,
    },
  });

  const config = buildConfig(token);
  const response = await fetchWithTimeout(`${BASE_URL}${endpoint}`, config);

  const isAuthPublicEndpoint =
    endpoint.includes('/auth/login') ||
    endpoint.includes('/auth/register') ||
    endpoint.includes('/auth/verify-otp') ||
    endpoint.includes('/auth/refresh-token') ||
    endpoint.includes('/auth/forgot-password') ||
    endpoint.includes('/auth/reset-password');

  if (response.status === 401 && token && !isAuthPublicEndpoint) {
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(async (newToken) => {
        const retryRes = await fetchWithTimeout(`${BASE_URL}${endpoint}`, buildConfig(newToken));
        const retryPayload = await parseResponseBody(retryRes);
        if (!retryRes.ok) {
          throw new Error(extractErrorMessage(retryPayload, retryRes.status));
        }
        return retryPayload;
      });
    }

    isRefreshing = true;
    const refreshToken = localStorage.getItem('uniride_refresh_token');

    if (!refreshToken) {
      isRefreshing = false;
      clearSessionStorage();
      window.location.href = '/login';
      throw new Error('Session expired. Please sign in again.');
    }

    try {
      const refreshResponse = await fetchWithTimeout(`${BASE_URL}/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!refreshResponse.ok) {
        throw new Error('Session expired. Please sign in again.');
      }

      const refreshData = await parseResponseBody(refreshResponse);
      const { accessToken, refreshToken: newRefreshToken } = refreshData.data || {};
      if (!accessToken || !newRefreshToken) {
        throw new Error('Invalid refresh response');
      }

      localStorage.setItem('uniride_token', accessToken);
      localStorage.setItem('uniride_refresh_token', newRefreshToken);
      processQueue(null, accessToken);

      const retryResponse = await fetchWithTimeout(`${BASE_URL}${endpoint}`, buildConfig(accessToken));
      const retryPayload = await parseResponseBody(retryResponse);
      if (!retryResponse.ok) {
        throw new Error(extractErrorMessage(retryPayload, retryResponse.status));
      }
      return retryPayload;
    } catch (err) {
      processQueue(err, null);
      clearSessionStorage();
      window.location.href = '/login';
      throw err;
    } finally {
      isRefreshing = false;
    }
  }

  const payload = await parseResponseBody(response);
  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, response.status));
  }

  return payload;
}

export { BASE_URL, clearSessionStorage };
