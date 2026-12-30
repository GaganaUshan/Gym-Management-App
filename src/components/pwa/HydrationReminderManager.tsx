'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getUserPreferences } from '@/services/userService';
import type { HydrationSettings } from '@/lib/types/database';

const LAST_NOTIFIED_KEY = 'bodyflow_last_hydration_notify';

export const DEFAULT_HYDRATION: HydrationSettings = {
  enabled: false,
  dailyTargetMl: 2500,
  intervalMinutes: 60,
  startTime: '08:00',
  endTime: '21:00',
};

function isWithinTimeWindow(startHHMM: string, endHHMM: string): boolean {
  const now = new Date();
  const curMin = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return true;
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  return curMin >= startMin && curMin <= endMin;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export async function showHydrationNotification(
  title = 'BODYFLOW · Hydration Check',
  body = 'Take a moment to drink a glass of water (~250 ml) and stay balanced.'
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const origin = window.location.origin;
  const iconUrl = `${origin}/icons/icon-192.png?v=2`;
  const badgeUrl = `${origin}/icons/badge-96.png`;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: iconUrl,
          badge: badgeUrl,
          tag: 'bodyflow-hydration',
        });
        return true;
      }
    }
    new Notification(title, { body, icon: iconUrl });
    return true;
  } catch {
    return false;
  }
}

export function HydrationReminderManager() {
  const { firebaseUser } = useAuth();

  useEffect(() => {
    if (!firebaseUser || typeof window === 'undefined') return;
    let activeSettings: HydrationSettings = DEFAULT_HYDRATION;
    let cancelled = false;

    const loadSettings = async () => {
      const prefs = await getUserPreferences(firebaseUser.uid);
      if (!cancelled && prefs?.hydration) {
        activeSettings = { ...DEFAULT_HYDRATION, ...prefs.hydration };
      }
    };

    loadSettings();

    const checkAndNotify = async () => {
      if (!activeSettings.enabled) return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      if (!isWithinTimeWindow(activeSettings.startTime, activeSettings.endTime)) return;

      const intervalMs = Math.max(15, activeSettings.intervalMinutes) * 60 * 1000;
      const lastTs = Number(localStorage.getItem(LAST_NOTIFIED_KEY) || '0');
      if (Date.now() - lastTs >= intervalMs) {
        const sent = await showHydrationNotification();
        if (sent) {
          localStorage.setItem(LAST_NOTIFIED_KEY, String(Date.now()));
        }
      }
    };

    const timer = setInterval(checkAndNotify, 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [firebaseUser]);

  return null;
}
