/* eslint-disable import/no-named-as-default-member */
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const STORAGE_TOKEN_KEY = 'recurly_api_token';
export const STORAGE_USER_KEY = 'recurly_api_user';
export const STORAGE_API_URL_KEY = 'recurly_api_custom_url';

// URL laluan lalai untuk persekitaran Web dan Mobile:
// - Web: http://recurlly-web.test/api (Laragon Apache port 80)
// - Mobile: http://172.16.1.137/api (IP Wi-Fi komputer pada port 80 Laragon)
export const getDefaultBaseUrl = () => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (
    envUrl &&
    envUrl.trim().length > 0 &&
    !envUrl.includes('excusably-serpent-morally.ngrok-free.dev')
  ) {
    const trimmed = envUrl.trim().replace(/\/+$/, '');
    return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
  }

  if (Platform.OS === 'web') {
    return 'http://recurlly-web.test/api';
  }

  return 'http://172.16.1.137/api';
};

export let CURRENT_BASE_URL = getDefaultBaseUrl();
export const BASE_URL = CURRENT_BASE_URL;

export const api = axios.create({
  baseURL: CURRENT_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

export const setApiBaseUrl = (newUrl) => {
  if (!newUrl) return;
  let normalized = newUrl.trim().replace(/\/+$/, '');
  if (!normalized.endsWith('/api')) {
    normalized = `${normalized}/api`;
  }
  CURRENT_BASE_URL = normalized;
  api.defaults.baseURL = normalized;

  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_API_URL_KEY, normalized);
      }
    } else {
      SecureStore.setItemAsync(STORAGE_API_URL_KEY, normalized).catch(() => {});
    }
  } catch {}
};

export const initApiBaseUrl = async () => {
  try {
    let saved = null;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        saved = localStorage.getItem(STORAGE_API_URL_KEY);
      }
    } else {
      saved = await SecureStore.getItemAsync(STORAGE_API_URL_KEY);
    }

    // Clear stale offline ngrok URL if cached previously
    if (saved && saved.includes('excusably-serpent-morally.ngrok-free.dev')) {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_API_URL_KEY);
      } else {
        await SecureStore.deleteItemAsync(STORAGE_API_URL_KEY).catch(() => {});
      }
      saved = null;
    }

    if (saved && saved.trim().length > 0) {
      setApiBaseUrl(saved.trim());
      return saved.trim();
    }
  } catch {}
  return CURRENT_BASE_URL;
};

// Token Storage
export const getStoredToken = async () => {
  try {
    if (Platform.OS === 'web') {
      return typeof window !== 'undefined' ? localStorage.getItem(STORAGE_TOKEN_KEY) : null;
    }
    return await SecureStore.getItemAsync(STORAGE_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setStoredToken = async (token) => {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        if (token) localStorage.setItem(STORAGE_TOKEN_KEY, token);
        else localStorage.removeItem(STORAGE_TOKEN_KEY);
      }
      return;
    }
    if (token) {
      await SecureStore.setItemAsync(STORAGE_TOKEN_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(STORAGE_TOKEN_KEY);
    }
  } catch (err) {
    console.warn('Storage error token:', err);
  }
};

// User Storage
export const getStoredUser = async () => {
  try {
    let raw = null;
    if (Platform.OS === 'web') {
      raw = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_USER_KEY) : null;
    } else {
      raw = await SecureStore.getItemAsync(STORAGE_USER_KEY);
    }
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredUser = async (user) => {
  try {
    const val = user ? JSON.stringify(user) : null;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        if (val) localStorage.setItem(STORAGE_USER_KEY, val);
        else localStorage.removeItem(STORAGE_USER_KEY);
      }
      return;
    }
    if (val) {
      await SecureStore.setItemAsync(STORAGE_USER_KEY, val);
    } else {
      await SecureStore.deleteItemAsync(STORAGE_USER_KEY);
    }
  } catch (err) {
    console.warn('Storage error user:', err);
  }
};

// Interceptor: Tambah Authorization Bearer Token automatik
api.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor: Tangani ralat 401 unauthenticated
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      console.log('API 401 Unauthorized');
    }
    return Promise.reject(error);
  }
);

// Uji sambungan API
export const testApiConnection = async (targetUrl = CURRENT_BASE_URL) => {
  try {
    const normalized = targetUrl.replace(/\/+$/, '');
    const endpoint = normalized.endsWith('/api')
      ? `${normalized}/test-connection`
      : `${normalized}/api/test-connection`;

    const res = await axios.get(endpoint, { timeout: 6000 });
    return {
      success: true,
      data: res.data,
      url: normalized,
    };
  } catch (err) {
    return {
      success: false,
      error: err.response?.data?.message || err.message || 'Cannot reach API server',
      url: targetUrl,
    };
  }
};

export default api;
