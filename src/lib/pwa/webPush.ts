'use client';

import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import type { PushSubscriptionRecord } from '@/lib/types/database';

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';

export function isWebPushConfigured(): boolean {
  return Boolean(VAPID_PUBLIC_KEY.trim());
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function getLocalTimezoneInfo(): { timezoneName: string; timezoneOffsetMinutes: number } {
  const timezoneName =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      : 'UTC';
  // JS getTimezoneOffset() is inverted (UTC - local), so negate for standard UTC+offset minutes
  const timezoneOffsetMinutes = -new Date().getTimezoneOffset();
  return { timezoneName, timezoneOffsetMinutes };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeToBackgroundPush(userId: string): Promise<{
  ok: boolean;
  reason?: string;
}> {
  if (!isWebPushSupported()) {
    return { ok: false, reason: 'Push notifications are not supported on this browser.' };
  }

  const perm =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();
  if (perm !== 'granted') {
    return { ok: false, reason: 'Notification permission was denied in browser settings.' };
  }

  if (!isWebPushConfigured()) {
    return {
      ok: false,
      reason:
        'Browser notifications enabled! Add NEXT_PUBLIC_VAPID_PUBLIC_KEY and deploy the Cloudflare Worker to enable locked-screen background push.',
    };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const appServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY.trim());
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey.buffer as ArrayBuffer,
      });
    }

    const json = sub.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return { ok: false, reason: 'Browser returned an incomplete push subscription.' };
    }

    const tz = getLocalTimezoneInfo();
    const record: PushSubscriptionRecord = {
      endpoint: json.endpoint,
      keys: {
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      },
      enabled: true,
      timezoneName: tz.timezoneName,
      timezoneOffsetMinutes: tz.timezoneOffsetMinutes,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 180) : undefined,
      updatedAt: new Date().toISOString(),
    };

    if (db) {
      await setDoc(doc(db, 'users', userId, 'push_subscriptions', 'default'), record, {
        merge: true,
      });
    }

    return { ok: true };
  } catch (err) {
    console.error('Background push subscription error:', err);
    return { ok: false, reason: 'Could not register background push on this device.' };
  }
}

export async function unsubscribeFromBackgroundPush(userId: string): Promise<void> {
  try {
    const sub = await getActivePushSubscription();
    if (sub) await sub.unsubscribe();
  } catch {
    // ignore
  }
  if (db) {
    await setDoc(
      doc(db, 'users', userId, 'push_subscriptions', 'default'),
      { enabled: false, updatedAt: new Date().toISOString() },
      { merge: true }
    ).catch(() => {});
  }
}
