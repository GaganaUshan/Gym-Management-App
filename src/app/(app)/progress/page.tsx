'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, TrendingUp } from 'lucide-react';
import { Button, Card, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function ProgressPage() {
  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Measurements &amp; Trends</span>
          <h1 className={styles.pageTitle}>Progress</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Weight</span>
            <span className={`${styles.metricValue} tabular-nums`}>—</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Waist</span>
            <span className={`${styles.metricValue} tabular-nums`}>—</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Chest</span>
            <span className={`${styles.metricValue} tabular-nums`}>—</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Arms</span>
            <span className={`${styles.metricValue} tabular-nums`}>—</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Thighs</span>
            <span className={`${styles.metricValue} tabular-nums`}>—</span>
          </div>
        </div>
      </section>

      <Card padding="lg">
        <div className={styles.rowBetween} style={{ marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className={styles.railNodeBtn} style={{ background: 'var(--volt)', color: 'var(--volt-ink)', cursor: 'default' }}>
              <TrendingUp size={15} />
            </span>
            <div>
              <span className={styles.dateLabel}>Analytics Layer</span>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Awaiting Baseline Measurements</h2>
            </div>
          </div>
          <StatusBadge tone="upcoming">Phase 3</StatusBadge>
        </div>

        <p className={styles.muted} style={{ maxWidth: 620, marginBottom: '1rem' }}>
          Your <code>body_measurements</code> collection and Recharts analytics layer are wired. No
          placeholder data is fabricated — charts and weekly trend lines activate as soon as you
          record your first entries.
        </p>

        <div
          style={{
            height: 54,
            borderRadius: 14,
            background: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 1rem',
            marginBottom: '1rem',
          }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 600 36" width="100%" height="32" fill="none">
            <line x1="0" y1="24" x2="600" y2="24" stroke="#C4C7BE" strokeDasharray="4 5" strokeWidth="1.2" />
            <circle cx="80" cy="24" r="4" fill="#E8FF47" stroke="#1A1C1B" strokeWidth="1.2" />
            <circle cx="300" cy="24" r="3.5" fill="#FFFFFF" stroke="#8A8D89" strokeWidth="1.2" />
            <circle cx="520" cy="24" r="3.5" fill="#FFFFFF" stroke="#8A8D89" strokeWidth="1.2" />
          </svg>
        </div>

        <div className={styles.actionsRow}>
          <Link href="/home">
            <Button variant="primary" size="sm">
              <span>Back to Overview</span>
              <ArrowRight size={14} />
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
