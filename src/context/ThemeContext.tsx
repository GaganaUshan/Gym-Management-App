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

  const updateDynamicFavicon = useCallback((accentPreset: AccentPreset) => {
    if (typeof document === 'undefined') return;
    const hex = ACCENT_OPTIONS.find((o) => o.id === accentPreset)?.hex || '#E8FF47';
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Dark graphite rounded badge background
        ctx.fillStyle = '#191B19';
        const r = 14;
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.arcTo(size, 0, size, size, r);
        ctx.arcTo(size, size, 0, size, r);
        ctx.arcTo(0, size, 0, 0, r);
        ctx.arcTo(0, 0, size, 0, r);
        ctx.closePath();
        ctx.fill();

        // Tint the lotus mask into the chosen accent color on a temp canvas
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = size;
        maskCanvas.height = size;
        const mctx = maskCanvas.getContext('2d');
        if (!mctx) return;
        const pad = 10;
        mctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
        mctx.globalCompositeOperation = 'source-in';
        mctx.fillStyle = hex;
        mctx.fillRect(0, 0, size, size);

        ctx.drawImage(maskCanvas, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');

        let link = document.querySelector<HTMLLinkElement>('link[data-bodyflow-dynamic-icon="true"]');
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          link.type = 'image/png';
          link.setAttribute('data-bodyflow-dynamic-icon', 'true');
          document.head.appendChild(link);
        }
        link.href = dataUrl;
      } catch {
        // ignore canvas errors
      }
    };
    img.src = '/icons/bodyflow-logo.png';
  }, []);

  const applyToDom = useCallback(
    (t: ThemeMode, a: AccentPreset, rm: boolean) => {
      if (typeof document === 'undefined') return;
      document.documentElement.setAttribute('data-theme', t);
      document.documentElement.setAttribute('data-accent', a);
      document.documentElement.setAttribute('data-reduced-motion', rm ? 'true' : 'false');
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', t === 'dark' ? '#0A0B0B' : '#3E403E');
      }
      updateDynamicFavicon(a);
    },
    [updateDynamicFavicon]
  );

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
