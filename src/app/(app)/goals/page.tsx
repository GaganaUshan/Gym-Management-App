'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, Target } from 'lucide-react';
import { Button, Card, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

const GOAL_TYPES = [
  { key: 'weight_loss', label: 'Weight Loss', note: 'Safe weekly pace guardrails (≤ 1 kg/wk).' },
  { key: 'weight_gain', label: 'Weight Gain', note: 'Steady, sustainable surplus targets.' },
  { key: 'muscle_development', label: 'Muscle Development', note: 'Strength, measurements & consistency.' },
  { key: 'fat_reduction', label: 'Fat Reduction', note: 'Waist & composition trend focus.' },
  { key: 'body_recomposition', label: 'Body Recomposition', note: 'Multi-metric balance beyond scale weight.' },
  { key: 'general_fitness', label: 'General Fitness', note: 'Energy, stamina, and sustainable routine.' },
  { key: 'lifestyle_consistency', label: 'Lifestyle Consistency', note: 'Rhythm, sleep, hydration & steady habits.' },
];

export default function GoalsPage() {
  const [selected, setSelected] = useState(GOAL_TYPES[0]);

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Stage 02 · Personalisation</span>
          <h1 className={styles.pageTitle}>Goal Configuration</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Active Goals</span>
            <span className={`${styles.metricValue} tabular-nums`}>00</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Guardrails</span>
            <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
              Active
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Dimensions</span>
            <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
              Multi-Axis
            </span>
          </div>
        </div>
      </section>

      <div className={styles.pillRow}>
        {GOAL_TYPES.map((g) => (
          <button
            key={g.key}
            type="button"
            onClick={() => setSelected(g)}
            className={styles.modulePill}
            style={{
              cursor: 'pointer',
              background: selected.key === g.key ? 'var(--bg-chrome-deep)' : undefined,
              color: selected.key === g.key ? 'var(--volt)' : undefined,
              borderColor: selected.key === g.key ? 'var(--bg-chrome-deep)' : undefined,
            }}
          >
            <Target size={13} />
            <span>{g.label}</span>
          </button>
        ))}
      </div>

      <Card padding="lg" className="anim-scale-in">
        <div className={styles.rowBetween} style={{ marginBottom: '0.6rem' }}>
          <div>
            <span className={styles.dateLabel}>Selected Track</span>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{selected.label}</h2>
          </div>
          <StatusBadge tone="upcoming">Phase 2</StatusBadge>
        </div>

        <p className={styles.muted} style={{ maxWidth: 620 }}>
          {selected.note} BODYFLOW lets you create, edit, pause, or complete goals without treating
          body weight as the sole indicator of progress.
        </p>

        <div className={styles.actionsRow}>
          <Link href="/journey">
            <Button variant="primary" size="sm">
              <ShieldCheck size={14} />
              <span>View My Body Journey</span>
              <ArrowRight size={14} />
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
