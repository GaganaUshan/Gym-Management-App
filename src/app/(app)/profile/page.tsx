'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Download, LogOut, Shield, User } from 'lucide-react';
import { updateProfile } from 'firebase/auth';
import { useAuth } from '@/context/AuthContext';
import {
  exportUserData,
  getUserPreferences,
  updateUserPreferences,
  updateUserProfile,
} from '@/services/userService';
import type { BodyModelVariant, UnitSystem } from '@/lib/types/database';
import { Button, Card, ConfirmDialog, Input, Select, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function ProfilePage() {
  const { firebaseUser, profile, logout, refreshProfile } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(profile?.unitSystem || 'metric');
  const [bodyModelVariant, setBodyModelVariant] = useState<BodyModelVariant>('female');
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
      if (prefs?.bodyModelVariant) setBodyModelVariant(prefs.bodyModelVariant);
      if (prefs?.unitSystem) setUnitSystem(prefs.unitSystem);
    });
  }, [firebaseUser]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    try {
      const cleanName = fullName.trim() || 'BODYFLOW Member';
      await updateProfile(firebaseUser, { displayName: cleanName });
      await Promise.all([
        updateUserProfile(firebaseUser.uid, { fullName: cleanName, unitSystem }),
        updateUserPreferences(firebaseUser.uid, { unitSystem, bodyModelVariant }),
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
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.dateLabel}>Account &amp; Preferences</span>
          <h1 className={styles.pageTitle}>Profile</h1>
          <p className={styles.pageSub}>Manage your personal details, units, and data privacy.</p>
        </div>
        <StatusBadge tone="completed">
          {profile?.authProvider === 'google' ? 'Google Account' : 'Email Account'}
        </StatusBadge>
      </div>

      <Card padding="lg" tint="sage">
        <div className={styles.rowBetween}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
            <div
              style={{
                width: 52,
                height: 52,
                background: '#FFFFFF',
                color: 'var(--accent-sage-deep)',
                clipPath: 'var(--polygon-hex)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '1.2rem',
              }}
            >
              {(profile?.fullName || 'B').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                {profile?.fullName || 'BODYFLOW Member'}
              </h2>
              <p className={styles.smallMuted}>{profile?.email}</p>
            </div>
          </div>
        </div>
      </Card>

      <Card padding="lg">
        <h2 className={styles.sectionTitle} style={{ marginBottom: '1rem' }}>
          Personal Settings
        </h2>
        <form onSubmit={handleSave} className={styles.formGrid}>
          <Input
            label="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            leftIcon={<User size={16} />}
          />

          <Select
            label="Measurement Units"
            value={unitSystem}
            onChange={(e) => setUnitSystem(e.target.value as UnitSystem)}
            options={[
              { value: 'metric', label: 'Metric (kg, cm) — Default' },
              { value: 'imperial', label: 'Imperial (lb, ft/in)' },
            ]}
          />

          <Select
            label="Body Visualisation Model"
            value={bodyModelVariant}
            onChange={(e) => setBodyModelVariant(e.target.value as BodyModelVariant)}
            options={[
              { value: 'female', label: 'Female anatomical model' },
              { value: 'male', label: 'Male anatomical model' },
            ]}
          />

          <div className={styles.actionsRow}>
            <Button type="submit" variant={saved ? 'sage' : 'primary'} loading={saving}>
              {saved ? (
                <>
                  <CheckCircle2 size={15} />
                  <span>Saved</span>
                </>
              ) : (
                <span>Save Preferences</span>
              )}
            </Button>
          </div>
        </form>
      </Card>

      <Card padding="lg">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.5rem' }}>
          <Shield size={16} color="var(--accent-sage-deep)" />
          <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
            Privacy &amp; Data Ownership
          </h2>
        </div>
        <p className={styles.muted}>
          Your data is scoped strictly to your Firebase user ID via Firestore Security Rules. You
          can export a JSON copy of your personal BODYFLOW records anytime.
        </p>
        <div className={styles.actionsRow}>
          <Button type="button" variant="secondary" size="sm" onClick={handleExport}>
            <Download size={14} />
            <span>Export My Data (JSON)</span>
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
        message="Your saved profile and progress stay safely synced to your account."
        confirmLabel="Sign Out"
        danger
      />
    </div>
  );
}
