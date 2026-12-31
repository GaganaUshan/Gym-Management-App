import { buildPushPayload, type PushSubscription, type VapidKeys } from '@block65/webcrypto-web-push';

export interface Env {
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string; // e.g. mailto:support@centraqube.com
  CRON_MANUAL_SECRET?: string;
}

interface PushNotificationPayload {
  title: string;
  body: string;
  tag: string;
  url: string;
  icon?: string;
}

const AVATAR_ICON_MAP: Record<string, string> = {
  'sung-jinwoo': '/avatars/male/sung-jinwoo.png',
  'toji-fushiguro': '/avatars/male/toji-fushiguro.png',
  kokushibo: '/avatars/male/kokushibo.png',
  'roronoa-zoro': '/avatars/male/roronoa-zoro.png',
  sage: '/avatars/female/sage.png',
  viper: '/avatars/female/viper.png',
  'mikasa-ackerman': '/avatars/female/mikasa-ackerman.jpg',
  ladybug: '/avatars/female/ladybug.png',
};

// ---------- Base64url & Google OAuth2 RS256 JWT (Pure Web Crypto) ----------

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getGoogleAccessToken(env: Env): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: env.FIREBASE_CLIENT_EMAIL,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${claimSet}`;

  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(env.FIREBASE_PRIVATE_KEY),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned)
  );
  const assertion = `${unsigned}.${base64UrlEncode(new Uint8Array(sigBuf))}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!res.ok) {
    throw new Error(`Google OAuth token failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

// ---------- Firestore REST Helpers ----------

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { mapValue: { fields?: Record<string, FirestoreValue> } }
  | { arrayValue: { values?: FirestoreValue[] } };

function decodeValue(v?: FirestoreValue): unknown {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in v) {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) {
      out[k] = decodeValue(val);
    }
    return out;
  }
  return undefined;
}

function decodeDoc(fields?: Record<string, FirestoreValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields || {})) {
    out[k] = decodeValue(v);
  }
  return out;
}

async function firestoreGet(
  projectId: string,
  token: string,
  path: string
): Promise<Record<string, unknown> | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${path}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore GET ${path} failed: ${res.status}`);
  const data = (await res.json()) as { fields?: Record<string, FirestoreValue> };
  return decodeDoc(data.fields);
}

async function firestoreListUsers(projectId: string, token: string): Promise<string[]> {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users?pageSize=200`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Firestore list users failed: ${res.status}`);
  const data = (await res.json()) as { documents?: { name: string }[] };
  return (data.documents || []).map((d) => d.name.split('/').pop() || '').filter(Boolean);
}

async function firestorePatchSentLog(
  projectId: string,
  token: string,
  uid: string,
  sentLog: Record<string, string>,
  enabled = true
): Promise<void> {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}/push_subscriptions/default?updateMask.fieldPaths=sentLog&updateMask.fieldPaths=enabled`;
  const sentLogFields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(sentLog)) {
    sentLogFields[k] = { stringValue: v };
  }
  await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        enabled: { booleanValue: enabled },
        sentLog: { mapValue: { fields: sentLogFields } },
      },
    }),
  });
}

// ---------- Time & Schedule Helpers ----------

function parseHHMM(hhmm?: string): number | null {
  if (!hhmm || typeof hhmm !== 'string') return null;
  const parts = hhmm.split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
  return parts[0] * 60 + parts[1];
}

function format12h(totalMin: number): string {
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function isInWindow(curMin: number, targetMin: number, windowLen = 15): boolean {
  const normalizedTarget = ((targetMin % 1440) + 1440) % 1440;
  const diff = (curMin - normalizedTarget + 1440) % 1440;
  return diff >= 0 && diff < windowLen;
}

function getHourlySlots(startHHMM: string, endHHMM: string): number[] {
  const startMin = parseHHMM(startHHMM);
  const endMin = parseHHMM(endHHMM);
  if (startMin === null || endMin === null) return [];
  const slots: number[] = [];
  if (endMin >= startMin) {
    for (let m = startMin; m <= endMin && slots.length < 24; m += 60) {
      slots.push(m);
    }
  } else {
    const span = 1440 - startMin + endMin;
    for (let offset = 0; offset <= span && slots.length < 24; offset += 60) {
      slots.push((startMin + offset) % 1440);
    }
  }
  return slots;
}

function getUserLocalClock(offsetMinutes: number): { dateKey: string; curMin: number } {
  const localMs = Date.now() + offsetMinutes * 60 * 1000;
  const d = new Date(localMs);
  const dateKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
  const curMin = d.getUTCHours() * 60 + d.getUTCMinutes();
  return { dateKey, curMin };
}

async function sendWebPush(
  env: Env,
  sub: PushSubscription,
  payload: PushNotificationPayload
): Promise<'ok' | 'expired' | 'error'> {
  const vapid: VapidKeys = {
    subject: env.VAPID_SUBJECT || 'mailto:support@centraqube.com',
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
  };

  const req = await buildPushPayload(
    {
      data: JSON.stringify(payload),
      options: { ttl: 3600 },
    },
    sub,
    vapid
  );

  const res = await fetch(sub.endpoint, req);
  if (res.status === 404 || res.status === 410) return 'expired';
  if (!res.ok) {
    console.error(`Web Push failed (${res.status}):`, await res.text());
    return 'error';
  }
  return 'ok';
}

// ---------- Core Cron Runner ----------

async function runReminderSweep(env: Env): Promise<{ checked: number; sent: number }> {
  const token = await getGoogleAccessToken(env);
  const uids = await firestoreListUsers(env.FIREBASE_PROJECT_ID, token);
  let sentCount = 0;

  for (const uid of uids) {
    const subDoc = await firestoreGet(
      env.FIREBASE_PROJECT_ID,
      token,
      `users/${uid}/push_subscriptions/default`
    );
    if (!subDoc || subDoc.enabled === false || !subDoc.endpoint) continue;

    const keys = subDoc.keys as { p256dh?: string; auth?: string } | undefined;
    if (!keys?.p256dh || !keys?.auth) continue;

    const prefs = await firestoreGet(
      env.FIREBASE_PROJECT_ID,
      token,
      `users/${uid}/preferences/default`
    );
    if (!prefs) continue;

    const offsetMin =
      typeof subDoc.timezoneOffsetMinutes === 'number'
        ? subDoc.timezoneOffsetMinutes
        : typeof prefs.timezoneOffsetMinutes === 'number'
          ? prefs.timezoneOffsetMinutes
          : 330; // default UTC+5:30 (Asia/Colombo)

    const { dateKey, curMin } = getUserLocalClock(offsetMin);
    const existingSentLog = (subDoc.sentLog as Record<string, string>) || {};
    // Prune older days to keep document tiny
    const nextSentLog: Record<string, string> = {};
    for (const [k, v] of Object.entries(existingSentLog)) {
      if (v === dateKey) nextSentLog[k] = v;
    }

    const avatarId = typeof prefs.motivationAvatarId === 'string' ? prefs.motivationAvatarId : '';
    const notificationIcon = AVATAR_ICON_MAP[avatarId] || '/icons/icon-192.png?v=3';

    const toSend: { eventKey: string; payload: PushNotificationPayload }[] = [];

    // 1. Hourly Hydration
    const hyd = prefs.hydration as
      | { enabled?: boolean; dailyTargetMl?: number; startTime?: string; endTime?: string }
      | undefined;
    if (hyd?.enabled && hyd.startTime && hyd.endTime) {
      const slots = getHourlySlots(hyd.startTime, hyd.endTime);
      const targetMl = hyd.dailyTargetMl || 2500;
      const perHourMl = Math.max(150, Math.round(targetMl / Math.max(1, slots.length) / 25) * 25);
      for (const slotMin of slots) {
        const key = `hydration_${slotMin}`;
        if (isInWindow(curMin, slotMin) && nextSentLog[key] !== dateKey) {
          toSend.push({
            eventKey: key,
            payload: {
              title: `BODYFLOW · Hourly Hydration (${format12h(slotMin)})`,
              body: `Drink ~${perHourMl} ml of water to stay on track for your ${(
                targetMl / 1000
              ).toFixed(1)} L daily goal.`,
              tag: 'bodyflow-hydration',
              url: '/home/',
            },
          });
          break;
        }
      }
    }

    // 2. Eating Window Open / Pre-Close / Close
    const rem = prefs.reminders as
      | {
          eatingWindowEnabled?: boolean;
          windowOpenTime?: string;
          windowCloseTime?: string;
          preCloseWarningMinutes?: number;
          mealRemindersEnabled?: boolean;
          breakfastTime?: string;
          breakfastEndTime?: string;
          lunchTime?: string;
          lunchEndTime?: string;
          dinnerTime?: string;
          dinnerEndTime?: string;
          sleepReminderEnabled?: boolean;
          sleepTargetTime?: string;
          sleepLeadMinutes?: number;
        }
      | undefined;

    const fastingAllowed = prefs.fastingAllowed !== false;

    if (rem?.eatingWindowEnabled) {
      const openMin = parseHHMM(rem.windowOpenTime);
      const closeMin = parseHHMM(rem.windowCloseTime);
      if (openMin !== null && isInWindow(curMin, openMin) && nextSentLog.window_open !== dateKey) {
        toSend.push({
          eventKey: 'window_open',
          payload: {
            title: 'BODYFLOW · Eating Window Open',
            body: `Your eating window is open (${format12h(openMin)}). Start with a balanced first meal.`,
            tag: 'bodyflow-window-open',
            url: '/nutrition/',
          },
        });
      }
      // Respect health/safety guardrail: skip restrictive closing alerts if fastingAllowed === false
      const lead = rem.preCloseWarningMinutes || 0;
      if (
        fastingAllowed &&
        closeMin !== null &&
        lead > 0 &&
        isInWindow(curMin, closeMin - lead) &&
        nextSentLog.window_pre_close !== dateKey
      ) {
        toSend.push({
          eventKey: 'window_pre_close',
          payload: {
            title: 'BODYFLOW · Eating Window Closing Soon',
            body: `${lead} min left before ${format12h(closeMin)}. Wrap up dinner or grab a balanced snack.`,
            tag: 'bodyflow-window-preclose',
            url: '/nutrition/',
          },
        });
      }
      if (
        fastingAllowed &&
        closeMin !== null &&
        isInWindow(curMin, closeMin) &&
        nextSentLog.window_close !== dateKey
      ) {
        toSend.push({
          eventKey: 'window_close',
          payload: {
            title: 'BODYFLOW · Eating Window Closed',
            body: `Your eating window closed at ${format12h(closeMin)}. Stay hydrated with water or unsweetened tea.`,
            tag: 'bodyflow-window-close',
            url: '/nutrition/',
          },
        });
      }
    }

    // 3. Breakfast / Lunch / Dinner Individual Start & Close Reminders
    if (rem?.mealRemindersEnabled) {
      const mealWindows = [
        {
          slot: 'Breakfast',
          startKey: 'meal_breakfast_start',
          endKey: 'meal_breakfast_end',
          startTime: rem.breakfastTime,
          endTime: rem.breakfastEndTime || '09:00',
          startBody: 'Your Breakfast window is open — tap 1-Tap Meal Check-In to log in 2 seconds.',
          endBody: 'Your Breakfast window has closed. Stay hydrated and log your plate if you haven’t yet.',
        },
        {
          slot: 'Lunch',
          startKey: 'meal_lunch_start',
          endKey: 'meal_lunch_end',
          startTime: rem.lunchTime,
          endTime: rem.lunchEndTime || '13:45',
          startBody: 'Your Lunch window is open — log Light, Balanced, Heavy, or Skipped in 1 tap.',
          endBody: 'Your Lunch window has closed. Stay hydrated until your evening meal.',
        },
        {
          slot: 'Dinner',
          startKey: 'meal_dinner_start',
          endKey: 'meal_dinner_end',
          startTime: rem.dinnerTime,
          endTime: rem.dinnerEndTime || '20:00',
          startBody: 'Your Dinner window is open — enjoy a balanced evening meal before sleep.',
          endBody: 'Your Dinner window has closed. Switch to water or unsweetened tea for restful sleep.',
        },
      ];
      for (const m of mealWindows) {
        const sMin = parseHHMM(m.startTime);
        const eMin = parseHHMM(m.endTime);

        if (sMin !== null && isInWindow(curMin, sMin) && nextSentLog[m.startKey] !== dateKey) {
          toSend.push({
            eventKey: m.startKey,
            payload: {
              title: `BODYFLOW · ${m.slot} Window Open (${format12h(sMin)})`,
              body: m.startBody,
              tag: `bodyflow-${m.startKey}`,
              url: '/nutrition/',
            },
          });
        }

        if (eMin !== null && isInWindow(curMin, eMin) && nextSentLog[m.endKey] !== dateKey) {
          toSend.push({
            eventKey: m.endKey,
            payload: {
              title: `BODYFLOW · ${m.slot} Window Closed (${format12h(eMin)})`,
              body: m.endBody,
              tag: `bodyflow-${m.endKey}`,
              url: '/nutrition/',
            },
          });
        }
      }
    }

    // 4. Sleep Wind-Down Reminder
    if (rem?.sleepReminderEnabled) {
      const sleepMin = parseHHMM(rem.sleepTargetTime);
      const lead = rem.sleepLeadMinutes || 30;
      if (
        sleepMin !== null &&
        isInWindow(curMin, sleepMin - lead) &&
        nextSentLog.sleep_winddown !== dateKey
      ) {
        toSend.push({
          eventKey: 'sleep_winddown',
          payload: {
            title: 'BODYFLOW · Sleep Wind-Down',
            body: `Your ${format12h(sleepMin)} bedtime is in ${lead} min. Dim screens and unwind for recovery.`,
            tag: 'bodyflow-sleep',
            url: '/home/',
          },
        });
      }
    }

    if (toSend.length === 0) continue;

    const pushSub: PushSubscription = {
      endpoint: String(subDoc.endpoint),
      expirationTime: null,
      keys: {
        p256dh: keys.p256dh,
        auth: keys.auth,
      },
    };

    let expired = false;
    let changed = false;
    for (const item of toSend) {
      const status = await sendWebPush(env, pushSub, {
        ...item.payload,
        icon: item.payload.icon || notificationIcon,
      });
      if (status === 'expired') {
        expired = true;
        break;
      }
      if (status === 'ok') {
        nextSentLog[item.eventKey] = dateKey;
        sentCount += 1;
        changed = true;
      }
    }

    if (expired) {
      await firestorePatchSentLog(env.FIREBASE_PROJECT_ID, token, uid, nextSentLog, false);
    } else if (changed) {
      await firestorePatchSentLog(env.FIREBASE_PROJECT_ID, token, uid, nextSentLog, true);
    }
  }

  return { checked: uids.length, sent: sentCount };
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      runReminderSweep(env).then((res) => {
        console.log('BODYFLOW push sweep complete:', JSON.stringify(res));
      })
    );
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, service: 'bodyflow-push-cron' });
    }
    if (url.pathname === '/run' && request.method === 'POST') {
      if (!env.CRON_MANUAL_SECRET) {
        return new Response('Manual trigger disabled (CRON_MANUAL_SECRET not set)', { status: 403 });
      }
      const auth = request.headers.get('x-cron-secret');
      if (auth !== env.CRON_MANUAL_SECRET) {
        return new Response('Unauthorized', { status: 401 });
      }
      const res = await runReminderSweep(env);
      return Response.json({ ok: true, ...res });
    }
    return new Response('BODYFLOW Push Cron Worker is active.', { status: 200 });
  },
};
