import { Platform } from 'react-native';

export const API_BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = data?.supabaseError ? `\nDetalle: ${data.supabaseError}` : '';
    const error = new Error(`${data?.message || 'Error de API'}${detail}`);
    error.status = response.status;
    throw error;
  }

  return data;
}
