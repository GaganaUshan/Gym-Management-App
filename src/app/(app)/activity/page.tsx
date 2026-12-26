'use client';

import React from 'react';
import { Activity, Dumbbell, HeartPulse } from 'lucide-react';
import { Card, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

const MODULES = [
  {
    num: '01',
    title: 'Personalised Plans',
    icon: Activity,
    tags: ['Home / Gym', 'Time-Aware'],
    desc: 'Structured training blocks adapted to your fitness level, weekly schedule, and available equipment.',
  },
  {
    num: '02',
    title: 'Exercise Library',
    icon: Dumbbell,
    tags: ['Alternatives', 'Muscle Groups'],
    desc: 'Clear movement guides, sets, reps, rest intervals, and smart swaps when equipment is unavailable.',
  },
  {
    num: '03',
    title: 'Recovery & Consistency',
    icon: HeartPulse,
    tags: ['Rest Days', 'History'],
    desc: 'Balanced rest-day scheduling and honest workout history without burnout or streak guilt.',
  },
];

export default function ActivityPage() {
  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Upcoming Module</span>
          <h1 className={styles.pageTitle}>Activity</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Training</span>
            <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
              Adaptive
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Recovery</span>
            <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
              Built-in
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Status</span>
            <StatusBadge tone="coming_soon">Coming Soon</StatusBadge>
          </div>
        </div>
      </section>

      <div className={styles.grid3}>
        {MODULES.map(({ num, title, icon: Icon, tags, desc }) => (
          <Card key={num} padding="md">
            <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
              <span
                className={styles.railNodeBtn}
                style={{
                  background: num === '01' ? 'var(--volt)' : 'var(--bg-chrome-deep)',
                  color: num === '01' ? 'var(--volt-ink)' : 'var(--volt)',
                  cursor: 'default',
                }}
              >
                <Icon size={15} />
              </span>
              <span className={styles.dateLabel} style={{ marginBottom: 0 }}>
                Module {num}
              </span>
            </div>
            <h2 className={styles.sectionTitle}>{title}</h2>
            <p className={styles.muted} style={{ marginBottom: '0.75rem' }}>
              {desc}
            </p>
            <div className={styles.pillRow}>
              {tags.map((t) => (
                <span
                  key={t}
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.55rem',
                    borderRadius: 999,
                    background: 'var(--bg-pill-muted)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
