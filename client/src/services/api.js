import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'tuneflow_token';
export const API_URL_STORAGE_KEY = 'tuneflow_api_base_url';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://tuneflow-music-app.onrender.com'
).replace(/\/$/, '');

function toApiRoot(rawUrl) {
  const cleaned = String(rawUrl || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');
  return `${cleaned}/api`;
}

export function getApiBaseUrl() {
  try {
    const saved = localStorage.getItem(API_URL_STORAGE_KEY);
    if (saved && /^https?:\/\//i.test(saved.trim())) {
      return toApiRoot(saved);
    }
  } catch {
    // Ignore storage access errors
  }
  return toApiRoot(API_BASE_URL);
}

export function setCustomApiBaseUrl(url) {
  const cleaned = String(url || '').trim().replace(/\/+$/, '');
  try {
    if (!cleaned) {
      localStorage.removeItem(API_URL_STORAGE_KEY);
    } else {
      localStorage.setItem(API_URL_STORAGE_KEY, cleaned);
    }
  } catch {
    // Ignore storage access errors
  }
  api.defaults.baseURL = getApiBaseUrl();
  return api.defaults.baseURL;
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

api.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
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
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out. If Render free server was sleeping, wait 20–30 seconds and try again.';
  }
  if (!err?.response) {
    return `Cannot reach TuneFlow API server (${getApiBaseUrl()}). Ensure the backend server is running and reachable.`;
  }
  return err.message || fallback;
}

export default api;
