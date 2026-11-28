import axios from 'axios';
import {
  API_GATEWAY_URL,
  AUTH_SERVICE_URL,
  STORAGE_KEYS,
  USE_DEV_PROXY,
} from '../config/apiConfig';

const gatewayBaseURL = USE_DEV_PROXY ? '' : API_GATEWAY_URL;
const authBaseURL = USE_DEV_PROXY ? '' : AUTH_SERVICE_URL;

function attachAuthInterceptor(instance) {
  instance.interceptors.request.use(
    (config) => {
      const token =
        localStorage.getItem(STORAGE_KEYS.TOKEN) ||
        localStorage.getItem('token');

      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;
      const requestUrl = error?.config?.url || '';
      const isAuthAttempt =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/profile/add');

      if (status === 401 && !isAuthAttempt) {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
        window.dispatchEvent(new CustomEvent('careerlink:unauthorized'));

        const currentPath = window.location.pathname;
        if (currentPath !== '/login' && currentPath !== '/register') {
          window.location.assign('/login?expired=true');
        }
      }
      return Promise.reject(error);
    }
  );

  return instance;
}

/**
 * Primary Axios instance routed through the Spring Cloud API Gateway
 * (/profile/**, /job/**, /application/** -> http://localhost:2029)
 */
export const apiClient = attachAuthInterceptor(
  axios.create({
    baseURL: gatewayBaseURL,
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  })
);

/**
 * Auth Axios instance for ProfileService /auth/** endpoints (http://localhost:7001)
 */
export const authClient = attachAuthInterceptor(
  axios.create({
    baseURL: authBaseURL,
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  })
);

export function extractApiError(error, fallback = 'An unexpected error occurred.') {
  if (!error) return fallback;
  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
    const isHttpsPage =
      typeof window !== 'undefined' && window.location?.protocol === 'https:';
    if (isHttpsPage) {
      return 'Unable to reach CareerLink API Gateway. Ensure VITE_API_GATEWAY_URL uses HTTPS (or configure Netlify proxy redirects in netlify.toml) and that CORS is enabled.';
    }
    return 'Unable to reach CareerLink backend services. Please verify API Gateway (port 2029) and microservices are running.';
  }
  return error?.message || fallback;
}
