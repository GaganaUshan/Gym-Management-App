'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  Target,
  Utensils,
  Activity,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getJourneyStages } from '@/services/userService';
import type { BodyJourneyStage } from '@/lib/types/database';
import { Button, Card, ProgressBar, Skeleton, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function HomeDashboardPage() {
  const { firebaseUser, profile } = useAuth();
  const [stages, setStages] = useState<BodyJourneyStage[]>([]);
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    getJourneyStages(firebaseUser.uid)
      .then((loaded) => {
        setStages(loaded);
        const current = loaded.find((s) => s.status === 'in_progress') || loaded[0];
        if (current) setSelectedStage(current.stageNumber);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const fullName = profile?.fullName || 'BODYFLOW Member';
  const completedCount = stages.filter((s) => s.status === 'completed').length;
  const journeyPct = stages.length > 0 ? Math.round((completedCount / stages.length) * 100) : 0;
  const focusedStage = stages.find((s) => s.stageNumber === selectedStage) || stages[0];

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      {/* Minimalist Inline Telemetry Bar (Inspired by reference) */}
      <section className={styles.telemetryBar}>
        <div className={styles.identityPill}>
          <span className={styles.identityHex}>{fullName.charAt(0).toUpperCase()}</span>
          <div>
            <span className={styles.dateLabel} style={{ marginBottom: 0 }}>
              {formattedDate}
            </span>
            <h1 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{fullName}</h1>
          </div>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Weight</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {profile?.currentWeightKg ?? '—'}
              {profile?.currentWeightKg && <span className={styles.metricUnit}>kg</span>}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Height</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {profile?.heightCm ?? '—'}
              {profile?.heightCm && <span className={styles.metricUnit}>cm</span>}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Journey</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              0{focusedStage?.stageNumber ?? 1}
              <span className={styles.metricUnit}>/ 07</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Status</span>
            <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
              {profile?.onboardingCompleted ? 'Active' : 'Setup'}
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Connected Node-Flow Rail for My Body Journey */}
      <section className={styles.railWrap}>
        <div className={styles.rowBetween}>
          <div>
            <span className={styles.dateLabel}>My Body Journey</span>
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              Interactive Stage Flow
            </h2>
          </div>
          <Link href="/journey">
            <Button variant="secondary" size="sm">
              <span>Full Timeline</span>
              <ArrowRight size={14} />
            </Button>
          </Link>
        </div>

        {loading ? (
          <Skeleton height={140} />
        ) : (
          <>
            <div className={styles.railNodes} role="tablist" aria-label="Journey stages">
              {stages.map((s) => {
                const isSelected = s.stageNumber === selectedStage;
                const isDone = s.status === 'completed';
                return (
                  <button
                    key={s.stageKey}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedStage(s.stageNumber)}
                    className={[
                      styles.railNodeBtn,
                      isDone ? styles.railNodeDone : '',
                      isSelected ? styles.railNodeActive : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    title={s.title}
                  >
                    0{s.stageNumber}
                  </button>
                );
              })}
            </div>

            {focusedStage && (
              <Card padding="lg" className="anim-scale-in">
                <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
                  <div>
                    <span className={styles.dateLabel}>Stage 0{focusedStage.stageNumber}</span>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{focusedStage.title}</h3>
                  </div>
                  <StatusBadge
                    tone={focusedStage.phaseAvailable ? focusedStage.status : 'coming_soon'}
                  >
                    {focusedStage.phaseAvailable ? focusedStage.status.replace('_', ' ') : 'Roadmap'}
                  </StatusBadge>
                </div>

                <p className={styles.muted} style={{ marginBottom: '1.1rem', maxWidth: 620 }}>
                  {focusedStage.description}
                </p>

                <ProgressBar value={journeyPct} label="Overall Journey Completion" />

                <div className={styles.actionsRow}>
                  <Link href="/onboarding">
                    <Button variant="primary" size="sm">
                      <ClipboardList size={14} />
                      <span>
                        {profile?.onboardingCompleted ? 'Review Assessment' : 'Start Assessment'}
                      </span>
                    </Button>
                  </Link>
                  <Link href="/goals">
                    <Button variant="secondary" size="sm">
                      <Target size={14} />
                      <span>Configure Goals</span>
                    </Button>
                  </Link>
                </div>
              </Card>
            )}
          </>
        )}
      </section>

      {/* Airy Lower Row: Upcoming Modules + Progress Snapshot */}
      <section className={styles.grid2}>
        <Card padding="md">
          <div className={styles.rowBetween} style={{ marginBottom: '0.45rem' }}>
            <div>
              <span className={styles.dateLabel}>Progress Snapshot</span>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                Measurements &amp; Trends
              </h2>
            </div>
            <Link href="/progress">
              <Button variant="secondary" size="sm">
                Open Progress
              </Button>
            </Link>
          </div>
          <p className={styles.muted}>
            No measurements recorded yet. Your weight, body measurements, and consistency trends
            will appear here once you begin tracking.
          </p>
        </Card>

        <Card padding="md">
          <span className={styles.dateLabel}>Upcoming Modules</span>
          <h2 className={styles.sectionTitle}>Daily Ecosystem</h2>
          <p className={styles.muted} style={{ marginBottom: '0.8rem' }}>
            Modular spaces ready for future nutrition and movement tracking.
          </p>
          <div className={styles.pillRow}>
            <Link href="/nutrition" className={styles.modulePill}>
              <Utensils size={14} />
              <span>Nutrition</span>
              <StatusBadge tone="coming_soon">Soon</StatusBadge>
            </Link>
            <Link href="/activity" className={styles.modulePill}>
              <Activity size={14} />
              <span>Activity</span>
              <StatusBadge tone="coming_soon">Soon</StatusBadge>
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
