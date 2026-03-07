import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkColors, lightColors } from '../theme/colors';

const THEME_KEY = 'mediverse_theme_mode';

const ThemeContext = createContext({
  mode: 'light',
  colors: lightColors,
  isDark: false,
  setMode: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState('light');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadTheme() {
      try {
        const saved = await AsyncStorage.getItem(THEME_KEY);
        if (!mounted) return;
        if (saved === 'dark' || saved === 'light') {
          setModeState(saved);
        }
      } finally {
        if (mounted) {
          setHydrated(true);
        }
      }
    }

    loadTheme();
    return () => {
      mounted = false;
    };
  }, []);

  const setMode = async (nextMode) => {
    if (nextMode !== 'dark' && nextMode !== 'light') return;
    setModeState(nextMode);
    await AsyncStorage.setItem(THEME_KEY, nextMode);
  };

  const toggleTheme = async () => {
    const next = mode === 'dark' ? 'light' : 'dark';
    await setMode(next);
  };

  const value = useMemo(
    () => ({
      mode,
      colors: mode === 'dark' ? darkColors : lightColors,
      isDark: mode === 'dark',
      setMode,
      toggleTheme,
      hydrated,
    }),
    [mode, hydrated]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
