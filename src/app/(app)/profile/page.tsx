'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Check,
  CheckCircle2,
  Download,
  Droplets,
  LogOut,
  Moon,
  Palette,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { updateProfile } from 'firebase/auth';
import { useAuth } from '@/context/AuthContext';
import { ACCENT_OPTIONS, useTheme } from '@/context/ThemeContext';
import { AVATAR_CATALOGUE } from '@/lib/avatars';
import { processCustomCharacterImage } from '@/lib/image/removeBg';
import {
  DEFAULT_HYDRATION,
  requestNotificationPermission,
  showHydrationNotification,
} from '@/components/pwa/HydrationReminderManager';
import {
  exportUserData,
  getUserPreferences,
  updateUserPreferences,
  updateUserProfile,
} from '@/services/userService';
import type {
  AccentPreset,
  HydrationSettings,
  NutrientKey,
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
  const [selectedNutrients, setSelectedNutrients] = useState<NutrientKey[]>([
    'protein',
    'carbs',
    'fat',
    'hydration',
  ]);
  const [notifPerm, setNotifPerm] = useState<string>('default');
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
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    getUserPreferences(firebaseUser.uid).then((prefs) => {
      if (!prefs) return;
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
      if (prefs.selectedNutrients && prefs.selectedNutrients.length > 0) {
        setSelectedNutrients(prefs.selectedNutrients);
      }
      if (prefs.notifications) setNotifications(prefs.notifications);
    });
  }, [firebaseUser, setTheme, setAccent, setReducedMotion, setAvatarId, setCustomAvatar]);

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
    const res = await requestNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      const nextHyd = { ...hydration, enabled: true };
      setHydration(nextHyd);
      if (firebaseUser) {
        updateUserPreferences(firebaseUser.uid, { hydration: nextHyd }).catch(() => {});
      }
    }
  };

  const handleTestHydration = async () => {
    setTestSentMsg('');
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    if (perm !== 'granted') {
      setTestSentMsg('Notifications are blocked in your browser settings.');
      return;
    }
    const ok = await showHydrationNotification(
      'BODYFLOW · Test Hydration Reminder',
      `Target: ${(hydration.dailyTargetMl / 1000).toFixed(1)} L/day · Every ${hydration.intervalMinutes} min (${hydration.startTime}–${hydration.endTime})`
    );
    setTestSentMsg(ok ? 'Test reminder sent!' : 'Could not show notification on this device.');
    setTimeout(() => setTestSentMsg(''), 3000);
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
          selectedNutrients,
          notifications,
        }),
      ]);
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
    a.download = `bodyflow-data-${new Date().toISOString().slice(0, 10)}.json`;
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
            <div className={styles.grid2}>
              <Select
                label="Daily Water Goal"
                value={String(hydration.dailyTargetMl)}
                onChange={(e) =>
                  setHydration((h) => ({ ...h, dailyTargetMl: Number(e.target.value) }))
                }
                options={[
                  { value: '2000', label: '2.0 L (8 glasses)' },
                  { value: '2500', label: '2.5 L (10 glasses)' },
                  { value: '3000', label: '3.0 L (12 glasses)' },
                  { value: '3500', label: '3.5 L (14 glasses)' },
                ]}
              />
              <Select
                label="Reminder Interval"
                value={String(hydration.intervalMinutes)}
                onChange={(e) =>
                  setHydration((h) => ({ ...h, intervalMinutes: Number(e.target.value) }))
                }
                options={[
                  { value: '45', label: 'Every 45 min' },
                  { value: '60', label: 'Every 60 min' },
                  { value: '90', label: 'Every 90 min' },
                  { value: '120', label: 'Every 2 hours' },
                ]}
              />
            </div>

            <div className={styles.grid2}>
              <Input
                label="Active From"
                type="time"
                value={hydration.startTime}
                onChange={(e) => setHydration((h) => ({ ...h, startTime: e.target.value }))}
              />
              <Input
                label="Active Until"
                type="time"
                value={hydration.endTime}
                onChange={(e) => setHydration((h) => ({ ...h, endTime: e.target.value }))}
              />
            </div>

            <label className={styles.modulePill} style={{ cursor: 'pointer', width: 'fit-content' }}>
              <input
                type="checkbox"
                checked={hydration.enabled}
                onChange={(e) => setHydration((h) => ({ ...h, enabled: e.target.checked }))}
              />
              <span>Enable scheduled hydration reminders</span>
            </label>

            <div className={styles.pillRow}>
              <Button type="button" variant="sage" size="sm" onClick={handleEnablePush}>
                <Bell size={14} />
                <span>
                  {notifPerm === 'granted' ? 'Notifications Enabled' : 'Enable Push Notifications'}
                </span>
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={handleTestHydration}>
                <span>Send Test Reminder</span>
              </Button>
            </div>

            {testSentMsg && <span className={styles.smallMuted}>{testSentMsg}</span>}
            <p className={styles.smallMuted}>
              Click <strong>Save All Settings</strong> above to persist your custom hydration
              schedule. Reminders fire while BODYFLOW is open; background push when closed requires
              a server push worker.
            </p>
          </div>
        </Card>

        {/* Dashboard Key Nutrients + Reminders */}
        <Card padding="lg">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.65rem' }}>
            <Sparkles size={16} />
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              Dashboard Key Nutrients
            </h2>
          </div>
          <p className={styles.smallMuted} style={{ marginBottom: '0.75rem' }}>
            Select which nutrients are highlighted on your Overview Dashboard.
          </p>
          <div className={styles.pillRow} style={{ marginBottom: '1.15rem' }}>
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

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.6rem' }}>
            <Bell size={15} />
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, margin: 0 }}>Other Reminders</h3>
          </div>
          <div className={styles.pillRow}>
            {[
              { key: 'eatingReminders' as const, label: 'Eating rhythm' },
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
        </Card>
      </div>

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
