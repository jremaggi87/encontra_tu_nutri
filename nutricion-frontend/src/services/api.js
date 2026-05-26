import { Platform } from 'react-native';

export const API_BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';

let _authToken = null;
let _refreshToken = null;
let _onTokenRefreshed = null; // callback(newAccessToken, newRefreshToken)
let _onSessionExpired = null; // callback()
let _isRefreshing = false;
let _refreshQueue = [];

export function setAuthToken(token) {
  _authToken = token || null;
}

export function setRefreshToken(token) {
  _refreshToken = token || null;
}

export function setTokenCallbacks({ onTokenRefreshed, onSessionExpired }) {
  _onTokenRefreshed = onTokenRefreshed || null;
  _onSessionExpired = onSessionExpired || null;
}

async function attemptTokenRefresh() {
  if (!_refreshToken) return false;
  if (_isRefreshing) {
    return new Promise((resolve) => _refreshQueue.push(resolve));
  }
  _isRefreshing = true;
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: _refreshToken }),
    });
    if (!response.ok) {
      _authToken = null;
      _refreshToken = null;
      if (_onSessionExpired) _onSessionExpired();
      _refreshQueue.forEach((r) => r(false));
      _refreshQueue = [];
      return false;
    }
    const data = await response.json();
    _authToken = data.accessToken;
    if (data.refreshToken) _refreshToken = data.refreshToken;
    if (_onTokenRefreshed) _onTokenRefreshed(data.accessToken, data.refreshToken || _refreshToken);
    _refreshQueue.forEach((r) => r(true));
    _refreshQueue = [];
    return true;
  } catch {
    _refreshQueue.forEach((r) => r(false));
    _refreshQueue = [];
    return false;
  } finally {
    _isRefreshing = false;
  }
}

function buildHeaders(extraHeaders) {
  const auth = _authToken ? { Authorization: `Bearer ${_authToken}` } : {};
  return { 'Content-Type': 'application/json', ...auth, ...extraHeaders };
}

function throwApiError(status, data) {
  const detail = data?.supabaseError ? `\nDetalle: ${data.supabaseError}` : '';
  const error = new Error(`${data?.message || 'Error de API'}${detail}`);
  error.status = status;
  throw error;
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => null);
  return { response, data };
}

export async function apiRequest(path, options = {}) {
  const { headers: extraHeaders, ...rest } = options;
  const url = `${API_BASE_URL}${path}`;
  const { response, data } = await fetchJson(url, { headers: buildHeaders(extraHeaders), ...rest });

  if (response.status === 401) {
    if (_refreshToken) {
      const refreshed = await attemptTokenRefresh();
      if (refreshed) {
        const { response: r2, data: d2 } = await fetchJson(url, { headers: buildHeaders(extraHeaders), ...rest });
        if (!r2.ok) throwApiError(r2.status, d2);
        return d2;
      }
    } else {
      // No refresh token (e.g. old stored session) — force re-login
      _authToken = null;
      if (_onSessionExpired) _onSessionExpired();
    }
  }

  if (!response.ok) throwApiError(response.status, data);
  return data;
}
