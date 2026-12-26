'use client';

import React from 'react';
import { Clock, Flame, Utensils } from 'lucide-react';
import { Card, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

const MODULES = [
  {
    num: '01',
    title: 'Sri Lankan & Global Foods',
    icon: Utensils,
    tags: ['Red Rice', 'Dhal', 'String Hoppers', 'Pittu', 'Roti', 'Sambol'],
    desc: 'Realistic portion estimates, calories, protein, carbs, fat, and fibre for everyday local and international meals.',
  },
  {
    num: '02',
    title: 'Adaptive Eating Schedule',
    icon: Clock,
    tags: ['Work / Study Fit', 'Flexible Windows'],
    desc: 'Built around your real wake-up, sleep, and exercise rhythm — never forcing rigid breakfast/lunch/dinner rules.',
  },
  {
    num: '03',
    title: 'Optional Smart Fasting',
    icon: Flame,
    tags: ['Strictly Optional', 'Safety Screened'],
    desc: 'Separate optional timer and guidance with strict safety exclusions for anyone where fasting is inappropriate.',
  },
];

export default function NutritionPage() {
  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Upcoming Module</span>
          <h1 className={styles.pageTitle}>Nutrition</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Food Engine</span>
            <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
              LK + Global
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Schedule</span>
            <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
              Adaptive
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
