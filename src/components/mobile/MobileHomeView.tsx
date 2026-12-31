'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowUpRight, GitBranch, Sparkles, Utensils } from 'lucide-react';
import type { BodyJourneyStage, HydrationLog, MealLog, WorkoutLog } from '@/lib/types/database';
import type { MotivationAvatar } from '@/lib/avatars';
import { getLocalDateKey } from '@/lib/date';
import dashStyles from '@/components/dashboard/DashboardHero.module.css';
import styles from './MobileViews.module.css';

interface MobileHomeViewProps {
  firstName: string;
  selectedAvatar: MotivationAvatar | null;
  todayCalories: number;
  weekMinutes: number;
  completedCount: number;
  journeyPct: number;
  setupComplete: boolean;
  todayDailyPct: number;
  todayPillarsDone: number;
  focusedStage?: BodyJourneyStage;
  meals: MealLog[];
  workouts: WorkoutLog[];
  hydrationLogs: HydrationLog[];
  hydrationTargetMl: number;
}

export function MobileHomeView({
  firstName,
  selectedAvatar,
  todayCalories,
  weekMinutes,
  completedCount,
  journeyPct,
  setupComplete,
  todayDailyPct,
  todayPillarsDone,
  focusedStage,
  meals,
  workouts,
  hydrationLogs,
  hydrationTargetMl,
}: MobileHomeViewProps) {
  const [selectedIdx, setSelectedIdx] = useState<number>(4);

  const last5 = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (4 - idx));
    const iso = getLocalDateKey(d);
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
    const fullDate = d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const dayMeals = meals.filter((m) => m.date === iso);
    const dayWorkouts = workouts.filter((w) => w.date === iso);
    const calories = dayMeals.reduce((s, m) => s + m.calories, 0);
    const proteinG = Math.round(dayMeals.reduce((s, m) => s + m.proteinG, 0));
    const mealCount = dayMeals.length;
    const workoutMins = dayWorkouts.reduce((s, w) => s + w.durationMinutes, 0);
    const waterMl = hydrationLogs.find((h) => h.date === iso)?.totalMl || 0;
    const waterScore = Math.min(30, Math.round((waterMl / Math.max(500, hydrationTargetMl)) * 30));
    const score = Math.min(100, Math.round(mealCount * 20 + workoutMins * 1.1 + waterScore));
    const heightPct = Math.max(36, score);
    return {
      iso,
      dayLabel,
      fullDate,
      calories,
      proteinG,
      mealCount,
      workoutMins,
      workoutCount: dayWorkouts.length,
      waterMl,
      score,
      heightPct,
      isToday: idx === 4,
    };
  });

  const selected = last5[selectedIdx] || last5[4];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }} className="anim-fade-up">
      {/* Matching Mobile Character Pop-Out Hero Card */}
      <section className={dashStyles.mobileHeroBanner}>
        <div className={dashStyles.mobileHeroCopy}>
          <span className={dashStyles.heroPillAccent} style={{ width: 'fit-content' }}>
            <Sparkles size={10} />
            <span>
              {setupComplete
                ? `Today · ${todayDailyPct}%`
                : `Stage 0${focusedStage?.stageNumber ?? 1}`}
            </span>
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
          <div className={styles.barsGrid} role="tablist" aria-label="5-day consistency — tap any day to inspect">
            {last5.map((day, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <div key={day.iso} className={styles.barCol}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`${day.fullDate}: ${day.calories} kcal, ${day.workoutMins} min activity, score ${day.score}%`}
                    onClick={() => setSelectedIdx(idx)}
                    className={`${styles.barPill} ${isSelected ? styles.barPillActive : ''}`}
                    style={{ height: `${day.heightPct}%` }}
                  >
                    <div className={isSelected ? styles.barCapAccent : styles.barCapHatched} />
                    <span className={styles.barDay}>
                      {day.dayLabel}
                      {day.isToday && !isSelected && <span className={styles.barTodayDot} aria-hidden="true" />}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className={styles.dayContextRow}>
            <span className={styles.dayContextText}>
              <strong>{selected.isToday ? 'Today' : selected.fullDate}</strong> · Score {selected.score}%
              {selected.waterMl > 0 ? ` · ${(selected.waterMl / 1000).toFixed(1)}L water` : ''}
            </span>
            {!selected.isToday && (
              <button
                type="button"
                onClick={() => setSelectedIdx(4)}
                className={styles.dayResetBtn}
              >
                Today
              </button>
            )}
          </div>

          <div className={styles.dualStats}>
            <div className={styles.dualStatItem}>
              <span className={styles.dualLabel}>
                {selected.isToday ? 'Today Intake' : `${selected.dayLabel} Intake`}
              </span>
              <span className={`${styles.dualNumber} tabular-nums`}>
                {selected.calories}
                <span className={styles.dualUnit}>kcal</span>
              </span>
              <span className={styles.trendChip}>
                {selected.mealCount > 0
                  ? `${selected.mealCount} meal${selected.mealCount > 1 ? 's' : ''} · ${selected.proteinG}g P`
                  : 'No meals logged'}
              </span>
            </div>
            <div className={styles.dualStatItem}>
              <span className={styles.dualLabel}>
                {selected.isToday ? 'Week Activity' : `${selected.dayLabel} Activity`}
              </span>
              <span className={`${styles.dualNumber} tabular-nums`}>
                {selected.isToday ? weekMinutes : selected.workoutMins}
                <span className={styles.dualUnit}>min</span>
              </span>
              <span className={styles.trendChip}>
                {selected.isToday
                  ? `Today: ${selected.workoutMins} min`
                  : selected.workoutCount > 0
                    ? `${selected.workoutCount} session${selected.workoutCount > 1 ? 's' : ''}`
                    : 'Rest day'}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.darkDrawer}>
          <div className={styles.drawerHeader}>
            <span>{setupComplete ? "Today's Rhythm" : 'Initial Setup'}</span>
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
              <span>Journey</span>
            </Link>
          </div>

          <div
            className={styles.hatchedTrack}
            role="progressbar"
            aria-valuenow={setupComplete ? todayDailyPct : journeyPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={styles.hatchedFill}
              style={{ width: `${Math.max(12, setupComplete ? todayDailyPct : journeyPct)}%` }}
            >
              <span className={styles.hatchedKnob} />
            </div>
          </div>

          <div className={styles.drawerBigRow}>
            <span className={`${styles.drawerBigVal} tabular-nums`}>
              {setupComplete ? `${todayPillarsDone} / 3 Pillars` : `${completedCount} / 7 Setup`}
            </span>
            <span className={`${styles.drawerBigMeta} tabular-nums`}>
              {setupComplete ? `${todayDailyPct}% today` : `${journeyPct}% complete`}
            </span>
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
