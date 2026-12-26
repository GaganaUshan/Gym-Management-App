'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, Target } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getJourneyStages } from '@/services/userService';
import type { BodyJourneyStage } from '@/lib/types/database';
import { Button, Card, ProgressBar, Skeleton, StatusBadge, type BadgeTone } from '@/components/ui';
import styles from '../appPages.module.css';

const STATUS_LABEL: Record<BodyJourneyStage['status'], string> = {
  completed: 'Completed',
  in_progress: 'In Progress',
  upcoming: 'Upcoming',
  needs_attention: 'Needs Attention',
};

export default function JourneyPage() {
  const { firebaseUser } = useAuth();
  const [stages, setStages] = useState<BodyJourneyStage[]>([]);
  const [selected, setSelected] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    getJourneyStages(firebaseUser.uid)
      .then((loaded) => {
        setStages(loaded);
        const active = loaded.find((s) => s.status === 'in_progress') || loaded[0];
        if (active) setSelected(active.stageNumber);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const completed = stages.filter((s) => s.status === 'completed').length;
  const pct = stages.length ? Math.round((completed / stages.length) * 100) : 0;
  const activeStage = stages.find((s) => s.stageNumber === selected) || stages[0];

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      {/* Telemetry Header */}
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Signature Workflow</span>
          <h1 className={styles.pageTitle}>My Body Journey</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Completed</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {completed}
              <span className={styles.metricUnit}>/ {stages.length || 7}</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Progress</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {pct}
              <span className={styles.metricUnit}>%</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Active Node</span>
            <span className={`${styles.metricValue} tabular-nums`}>0{selected}</span>
          </div>
        </div>
      </section>

      {loading ? (
        <Skeleton height={220} />
      ) : (
        <>
          {/* Interactive Horizontal 7-Node Rail */}
          <div className={styles.railNodes} role="tablist" aria-label="Body Journey Milestones">
            {stages.map((s) => {
              const isSelected = s.stageNumber === selected;
              const isDone = s.status === 'completed';
              return (
                <button
                  key={s.stageKey}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelected(s.stageNumber)}
                  className={[
                    styles.railNodeBtn,
                    isDone ? styles.railNodeDone : '',
                    isSelected ? styles.railNodeActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  title={`Stage 0${s.stageNumber}: ${s.title}`}
                >
                  0{s.stageNumber}
                </button>
              );
            })}
          </div>

          {/* Focused Stage Detail Panel */}
          {activeStage && (
            <Card padding="lg" className="anim-scale-in">
              <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
                <div>
                  <span className={styles.dateLabel}>Stage 0{activeStage.stageNumber}</span>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{activeStage.title}</h2>
                </div>
                <StatusBadge
                  tone={(activeStage.phaseAvailable ? activeStage.status : 'coming_soon') as BadgeTone}
                >
                  {activeStage.phaseAvailable ? STATUS_LABEL[activeStage.status] : 'Upcoming Module'}
                </StatusBadge>
              </div>

              <p className={styles.muted} style={{ maxWidth: 640, marginBottom: '1.1rem' }}>
                {activeStage.description}
              </p>

              <ProgressBar value={pct} label="Journey Completion" />

              <div className={styles.actionsRow}>
                {activeStage.stageNumber === 1 && (
                  <Link href="/onboarding">
                    <Button variant="primary" size="sm">
                      <ClipboardList size={14} />
                      <span>Open Initial Assessment</span>
                      <ArrowRight size={14} />
                    </Button>
                  </Link>
                )}
                {activeStage.stageNumber === 2 && (
                  <Link href="/goals">
                    <Button variant="primary" size="sm">
                      <Target size={14} />
                      <span>Open Goal Configuration</span>
                      <ArrowRight size={14} />
                    </Button>
                  </Link>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelected((prev) => (prev < 7 ? prev + 1 : 1))}
                >
                  <span>Inspect Next Node</span>
                  <ArrowRight size={14} />
                </Button>
              </div>
            </Card>
          )}

          {/* Compact Stage Pill Strip */}
          <div className={styles.pillRow}>
            {stages.map((s) => (
              <button
                key={s.stageKey}
                type="button"
                onClick={() => setSelected(s.stageNumber)}
                className={styles.modulePill}
                style={{
                  cursor: 'pointer',
                  background: s.stageNumber === selected ? 'var(--bg-chrome-deep)' : undefined,
                  color: s.stageNumber === selected ? '#ffffff' : undefined,
                  borderColor: s.stageNumber === selected ? 'var(--bg-chrome-deep)' : undefined,
                }}
              >
                <span style={{ opacity: 0.7 }}>0{s.stageNumber}</span>
                <span>{s.title}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
