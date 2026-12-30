'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getUserPreferences } from '@/services/userService';
import { getAssessment, getGoals, getMealLogs } from '@/services/bodyflowService';
import { buildNutritionPlan } from '@/lib/calculations/nutritionEngine';
import type { HydrationSettings, ReminderScheduleSettings } from '@/lib/types/database';

const LAST_NOTIFIED_KEY = 'bodyflow_last_hydration_notify';

export const DEFAULT_HYDRATION: HydrationSettings = {
  enabled: false,
  dailyTargetMl: 2500,
  intervalMinutes: 60,
  startTime: '08:00',
  endTime: '21:00',
};

export const DEFAULT_REMINDERS: ReminderScheduleSettings = {
  eatingWindowEnabled: false,
  windowOpenTime: '08:00',
  windowCloseTime: '20:00',
  preCloseWarningMinutes: 30,
  mealRemindersEnabled: false,
  breakfastTime: '08:00',
  lunchTime: '13:00',
  dinnerTime: '19:00',
  sleepReminderEnabled: false,
  sleepTargetTime: '22:30',
  sleepLeadMinutes: 30,
};

function parseHHMMToMinutes(hhmm: string): number | null {
  const parts = hhmm?.split(':').map(Number);
  if (!parts || parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return null;
  }
  return parts[0] * 60 + parts[1];
}

function isWithinTimeWindow(startHHMM: string, endHHMM: string): boolean {
  const now = new Date();
  const curMin = now.getHours() * 60 + now.getMinutes();
  const startMin = parseHHMMToMinutes(startHHMM);
  const endMin = parseHHMMToMinutes(endHHMM);
  if (startMin === null || endMin === null) return true;
  return curMin >= startMin && curMin <= endMin;
}

/**
 * Checks whether the current local minute is within [targetMin, targetMin + 14]
 * (handles midnight wraparound cleanly).
 */
function isInTriggerWindow(curMin: number, targetMin: number, windowLen = 15): boolean {
  const normalizedTarget = ((targetMin % 1440) + 1440) % 1440;
  const diff = (curMin - normalizedTarget + 1440) % 1440;
  return diff >= 0 && diff < windowLen;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function hasSentToday(eventKey: string): boolean {
  return localStorage.getItem(`bodyflow_rem_${getTodayKey()}_${eventKey}`) === '1';
}

function markSentToday(eventKey: string): void {
  localStorage.setItem(`bodyflow_rem_${getTodayKey()}_${eventKey}`, '1');
}

function format12h(hhmm: string): string {
  const min = parseHHMMToMinutes(hhmm);
  if (min === null) return hhmm;
  const h = Math.floor(min / 60);
  const m = min % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export async function showBodyflowNotification(
  title: string,
  body: string,
  tag = 'bodyflow-reminder'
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
          tag,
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

export async function showHydrationNotification(
  title = 'BODYFLOW · Hydration Check',
  body = 'Take a moment to drink a glass of water (~250 ml) and stay balanced.'
): Promise<boolean> {
  return showBodyflowNotification(title, body, 'bodyflow-hydration');
}

export function notifyRemindersUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bodyflow:reminders-updated'));
  }
}

export function HydrationReminderManager() {
  const { firebaseUser, profile } = useAuth();

  useEffect(() => {
    if (!firebaseUser || typeof window === 'undefined') return;
    let activeHydration: HydrationSettings = DEFAULT_HYDRATION;
    let activeReminders: ReminderScheduleSettings = DEFAULT_REMINDERS;
    let fastingAllowed = true;
    let cancelled = false;

    const loadSettings = async () => {
      try {
        const [prefs, assessment, goals] = await Promise.all([
          getUserPreferences(firebaseUser.uid),
          getAssessment(firebaseUser.uid),
          getGoals(firebaseUser.uid),
        ]);
        if (cancelled) return;

        const activeGoal = goals.find((g) => g.status === 'active') || goals[0] || null;
        const plan = buildNutritionPlan(profile, assessment, activeGoal, prefs?.dailyCalorieTarget);
        fastingAllowed = plan.fastingAllowed;

        if (prefs?.hydration) {
          activeHydration = { ...DEFAULT_HYDRATION, ...prefs.hydration };
        }
        activeReminders = {
          ...DEFAULT_REMINDERS,
          windowOpenTime: plan.windowStartHHMM,
          windowCloseTime: plan.windowEndHHMM,
          breakfastTime: plan.breakfastHHMM,
          lunchTime: plan.lunchHHMM,
          dinnerTime: plan.dinnerHHMM,
          sleepTargetTime: plan.sleepHHMM,
          ...(prefs?.reminders || {}),
        };
      } catch {
        // Keep defaults on offline/network error
      }
    };

    const checkAndNotify = async () => {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;

      const now = new Date();
      const curMin = now.getHours() * 60 + now.getMinutes();

      // 1. Hydration interval reminder
      if (
        activeHydration.enabled &&
        isWithinTimeWindow(activeHydration.startTime, activeHydration.endTime)
      ) {
        const intervalMs = Math.max(15, activeHydration.intervalMinutes) * 60 * 1000;
        const lastTs = Number(localStorage.getItem(LAST_NOTIFIED_KEY) || '0');
        if (Date.now() - lastTs >= intervalMs) {
          const sent = await showHydrationNotification();
          if (sent) {
            localStorage.setItem(LAST_NOTIFIED_KEY, String(Date.now()));
          }
        }
      }

      // Fetch today's logged meals only if eating window or meal reminders are active
      let todayLabels: string[] = [];
      if (activeReminders.eatingWindowEnabled || activeReminders.mealRemindersEnabled) {
        try {
          const today = getTodayKey();
          const logs = await getMealLogs(firebaseUser.uid);
          todayLabels = logs
            .filter((m) => m.date === today)
            .map((m) => (m.mealLabel || '').toLowerCase());
        } catch {
          todayLabels = [];
        }
      }

      const hasLoggedSlot = (keywords: string[]) =>
        todayLabels.some((lbl) => keywords.some((kw) => lbl.includes(kw)));

      // 2. Eating Window Start / Pre-Close / Close reminders
      if (activeReminders.eatingWindowEnabled) {
        const openMin = parseHHMMToMinutes(activeReminders.windowOpenTime);
        const closeMin = parseHHMMToMinutes(activeReminders.windowCloseTime);

        if (openMin !== null && isInTriggerWindow(curMin, openMin) && !hasSentToday('window_open')) {
          const sent = await showBodyflowNotification(
            'BODYFLOW · Eating Window Open',
            `Your eating window is open (${format12h(activeReminders.windowOpenTime)}). Start with a balanced first meal.`,
            'bodyflow-window-open'
          );
          if (sent) markSentToday('window_open');
        }

        // Safety guardrail: do not push restrictive closing/fasting alerts if fastingAllowed is false
        if (fastingAllowed && closeMin !== null) {
          const lead = activeReminders.preCloseWarningMinutes || 0;
          if (
            lead > 0 &&
            isInTriggerWindow(curMin, closeMin - lead) &&
            !hasSentToday('window_pre_close') &&
            !hasLoggedSlot(['dinner', 'evening'])
          ) {
            const sent = await showBodyflowNotification(
              'BODYFLOW · Eating Window Closing Soon',
              `${lead} minutes left before ${format12h(activeReminders.windowCloseTime)}. Wrap up dinner or grab a balanced snack.`,
              'bodyflow-window-preclose'
            );
            if (sent) markSentToday('window_pre_close');
          }

          if (isInTriggerWindow(curMin, closeMin) && !hasSentToday('window_close')) {
            const sent = await showBodyflowNotification(
              'BODYFLOW · Eating Window Closed',
              `Your eating window closed at ${format12h(activeReminders.windowCloseTime)}. Stay hydrated with water or unsweetened tea.`,
              'bodyflow-window-close'
            );
            if (sent) markSentToday('window_close');
          }
        }
      }

      // 3. Individual Meal Reminders (smart suppression if already logged today)
      if (activeReminders.mealRemindersEnabled) {
        const mealChecks = [
          {
            key: 'meal_breakfast',
            time: activeReminders.breakfastTime,
            title: 'BODYFLOW · Breakfast Time',
            body: 'Fuel your morning with protein and steady carbs to kick off your day.',
            loggedKeywords: ['breakfast', 'first'],
          },
          {
            key: 'meal_lunch',
            time: activeReminders.lunchTime,
            title: 'BODYFLOW · Lunch Time',
            body: 'Midday recharge — pair quality protein, complex carbs, and greens.',
            loggedKeywords: ['lunch', 'midday'],
          },
          {
            key: 'meal_dinner',
            time: activeReminders.dinnerTime,
            title: 'BODYFLOW · Dinner Time',
            body: 'Time for a balanced evening meal with comfortable digestion before sleep.',
            loggedKeywords: ['dinner', 'evening'],
          },
        ];

        for (const item of mealChecks) {
          const tMin = parseHHMMToMinutes(item.time);
          if (
            tMin !== null &&
            isInTriggerWindow(curMin, tMin) &&
            !hasSentToday(item.key) &&
            !hasLoggedSlot(item.loggedKeywords)
          ) {
            const sent = await showBodyflowNotification(item.title, item.body, `bodyflow-${item.key}`);
            if (sent) markSentToday(item.key);
          }
        }
      }

      // 4. Sleep Wind-Down Reminder
      if (activeReminders.sleepReminderEnabled) {
        const sleepMin = parseHHMMToMinutes(activeReminders.sleepTargetTime);
        const lead = activeReminders.sleepLeadMinutes || 30;
        if (
          sleepMin !== null &&
          isInTriggerWindow(curMin, sleepMin - lead) &&
          !hasSentToday('sleep_winddown')
        ) {
          const sent = await showBodyflowNotification(
            'BODYFLOW · Sleep Wind-Down',
            `Your ${format12h(activeReminders.sleepTargetTime)} bedtime is in ${lead} min. Dim screens and unwind for recovery.`,
            'bodyflow-sleep'
          );
          if (sent) markSentToday('sleep_winddown');
        }
      }
    };

    loadSettings().then(() => {
      if (!cancelled) checkAndNotify();
    });

    const handleRefresh = () => {
      loadSettings().then(() => {
        if (!cancelled) checkAndNotify();
      });
    };

    window.addEventListener('bodyflow:reminders-updated', handleRefresh);
    const timer = setInterval(checkAndNotify, 60000);

    return () => {
      cancelled = true;
      window.removeEventListener('bodyflow:reminders-updated', handleRefresh);
      clearInterval(timer);
    };
  }, [firebaseUser, profile]);

  return null;
}
