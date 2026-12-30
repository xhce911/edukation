import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { THEMES } from './themes';

const ThemeContext = createContext(null);
const THEME_KEY = 'edukation.theme';

function readStoredTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t && THEMES[t]) return t;
  } catch {
    /* ignore */
  }
  return 'clasico';
}

function applyTokens(tokens) {
  const root = document.documentElement;
  root.style.cssText = '';
  for (const [key, value] of Object.entries(tokens)) {
    root.style.setProperty(`--${key}`, value);
  }
}

/**
 * Theme provider: swaps the app's color palette by overriding the CSS custom
 * properties declared in `:root`. Selection is persisted across sessions.
 */
export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(readStoredTheme);

  useEffect(() => {
    applyTokens(THEMES[themeId].tokens);
    localStorage.setItem(THEME_KEY, themeId);
  }, [themeId]);

  const setTheme = useCallback((id) => {
    if (THEMES[id]) setThemeId(id);
  }, []);

  const resetTheme = useCallback(() => setThemeId('clasico'), []);

  const value = {
    themeId,
    theme: THEMES[themeId],
    setTheme,
    resetTheme,
    themes: THEMES,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return ctx;
}