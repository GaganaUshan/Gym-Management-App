'use client';

import React from 'react';
import { Activity } from 'lucide-react';
import { Card, EmptyState, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function ActivityPage() {
  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.dateLabel}>Future Module</span>
          <h1 className={styles.pageTitle}>Activity</h1>
          <p className={styles.pageSub}>
            Personalised movement plans, exercise library, recovery days, and workout history.
          </p>
        </div>
        <StatusBadge tone="coming_soon">Coming Soon</StatusBadge>
      </div>

      <Card padding="lg" tint="mist">
        <EmptyState
          icon={<Activity size={22} />}
          title="Activity & Exercise — Coming Soon"
          description="Upcoming modules will adapt workouts to your fitness level, available time, and equipment while balancing structured training with recovery."
        />
      </Card>
    </div>
  );
}
