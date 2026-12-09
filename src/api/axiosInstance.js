import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'https://axis.moneymitraa.com/admin/api';
// LOCAL :- http://localhost/kaushik/axis/api
// LIVE :- https://axis.moneymitraa.com/admin/api
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Accept': 'application/json',
  },
  timeout: 20000,
});

// Attach JWT Bearer token & handle FormData headers properly
axiosInstance.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem('axis_auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // ignore storage errors
    }

    if (config.data instanceof FormData) {
      // Let browser generate multipart/form-data with boundary
      if (config.headers && typeof config.headers.delete === 'function') {
        config.headers.delete('Content-Type');
      } else if (config.headers) {
        delete config.headers['Content-Type'];
      }
    } else if (config.headers && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for unified response and Blob error handling
axiosInstance.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error) => {
    let errorMsg = error.response?.data?.message || error.message || 'An unexpected error occurred';

    if (error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed && parsed.message) {
          errorMsg = parsed.message;
        }
      } catch (e) {
        // ignore blob parse error
      }
    }

    return Promise.reject(new Error(errorMsg));
  }
);

export default axiosInstance;
