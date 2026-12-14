import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'tuneflow_token';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore storage access errors
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || '');
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && typeof onUnauthorizedHandler === 'function') {
      onUnauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Request failed. Please try again.') {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ECONNABORTED') return 'Request timed out. Check your internet connection.';
  if (!err?.response) {
    return 'Cannot reach TuneFlow API server. Ensure the backend server is running.';
  }
  return err.message || fallback;
}

export default api;
