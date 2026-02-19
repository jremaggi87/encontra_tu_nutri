import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

const SESSION_KEY = 'nutrimatch_user_session';
const SESSION_FILE_NAME = 'nutrimatch-session.json';
const sessionFileUri = `${FileSystem.documentDirectory || ''}${SESSION_FILE_NAME}`;

export async function getStoredSessionUser() {
  try {
    if (Platform.OS === 'web') {
      const raw = window.localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    }

    if (!FileSystem.documentDirectory) {
      return null;
    }

    const fileInfo = await FileSystem.getInfoAsync(sessionFileUri);
    if (!fileInfo.exists) {
      return null;
    }

    const raw = await FileSystem.readAsStringAsync(sessionFileUri);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

export async function storeSessionUser(user) {
  const raw = JSON.stringify(user);

  if (Platform.OS === 'web') {
    window.localStorage.setItem(SESSION_KEY, raw);
    return;
  }

  if (!FileSystem.documentDirectory) {
    return;
  }

  await FileSystem.writeAsStringAsync(sessionFileUri, raw);
}

export async function clearStoredSessionUser() {
  if (Platform.OS === 'web') {
    window.localStorage.removeItem(SESSION_KEY);
    return;
  }

  if (!FileSystem.documentDirectory) {
    return;
  }

  const fileInfo = await FileSystem.getInfoAsync(sessionFileUri);
  if (fileInfo.exists) {
    await FileSystem.deleteAsync(sessionFileUri, { idempotent: true });
  }
}
