import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { getStoredThemePreference, storeThemePreference } from '../../services/themeStorage';

const ThemeContext = createContext({
  preference: 'system',
  resolvedTheme: 'light',
  isDark: false,
  setPreference: () => {},
});

export function AppThemeProvider({ children }) {
  const systemColorScheme = useColorScheme();
  const [preference, setPreferenceState] = useState('system');

  useEffect(() => {
    let mounted = true;
    const loadPreference = async () => {
      const stored = await getStoredThemePreference();
      if (!mounted) return;
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setPreferenceState(stored);
      }
    };
    loadPreference();
    return () => {
      mounted = false;
    };
  }, []);

  const resolvedTheme =
    preference === 'system'
      ? (systemColorScheme === 'dark' ? 'dark' : 'light')
      : preference;

  const isDark = resolvedTheme === 'dark';

  const setPreference = async (nextPreference) => {
    if (!['light', 'dark', 'system'].includes(nextPreference)) {
      return;
    }
    setPreferenceState(nextPreference);
    await storeThemePreference(nextPreference);
  };

  const value = useMemo(
    () => ({ preference, resolvedTheme, isDark, setPreference }),
    [preference, resolvedTheme, isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}

