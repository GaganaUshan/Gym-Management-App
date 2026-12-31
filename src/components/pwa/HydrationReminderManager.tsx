'use client';

import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getUserPreferences } from '@/services/userService';
import { getAssessment, getGoals, getMealLogs } from '@/services/bodyflowService';
import { buildNutritionPlan } from '@/lib/calculations/nutritionEngine';
import { resolveActiveAvatar } from '@/lib/avatars';
import { getActivePushSubscription } from '@/lib/pwa/webPush';
import type {
  CustomMotivationAvatar,
  HydrationSettings,
  ReminderScheduleSettings,
} from '@/lib/types/database';

const DEFAULT_HYDRATION_CADENCE_MIN = 60;

export const DEFAULT_HYDRATION: HydrationSettings = {
  enabled: false,
  dailyTargetMl: 2500,
  intervalMinutes: DEFAULT_HYDRATION_CADENCE_MIN,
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
  breakfastEndTime: '09:00',
  lunchTime: '12:30',
  lunchEndTime: '13:45',
  dinnerTime: '18:45',
  dinnerEndTime: '20:00',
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

export function formatMinutes12h(totalMin: number): string {
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Builds exact hourly reminder timestamps (in minutes from midnight)
 * starting at startHHMM and stepping every 60 minutes until endHHMM (inclusive).
 */
export function getHourlyHydrationSlots(startHHMM: string, endHHMM: string): number[] {
  const startMin = parseHHMMToMinutes(startHHMM);
  const endMin = parseHHMMToMinutes(endHHMM);
  if (startMin === null || endMin === null) return [];

  const slots: number[] = [];
  if (endMin >= startMin) {
    for (let m = startMin; m <= endMin && slots.length < 24; m += 60) {
      slots.push(m);
    }
  } else {
    // Handles overnight range (e.g. 22:00 to 06:00)
    const span = 1440 - startMin + endMin;
    for (let offset = 0; offset <= span && slots.length < 24; offset += 60) {
      slots.push((startMin + offset) % 1440);
    }
  }
  return slots;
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

function resolveNotificationIconUrl(origin: string): string {
  try {
    const avatarId = localStorage.getItem('bodyflow_avatar_id');
    const customRaw = localStorage.getItem('bodyflow_custom_avatar');
    let customAvatar: CustomMotivationAvatar | null = null;
    if (customRaw) {
      try {
        customAvatar = JSON.parse(customRaw) as CustomMotivationAvatar;
      } catch {
        customAvatar = null;
      }
    }
    const active = resolveActiveAvatar(avatarId, customAvatar);
    if (active?.image) {
      if (active.image.startsWith('data:') || active.image.startsWith('http')) {
        return active.image;
      }
      return `${origin}${active.image}`;
    }
  } catch {
    // fallback to default app icon
  }
  return `${origin}/icons/icon-192.png?v=3`;
}

export async function showBodyflowNotification(
  title: string,
  body: string,
  tag = 'bodyflow-reminder'
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const origin = window.location.origin;
  const iconUrl = resolveNotificationIconUrl(origin);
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
          breakfastEndTime: plan.breakfastEndHHMM,
          lunchTime: plan.lunchHHMM,
          lunchEndTime: plan.lunchEndHHMM,
          dinnerTime: plan.dinnerHHMM,
          dinnerEndTime: plan.dinnerEndHHMM,
          sleepTargetTime: plan.sleepHHMM,
          ...(prefs?.reminders || {}),
        };
      } catch {
        // Keep defaults on offline/network error
      }
    };

    let timer: ReturnType<typeof setInterval> | null = null;

    const hasAnyLocalReminderEnabled = () =>
      activeHydration.enabled ||
      activeReminders.eatingWindowEnabled ||
      activeReminders.mealRemindersEnabled ||
      activeReminders.sleepReminderEnabled;

    const stopTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const checkAndNotify = async () => {
      if (document.visibilityState !== 'visible') return;
      if (!hasAnyLocalReminderEnabled()) return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;

      // When true server-side Background Push is subscribed on this device,
      // stop the local interval completely so zero client timers wake up.
      const activePushSub = await getActivePushSubscription();
      if (activePushSub) {
        stopTimer();
        return;
      }

      const now = new Date();
      const curMin = now.getHours() * 60 + now.getMinutes();

      // 1. Hourly Hydration reminders across the configured active period
      if (activeHydration.enabled) {
        const slots = getHourlyHydrationSlots(activeHydration.startTime, activeHydration.endTime);
        const perHourMl = Math.max(
          150,
          Math.round(activeHydration.dailyTargetMl / Math.max(1, slots.length) / 25) * 25
        );
        for (const slotMin of slots) {
          const slotKey = `hydration_slot_${slotMin}`;
          if (isInTriggerWindow(curMin, slotMin, 15) && !hasSentToday(slotKey)) {
            const sent = await showHydrationNotification(
              `BODYFLOW · Hourly Hydration (${formatMinutes12h(slotMin)})`,
              `Drink ~${perHourMl} ml of water to stay on track for your ${(
                activeHydration.dailyTargetMl / 1000
              ).toFixed(1)} L daily goal.`
            );
            if (sent) markSentToday(slotKey);
            break;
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

      // 3. Individual Meal Start & Close Reminders (per meal)
      if (activeReminders.mealRemindersEnabled) {
        const mealWindows = [
          {
            slot: 'Breakfast',
            startKey: 'meal_breakfast_start',
            endKey: 'meal_breakfast_end',
            startTime: activeReminders.breakfastTime,
            endTime: activeReminders.breakfastEndTime || '09:00',
            startBody: 'Your Breakfast window is open — fuel up with protein and steady carbs.',
            endBody: 'Your Breakfast window has closed. Tap 1-Tap Check-In if you haven’t logged yet.',
          },
          {
            slot: 'Lunch',
            startKey: 'meal_lunch_start',
            endKey: 'meal_lunch_end',
            startTime: activeReminders.lunchTime,
            endTime: activeReminders.lunchEndTime || '13:45',
            startBody: 'Your Lunch window is open — pair quality protein, complex carbs, and greens.',
            endBody: 'Your Lunch window has closed. Stay hydrated and log your plate in 1 tap.',
          },
          {
            slot: 'Dinner',
            startKey: 'meal_dinner_start',
            endKey: 'meal_dinner_end',
            startTime: activeReminders.dinnerTime,
            endTime: activeReminders.dinnerEndTime || '20:00',
            startBody: 'Your Dinner window is open — enjoy a balanced evening meal before rest.',
            endBody: 'Your Dinner window has closed. Switch to water or unsweetened tea for restful sleep.',
          },
        ];

        for (const item of mealWindows) {
          const sMin = parseHHMMToMinutes(item.startTime);
          const eMin = parseHHMMToMinutes(item.endTime);

          if (sMin !== null && isInTriggerWindow(curMin, sMin) && !hasSentToday(item.startKey)) {
            const sent = await showBodyflowNotification(
              `BODYFLOW · ${item.slot} Window Open (${format12h(item.startTime)})`,
              item.startBody,
              `bodyflow-${item.startKey}`
            );
            if (sent) markSentToday(item.startKey);
          }

          if (eMin !== null && isInTriggerWindow(curMin, eMin) && !hasSentToday(item.endKey)) {
            const sent = await showBodyflowNotification(
              `BODYFLOW · ${item.slot} Window Closed (${format12h(item.endTime)})`,
              item.endBody,
              `bodyflow-${item.endKey}`
            );
            if (sent) markSentToday(item.endKey);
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

    const startIfNeeded = async () => {
      stopTimer();
      if (cancelled || !hasAnyLocalReminderEnabled()) return;
      const activePushSub = await getActivePushSubscription();
      if (activePushSub || cancelled) return;
      await checkAndNotify();
      if (!cancelled) {
        timer = setInterval(checkAndNotify, 60000);
      }
    };

    loadSettings().then(() => {
      if (!cancelled) startIfNeeded();
    });

    const handleRefresh = () => {
      loadSettings().then(() => {
        if (!cancelled) startIfNeeded();
      });
    };

    window.addEventListener('bodyflow:reminders-updated', handleRefresh);

    return () => {
      cancelled = true;
      window.removeEventListener('bodyflow:reminders-updated', handleRefresh);
      stopTimer();
    };
  }, [firebaseUser, profile]);

  return null;
}
