'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';
import { LiquidButton } from '@/components/ui/liquid-glass-button';

const STORAGE_KEY = 'kilora-theme';
const THEME_EVENT = 'kilora-theme-change';

const ThemeContext = createContext({
  theme: 'dark',
  setTheme: () => {},
  toggleTheme: () => {},
});

function readStoredTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

function applyThemeToDom(nextTheme) {
  if (typeof document === 'undefined') return;
  const resolved = nextTheme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', resolved);
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', resolved);
  }
}

function subscribeTheme(onStoreChange) {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onStoreChange();
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

/**
 * Menyinkronkan tema Light/Dark (default: dark sesuai tema saat ini) ke DOM,
 * meta[name="color-scheme"], dan localStorage, serta menyediakan filter SVG Liquid Glass untuk card.
 */
export function ThemeProvider({ children }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    readStoredTheme,
    () => 'dark'
  );

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setTheme = useCallback((nextTheme) => {
    const resolved = nextTheme === 'light' ? 'light' : 'dark';
    try {
      window.localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi browser
    }
    applyThemeToDom(resolved);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {/* Filter SVG Liquid Glass bersama untuk .glass-panel dan .glass-card */}
      <svg className="hidden" aria-hidden="true">
        <defs>
        <filter
          id="kilora-card-glass"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035 0.035"
            numOctaves="1"
            seed="2"
            result="turbulence"
          />
          <feGaussianBlur in="turbulence" stdDeviation="2.5" result="blurredNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="blurredNoise"
            scale="42"
            xChannelSelector="R"
            yChannelSelector="B"
            result="displaced"
          />
          <feGaussianBlur in="displaced" stdDeviation="3" result="finalBlur" />
          <feComposite in="finalBlur" in2="finalBlur" operator="over" />
        </filter>
        </defs>
      </svg>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * Tombol pengalih tema Light / Dark dengan gaya LiquidButton.
 */
export function ThemeToggleButton({ className = '', size = 'sm' }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  return (
    <LiquidButton
      type="button"
      size={size}
      variant="default"
      onClick={toggleTheme}
      aria-label={isLight ? 'Ubah ke mode gelap' : 'Ubah ke mode terang'}
      title={isLight ? 'Beralih ke Dark Mode' : 'Beralih ke Light Mode'}
      className={`min-w-11 !px-3 ${className}`}
    >
      {isLight ? (
        <>
          <svg className="h-4 w-4 text-[#235DDF]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        </>
      ) : (
        <>
          <svg className="h-4 w-4 text-[#A5F3FC]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        </>
      )}
    </LiquidButton>
  );
}
