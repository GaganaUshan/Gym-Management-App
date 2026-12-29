'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Check,
  CheckCircle2,
  Download,
  LogOut,
  Moon,
  Palette,
  Shield,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { updateProfile } from 'firebase/auth';
import { useAuth } from '@/context/AuthContext';
import { ACCENT_OPTIONS, useTheme } from '@/context/ThemeContext';
import { AVATAR_CATALOGUE } from '@/lib/avatars';
import {
  exportUserData,
  getUserPreferences,
  updateUserPreferences,
  updateUserProfile,
} from '@/services/userService';
import type { AccentPreset, ThemeMode, UnitSystem } from '@/lib/types/database';
import { Button, Card, ConfirmDialog, Input, Select, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function ProfilePage() {
  const { firebaseUser, profile, logout, refreshProfile } = useAuth();
  const {
    theme,
    accent,
    reducedMotion,
    avatarId,
    setTheme,
    setAccent,
    setReducedMotion,
    setAvatarId,
  } = useTheme();
  const router = useRouter();
  const [avatarFilter, setAvatarFilter] = useState<'all' | 'male' | 'female'>(
    profile?.biologicalSex === 'female' ? 'female' : profile?.biologicalSex === 'male' ? 'male' : 'all'
  );

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(profile?.unitSystem || 'metric');
  const [dailyCalorieTarget, setDailyCalorieTarget] = useState('');
  const [weeklyActivityTargetMin, setWeeklyActivityTargetMin] = useState('150');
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
    if (!firebaseUser) return;
    getUserPreferences(firebaseUser.uid).then((prefs) => {
      if (!prefs) return;
      if (prefs.unitSystem) setUnitSystem(prefs.unitSystem);
      if (prefs.themeMode) setTheme(prefs.themeMode);
      if (prefs.accentPreset) setAccent(prefs.accentPreset);
      if (prefs.motivationAvatarId !== undefined) setAvatarId(prefs.motivationAvatarId || null);
      if (typeof prefs.reducedMotion === 'boolean') setReducedMotion(prefs.reducedMotion);
      if (prefs.dailyCalorieTarget) setDailyCalorieTarget(String(prefs.dailyCalorieTarget));
      if (prefs.weeklyActivityTargetMin)
        setWeeklyActivityTargetMin(String(prefs.weeklyActivityTargetMin));
      if (prefs.notifications) setNotifications(prefs.notifications);
    });
  }, [firebaseUser, setTheme, setAccent, setReducedMotion, setAvatarId]);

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
            {(['male', 'female', 'all'] as const).map((g) => (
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
                {g}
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

        {(() => {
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
        {/* Reminder Preferences */}
        <Card padding="lg">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.75rem' }}>
            <Bell size={16} />
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              Reminder Preferences
            </h2>
          </div>
          <div className={styles.pillRow}>
            {[
              { key: 'eatingReminders' as const, label: 'Eating rhythm' },
              { key: 'hydrationReminders' as const, label: 'Hydration' },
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
          <p className={styles.smallMuted} style={{ marginTop: '0.65rem' }}>
            Tap <strong>Save All Settings</strong> above to sync reminder preferences to your
            account.
          </p>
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
      </div>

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
