"use client";

import { LangProvider } from "@/contexts/LangContext";
import { MusicProvider } from "@/contexts/MusicContext";
import {
  ReactNode,
  useEffect,
  useCallback,
  useMemo,
  createContext,
  useContext,
  useSyncExternalStore,
} from "react";
import { LazyMotion, domMax } from "framer-motion";

export type Theme = "light" | "dark";

const ThemeContext = createContext<{
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
} | null>(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      theme: "dark" as Theme,
      setTheme: () => {},
      toggleTheme: () => {},
    };
  }
  return context;
}

const themeListeners = new Set<() => void>();

function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  const saved = window.localStorage.getItem("portfolio-theme-v3");
  if (saved === "light" || saved === "dark") return saved;
  const legacy = window.localStorage.getItem("portfolio-theme-v2");
  if (legacy === "light" || legacy === "dark") return legacy;
  return "dark";
}

function subscribeTheme(callback: () => void) {
  themeListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === "portfolio-theme-v3" || e.key === "portfolio-theme-v2") {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    themeListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function emitThemeChange() {
  themeListeners.forEach((fn) => fn());
}

function applyThemeToDocument(nextTheme: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", nextTheme);
  // Preserve Next.js font CSS variable classes — never overwrite root.className!
  root.classList.remove("light", "dark");
  root.classList.add(nextTheme);
}

export function Providers({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore<Theme>(
    subscribeTheme,
    readStoredTheme,
    () => "dark"
  );

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback((newTheme: Theme) => {
    window.localStorage.setItem("portfolio-theme-v3", newTheme);
    applyThemeToDocument(newTheme);
    emitThemeChange();
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = readStoredTheme() === "dark" ? "light" : "dark";
    window.localStorage.setItem("portfolio-theme-v3", next);
    applyThemeToDocument(next);
    emitThemeChange();
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      <LazyMotion features={domMax} strict>
        <LangProvider>
          <MusicProvider>{children}</MusicProvider>
        </LangProvider>
      </LazyMotion>
    </ThemeContext.Provider>
  );
}
