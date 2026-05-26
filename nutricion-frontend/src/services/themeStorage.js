import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

const THEME_KEY = 'nutrimatch_theme_preference';
const THEME_FILE_NAME = 'nutrimatch-theme.json';
const themeFileUri = `${FileSystem.documentDirectory || ''}${THEME_FILE_NAME}`;

export async function getStoredThemePreference() {
  try {
    if (Platform.OS === 'web') {
      return window.localStorage.getItem(THEME_KEY);
    }

    if (!FileSystem.documentDirectory) {
      return null;
    }

    const fileInfo = await FileSystem.getInfoAsync(themeFileUri);
    if (!fileInfo.exists) {
      return null;
    }

    const raw = await FileSystem.readAsStringAsync(themeFileUri);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.preference || null;
  } catch {
    return null;
  }
}

export async function storeThemePreference(preference) {
  if (!preference) return;

  if (Platform.OS === 'web') {
    window.localStorage.setItem(THEME_KEY, preference);
    return;
  }

  if (!FileSystem.documentDirectory) {
    return;
  }

  await FileSystem.writeAsStringAsync(
    themeFileUri,
    JSON.stringify({ preference })
  );
}

