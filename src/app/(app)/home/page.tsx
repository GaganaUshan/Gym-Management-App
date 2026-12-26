'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  GitBranch,
  Target,
  TrendingUp,
  Utensils,
  Activity,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getJourneyStages, getUserPreferences } from '@/services/userService';
import type { BodyJourneyStage, BodyModelVariant } from '@/lib/types/database';
import { BodyModel } from '@/components/body/BodyModel';
import { Button, Card, EmptyState, ProgressBar, Skeleton, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function HomeDashboardPage() {
  const { firebaseUser, profile } = useAuth();
  const [stages, setStages] = useState<BodyJourneyStage[]>([]);
  const [modelVariant, setModelVariant] = useState<BodyModelVariant>('female');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    Promise.all([
      getJourneyStages(firebaseUser.uid),
      getUserPreferences(firebaseUser.uid),
    ])
      .then(([loadedStages, prefs]) => {
        setStages(loadedStages);
        if (prefs?.bodyModelVariant) setModelVariant(prefs.bodyModelVariant);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const firstName = (profile?.fullName || 'there').split(' ')[0];

  const completedCount = stages.filter((s) => s.status === 'completed').length;
  const activeStage = stages.find((s) => s.status === 'in_progress') || stages[0];
  const journeyPct = stages.length > 0 ? Math.round((completedCount / stages.length) * 100) : 0;

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      {/* Welcome Header */}
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.dateLabel}>{formattedDate}</span>
          <h1 className={styles.pageTitle}>
            {greeting}, {firstName}
          </h1>
          <p className={styles.pageSub}>
            A calm overview of your personal body profile and current journey stage.
          </p>
        </div>

        <Link href="/onboarding">
          <Button variant="sage" size="sm">
            <ClipboardList size={15} />
            <span>{profile?.onboardingCompleted ? 'Review Assessment' : 'Start Assessment'}</span>
          </Button>
        </Link>
      </div>

      {/* Main Split: Body Overview + Journey */}
      <div className={styles.grid2}>
        <Card padding="lg">
          <div className={styles.rowBetween} style={{ marginBottom: '1rem' }}>
            <div>
              <h2 className={styles.sectionTitle}>Body Overview</h2>
              <p className={styles.smallMuted}>Personal baseline &amp; visual reference</p>
            </div>
            <StatusBadge tone={profile?.onboardingCompleted ? 'completed' : 'upcoming'}>
              {profile?.onboardingCompleted ? 'Profile Ready' : 'Baseline Pending'}
            </StatusBadge>
          </div>

          <BodyModel defaultVariant={modelVariant} compact />

          <div className={styles.statRow} style={{ marginTop: '1rem' }}>
            <div className={styles.statBox}>
              <span className={styles.statLabel}>Current Weight</span>
              <span className={`${styles.statValue} tabular-nums`}>
                {profile?.currentWeightKg ? `${profile.currentWeightKg} kg` : 'Not set'}
              </span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statLabel}>Height</span>
              <span className={`${styles.statValue} tabular-nums`}>
                {profile?.heightCm ? `${profile.heightCm} cm` : 'Not set'}
              </span>
            </div>
          </div>
        </Card>

        <div className={styles.stack}>
          {/* My Body Journey Summary */}
          <Card padding="lg" tint="sage">
            <div className={styles.rowBetween} style={{ marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <GitBranch size={17} color="var(--accent-sage-deep)" />
                <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                  My Body Journey
                </h2>
              </div>
              <StatusBadge tone="in_progress">
                Stage 0{activeStage?.stageNumber ?? 1}
              </StatusBadge>
            </div>

            {loading ? (
              <div className={styles.stack}>
                <Skeleton height={16} />
                <Skeleton height={44} />
              </div>
            ) : (
              <>
                <p className={styles.muted} style={{ marginBottom: '0.9rem' }}>
                  <strong>{activeStage?.title || 'Initial Assessment'}:</strong>{' '}
                  {activeStage?.description ||
                    'Complete your personal assessment to unlock tailored goals.'}
                </p>
                <ProgressBar value={journeyPct} label="Overall Journey Progress" />
                <div className={styles.actionsRow}>
                  <Link href="/journey">
                    <Button variant="primary" size="sm">
                      <span>Open Journey</span>
                      <ArrowRight size={14} />
                    </Button>
                  </Link>
                  <Link href="/goals">
                    <Button variant="secondary" size="sm">
                      <Target size={14} />
                      <span>Goals</span>
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </Card>

          {/* Today's Overview (Honest Future Foundations) */}
          <Card padding="md">
            <h2 className={styles.sectionTitle}>Today&apos;s Overview</h2>
            <p className={styles.smallMuted} style={{ marginBottom: '0.85rem' }}>
              Future daily modules ready for Phase 2+ integration
            </p>
            <div className={styles.stack} style={{ gap: '0.65rem' }}>
              <Link href="/nutrition" className={styles.statBox}>
                <div className={styles.rowBetween}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.86rem' }}>
                    <Utensils size={15} color="var(--accent-sage-deep)" />
                    Nutrition &amp; Eating Rhythm
                  </span>
                  <StatusBadge tone="coming_soon">Coming Soon</StatusBadge>
                </div>
              </Link>

              <Link href="/activity" className={styles.statBox}>
                <div className={styles.rowBetween}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.86rem' }}>
                    <Activity size={15} color="var(--accent-lavender)" />
                    Exercise &amp; Movement
                  </span>
                  <StatusBadge tone="coming_soon">Coming Soon</StatusBadge>
                </div>
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {/* Progress Snapshot (Empty State until measurements are recorded) */}
      <Card padding="md">
        <div className={styles.rowBetween} style={{ marginBottom: '0.5rem' }}>
          <h2 className={styles.sectionTitle}>Progress Snapshot</h2>
          <Link href="/progress">
            <Button variant="ghost" size="sm">
              View Progress
            </Button>
          </Link>
        </div>
        <EmptyState
          icon={<TrendingUp size={22} />}
          title="No measurements recorded yet"
          description="Your measurements, weight trends, and consistency milestones will appear here once you complete your initial assessment."
          action={
            <Link href="/onboarding">
              <Button variant="secondary" size="sm">
                Begin Personal Assessment
              </Button>
            </Link>
          }
        />
      </Card>
    </div>
  );
}
