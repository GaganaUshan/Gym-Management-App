'use client';

import React from 'react';
import Link from 'next/link';
import { Check, Clock, Droplets, Plus, Sparkles } from 'lucide-react';
import type { EatingSlotPlan } from '@/lib/calculations/nutritionEngine';
import type { HydrationLog, MealLog, NutrientKey, WorkoutLog } from '@/lib/types/database';
import { Button, Card } from '@/components/ui';
import { getLocalDateKey } from '@/lib/date';
import styles from './DashboardHero.module.css';

interface DailyInsightsStripProps {
  schedule: EatingSlotPlan[];
  eatingWindow: string;
  selectedNutrients: NutrientKey[];
  todayTotals: { calories: number; proteinG: number; carbsG: number; fatG: number };
  targets: { calories: number; proteinG: number; carbsG: number; fatG: number; hydrationMl: number };
  hydrationLogs: HydrationLog[];
  meals: MealLog[];
  workouts: WorkoutLog[];
  addingWater: boolean;
  onAddWater: () => void;
}

export function DailyInsightsStrip({
  schedule,
  eatingWindow,
  selectedNutrients,
  todayTotals,
  targets,
  hydrationLogs,
  meals,
  workouts,
  addingWater,
  onAddWater,
}: DailyInsightsStripProps) {
  const today = getLocalDateKey();
  const todayWaterMl = hydrationLogs.find((h) => h.date === today)?.totalMl || 0;

  // Determine which meal slot is roughly active/next based on current hour
  const curHour = new Date().getHours();
  const activeSlotName =
    curHour < 11 ? 'Breakfast' : curHour < 16 ? 'Lunch' : curHour < 18 ? 'Optional Snack' : 'Dinner';

  // Build selected nutrient rows
  const nutrientMeta: Record<
    NutrientKey,
    { label: string; current: string; target: string; pct: number }
  > = {
    protein: {
      label: 'Protein',
      current: `${todayTotals.proteinG}g`,
      target: `${targets.proteinG}g`,
      pct: Math.min(100, Math.round((todayTotals.proteinG / Math.max(1, targets.proteinG)) * 100)),
    },
    carbs: {
      label: 'Carbs',
      current: `${todayTotals.carbsG}g`,
      target: `${targets.carbsG}g`,
      pct: Math.min(100, Math.round((todayTotals.carbsG / Math.max(1, targets.carbsG)) * 100)),
    },
    fat: {
      label: 'Fat',
      current: `${todayTotals.fatG}g`,
      target: `${targets.fatG}g`,
      pct: Math.min(100, Math.round((todayTotals.fatG / Math.max(1, targets.fatG)) * 100)),
    },
    calories: {
      label: 'Calories',
      current: `${todayTotals.calories}`,
      target: `${targets.calories} kcal`,
      pct: Math.min(100, Math.round((todayTotals.calories / Math.max(1, targets.calories)) * 100)),
    },
    hydration: {
      label: 'Hydration',
      current: `${(todayWaterMl / 1000).toFixed(2)}L`,
      target: `${(targets.hydrationMl / 1000).toFixed(1)}L`,
      pct: Math.min(100, Math.round((todayWaterMl / Math.max(1, targets.hydrationMl)) * 100)),
    },
  };

  // Build real 3-Day Pillar Check (2 days ago, Yesterday, Today)
  const last3Days = Array.from({ length: 3 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (2 - idx));
    const iso = getLocalDateKey(d);
    const label =
      idx === 2 ? 'Today' : idx === 1 ? 'Yesterday' : d.toLocaleDateString('en-US', { weekday: 'short' });
    const hasWater = (hydrationLogs.find((h) => h.date === iso)?.totalMl || 0) >= 500;
    const hasMeal = meals.some((m) => m.date === iso);
    const hasMove = workouts.some((w) => w.date === iso);
    return { iso, label, hasWater, hasMeal, hasMove };
  });

  return (
    <div className={styles.insightsGrid}>
      {/* 1. Eating Times Schedule Card */}
      <Card padding="md">
        <div className={styles.insightHead}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={14} />
            <span className={styles.insightTitle}>Eating Times</span>
          </div>
          <Link href="/nutrition" className={styles.insightLink}>
            {eatingWindow}
          </Link>
        </div>

        <div className={styles.scheduleList}>
          {schedule.map((slot) => {
            const isNow = slot.slot === activeSlotName;
            return (
              <div
                key={slot.slot}
                className={`${styles.scheduleRow} ${isNow ? styles.scheduleRowActive : ''}`}
              >
                <span className={styles.scheduleSlot}>{slot.slot}</span>
                <span className={styles.scheduleTime}>{slot.timeRange}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 2. Selected Key Nutrients + 1-Tap Water Log */}
      <Card padding="md">
        <div className={styles.insightHead}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} />
            <span className={styles.insightTitle}>Key Nutrients</span>
          </div>
          <Button
            type="button"
            variant="sage"
            size="sm"
            loading={addingWater}
            onClick={onAddWater}
            style={{ height: 28, padding: '0 0.65rem', fontSize: '0.7rem' }}
          >
            <Droplets size={12} />
            <Plus size={11} />
            <span>250ml</span>
          </Button>
        </div>

        <div className={styles.nutrientList}>
          {selectedNutrients.map((key) => {
            const n = nutrientMeta[key];
            if (!n) return null;
            return (
              <div key={key} className={styles.nutrientRow}>
                <div className={styles.nutrientTop}>
                  <span className={styles.nutrientName}>{n.label}</span>
                  <span className={`${styles.nutrientVal} tabular-nums`}>
                    {n.current} / {n.target}
                  </span>
                </div>
                <div className={styles.nutrientTrack}>
                  <div className={styles.nutrientFill} style={{ width: `${n.pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 3. 3-Day Pillar Check (Hydration · Meals · Movement) */}
      <Card padding="md">
        <div className={styles.insightHead}>
          <span className={styles.insightTitle}>3-Day Pillar Check</span>
          <Link href="/profile" className={styles.insightLink}>
            Customize
          </Link>
        </div>

        <div className={styles.pillarTable}>
          <div className={styles.pillarHeaderRow}>
            <span />
            <span>Water</span>
            <span>Meals</span>
            <span>Move</span>
          </div>
          {last3Days.map((day) => (
            <div key={day.iso} className={styles.pillarRow}>
              <span className={styles.pillarDay}>{day.label}</span>
              {[day.hasWater, day.hasMeal, day.hasMove].map((ok, i) => (
                <span
                  key={i}
                  className={`${styles.pillarDot} ${ok ? styles.pillarDotDone : ''}`}
                  aria-label={ok ? 'Completed' : 'Not logged'}
                >
                  {ok && <Check size={10} strokeWidth={3} />}
                </span>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
