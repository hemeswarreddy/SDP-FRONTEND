const runtimeEnv = typeof window !== 'undefined' ? window.__ENV__ || {} : {};

function stripTrailingSlash(url) {
  return String(url || '').replace(/\/+$/, '');
}

export const API_GATEWAY_URL = stripTrailingSlash(
  runtimeEnv.VITE_API_GATEWAY_URL ||
    import.meta.env.VITE_API_GATEWAY_URL ||
    'http://localhost:2029'
);

export const AUTH_SERVICE_URL = stripTrailingSlash(
  runtimeEnv.VITE_AUTH_SERVICE_URL ||
    import.meta.env.VITE_AUTH_SERVICE_URL ||
    API_GATEWAY_URL
);

const rawUseProxy =
  runtimeEnv.VITE_USE_PROXY ?? import.meta.env.VITE_USE_PROXY;

export const USE_DEV_PROXY = rawUseProxy === 'true' || rawUseProxy === true;

export const STORAGE_KEYS = {
  TOKEN: 'careerlink_token',
  USER: 'careerlink_user',
  PROFILE_META_PREFIX: 'careerlink_profile_meta_',
  JOB_META_PREFIX: 'careerlink_job_meta_',
  APPLICATION_META_PREFIX: 'careerlink_app_meta_',
  RECRUITER_SESSION_PREFIX: 'careerlink_recruiter_meta_',
};
