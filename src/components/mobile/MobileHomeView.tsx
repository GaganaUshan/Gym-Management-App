'use client';

import React from 'react';
import Link from 'next/link';
import { Activity, ArrowUpRight, GitBranch, Sparkles, Utensils } from 'lucide-react';
import type { BodyJourneyStage, MealLog, WorkoutLog } from '@/lib/types/database';
import type { MotivationAvatar } from '@/lib/avatars';
import dashStyles from '@/components/dashboard/DashboardHero.module.css';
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }} className="anim-fade-up">
      {/* Matching Mobile Character Pop-Out Hero Card */}
      <section className={dashStyles.mobileHeroBanner}>
        <div className={dashStyles.mobileHeroCopy}>
          <span className={dashStyles.heroPillAccent} style={{ width: 'fit-content' }}>
            <Sparkles size={10} />
            <span>Stage 0{focusedStage?.stageNumber ?? 1}</span>
          </span>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff', margin: '0.15rem 0 0' }}>
            Hello, {firstName}
          </h1>
          <p style={{ fontSize: '0.74rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.4, margin: 0 }}>
            {selectedAvatar ? `"${selectedAvatar.motto}"` : 'Pick a character in Profile!'}
          </p>
          <Link
            href="/profile"
            style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              color: 'var(--volt)',
              marginTop: '0.2rem',
              width: 'fit-content',
            }}
          >
            {selectedAvatar ? `${selectedAvatar.name} · Switch →` : 'Choose Character →'}
          </Link>
        </div>

        {selectedAvatar && (
          <div className={dashStyles.mobileCharPop} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedAvatar.image}
              alt={selectedAvatar.name}
              className={dashStyles.characterImg}
            />
          </div>
        )}
      </section>

      {/* Split-Tone Sculpted Sheet */}
      <div className={styles.splitSheet}>
        <div className={styles.topLightCard}>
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

          <div
            className={styles.hatchedTrack}
            role="progressbar"
            aria-valuenow={journeyPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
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
    </div>
  );
}
