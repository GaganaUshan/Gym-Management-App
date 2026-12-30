'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  Target,
  Utensils,
  Activity,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { getAvatarById } from '@/lib/avatars';
import { getUserPreferences } from '@/services/userService';
import {
  getAssessment,
  getGoals,
  getMealLogs,
  getMeasurements,
  getWeeklyReviews,
  getWorkoutLogs,
} from '@/services/bodyflowService';
import { computeLiveJourneyStages } from '@/lib/calculations/journeyEngine';
import type {
  BodyJourneyStage,
  BodyMeasurement,
  FitnessGoal,
  MealLog,
  WorkoutLog,
} from '@/lib/types/database';
import { Button, Card, ProgressBar, Skeleton, StatusBadge } from '@/components/ui';
import { MobileHomeView } from '@/components/mobile/MobileHomeView';
import mobileStyles from '@/components/mobile/MobileViews.module.css';
import styles from '../appPages.module.css';

export default function HomeDashboardPage() {
  const { firebaseUser, profile } = useAuth();
  const { avatarId, setAvatarId } = useTheme();
  const selectedAvatar = getAvatarById(avatarId);
  const [stages, setStages] = useState<BodyJourneyStage[]>([]);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    Promise.all([
      getAssessment(firebaseUser.uid),
      getGoals(firebaseUser.uid),
      getMeasurements(firebaseUser.uid),
      getMealLogs(firebaseUser.uid),
      getWorkoutLogs(firebaseUser.uid),
      getWeeklyReviews(firebaseUser.uid),
      getUserPreferences(firebaseUser.uid),
    ])
      .then(([loadedAssessment, loadedGoals, loadedMeas, loadedMeals, loadedWorkouts, loadedReviews, prefs]) => {
        if (prefs?.motivationAvatarId !== undefined) {
          setAvatarId(prefs.motivationAvatarId || null);
        }
        const liveStages = computeLiveJourneyStages({
          profile,
          assessment: loadedAssessment,
          goals: loadedGoals,
          meals: loadedMeals,
          workouts: loadedWorkouts,
          reviews: loadedReviews,
          planAcceptedAt: prefs?.planAcceptedAt || null,
        });
        setStages(liveStages);
        setGoals(loadedGoals);
        setMeasurements(loadedMeas);
        setMeals(loadedMeals);
        setWorkouts(loadedWorkouts);
        const current = liveStages.find((s) => s.status === 'in_progress') || liveStages[0];
        if (current) setSelectedStage(current.stageNumber);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser, profile, setAvatarId]);

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const fullName = profile?.fullName || 'BODYFLOW Member';
  const completedCount = stages.filter((s) => s.status === 'completed').length;
  const journeyPct = stages.length > 0 ? Math.round((completedCount / stages.length) * 100) : 0;
  const focusedStage = stages.find((s) => s.stageNumber === selectedStage) || stages[0];

  const todayCalories = meals
    .filter((m) => m.date === today)
    .reduce((sum, m) => sum + m.calories, 0);
  const weekMinutes = workouts
    .filter((w) => Date.now() - new Date(w.date).getTime() <= 7 * 86400000)
    .reduce((sum, w) => sum + w.durationMinutes, 0);
  const activeGoalsCount = goals.filter((g) => g.status === 'active').length;
  const latestMeasurement = measurements[0];
  const displayWeight = latestMeasurement?.weightKg ?? profile?.currentWeightKg ?? null;

  const firstName = fullName.split(' ')[0];

  return (
    <>
      {/* Mobile Sculpted Split-Tone View (< 900px) */}
      <div className={mobileStyles.mobileOnly}>
        <MobileHomeView
          firstName={firstName}
          selectedAvatar={selectedAvatar}
          todayCalories={todayCalories}
          weekMinutes={weekMinutes}
          completedCount={completedCount}
          journeyPct={journeyPct}
          focusedStage={focusedStage}
          meals={meals}
          workouts={workouts}
        />
      </div>

      {/* Desktop 100dvh HUD View (>= 900px) */}
      <div className={`${styles.stack} ${mobileStyles.desktopOnly} anim-fade-up`}>
      {/* Minimalist Inline Telemetry Bar */}
      <section className={styles.telemetryBar}>
        <div className={styles.identityPill}>
          <span className={styles.identityHex}>
            {selectedAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={selectedAvatar.image}
                alt={selectedAvatar.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
              />
            ) : (
              fullName.charAt(0).toUpperCase()
            )}
          </span>
          <div>
            <span className={styles.dateLabel} style={{ marginBottom: 0 }}>
              {selectedAvatar ? `${selectedAvatar.name} · ${formattedDate}` : formattedDate}
            </span>
            <h1 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{fullName}</h1>
            {selectedAvatar && (
              <span className={styles.smallMuted} style={{ fontSize: '0.7rem' }}>
                {selectedAvatar.motto}
              </span>
            )}
          </div>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Weight</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {displayWeight ?? '—'}
              {displayWeight && <span className={styles.metricUnit}>kg</span>}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Today Intake</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {todayCalories}
              <span className={styles.metricUnit}>kcal</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Week Activity</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {weekMinutes}
              <span className={styles.metricUnit}>min</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Active Goals</span>
            <span className={`${styles.metricValue} tabular-nums`}>0{activeGoalsCount}</span>
          </div>
        </div>
      </section>

      {/* Interactive Connected Node-Flow Rail for My Body Journey */}
      <section className={styles.railWrap}>
        <div className={styles.rowBetween}>
          <div>
            <span className={styles.dateLabel}>My Body Journey</span>
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              Interactive Stage Flow
            </h2>
          </div>
          <Link href="/journey">
            <Button variant="secondary" size="sm">
              <span>Full Timeline</span>
              <ArrowRight size={14} />
            </Button>
          </Link>
        </div>

        {loading ? (
          <Skeleton height={140} />
        ) : (
          <>
            <div className={styles.railNodes} role="tablist" aria-label="Journey stages">
              {stages.map((s) => {
                const isSelected = s.stageNumber === selectedStage;
                const isDone = s.status === 'completed';
                return (
                  <button
                    key={s.stageKey}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedStage(s.stageNumber)}
                    className={[
                      styles.railNodeBtn,
                      isDone ? styles.railNodeDone : '',
                      isSelected ? styles.railNodeActive : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    title={s.title}
                  >
                    0{s.stageNumber}
                  </button>
                );
              })}
            </div>

            {focusedStage && (
              <Card padding="lg" className="anim-scale-in">
                <div className={styles.rowBetween} style={{ marginBottom: '0.6rem' }}>
                  <div>
                    <span className={styles.dateLabel}>Stage 0{focusedStage.stageNumber}</span>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{focusedStage.title}</h3>
                  </div>
                  <StatusBadge tone={focusedStage.status}>
                    {focusedStage.status.replace('_', ' ')}
                  </StatusBadge>
                </div>

                <p className={styles.muted} style={{ marginBottom: '1rem', maxWidth: 620 }}>
                  {focusedStage.description}
                </p>

                <ProgressBar
                  value={journeyPct}
                  label={`Journey Progress · ${completedCount} of 7 stages completed`}
                />

                <div className={styles.actionsRow}>
                  {focusedStage.stageNumber === 1 && (
                    <Link href="/onboarding">
                      <Button variant="primary" size="sm">
                        <ClipboardList size={14} />
                        <span>
                          {profile?.onboardingCompleted ? 'Update Assessment' : 'Start Assessment'}
                        </span>
                      </Button>
                    </Link>
                  )}
                  {focusedStage.stageNumber === 2 && (
                    <Link href="/goals">
                      <Button variant="primary" size="sm">
                        <Target size={14} />
                        <span>Manage Goals</span>
                      </Button>
                    </Link>
                  )}
                  {focusedStage.stageNumber === 3 && (
                    <Link href="/nutrition">
                      <Button variant="primary" size="sm">
                        <Utensils size={14} />
                        <span>Open Nutrition &amp; Meals</span>
                      </Button>
                    </Link>
                  )}
                  {focusedStage.stageNumber >= 4 && (
                    <Link href="/journey">
                      <Button variant="primary" size="sm">
                        <ArrowRight size={14} />
                        <span>Open {focusedStage.title}</span>
                      </Button>
                    </Link>
                  )}
                  <Link href="/journey">
                    <Button variant="secondary" size="sm">
                      <span>View Full Journey</span>
                    </Button>
                  </Link>
                </div>
              </Card>
            )}
          </>
        )}
      </section>

      {/* Airy Lower Row: Live Progress Snapshot + Live Daily Ecosystem */}
      <section className={styles.grid2}>
        <Card padding="md">
          <div className={styles.rowBetween} style={{ marginBottom: '0.45rem' }}>
            <div>
              <span className={styles.dateLabel}>Progress Snapshot</span>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                Measurements &amp; Trends
              </h2>
            </div>
            <Link href="/progress">
              <Button variant="secondary" size="sm">
                Log Entry
              </Button>
            </Link>
          </div>
          <p className={styles.muted}>
            {latestMeasurement
              ? `Latest check-in (${latestMeasurement.recordedOn}): ${latestMeasurement.weightKg ? `${latestMeasurement.weightKg} kg` : ''}${latestMeasurement.waistCm ? ` · Waist ${latestMeasurement.waistCm} cm` : ''}. ${measurements.length} total entries recorded.`
              : 'No measurements logged yet. Record your first weight or waist check-in to start building your trend curve.'}
          </p>
        </Card>

        <Card padding="md">
          <span className={styles.dateLabel}>Daily Tracking</span>
          <h2 className={styles.sectionTitle}>Nutrition &amp; Activity</h2>
          <p className={styles.muted} style={{ marginBottom: '0.8rem' }}>
            Log Sri Lankan &amp; global meals or record your daily movement sessions.
          </p>
          <div className={styles.pillRow}>
            <Link href="/nutrition" className={styles.modulePill}>
              <Utensils size={14} />
              <span>Nutrition</span>
              <StatusBadge tone="in_progress">{todayCalories} kcal</StatusBadge>
            </Link>
            <Link href="/activity" className={styles.modulePill}>
              <Activity size={14} />
              <span>Activity</span>
              <StatusBadge tone="in_progress">{weekMinutes} min</StatusBadge>
            </Link>
          </div>
        </Card>
      </section>
      </div>
    </>
  );
}
