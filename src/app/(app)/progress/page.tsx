'use client';

import React from 'react';
import Link from 'next/link';
import { TrendingUp } from 'lucide-react';
import { Button, Card, EmptyState, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function ProgressPage() {
  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.dateLabel}>Measurements &amp; Trends</span>
          <h1 className={styles.pageTitle}>Progress</h1>
          <p className={styles.pageSub}>
            Track body weight, waist, chest, arms, thighs, and habit consistency over time.
          </p>
        </div>
        <StatusBadge tone="upcoming">Phase 3</StatusBadge>
      </div>

      <Card padding="lg">
        <EmptyState
          icon={<TrendingUp size={22} />}
          title="Progress foundation ready"
          description="Your body_measurements collection and Recharts analytics layer are wired and ready for Phase 3 measurement logging and weekly reviews."
          action={
            <Link href="/home">
              <Button variant="secondary" size="sm">
                Back to Home
              </Button>
            </Link>
          }
        />
      </Card>
    </div>
  );
}
