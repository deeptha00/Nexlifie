import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';

const ThemeContext = createContext(null);

/* false while hydrating (and on the server), true on every client render after.
   Pages are prerendered with the dark theme, so components must render 'dark'
   during hydration or React throws a hydration mismatch (#418) for visitors on
   the light theme. The page colours are already right before then: index.html
   sets data-theme from localStorage before first paint. */
const noopSubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    try {
      const stored = localStorage.getItem('nexlifie-theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch (e) {}
    return 'dark'; // matches index.html's pre-paint script default, and the SSR fallback (no localStorage) — keeps hydration in sync
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('nexlifie-theme', theme);
    } catch (e) {}
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const hydrated = useHydrated();
  const renderedTheme = hydrated ? theme : 'dark';

  return (
    <ThemeContext.Provider value={{ theme: renderedTheme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
};
