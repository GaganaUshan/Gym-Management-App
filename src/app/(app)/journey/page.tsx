'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GitBranch, ArrowRight } from 'lucide-react';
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    getJourneyStages(firebaseUser.uid)
      .then(setStages)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const completed = stages.filter((s) => s.status === 'completed').length;
  const pct = stages.length ? Math.round((completed / stages.length) * 100) : 0;

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.dateLabel}>Signature Workflow</span>
          <h1 className={styles.pageTitle}>My Body Journey</h1>
          <p className={styles.pageSub}>
            Your structured progression from baseline assessment to continuous balance.
          </p>
        </div>
        <StatusBadge tone="in_progress">
          {completed} / {stages.length || 7} Completed
        </StatusBadge>
      </div>

      <Card padding="lg" tint="sage">
        <ProgressBar value={pct} label="Overall Journey Completion" />
        <p className={styles.smallMuted} style={{ marginTop: '0.65rem' }}>
          Completed stages are always preserved. Missing days never reset your journey.
        </p>
      </Card>

      {loading ? (
        <div className={styles.stack}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} height={92} />
          ))}
        </div>
      ) : (
        <div className={styles.stack} style={{ gap: '0.85rem' }}>
          {stages.map((stage) => (
            <Card
              key={stage.stageKey}
              padding="md"
              interactive={stage.phaseAvailable}
              tint={stage.status === 'in_progress' ? 'lavender' : 'default'}
            >
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    clipPath: 'var(--polygon-hex)',
                    background:
                      stage.status === 'completed'
                        ? 'var(--accent-sage)'
                        : stage.status === 'in_progress'
                          ? '#FFFFFF'
                          : 'var(--bg-subtle)',
                    color:
                      stage.status === 'completed'
                        ? '#FFFFFF'
                        : stage.status === 'in_progress'
                          ? '#6b5ea6'
                          : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                  }}
                >
                  0{stage.stageNumber}
                </div>

                <div style={{ flex: 1 }}>
                  <div className={styles.rowBetween} style={{ marginBottom: '0.3rem' }}>
                    <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>{stage.title}</h2>
                    <StatusBadge
                      tone={
                        (stage.phaseAvailable ? stage.status : 'coming_soon') as BadgeTone
                      }
                    >
                      {stage.phaseAvailable ? STATUS_LABEL[stage.status] : 'Upcoming Module'}
                    </StatusBadge>
                  </div>
                  <p className={styles.muted}>{stage.description}</p>

                  {stage.stageNumber === 1 && (
                    <div className={styles.actionsRow}>
                      <Link href="/onboarding">
                        <Button variant="primary" size="sm">
                          <GitBranch size={14} />
                          <span>Open Initial Assessment</span>
                          <ArrowRight size={14} />
                        </Button>
                      </Link>
                    </div>
                  )}

                  {stage.stageNumber === 2 && (
                    <div className={styles.actionsRow}>
                      <Link href="/goals">
                        <Button variant="secondary" size="sm">
                          <span>Open Goal Configuration</span>
                          <ArrowRight size={14} />
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
