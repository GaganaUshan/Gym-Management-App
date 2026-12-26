'use client';

import React from 'react';
import { Utensils } from 'lucide-react';
import { Card, EmptyState, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function NutritionPage() {
  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.dateLabel}>Future Module</span>
          <h1 className={styles.pageTitle}>Nutrition</h1>
          <p className={styles.pageSub}>
            Sri Lankan &amp; international food intelligence, adaptive eating schedules, and optional
            smart fasting.
          </p>
        </div>
        <StatusBadge tone="coming_soon">Coming Soon</StatusBadge>
      </div>

      <Card padding="lg" tint="sage">
        <EmptyState
          icon={<Utensils size={22} />}
          title="Nutrition Engine — Coming Soon"
          description="Built for real everyday meals — including red rice, white rice, dhal, string hoppers, pittu, roti, fish, eggs, sambol, and global foods — paired with flexible eating rhythms tailored to your schedule."
        />
      </Card>
    </div>
  );
}
