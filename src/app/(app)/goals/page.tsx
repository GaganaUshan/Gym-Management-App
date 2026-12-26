'use client';

import React from 'react';
import Link from 'next/link';
import { Target } from 'lucide-react';
import { Button, Card, EmptyState, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

export default function GoalsPage() {
  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.dateLabel}>Stage 02 · Personalisation</span>
          <h1 className={styles.pageTitle}>Goal Configuration</h1>
          <p className={styles.pageSub}>
            Create, edit, pause, or complete realistic wellness goals beyond scale weight alone.
          </p>
        </div>
        <StatusBadge tone="upcoming">Phase 2</StatusBadge>
      </div>

      <Card padding="lg">
        <EmptyState
          icon={<Target size={22} />}
          title="No goals configured yet"
          description="Once Phase 2 personalisation is enabled, you'll be able to configure safe, validated weight, body recomposition, strength, or lifestyle consistency goals here."
          action={
            <Link href="/journey">
              <Button variant="secondary" size="sm">
                View My Body Journey
              </Button>
            </Link>
          }
        />
      </Card>
    </div>
  );
}
