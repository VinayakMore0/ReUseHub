import axios from 'axios';

export const TOKEN_KEY = 'reusehub_token';

// Empty in development (Vite proxies /api). Set VITE_API_URL when the API lives on another domain.
const API_ORIGIN = import.meta.env.VITE_API_URL || '';

const api = axios.create({ baseURL: `${API_ORIGIN}/api` });

// Photos are either full Cloudinary URLs or paths like /uploads/x.jpg served by our own API
export const assetUrl = (path) => {
  if (!path) return '';
  return /^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path}`;
};

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says our token is no longer valid, log the user out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('reusehub:logout'));
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.request) return 'Cannot reach the server. Check that the backend is running.';
  return error.message || 'Something went wrong';
};

// Field-level messages from the server, e.g. { email: 'Enter a valid email address' }
export const getFieldErrors = (error) => error.response?.data?.errors || {};

export default api;
