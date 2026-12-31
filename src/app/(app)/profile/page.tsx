'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BedDouble,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Droplets,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  Utensils,
} from 'lucide-react';
import { updateProfile } from 'firebase/auth';
import { useAuth } from '@/context/AuthContext';
import { ACCENT_OPTIONS, useTheme } from '@/context/ThemeContext';
import { AVATAR_CATALOGUE } from '@/lib/avatars';
import { processCustomCharacterImage } from '@/lib/image/removeBg';
import {
  DEFAULT_HYDRATION,
  DEFAULT_REMINDERS,
  formatMinutes12h,
  getHourlyHydrationSlots,
  notifyRemindersUpdated,
  requestNotificationPermission,
  showBodyflowNotification,
  showHydrationNotification,
} from '@/components/pwa/HydrationReminderManager';
import {
  getActivePushSubscription,
  getLocalTimezoneInfo,
  subscribeToBackgroundPush,
} from '@/lib/pwa/webPush';
import {
  exportUserData,
  getUserPreferences,
  updateUserPreferences,
  updateUserProfile,
} from '@/services/userService';
import { getAssessment, getGoals } from '@/services/bodyflowService';
import { buildNutritionPlan } from '@/lib/calculations/nutritionEngine';
import { getLocalDateKey } from '@/lib/date';
import type {
  AccentPreset,
  HydrationSettings,
  NutrientKey,
  ReminderScheduleSettings,
  ThemeMode,
  UnitSystem,
} from '@/lib/types/database';
import { Button, Card, ConfirmDialog, Input, Select, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function ProfilePage() {
  const { firebaseUser, profile, logout, refreshProfile } = useAuth();
  const {
    theme,
    accent,
    reducedMotion,
    avatarId,
    customAvatar,
    setTheme,
    setAccent,
    setReducedMotion,
    setAvatarId,
    setCustomAvatar,
  } = useTheme();
  const router = useRouter();
  const [avatarFilter, setAvatarFilter] = useState<'all' | 'male' | 'female' | 'custom'>(
    profile?.biologicalSex === 'female' ? 'female' : profile?.biologicalSex === 'male' ? 'male' : 'all'
  );

  // Custom Motivation Icon uploader state
  const [customName, setCustomName] = useState(customAvatar?.name || '');
  const [customMotto, setCustomMotto] = useState(customAvatar?.motto || '');
  const [customPreview, setCustomPreview] = useState<string | null>(customAvatar?.dataUrl || null);
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);
  const [processingBg, setProcessingBg] = useState(false);
  const [bgProgress, setBgProgress] = useState('');
  const [bgError, setBgError] = useState('');

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(profile?.unitSystem || 'metric');
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState('');
  const [weeklyActivityTargetMin, setWeeklyActivityTargetMin] = useState('150');
  const [hydration, setHydration] = useState<HydrationSettings>(DEFAULT_HYDRATION);
  const [reminders, setReminders] = useState<ReminderScheduleSettings>(DEFAULT_REMINDERS);
  const [assessmentSchedule, setAssessmentSchedule] = useState<{
    windowOpenTime: string;
    windowCloseTime: string;
    breakfastTime: string;
    breakfastEndTime: string;
    lunchTime: string;
    lunchEndTime: string;
    dinnerTime: string;
    dinnerEndTime: string;
    sleepTargetTime: string;
    fastingAllowed: boolean;
    fastingBlockedReason?: string;
  } | null>(null);
  const [savingReminders, setSavingReminders] = useState(false);
  const [remindersSaved, setRemindersSaved] = useState(false);
  const [remTestMsg, setRemTestMsg] = useState('');
  const [selectedNutrients, setSelectedNutrients] = useState<NutrientKey[]>([
    'protein',
    'carbs',
    'fat',
    'hydration',
  ]);
  const [notifPerm, setNotifPerm] = useState<string>('default');
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [subscribingPush, setSubscribingPush] = useState(false);
  const [testSentMsg, setTestSentMsg] = useState('');
  const [notifications, setNotifications] = useState({
    eatingReminders: false,
    hydrationReminders: false,
    exerciseReminders: false,
    weeklyReviewReminders: true,
    optionalFastingReminders: false,
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setUnitSystem(profile.unitSystem || 'metric');
    }
  }, [profile]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPerm(Notification.permission);
    }
    getActivePushSubscription().then((sub) => setPushSubscribed(Boolean(sub)));
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    Promise.all([
      getUserPreferences(firebaseUser.uid),
      getAssessment(firebaseUser.uid),
      getGoals(firebaseUser.uid),
    ]).then(([prefs, assessment, goals]) => {
      const activeGoal = goals.find((g) => g.status === 'active') || goals[0] || null;
      const plan = buildNutritionPlan(profile, assessment, activeGoal, prefs?.dailyCalorieTarget);
      const syncedDefaults = {
        windowOpenTime: plan.windowStartHHMM,
        windowCloseTime: plan.windowEndHHMM,
        breakfastTime: plan.breakfastHHMM,
        breakfastEndTime: plan.breakfastEndHHMM,
        lunchTime: plan.lunchHHMM,
        lunchEndTime: plan.lunchEndHHMM,
        dinnerTime: plan.dinnerHHMM,
        dinnerEndTime: plan.dinnerEndHHMM,
        sleepTargetTime: plan.sleepHHMM,
        fastingAllowed: plan.fastingAllowed,
        fastingBlockedReason: plan.fastingBlockedReason,
      };
      setAssessmentSchedule(syncedDefaults);

      if (!prefs) {
        setReminders({
          ...DEFAULT_REMINDERS,
          windowOpenTime: syncedDefaults.windowOpenTime,
          windowCloseTime: syncedDefaults.windowCloseTime,
          breakfastTime: syncedDefaults.breakfastTime,
          breakfastEndTime: syncedDefaults.breakfastEndTime,
          lunchTime: syncedDefaults.lunchTime,
          lunchEndTime: syncedDefaults.lunchEndTime,
          dinnerTime: syncedDefaults.dinnerTime,
          dinnerEndTime: syncedDefaults.dinnerEndTime,
          sleepTargetTime: syncedDefaults.sleepTargetTime,
        });
        return;
      }

      if (prefs.unitSystem) setUnitSystem(prefs.unitSystem);
      // Only seed theme/accent from Firestore on a fresh device (never override active local toggle)
      try {
        if (prefs.themeMode && !localStorage.getItem('bodyflow_theme')) setTheme(prefs.themeMode);
        if (prefs.accentPreset && !localStorage.getItem('bodyflow_accent')) setAccent(prefs.accentPreset);
      } catch {
        // ignore storage errors
      }
      if (prefs.motivationAvatarId !== undefined) setAvatarId(prefs.motivationAvatarId || null);
      if (prefs.customAvatar) {
        setCustomAvatar(prefs.customAvatar);
        setCustomName(prefs.customAvatar.name || '');
        setCustomMotto(prefs.customAvatar.motto || '');
        setCustomPreview(prefs.customAvatar.dataUrl || null);
      }
      if (typeof prefs.reducedMotion === 'boolean') setReducedMotion(prefs.reducedMotion);
      if (prefs.dailyCalorieTarget) setDailyCalorieTarget(String(prefs.dailyCalorieTarget));
      if (prefs.weeklyActivityTargetMin)
        setWeeklyActivityTargetMin(String(prefs.weeklyActivityTargetMin));
      if (prefs.hydration) setHydration({ ...DEFAULT_HYDRATION, ...prefs.hydration });
      setReminders({
        ...DEFAULT_REMINDERS,
        windowOpenTime: syncedDefaults.windowOpenTime,
        windowCloseTime: syncedDefaults.windowCloseTime,
        breakfastTime: syncedDefaults.breakfastTime,
        breakfastEndTime: syncedDefaults.breakfastEndTime,
        lunchTime: syncedDefaults.lunchTime,
        lunchEndTime: syncedDefaults.lunchEndTime,
        dinnerTime: syncedDefaults.dinnerTime,
        dinnerEndTime: syncedDefaults.dinnerEndTime,
        sleepTargetTime: syncedDefaults.sleepTargetTime,
        ...(prefs.reminders || {}),
      });
      if (prefs.selectedNutrients && prefs.selectedNutrients.length > 0) {
        setSelectedNutrients(prefs.selectedNutrients);
      }
      if (prefs.notifications) setNotifications(prefs.notifications);
    });
  }, [firebaseUser, profile, setTheme, setAccent, setReducedMotion, setAvatarId, setCustomAvatar]);

  const handleCustomFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBgError('');
    if (!file.type.startsWith('image/')) {
      setBgError('Please choose a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setBgError('Image is too large (max 10 MB).');
      return;
    }

    setProcessingBg(true);
    setBgProgress('Preparing image...');
    try {
      const cutoutDataUrl = await processCustomCharacterImage(file, {
        removeBg: autoRemoveBg,
        onProgress: setBgProgress,
      });
      setCustomPreview(cutoutDataUrl);
      if (!customName.trim()) {
        setCustomName(file.name.replace(/\.[^.]+$/, '').slice(0, 28));
      }
      setBgProgress('Ready! Tap Save & Use Custom Icon.');
    } catch (err) {
      console.error('Background removal error:', err);
      setBgError('Background removal failed on this device. Try unchecking Auto Remove Background.');
    } finally {
      setProcessingBg(false);
    }
  };

  const handleSaveCustomAvatar = async () => {
    if (!customPreview) return;
    const payload = {
      name: customName.trim() || 'My Motivation',
      motto: customMotto.trim() || 'Stay consistent. Own every day.',
      dataUrl: customPreview,
      updatedAt: new Date().toISOString(),
    };
    setCustomAvatar(payload);
    setAvatarId('custom');
    if (firebaseUser) {
      await updateUserPreferences(firebaseUser.uid, {
        customAvatar: payload,
        motivationAvatarId: 'custom',
      });
    }
    setBgProgress('Custom Motivation Icon saved & active!');
    setTimeout(() => setBgProgress(''), 2500);
  };

  const handleDeleteCustomAvatar = async () => {
    setCustomAvatar(null);
    setCustomPreview(null);
    setCustomName('');
    setCustomMotto('');
    if (avatarId === 'custom') setAvatarId(null);
    if (firebaseUser) {
      await updateUserPreferences(firebaseUser.uid, {
        customAvatar: null,
        ...(avatarId === 'custom' ? { motivationAvatarId: null } : {}),
      });
    }
  };

  const toggleNutrient = (key: NutrientKey) => {
    setSelectedNutrients((prev) => {
      const exists = prev.includes(key);
      if (exists && prev.length <= 1) return prev; // keep at least 1
      const next = exists ? prev.filter((k) => k !== key) : [...prev, key];
      if (firebaseUser) {
        updateUserPreferences(firebaseUser.uid, { selectedNutrients: next }).catch(() => {});
      }
      return next;
    });
  };

  const handleEnablePush = async () => {
    if (!firebaseUser) return;
    setSubscribingPush(true);
    setTestSentMsg('');
    try {
      const res = await subscribeToBackgroundPush(firebaseUser.uid);
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setNotifPerm(Notification.permission);
      }
      if (res.ok) {
        setPushSubscribed(true);
        const tz = getLocalTimezoneInfo();
        const nextHyd = { ...hydration, enabled: true, intervalMinutes: 60 };
        setHydration(nextHyd);
        await updateUserPreferences(firebaseUser.uid, {
          hydration: nextHyd,
          timezoneName: tz.timezoneName,
          timezoneOffsetMinutes: tz.timezoneOffsetMinutes,
        }).catch(() => {});
        notifyRemindersUpdated();
        setTestSentMsg(`Background push active (${tz.timezoneName}) — fires even when locked!`);
      } else {
        setTestSentMsg(res.reason || 'Could not enable background push.');
      }
    } finally {
      setSubscribingPush(false);
    }
  };

  const handleSyncFromAssessment = () => {
    if (!assessmentSchedule) return;
    setReminders((prev) => ({
      ...prev,
      windowOpenTime: assessmentSchedule.windowOpenTime,
      windowCloseTime: assessmentSchedule.windowCloseTime,
      breakfastTime: assessmentSchedule.breakfastTime,
      breakfastEndTime: assessmentSchedule.breakfastEndTime,
      lunchTime: assessmentSchedule.lunchTime,
      lunchEndTime: assessmentSchedule.lunchEndTime,
      dinnerTime: assessmentSchedule.dinnerTime,
      dinnerEndTime: assessmentSchedule.dinnerEndTime,
      sleepTargetTime: assessmentSchedule.sleepTargetTime,
    }));
    setRemTestMsg('Synced times from your personal assessment. Click Save Reminder Schedule to apply.');
    setTimeout(() => setRemTestMsg(''), 3500);
  };

  const handleSaveReminders = async () => {
    if (!firebaseUser) return;
    setSavingReminders(true);
    try {
      const anyEnabled =
        reminders.eatingWindowEnabled ||
        reminders.mealRemindersEnabled ||
        reminders.sleepReminderEnabled;
      if (anyEnabled && notifPerm !== 'granted') {
        const perm = await requestNotificationPermission();
        setNotifPerm(perm);
      }
      const nextNotifs = {
        ...notifications,
        eatingReminders: reminders.eatingWindowEnabled || reminders.mealRemindersEnabled,
        hydrationReminders: hydration.enabled,
      };
      setNotifications(nextNotifs);
      const tz = getLocalTimezoneInfo();
      await updateUserPreferences(firebaseUser.uid, {
        hydration,
        reminders,
        fastingAllowed: assessmentSchedule?.fastingAllowed ?? true,
        timezoneName: tz.timezoneName,
        timezoneOffsetMinutes: tz.timezoneOffsetMinutes,
        notifications: nextNotifs,
      });
      notifyRemindersUpdated();
      setRemindersSaved(true);
      setTimeout(() => setRemindersSaved(false), 2500);
    } finally {
      setSavingReminders(false);
    }
  };

  const handleTestScheduleReminder = async (kind: 'window' | 'meal' | 'sleep') => {
    setRemTestMsg('');
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    if (perm !== 'granted') {
      setRemTestMsg('Notifications are blocked in your browser settings.');
      return;
    }
    let ok = false;
    if (kind === 'window') {
      ok = await showBodyflowNotification(
        'BODYFLOW · Eating Window Open',
        `Window: ${reminders.windowOpenTime} – ${reminders.windowCloseTime}${
          reminders.preCloseWarningMinutes > 0
            ? ` (${reminders.preCloseWarningMinutes}m pre-close heads-up)`
            : ''
        }`,
        'bodyflow-test-window'
      );
    } else if (kind === 'meal') {
      ok = await showBodyflowNotification(
        'BODYFLOW · Breakfast Window Open',
        `Breakfast ${reminders.breakfastTime}–${reminders.breakfastEndTime || '09:00'} · Lunch ${reminders.lunchTime}–${reminders.lunchEndTime || '13:45'} · Dinner ${reminders.dinnerTime}–${reminders.dinnerEndTime || '20:00'}`,
        'bodyflow-test-meal'
      );
    } else {
      ok = await showBodyflowNotification(
        'BODYFLOW · Sleep Wind-Down',
        `Bedtime (${reminders.sleepTargetTime}) is in ${reminders.sleepLeadMinutes} min. Dim screens and unwind for recovery.`,
        'bodyflow-test-sleep'
      );
    }
    setRemTestMsg(ok ? 'Test notification sent!' : 'Could not show notification on this device.');
    setTimeout(() => setRemTestMsg(''), 3000);
  };

  const handleTestHydration = async () => {
    setTestSentMsg('');
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    if (perm !== 'granted') {
      setTestSentMsg('Notifications are blocked in your browser settings.');
      return;
    }
    const slots = getHourlyHydrationSlots(hydration.startTime, hydration.endTime);
    const perHourMl = Math.max(
      150,
      Math.round(hydration.dailyTargetMl / Math.max(1, slots.length) / 25) * 25
    );
    const ok = await showHydrationNotification(
      'BODYFLOW · Hourly Hydration Check',
      `Drink ~${perHourMl} ml · Hourly from ${hydration.startTime} to ${hydration.endTime} (${slots.length} reminders/day for ${(hydration.dailyTargetMl / 1000).toFixed(1)} L).`
    );
    setTestSentMsg(ok ? 'Test reminder sent!' : 'Could not show notification on this device.');
    setTimeout(() => setTestSentMsg(''), 3000);
  };

  const handleSaveHydration = async () => {
    if (!firebaseUser) return;
    const normalized: HydrationSettings = { ...hydration, intervalMinutes: 60 };
    setHydration(normalized);
    if (normalized.enabled && notifPerm !== 'granted') {
      const perm = await requestNotificationPermission();
      setNotifPerm(perm);
    }
    const tz = getLocalTimezoneInfo();
    await updateUserPreferences(firebaseUser.uid, {
      hydration: normalized,
      timezoneName: tz.timezoneName,
      timezoneOffsetMinutes: tz.timezoneOffsetMinutes,
      notifications: { ...notifications, hydrationReminders: normalized.enabled },
    });
    notifyRemindersUpdated();
    setTestSentMsg('Hourly hydration schedule saved!');
    setTimeout(() => setTestSentMsg(''), 2500);
  };

  const handleAvatarPick = (nextId: string | null) => {
    setAvatarId(nextId);
    if (firebaseUser) {
      updateUserPreferences(firebaseUser.uid, { motivationAvatarId: nextId }).catch(() => {});
    }
  };

  const handleThemePick = (next: ThemeMode) => {
    setTheme(next);
    if (firebaseUser) {
      updateUserPreferences(firebaseUser.uid, { themeMode: next }).catch(() => {});
    }
  };

  const handleAccentPick = (next: AccentPreset) => {
    setAccent(next);
    if (firebaseUser) {
      updateUserPreferences(firebaseUser.uid, { accentPreset: next }).catch(() => {});
    }
  };

  const handleReducedMotion = (next: boolean) => {
    setReducedMotion(next);
    if (firebaseUser) {
      updateUserPreferences(firebaseUser.uid, { reducedMotion: next }).catch(() => {});
    }
  };

  const toggleNotif = (key: keyof typeof notifications) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    try {
      const cleanName = fullName.trim() || 'BODYFLOW Member';
      await updateProfile(firebaseUser, { displayName: cleanName });
      await Promise.all([
        updateUserProfile(firebaseUser.uid, { fullName: cleanName, unitSystem }),
        updateUserPreferences(firebaseUser.uid, {
          unitSystem,
          themeMode: theme,
          accentPreset: accent,
          motivationAvatarId: avatarId,
          reducedMotion,
          dailyCalorieTarget: dailyCalorieTarget ? Number(dailyCalorieTarget) : null,
          weeklyActivityTargetMin: weeklyActivityTargetMin ? Number(weeklyActivityTargetMin) : null,
          hydration,
          reminders,
          selectedNutrients,
          notifications,
        }),
      ]);
      notifyRemindersUpdated();
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!firebaseUser) return;
    const data = await exportUserData(firebaseUser.uid);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bodyflow-data-${getLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSignOut = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Account, Appearance &amp; Preferences</span>
          <h1 className={styles.pageTitle}>Profile &amp; Settings</h1>
        </div>
        <StatusBadge tone="completed">
          {profile?.authProvider === 'google' ? 'Google Account' : 'Email Account'}
        </StatusBadge>
      </section>

      {/* Motivation Icon / Character Selector */}
      <Card padding="lg">
        <div className={styles.rowBetween} style={{ marginBottom: '0.85rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={16} />
            <div>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                Motivation Icon
              </h2>
              <p className={styles.smallMuted}>
                Pick a character avatar for your profile badge and Overview motivation banner.
              </p>
            </div>
          </div>

          <div className={styles.pillRow}>
            {(['male', 'female', 'all', 'custom'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setAvatarFilter(g)}
                className={styles.modulePill}
                style={{
                  cursor: 'pointer',
                  padding: '0.32rem 0.75rem',
                  fontSize: '0.74rem',
                  textTransform: 'capitalize',
                  background: avatarFilter === g ? 'var(--text-primary)' : undefined,
                  color: avatarFilter === g ? 'var(--text-inverse)' : undefined,
                  borderColor: avatarFilter === g ? 'var(--text-primary)' : undefined,
                }}
              >
                {g === 'custom' ? 'Custom Icon' : g}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleAvatarPick(null)}
              className={styles.modulePill}
              style={{
                cursor: 'pointer',
                padding: '0.32rem 0.75rem',
                fontSize: '0.74rem',
                background: !avatarId ? 'var(--volt)' : undefined,
                color: !avatarId ? 'var(--volt-ink)' : undefined,
                borderColor: !avatarId ? 'var(--volt)' : undefined,
              }}
            >
              Default Initials
            </button>
          </div>
        </div>

        {avatarFilter === 'custom' ? (
          <div className={styles.grid2} style={{ alignItems: 'center' }}>
            {/* Live Transparent Cutout Preview */}
            <div
              style={{
                borderRadius: 20,
                background: '#171918',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.65rem',
                minHeight: 210,
                border: avatarId === 'custom' ? '2px solid var(--volt)' : '1px solid var(--line-subtle)',
              }}
            >
              {customPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={customPreview}
                  alt={customName || 'Custom character preview'}
                  style={{
                    maxHeight: 165,
                    maxWidth: '100%',
                    objectFit: 'contain',
                    filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.45))',
                  }}
                />
              ) : (
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem', textAlign: 'center' }}>
                  Upload any character image — our on-device AI automatically removes the background
                  so it pops out of your Dashboard hero banner.
                </p>
              )}
              {bgProgress && (
                <span style={{ fontSize: '0.74rem', color: 'var(--volt)', fontWeight: 600 }}>
                  {bgProgress}
                </span>
              )}
            </div>

            {/* Upload & Customization Controls */}
            <div className={styles.formGrid}>
              <label
                className={styles.modulePill}
                style={{
                  cursor: processingBg ? 'not-allowed' : 'pointer',
                  justifyContent: 'center',
                  padding: '0.65rem 1rem',
                  background: 'var(--bg-card-pure)',
                }}
              >
                <Upload size={15} />
                <span>{processingBg ? 'Processing with AI...' : 'Upload Character Image'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={processingBg}
                  onChange={handleCustomFileChange}
                  style={{ display: 'none' }}
                />
              </label>

              <label className={styles.modulePill} style={{ cursor: 'pointer', width: 'fit-content' }}>
                <input
                  type="checkbox"
                  checked={autoRemoveBg}
                  onChange={(e) => setAutoRemoveBg(e.target.checked)}
                />
                <span>Auto Remove Background (On-Device AI)</span>
              </label>

              <Input
                label="Character Name"
                placeholder="e.g. Goku, Gojo, My Hero..."
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
              />
              <Input
                label="Motivation Motto"
                placeholder="e.g. Push past your limits every day."
                value={customMotto}
                onChange={(e) => setCustomMotto(e.target.value)}
              />

              {bgError && (
                <span style={{ fontSize: '0.78rem', color: 'var(--state-danger)' }}>{bgError}</span>
              )}

              <div className={styles.pillRow}>
                <Button
                  type="button"
                  variant="sage"
                  size="sm"
                  disabled={!customPreview || processingBg}
                  onClick={handleSaveCustomAvatar}
                >
                  <CheckCircle2 size={14} />
                  <span>Save &amp; Use Custom Icon</span>
                </Button>
                {customPreview && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={processingBg}
                    onClick={handleDeleteCustomAvatar}
                  >
                    <Trash2 size={14} />
                    <span>Remove</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : (() => {
          const filtered = AVATAR_CATALOGUE.filter(
            (a) => avatarFilter === 'all' || a.gender === avatarFilter
          );
          if (filtered.length === 0) {
            return (
              <p className={styles.muted}>
                Female character icons are ready to be added — send them whenever you&apos;re ready!
              </p>
            );
          }
          return (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                gap: '0.75rem',
              }}
            >
              {filtered.map((item) => {
                const active = avatarId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAvatarPick(item.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      gap: '0.45rem',
                      padding: '0.85rem 0.75rem',
                      borderRadius: 18,
                      background: 'var(--bg-card-pure)',
                      border: active ? '2px solid var(--text-primary)' : '1px solid var(--line-subtle)',
                      boxShadow: active ? '0 0 0 3px var(--volt-soft)' : 'none',
                      cursor: 'pointer',
                      color: 'var(--text-primary)',
                      transition: 'transform 160ms ease, box-shadow 160ms ease',
                    }}
                  >
                    <div
                      style={{
                        width: 78,
                        height: 78,
                        borderRadius: 18,
                        overflow: 'hidden',
                        background: 'var(--bg-surface)',
                        border: active ? '2px solid var(--volt)' : '1px solid var(--line-subtle)',
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'top',
                        }}
                      />
                    </div>
                    <strong style={{ fontSize: '0.86rem' }}>{item.name}</strong>
                    <span className={styles.smallMuted} style={{ fontSize: '0.7rem' }}>
                      {item.series}
                    </span>
                    <span className={styles.smallMuted} style={{ fontSize: '0.7rem', lineHeight: 1.35 }}>
                      &ldquo;{item.motto}&rdquo;
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })()}
      </Card>

      <div className={styles.grid2}>
        {/* Appearance & Theme Customization */}
        <Card padding="lg">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.9rem' }}>
            <Palette size={16} />
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              Appearance &amp; Theme
            </h2>
          </div>

          <div className={styles.formGrid}>
            <div>
              <span className={styles.dateLabel}>Color Mode</span>
              <div className={styles.pillRow} style={{ marginTop: '0.4rem' }}>
                <button
                  type="button"
                  onClick={() => handleThemePick('light')}
                  className={styles.modulePill}
                  style={{
                    cursor: 'pointer',
                    background: theme === 'light' ? 'var(--text-primary)' : undefined,
                    color: theme === 'light' ? 'var(--text-inverse)' : undefined,
                    borderColor: theme === 'light' ? 'var(--text-primary)' : undefined,
                  }}
                >
                  <Sun size={14} />
                  <span>Light Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleThemePick('dark')}
                  className={styles.modulePill}
                  style={{
                    cursor: 'pointer',
                    background: theme === 'dark' ? 'var(--volt)' : undefined,
                    color: theme === 'dark' ? 'var(--volt-ink)' : undefined,
                    borderColor: theme === 'dark' ? 'var(--volt)' : undefined,
                  }}
                >
                  <Moon size={14} />
                  <span>Dark Mode</span>
                </button>
              </div>
            </div>

            <div>
              <span className={styles.dateLabel}>Accent Color</span>
              <div className={styles.pillRow} style={{ marginTop: '0.45rem' }}>
                {ACCENT_OPTIONS.map((opt) => {
                  const active = accent === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleAccentPick(opt.id)}
                      className={styles.modulePill}
                      style={{
                        cursor: 'pointer',
                        padding: '0.42rem 0.78rem',
                        borderColor: active ? 'var(--text-primary)' : undefined,
                        boxShadow: active ? `0 0 0 2px ${opt.hex}` : undefined,
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: opt.hex,
                          border: '1px solid rgba(0,0,0,0.18)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#111',
                        }}
                      >
                        {active && <Check size={10} strokeWidth={3} />}
                      </span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className={styles.modulePill} style={{ cursor: 'pointer', width: 'fit-content' }}>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => handleReducedMotion(e.target.checked)}
              />
              <span>Reduce animations (accessibility)</span>
            </label>
          </div>
        </Card>

        {/* Personal Details & Targets */}
        <Card padding="lg">
          <h2 className={styles.sectionTitle} style={{ marginBottom: '0.9rem' }}>
            Personal Details &amp; Targets
          </h2>
          <form onSubmit={handleSave} className={styles.formGrid}>
            <Input
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<User size={16} />}
            />

            <div className={styles.grid2}>
              <Select
                label="Units"
                value={unitSystem}
                onChange={(e) => setUnitSystem(e.target.value as UnitSystem)}
                options={[
                  { value: 'metric', label: 'Metric (kg, cm)' },
                  { value: 'imperial', label: 'Imperial (lb, ft)' },
                ]}
              />
              <Input
                label="Daily Calorie Ref (kcal)"
                type="number"
                placeholder="e.g. 2100"
                value={dailyCalorieTarget}
                onChange={(e) => setDailyCalorieTarget(e.target.value)}
              />
            </div>

            <Input
              label="Weekly Activity Target (minutes)"
              type="number"
              min="0"
              value={weeklyActivityTargetMin}
              onChange={(e) => setWeeklyActivityTargetMin(e.target.value)}
            />

            <div className={styles.actionsRow} style={{ marginTop: '0.25rem' }}>
              <Button type="submit" variant={saved ? 'sage' : 'primary'} loading={saving}>
                {saved ? (
                  <>
                    <CheckCircle2 size={15} />
                    <span>All Settings Saved</span>
                  </>
                ) : (
                  <span>Save All Settings</span>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <div className={styles.grid2}>
        {/* Custom Hydration Reminder & Push Controls */}
        <Card padding="lg">
          <div className={styles.rowBetween} style={{ marginBottom: '0.75rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Droplets size={16} />
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                Hydration Reminders
              </h2>
            </div>
            <StatusBadge tone={hydration.enabled && notifPerm === 'granted' ? 'completed' : 'upcoming'}>
              {hydration.enabled && notifPerm === 'granted' ? 'Active' : 'Custom'}
            </StatusBadge>
          </div>

          <div className={styles.formGrid}>
            <Select
              label="Daily Water Goal"
              value={String(hydration.dailyTargetMl)}
              onChange={(e) =>
                setHydration((h) => ({
                  ...h,
                  intervalMinutes: 60,
                  dailyTargetMl: Number(e.target.value),
                }))
              }
              options={[
                { value: '2000', label: '2.0 L (8 glasses)' },
                { value: '2500', label: '2.5 L (10 glasses)' },
                { value: '3000', label: '3.0 L (12 glasses)' },
                { value: '3500', label: '3.5 L (14 glasses)' },
              ]}
            />

            <div className={styles.grid2}>
              <Input
                label="Active From"
                type="time"
                value={hydration.startTime}
                onChange={(e) =>
                  setHydration((h) => ({ ...h, intervalMinutes: 60, startTime: e.target.value }))
                }
              />
              <Input
                label="Active Until"
                type="time"
                value={hydration.endTime}
                onChange={(e) =>
                  setHydration((h) => ({ ...h, intervalMinutes: 60, endTime: e.target.value }))
                }
              />
            </div>

            {(() => {
              const slots = getHourlyHydrationSlots(hydration.startTime, hydration.endTime);
              const perHourMl = Math.max(
                150,
                Math.round(hydration.dailyTargetMl / Math.max(1, slots.length) / 25) * 25
              );
              const preview =
                slots.length > 3
                  ? `${formatMinutes12h(slots[0])}, ${formatMinutes12h(slots[1])} … ${formatMinutes12h(
                      slots[slots.length - 1]
                    )}`
                  : slots.map(formatMinutes12h).join(', ');
              return (
                <div
                  style={{
                    padding: '0.65rem 0.85rem',
                    borderRadius: 14,
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--line-subtle)',
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.2rem',
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>
                    Hourly Schedule · {slots.length} reminders/day (~{perHourMl} ml/hr)
                  </strong>
                  <span>{preview || 'Select a valid time period'}</span>
                </div>
              );
            })()}

            <label className={styles.modulePill} style={{ cursor: 'pointer', width: 'fit-content' }}>
              <input
                type="checkbox"
                checked={hydration.enabled}
                onChange={(e) =>
                  setHydration((h) => ({ ...h, intervalMinutes: 60, enabled: e.target.checked }))
                }
              />
              <span>Send hourly hydration reminders in this period</span>
            </label>

            <div className={styles.pillRow}>
              <Button type="button" variant="primary" size="sm" onClick={handleSaveHydration}>
                <CheckCircle2 size={14} />
                <span>Save Hydration Schedule</span>
              </Button>
              <Button
                type="button"
                variant="sage"
                size="sm"
                loading={subscribingPush}
                onClick={handleEnablePush}
              >
                <Bell size={14} />
                <span>
                  {pushSubscribed
                    ? 'Background Push Active'
                    : notifPerm === 'granted'
                      ? 'Sync Background Push'
                      : 'Enable Background Push'}
                </span>
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={handleTestHydration}>
                <span>Send Test Reminder</span>
              </Button>
            </div>

            {testSentMsg && <span className={styles.smallMuted}>{testSentMsg}</span>}
            <p className={styles.smallMuted}>
              Fires once every hour starting from your Active From time until Active Until while
              BODYFLOW is open.
            </p>
          </div>
        </Card>

        {/* Eating Window, Meals & Sleep Reminders */}
        <Card padding="lg">
          <div className={styles.rowBetween} style={{ marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={16} />
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                Eating Window, Meals &amp; Sleep
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              {assessmentSchedule && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleSyncFromAssessment}
                >
                  <RefreshCw size={13} />
                  <span>Sync Assessment</span>
                </Button>
              )}
              <StatusBadge
                tone={
                  (reminders.eatingWindowEnabled ||
                    reminders.mealRemindersEnabled ||
                    reminders.sleepReminderEnabled) &&
                  notifPerm === 'granted'
                    ? 'completed'
                    : 'upcoming'
                }
              >
                {(reminders.eatingWindowEnabled ||
                  reminders.mealRemindersEnabled ||
                  reminders.sleepReminderEnabled) &&
                notifPerm === 'granted'
                  ? 'Active'
                  : 'Custom'}
              </StatusBadge>
            </div>
          </div>

          <div className={styles.formGrid}>
            {/* 1. Eating Window Open & Close */}
            <div
              style={{
                padding: '0.85rem',
                borderRadius: 16,
                background: 'var(--bg-surface)',
                border: '1px solid var(--line-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
              }}
            >
              <div className={styles.rowBetween} style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                <label className={styles.modulePill} style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={reminders.eatingWindowEnabled}
                    onChange={(e) =>
                      setReminders((r) => ({ ...r, eatingWindowEnabled: e.target.checked }))
                    }
                  />
                  <span>Eating Window Start &amp; Close</span>
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTestScheduleReminder('window')}
                >
                  <span>Test</span>
                </Button>
              </div>

              <div className={styles.grid2}>
                <Input
                  label="Window Opens"
                  type="time"
                  value={reminders.windowOpenTime}
                  onChange={(e) =>
                    setReminders((r) => ({ ...r, windowOpenTime: e.target.value }))
                  }
                />
                <Input
                  label="Window Closes"
                  type="time"
                  value={reminders.windowCloseTime}
                  onChange={(e) =>
                    setReminders((r) => ({ ...r, windowCloseTime: e.target.value }))
                  }
                />
              </div>

              <Select
                label="Pre-Close Heads-Up (before closing)"
                value={String(reminders.preCloseWarningMinutes)}
                onChange={(e) =>
                  setReminders((r) => ({
                    ...r,
                    preCloseWarningMinutes: Number(e.target.value) as 0 | 15 | 30 | 45,
                  }))
                }
                options={[
                  { value: '0', label: 'Off (only open & close)' },
                  { value: '15', label: '15 min before close' },
                  { value: '30', label: '30 min before close (Recommended)' },
                  { value: '45', label: '45 min before close' },
                ]}
              />

              {assessmentSchedule && !assessmentSchedule.fastingAllowed && (
                <span className={styles.smallMuted}>
                  Safety note: Closing/fasting alerts are paused based on your assessment health
                  profile. Opening meal nudges remain available.
                </span>
              )}
            </div>

            {/* 2. Meal Time Nudges */}
            <div
              style={{
                padding: '0.85rem',
                borderRadius: 16,
                background: 'var(--bg-surface)',
                border: '1px solid var(--line-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
              }}
            >
              <div className={styles.rowBetween} style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                <label className={styles.modulePill} style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={reminders.mealRemindersEnabled}
                    onChange={(e) =>
                      setReminders((r) => ({ ...r, mealRemindersEnabled: e.target.checked }))
                    }
                  />
                  <Utensils size={13} />
                  <span>Meal Time Reminders</span>
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTestScheduleReminder('meal')}
                >
                  <span>Test</span>
                </Button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {(
                  [
                    {
                      name: 'Breakfast',
                      startKey: 'breakfastTime' as const,
                      endKey: 'breakfastEndTime' as const,
                      fallbackEnd: '09:00',
                    },
                    {
                      name: 'Lunch',
                      startKey: 'lunchTime' as const,
                      endKey: 'lunchEndTime' as const,
                      fallbackEnd: '13:45',
                    },
                    {
                      name: 'Dinner',
                      startKey: 'dinnerTime' as const,
                      endKey: 'dinnerEndTime' as const,
                      fallbackEnd: '20:00',
                    },
                  ]
                ).map((meal) => (
                  <div
                    key={meal.name}
                    style={{
                      padding: '0.6rem 0.7rem',
                      borderRadius: 12,
                      background: 'var(--bg-card-pure)',
                      border: '1px solid var(--line-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                    }}
                  >
                    <strong style={{ fontSize: '0.78rem', color: 'var(--text-primary)' }}>
                      {meal.name} Window
                    </strong>
                    <div className={styles.grid2}>
                      <Input
                        label="Start Time"
                        type="time"
                        value={reminders[meal.startKey]}
                        onChange={(e) =>
                          setReminders((r) => ({ ...r, [meal.startKey]: e.target.value }))
                        }
                      />
                      <Input
                        label="Close Time"
                        type="time"
                        value={reminders[meal.endKey] || meal.fallbackEnd}
                        onChange={(e) =>
                          setReminders((r) => ({ ...r, [meal.endKey]: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
              <span className={styles.smallMuted}>
                Sends an alert when each meal window opens and again as soon as it closes.
              </span>
            </div>

            {/* 3. Sleep Wind-Down */}
            <div
              style={{
                padding: '0.85rem',
                borderRadius: 16,
                background: 'var(--bg-surface)',
                border: '1px solid var(--line-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
              }}
            >
              <div className={styles.rowBetween} style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                <label className={styles.modulePill} style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={reminders.sleepReminderEnabled}
                    onChange={(e) =>
                      setReminders((r) => ({ ...r, sleepReminderEnabled: e.target.checked }))
                    }
                  />
                  <BedDouble size={14} />
                  <span>Sleep Wind-Down Reminder</span>
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTestScheduleReminder('sleep')}
                >
                  <span>Test</span>
                </Button>
              </div>

              <div className={styles.grid2}>
                <Input
                  label="Target Bedtime"
                  type="time"
                  value={reminders.sleepTargetTime}
                  onChange={(e) =>
                    setReminders((r) => ({ ...r, sleepTargetTime: e.target.value }))
                  }
                />
                <Select
                  label="Wind-Down Lead"
                  value={String(reminders.sleepLeadMinutes)}
                  onChange={(e) =>
                    setReminders((r) => ({
                      ...r,
                      sleepLeadMinutes: Number(e.target.value) as 15 | 30 | 45 | 60,
                    }))
                  }
                  options={[
                    { value: '15', label: '15 min before sleep' },
                    { value: '30', label: '30 min before sleep' },
                    { value: '45', label: '45 min before sleep' },
                    { value: '60', label: '60 min before sleep' },
                  ]}
                />
              </div>
            </div>

            <div className={styles.pillRow}>
              <Button
                type="button"
                variant={remindersSaved ? 'sage' : 'primary'}
                size="sm"
                loading={savingReminders}
                onClick={handleSaveReminders}
              >
                {remindersSaved ? (
                  <>
                    <CheckCircle2 size={14} />
                    <span>Schedule Saved</span>
                  </>
                ) : (
                  <span>Save Reminder Schedule</span>
                )}
              </Button>
            </div>
            {remTestMsg && <span className={styles.smallMuted}>{remTestMsg}</span>}
          </div>
        </Card>
      </div>

      {/* Dashboard Key Nutrients + General Preferences */}
      <Card padding="lg">
        <div className={styles.grid2}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.55rem' }}>
              <Sparkles size={16} />
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                Dashboard Key Nutrients
              </h2>
            </div>
            <p className={styles.smallMuted} style={{ marginBottom: '0.7rem' }}>
              Select which nutrients are highlighted on your Overview Dashboard.
            </p>
            <div className={styles.pillRow}>
              {(
                [
                  { key: 'protein', label: 'Protein (g)' },
                  { key: 'carbs', label: 'Carbs (g)' },
                  { key: 'fat', label: 'Fat (g)' },
                  { key: 'hydration', label: 'Hydration (L)' },
                  { key: 'calories', label: 'Calories (kcal)' },
                ] as { key: NutrientKey; label: string }[]
              ).map((n) => {
                const active = selectedNutrients.includes(n.key);
                return (
                  <button
                    key={n.key}
                    type="button"
                    onClick={() => toggleNutrient(n.key)}
                    className={styles.modulePill}
                    style={{
                      cursor: 'pointer',
                      background: active ? 'var(--volt)' : undefined,
                      color: active ? 'var(--volt-ink)' : undefined,
                      borderColor: active ? 'var(--volt)' : undefined,
                    }}
                  >
                    {active && <Check size={12} strokeWidth={3} />}
                    <span>{n.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.55rem' }}>
              <Bell size={15} />
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                Other Check-In Preferences
              </h2>
            </div>
            <p className={styles.smallMuted} style={{ marginBottom: '0.7rem' }}>
              Additional wellness prompts synced with your journey.
            </p>
            <div className={styles.pillRow}>
              {[
                { key: 'exerciseReminders' as const, label: 'Movement / Exercise' },
                { key: 'weeklyReviewReminders' as const, label: 'Weekly review' },
                { key: 'optionalFastingReminders' as const, label: 'Optional fasting' },
              ].map((item) => (
                <label key={item.key} className={styles.modulePill} style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={notifications[item.key]}
                    onChange={() => toggleNotif(item.key)}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Privacy & Data Ownership */}
      <Card padding="lg">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.5rem' }}>
          <Shield size={16} />
          <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
            Privacy &amp; Data Ownership
          </h2>
        </div>
        <p className={styles.muted}>
          Your data is strictly scoped to your Firebase user ID. Export a complete JSON copy of
          your BODYFLOW records anytime.
        </p>
        <div className={styles.actionsRow}>
          <Button type="button" variant="secondary" size="sm" onClick={handleExport}>
            <Download size={14} />
            <span>Export JSON</span>
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={() => setConfirmSignOut(true)}
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={handleSignOut}
        title="Sign out of BODYFLOW?"
        message="Your saved profile, theme, and progress stay safely synced to your account."
        confirmLabel="Sign Out"
        danger
      />
    </div>
  );
}
