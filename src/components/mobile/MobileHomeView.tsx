'use client';

import React from 'react';
import Link from 'next/link';
import { Activity, ArrowUpRight, GitBranch, Utensils } from 'lucide-react';
import type { BodyJourneyStage, MealLog, WorkoutLog } from '@/lib/types/database';
import type { MotivationAvatar } from '@/lib/avatars';
import styles from './MobileViews.module.css';

interface MobileHomeViewProps {
  firstName: string;
  selectedAvatar: MotivationAvatar | null;
  todayCalories: number;
  weekMinutes: number;
  completedCount: number;
  journeyPct: number;
  focusedStage?: BodyJourneyStage;
  meals: MealLog[];
  workouts: WorkoutLog[];
}

export function MobileHomeView({
  firstName,
  selectedAvatar,
  todayCalories,
  weekMinutes,
  completedCount,
  journeyPct,
  focusedStage,
  meals,
  workouts,
}: MobileHomeViewProps) {
  // Build real 5-day activity/logging consistency bars (Mon..Fri / last 5 days)
  const last5 = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (4 - idx));
    const iso = d.toISOString().slice(0, 10);
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
    const mealCount = meals.filter((m) => m.date === iso).length;
    const workoutMins = workouts
      .filter((w) => w.date === iso)
      .reduce((s, w) => s + w.durationMinutes, 0);
    const score = Math.min(100, mealCount * 22 + workoutMins * 1.1);
    const heightPct = Math.max(36, Math.round(score));
    return { iso, dayLabel, heightPct, isToday: idx === 4 };
  });

  return (
    <div className={`${styles.splitSheet} anim-fade-up`}>
      {/* Top Light Sculpted Section */}
      <div className={styles.topLightCard}>
        <div className={styles.greetRow}>
          <div>
            <h1 className={styles.greetTitle}>Hello, {firstName}</h1>
            <p className={styles.greetSub}>
              {selectedAvatar
                ? selectedAvatar.motto
                : focusedStage
                  ? `Stage 0${focusedStage.stageNumber} · ${focusedStage.title}`
                  : 'Understand your body. Build balance.'}
            </p>
          </div>
          <Link href="/profile" className={styles.avatarCircle} aria-label="Profile">
            {selectedAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selectedAvatar.image}
                alt={selectedAvatar.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
              />
            ) : (
              firstName.charAt(0).toUpperCase()
            )}
          </Link>
        </div>

        {/* 5-Day Hatched Consistency Bars */}
        <div className={styles.barsGrid} aria-label="5-day consistency">
          {last5.map((day) => (
            <div key={day.iso} className={styles.barCol}>
              <div
                className={`${styles.barPill} ${day.isToday ? styles.barPillActive : ''}`}
                style={{ height: `${day.heightPct}%` }}
              >
                <div className={day.isToday ? styles.barCapAccent : styles.barCapHatched} />
                <span className={styles.barDay}>{day.dayLabel}</span>
              </div>
            </div>
          ))}
        </div>

        {/* 2-Column Big Summary */}
        <div className={styles.dualStats}>
          <div className={styles.dualStatItem}>
            <span className={styles.dualLabel}>Today Intake</span>
            <span className={`${styles.dualNumber} tabular-nums`}>
              {todayCalories}
              <span className={styles.dualUnit}>kcal</span>
            </span>
            <span className={styles.trendChip}>Nutrition log</span>
          </div>
          <div className={styles.dualStatItem}>
            <span className={styles.dualLabel}>Week Activity</span>
            <span className={`${styles.dualNumber} tabular-nums`}>
              {weekMinutes}
              <span className={styles.dualUnit}>min</span>
            </span>
            <span className={styles.trendChip}>Last 7 days</span>
          </div>
        </div>
      </div>

      {/* Bottom Matte Obsidian Drawer */}
      <div className={styles.darkDrawer}>
        <div className={styles.drawerHeader}>
          <span>My Body Journey</span>
          <Link
            href="/journey"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: '0.74rem',
              color: 'var(--volt)',
            }}
          >
            <GitBranch size={13} />
            <span>Open</span>
          </Link>
        </div>

        {/* Hatched Accent Progress Track */}
        <div className={styles.hatchedTrack} role="progressbar" aria-valuenow={journeyPct} aria-valuemin={0} aria-valuemax={100}>
          <div className={styles.hatchedFill} style={{ width: `${Math.max(12, journeyPct)}%` }}>
            <span className={styles.hatchedKnob} />
          </div>
        </div>

        <div className={styles.drawerBigRow}>
          <span className={`${styles.drawerBigVal} tabular-nums`}>
            {completedCount} / 7 Stages
          </span>
          <span className={`${styles.drawerBigMeta} tabular-nums`}>{journeyPct}% complete</span>
        </div>

        {/* 2 Bold Bento Action Tiles */}
        <div className={styles.bentoGrid}>
          <Link href="/nutrition" className={styles.bentoDark}>
            <div className={styles.bentoTop}>
              <span className={styles.bentoIcon}>
                <Utensils size={14} />
              </span>
              <ArrowUpRight size={15} />
            </div>
            <div>
              <span className={styles.bentoTitle}>Nutrition</span>
              <span className={`${styles.bentoVal} tabular-nums`}>{todayCalories} kcal</span>
            </div>
          </Link>

          <Link href="/activity" className={styles.bentoAccent}>
            <div className={styles.bentoTop}>
              <span className={styles.bentoIcon}>
                <Activity size={14} />
              </span>
              <ArrowUpRight size={15} />
            </div>
            <div>
              <span className={styles.bentoTitle}>Activity</span>
              <span className={`${styles.bentoVal} tabular-nums`}>{weekMinutes} min</span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
