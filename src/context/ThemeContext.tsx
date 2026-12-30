'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { AccentPreset, CustomMotivationAvatar, ThemeMode } from '@/lib/types/database';

export const ACCENT_OPTIONS: { id: AccentPreset; label: string; hex: string }[] = [
  { id: 'volt', label: 'Volt Lime', hex: '#E8FF47' },
  { id: 'sky', label: 'Sky Blue', hex: '#7DD3FC' },
  { id: 'mint', label: 'Mint Sage', hex: '#6EE7B7' },
  { id: 'lavender', label: 'Soft Lavender', hex: '#C4B5FD' },
  { id: 'peach', label: 'Warm Peach', hex: '#FDBA74' },
  { id: 'rose', label: 'Soft Rose', hex: '#FDA4AF' },
];

interface ThemeContextValue {
  theme: ThemeMode;
  accent: AccentPreset;
  reducedMotion: boolean;
  avatarId: string | null;
  customAvatar: CustomMotivationAvatar | null;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  setAccent: (next: AccentPreset) => void;
  setReducedMotion: (next: boolean) => void;
  setAvatarId: (next: string | null) => void;
  setCustomAvatar: (next: CustomMotivationAvatar | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_THEME = 'bodyflow_theme';
const STORAGE_ACCENT = 'bodyflow_accent';
const STORAGE_MOTION = 'bodyflow_reduced_motion';
const STORAGE_AVATAR = 'bodyflow_avatar_id';
const STORAGE_CUSTOM_AVATAR = 'bodyflow_custom_avatar';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [accent, setAccentState] = useState<AccentPreset>('volt');
  const [reducedMotion, setReducedMotionState] = useState<boolean>(false);
  const [avatarId, setAvatarIdState] = useState<string | null>(null);
  const [customAvatar, setCustomAvatarState] = useState<CustomMotivationAvatar | null>(null);

  const applyToDom = useCallback((t: ThemeMode, a: AccentPreset, rm: boolean) => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.setAttribute('data-accent', a);
    document.documentElement.setAttribute('data-reduced-motion', rm ? 'true' : 'false');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', t === 'dark' ? '#0A0B0B' : '#3E403E');
    }
  }, []);

  useEffect(() => {
    try {
      const savedTheme = (localStorage.getItem(STORAGE_THEME) as ThemeMode) || 'light';
      const savedAccent = (localStorage.getItem(STORAGE_ACCENT) as AccentPreset) || 'volt';
      const savedMotion = localStorage.getItem(STORAGE_MOTION) === 'true';
      const savedAvatar = localStorage.getItem(STORAGE_AVATAR) || null;
      const savedCustomRaw = localStorage.getItem(STORAGE_CUSTOM_AVATAR);
      setThemeState(savedTheme);
      setAccentState(savedAccent);
      setReducedMotionState(savedMotion);
      setAvatarIdState(savedAvatar);
      if (savedCustomRaw) {
        try {
          setCustomAvatarState(JSON.parse(savedCustomRaw) as CustomMotivationAvatar);
        } catch {
          // ignore corrupted cache
        }
      }
      applyToDom(savedTheme, savedAccent, savedMotion);
    } catch {
      applyToDom('light', 'volt', false);
    }
  }, [applyToDom]);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      try {
        localStorage.setItem(STORAGE_THEME, next);
      } catch {
        // ignore storage errors
      }
      applyToDom(next, accent, reducedMotion);
    },
    [accent, reducedMotion, applyToDom]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  }, [theme, setTheme]);

  const setAccent = useCallback(
    (next: AccentPreset) => {
      setAccentState(next);
      try {
        localStorage.setItem(STORAGE_ACCENT, next);
      } catch {
        // ignore
      }
      applyToDom(theme, next, reducedMotion);
    },
    [theme, reducedMotion, applyToDom]
  );

  const setReducedMotion = useCallback(
    (next: boolean) => {
      setReducedMotionState(next);
      try {
        localStorage.setItem(STORAGE_MOTION, next ? 'true' : 'false');
      } catch {
        // ignore
      }
      applyToDom(theme, accent, next);
    },
    [theme, accent, applyToDom]
  );

  const setAvatarId = useCallback((next: string | null) => {
    setAvatarIdState(next);
    try {
      if (next) localStorage.setItem(STORAGE_AVATAR, next);
      else localStorage.removeItem(STORAGE_AVATAR);
    } catch {
      // ignore
    }
  }, []);

  const setCustomAvatar = useCallback((next: CustomMotivationAvatar | null) => {
    setCustomAvatarState(next);
    try {
      if (next) localStorage.setItem(STORAGE_CUSTOM_AVATAR, JSON.stringify(next));
      else localStorage.removeItem(STORAGE_CUSTOM_AVATAR);
    } catch {
      // ignore quota errors
    }
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        accent,
        reducedMotion,
        avatarId,
        customAvatar,
        setTheme,
        toggleTheme,
        setAccent,
        setReducedMotion,
        setAvatarId,
        setCustomAvatar,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
