"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  accentColor: string;
  setTheme: (theme: Theme) => void;
  setAccentColor: (color: string) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const themes = {
  emerald: "#10b981",
  blue: "#3b82f6",
  violet: "#8b5cf6",
  amber: "#f59e0b",
  red: "#ef4444",
  pink: "#ec4899",
  indigo: "#6366f1",
  cyan: "#06b6d4",
  rose: "#f43f5e",
  orange: "#fb923c",
  teal: "#14b8a6",
  lime: "#84cc16",
  fuchsia: "#d946ef",
  sky: "#0ea5e9",
  yellow: "#facc15",
  stone: "#78716c",
  crimson: "#9f1239",
  royal: "#2563eb",
  plum: "#701a75",
  mint: "#2dd4bf",
  slate: "#475569",
};

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState<Theme>("light");
  const [accentColor, setAccentColor] = useState<string>(themes.emerald); // Changed from themes.green to themes.emerald
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as Theme;
    const savedAccent = localStorage.getItem("accentColor");

    if (savedTheme) {
      setTheme(savedTheme);
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
    }

    if (savedAccent) {
      setAccentColor(savedAccent);
    }

    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const root = window.document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
    localStorage.setItem("theme", theme);
  }, [theme, mounted]);

  useEffect(() => {
    if (!mounted) return;

    const root = window.document.documentElement;
    root.style.setProperty("--accent", accentColor);
    localStorage.setItem("accentColor", accentColor);
  }, [accentColor, mounted]);

  return (
    <ThemeContext.Provider value={{ theme, accentColor, setTheme, setAccentColor }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
