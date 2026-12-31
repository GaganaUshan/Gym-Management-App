'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  ChevronRight,
  ClipboardList,
  Flame,
  Scale,
  Sparkles,
  Target,
  Utensils,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { resolveActiveAvatar } from '@/lib/avatars';
import { getUserPreferences } from '@/services/userService';
import {
  addWaterIntake,
  getAssessment,
  getGoals,
  getHydrationLogs,
  getMealLogs,
  getMeasurements,
  getWeeklyReviews,
  getWorkoutLogs,
} from '@/services/bodyflowService';
import { computeLiveJourneyStages } from '@/lib/calculations/journeyEngine';
import { buildNutritionPlan } from '@/lib/calculations/nutritionEngine';
import { getLocalDateKey } from '@/lib/date';
import type {
  BodyAssessment,
  BodyJourneyStage,
  BodyMeasurement,
  FitnessGoal,
  HydrationLog,
  MealLog,
  NutrientKey,
  WorkoutLog,
} from '@/lib/types/database';
import { Button, Card, ProgressBar, Skeleton, StatusBadge } from '@/components/ui';
import { MobileHomeView } from '@/components/mobile/MobileHomeView';
import { DailyInsightsStrip } from '@/components/dashboard/DailyInsightsStrip';
import mobileStyles from '@/components/mobile/MobileViews.module.css';
import dashStyles from '@/components/dashboard/DashboardHero.module.css';
import styles from '../appPages.module.css';

export default function HomeDashboardPage() {
  const { firebaseUser, profile } = useAuth();
  const { avatarId, customAvatar, setAvatarId, setCustomAvatar } = useTheme();
  const selectedAvatar = resolveActiveAvatar(avatarId, customAvatar);

  const [assessment, setAssessment] = useState<BodyAssessment | null>(null);
  const [stages, setStages] = useState<BodyJourneyStage[]>([]);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [hydrationLogs, setHydrationLogs] = useState<HydrationLog[]>([]);
  const [hydrationTargetMl, setHydrationTargetMl] = useState(2500);
  const [calorieOverride, setCalorieOverride] = useState<number | null>(null);
  const [selectedNutrients, setSelectedNutrients] = useState<NutrientKey[]>([
    'protein',
    'carbs',
    'fat',
    'hydration',
  ]);
  const [addingWater, setAddingWater] = useState(false);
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
      getHydrationLogs(firebaseUser.uid),
    ])
      .then(([loadedAssessment, loadedGoals, loadedMeas, loadedMeals, loadedWorkouts, loadedReviews, prefs, loadedHyd]) => {
        if (prefs?.motivationAvatarId !== undefined) {
          setAvatarId(prefs.motivationAvatarId || null);
        }
        if (prefs?.customAvatar !== undefined) {
          setCustomAvatar(prefs.customAvatar || null);
        }
        if (prefs?.hydration?.dailyTargetMl) setHydrationTargetMl(prefs.hydration.dailyTargetMl);
        if (prefs?.dailyCalorieTarget) setCalorieOverride(prefs.dailyCalorieTarget);
        if (prefs?.selectedNutrients && prefs.selectedNutrients.length > 0) {
          setSelectedNutrients(prefs.selectedNutrients);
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
        setAssessment(loadedAssessment);
        setStages(liveStages);
        setGoals(loadedGoals);
        setMeasurements(loadedMeas);
        setMeals(loadedMeals);
        setWorkouts(loadedWorkouts);
        setHydrationLogs(loadedHyd);
        const current = liveStages.find((s) => s.status === 'in_progress') || liveStages[0];
        if (current) setSelectedStage(current.stageNumber);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser, profile, setAvatarId, setCustomAvatar]);

  const now = new Date();
  const today = getLocalDateKey(now);
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const fullName = profile?.fullName || 'BODYFLOW Member';
  const firstName = fullName.split(' ')[0];

  const completedCount = stages.filter((s) => s.status === 'completed').length;
  const journeyPct = stages.length > 0 ? Math.round((completedCount / stages.length) * 100) : 0;
  const focusedStage = stages.find((s) => s.stageNumber === selectedStage) || stages[0];

  const todayMeals = meals.filter((m) => m.date === today);
  const todayTotals = todayMeals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      proteinG: Math.round((acc.proteinG + m.proteinG) * 10) / 10,
      carbsG: Math.round((acc.carbsG + m.carbsG) * 10) / 10,
      fatG: Math.round((acc.fatG + m.fatG) * 10) / 10,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
  const todayCalories = todayTotals.calories;
  const todayWaterMl = hydrationLogs.find((h) => h.date === today)?.totalMl || 0;
  const todayWorkoutMins = workouts
    .filter((w) => w.date === today)
    .reduce((sum, w) => sum + w.durationMinutes, 0);
  const checkedMealSlots = (['Breakfast', 'Lunch', 'Dinner'] as const).filter((slot) =>
    todayMeals.some((m) => m.mealLabel.toLowerCase() === slot.toLowerCase())
  );
  const setupComplete = Boolean(profile?.onboardingCompleted && goals.length > 0);
  const todayDailyPct = Math.min(
    100,
    Math.round((checkedMealSlots.length / 3) * 40) +
      Math.min(35, Math.round((todayWaterMl / Math.max(500, hydrationTargetMl)) * 35)) +
      Math.min(25, Math.round((todayWorkoutMins / 30) * 25))
  );
  const todayPillarsDone =
    (todayWaterMl >= 500 ? 1 : 0) + (todayMeals.length > 0 ? 1 : 0) + (todayWorkoutMins > 0 ? 1 : 0);

  const weekMinutes = workouts
    .filter((w) => Date.now() - new Date(w.date).getTime() <= 7 * 86400000)
    .reduce((sum, w) => sum + w.durationMinutes, 0);
  const activeGoalsCount = goals.filter((g) => g.status === 'active').length;
  const primaryActiveGoal = goals.find((g) => g.status === 'active') || goals[0] || null;
  const nutritionPlan = buildNutritionPlan(profile, assessment, primaryActiveGoal, calorieOverride);

  const handleAddWater = async () => {
    if (!firebaseUser) return;
    setAddingWater(true);
    try {
      const updated = await addWaterIntake(firebaseUser.uid, today, 250);
      setHydrationLogs((prev) => [updated, ...prev.filter((h) => h.date !== today)]);
    } finally {
      setAddingWater(false);
    }
  };
  const latestMeasurement = measurements[0];
  const displayWeight = latestMeasurement?.weightKg ?? profile?.currentWeightKg ?? null;
  const latestWorkout = workouts[0];

  // SVG Ring math (radius 52 -> circumference ~326.7)
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringPct = setupComplete ? todayDailyPct : journeyPct;
  const ringOffset = ringCircumference * (1 - ringPct / 100);

  return (
    <>
      {/* Mobile Sculpted Split-Tone + Pop-Out Character View (< 900px) */}
      <div className={mobileStyles.mobileOnly}>
        <MobileHomeView
          firstName={firstName}
          selectedAvatar={selectedAvatar}
          todayCalories={todayCalories}
          weekMinutes={weekMinutes}
          completedCount={completedCount}
          journeyPct={journeyPct}
          setupComplete={setupComplete}
          todayDailyPct={todayDailyPct}
          todayPillarsDone={todayPillarsDone}
          focusedStage={focusedStage}
          meals={meals}
          workouts={workouts}
          hydrationLogs={hydrationLogs}
          hydrationTargetMl={hydrationTargetMl}
        />
        <DailyInsightsStrip
          schedule={nutritionPlan.schedule}
          eatingWindow={nutritionPlan.eatingWindow}
          selectedNutrients={selectedNutrients}
          todayTotals={todayTotals}
          targets={{
            calories: nutritionPlan.dailyCalories,
            proteinG: nutritionPlan.proteinTargetG,
            carbsG: nutritionPlan.carbsTargetG,
            fatG: nutritionPlan.fatTargetG,
            hydrationMl: hydrationTargetMl,
          }}
          hydrationLogs={hydrationLogs}
          meals={meals}
          workouts={workouts}
          addingWater={addingWater}
          onAddWater={handleAddWater}
        />
      </div>

      {/* Desktop Character Pop-Out Bento HUD (>= 900px) */}
      <div className={`${mobileStyles.desktopOnly} anim-fade-up`}>
        <div className={dashStyles.desktopGrid}>
          {/* LEFT COLUMN: Character Pop-Out Hero + Journey Rail + Bottom Activity Strip */}
          <div className={dashStyles.leftCol}>
            {/* Featured Character Pop-Out Banner */}
            <section className={dashStyles.heroBanner}>
              <div className={dashStyles.heroContent}>
                <div className={dashStyles.heroBadges}>
                  <span className={dashStyles.heroPillAccent}>
                    <Sparkles size={11} />
                    <span>
                      {setupComplete
                        ? `Today · ${todayDailyPct}%`
                        : `Setup · Stage 0${focusedStage?.stageNumber ?? 1}`}
                    </span>
                  </span>
                  <span className={dashStyles.heroPillGhost}>
                    {selectedAvatar ? selectedAvatar.name : `${greeting}, ${firstName}`}
                  </span>
                </div>

                <h1 className={dashStyles.heroTitle}>
                  {greeting}, {firstName}
                </h1>

                <p className={dashStyles.heroMotto}>
                  {selectedAvatar
                    ? `"${selectedAvatar.motto}" — ${selectedAvatar.series}`
                    : 'Choose your Motivation Character in Profile & Settings to personalize your dashboard.'}
                </p>

                <div className={dashStyles.heroActions}>
                  <Link href="/journey" className={dashStyles.heroBtnAccent}>
                    <span>Open Journey</span>
                    <ArrowRight size={13} />
                  </Link>
                  <Link href="/profile" className={dashStyles.heroBtnGlass}>
                    <span>{selectedAvatar ? 'Switch Character' : 'Choose Character'}</span>
                  </Link>
                </div>
              </div>

              {selectedAvatar ? (
                <div className={dashStyles.characterPopout} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedAvatar.image}
                    alt={selectedAvatar.name}
                    className={dashStyles.characterImg}
                  />
                </div>
              ) : (
                <Link href="/profile" className={dashStyles.characterFallback}>
                  <Sparkles size={22} />
                  <span>Pick Icon</span>
                </Link>
              )}
            </section>

            {/* Daily Rhythm Card (for registered users) OR Initial Setup Card (for new users) */}
            {setupComplete ? (
              <Card padding="md">
                <div className={styles.rowBetween} style={{ marginBottom: '0.55rem' }}>
                  <div>
                    <span className={styles.dateLabel}>Daily Rhythm · {today}</span>
                    <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                      Today&apos;s Balance
                    </h2>
                  </div>
                  <StatusBadge tone={todayDailyPct >= 75 ? 'completed' : 'in_progress'}>
                    {todayPillarsDone} / 3 Pillars
                  </StatusBadge>
                </div>

                {loading ? (
                  <Skeleton height={86} />
                ) : (
                  <>
                    <div className={styles.pillRow} style={{ marginBottom: '0.6rem' }}>
                      {(['Breakfast', 'Lunch', 'Dinner'] as const).map((slot) => {
                        const done = checkedMealSlots.includes(slot);
                        return (
                          <Link
                            key={slot}
                            href="/nutrition"
                            className={styles.modulePill}
                            style={{
                              background: done ? 'var(--volt)' : 'var(--bg-surface)',
                              color: done ? 'var(--volt-ink)' : 'var(--text-secondary)',
                              borderColor: done ? 'var(--volt)' : 'var(--line-subtle)',
                              fontWeight: done ? 700 : 500,
                            }}
                          >
                            <span>{done ? `✓ ${slot}` : slot}</span>
                          </Link>
                        );
                      })}
                      <span className={styles.modulePill}>
                        Water {(todayWaterMl / 1000).toFixed(2)}L / {(hydrationTargetMl / 1000).toFixed(1)}L
                      </span>
                      <span className={styles.modulePill}>
                        Move {todayWorkoutMins} min
                      </span>
                    </div>

                    <ProgressBar
                      value={todayDailyPct}
                      label={`Today's Balance · ${todayDailyPct}%`}
                    />

                    <div className={styles.actionsRow} style={{ marginTop: '0.75rem' }}>
                      <Link href="/nutrition">
                        <Button variant="primary" size="sm">
                          <Utensils size={14} />
                          <span>1-Tap Meal Check-In</span>
                        </Button>
                      </Link>
                      <Link href="/activity">
                        <Button variant="secondary" size="sm">
                          <Activity size={14} />
                          <span>Log Activity</span>
                        </Button>
                      </Link>
                      <Link href="/journey">
                        <Button variant="ghost" size="sm">
                          <ArrowRight size={14} />
                          <span>Weekly Review</span>
                        </Button>
                      </Link>
                    </div>
                  </>
                )}
              </Card>
            ) : (
              <Card padding="md">
                <div className={styles.rowBetween} style={{ marginBottom: '0.55rem' }}>
                  <div>
                    <span className={styles.dateLabel}>Initial Setup</span>
                    <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                      Stage 0{focusedStage?.stageNumber ?? 1} · {focusedStage?.title || 'Initial Assessment'}
                    </h2>
                  </div>
                  {focusedStage && (
                    <StatusBadge tone={focusedStage.status}>
                      {focusedStage.status.replace('_', ' ')}
                    </StatusBadge>
                  )}
                </div>

                {loading ? (
                  <Skeleton height={86} />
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

                    <div style={{ marginTop: '0.55rem' }}>
                      <ProgressBar
                        value={journeyPct}
                        label={`Setup Progress · ${completedCount} of 7 stages completed`}
                      />
                    </div>

                    <div className={styles.actionsRow} style={{ marginTop: '0.75rem' }}>
                      {focusedStage?.stageNumber === 1 && (
                        <Link href="/onboarding">
                          <Button variant="primary" size="sm">
                            <ClipboardList size={14} />
                            <span>{profile?.onboardingCompleted ? 'Update User Info' : 'Start Assessment'}</span>
                          </Button>
                        </Link>
                      )}
                      {focusedStage?.stageNumber === 2 && (
                        <Link href="/goals">
                          <Button variant="primary" size="sm">
                            <Target size={14} />
                            <span>Set Your First Goal</span>
                          </Button>
                        </Link>
                      )}
                      {focusedStage && focusedStage.stageNumber >= 3 && (
                        <Link href="/journey">
                          <Button variant="primary" size="sm">
                            <ArrowRight size={14} />
                            <span>Open {focusedStage.title}</span>
                          </Button>
                        </Link>
                      )}
                    </div>
                  </>
                )}
              </Card>
            )}

            {/* Bottom Sleek Status Strip */}
            <div className={dashStyles.bottomStrip}>
              <div className={dashStyles.quickLeft}>
                <span className={dashStyles.quickIconHex}>
                  <Activity size={16} />
                </span>
                <div>
                  <span className={dashStyles.quickTitle}>
                    {latestWorkout ? latestWorkout.title : 'Ready for today’s session'}
                  </span>
                  <span className={dashStyles.quickSub}>
                    {latestWorkout
                      ? `${latestWorkout.date} · ${latestWorkout.durationMinutes} min · ${latestWorkout.category}`
                      : 'Log a meal or movement session to keep your rhythm going.'}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <Link href="/nutrition">
                  <Button variant="secondary" size="sm">
                    Log Meal
                  </Button>
                </Link>
                <Link href="/activity">
                  <Button variant="sage" size="sm">
                    Log Activity
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Quick-Action Stack + Your Statistics Ring */}
          <div className={dashStyles.rightCol}>
            <div className={dashStyles.quickStack}>
              <Link href="/nutrition" className={dashStyles.quickRow}>
                <div className={dashStyles.quickLeft}>
                  <span className={dashStyles.quickIconHex}>
                    <Utensils size={16} />
                  </span>
                  <div>
                    <span className={dashStyles.quickTitle}>Nutrition &amp; Meals</span>
                    <span className={dashStyles.quickSub}>{todayCalories} kcal logged today</span>
                  </div>
                </div>
                <ChevronRight size={16} color="var(--text-muted)" />
              </Link>

              <Link href="/activity" className={dashStyles.quickRow}>
                <div className={dashStyles.quickLeft}>
                  <span className={dashStyles.quickIconHex}>
                    <Activity size={16} />
                  </span>
                  <div>
                    <span className={dashStyles.quickTitle}>Activity &amp; Movement</span>
                    <span className={dashStyles.quickSub}>{weekMinutes} min in last 7 days</span>
                  </div>
                </div>
                <ChevronRight size={16} color="var(--text-muted)" />
              </Link>

              <Link href="/goals" className={dashStyles.quickRow}>
                <div className={dashStyles.quickLeft}>
                  <span className={dashStyles.quickIconHex}>
                    <Target size={16} />
                  </span>
                  <div>
                    <span className={dashStyles.quickTitle}>Goal Architecture</span>
                    <span className={dashStyles.quickSub}>0{activeGoalsCount} active goals</span>
                  </div>
                </div>
                <ChevronRight size={16} color="var(--text-muted)" />
              </Link>
            </div>

            {/* Your Statistics Ring Card */}
            <section className={dashStyles.statsCard}>
              <div className={dashStyles.statsHeader}>
                <span>Your Statistics</span>
                <Link href="/progress" aria-label="View full progress" style={{ color: 'var(--volt)' }}>
                  <ArrowRight size={16} />
                </Link>
              </div>

              <div className={dashStyles.ringWrap}>
                <svg className={dashStyles.ringSvg} viewBox="0 0 128 128" fill="none">
                  <circle
                    cx="64"
                    cy="64"
                    r={ringRadius}
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={ringRadius}
                    stroke="var(--volt)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 500ms var(--ease-out-expo)' }}
                  />
                </svg>
                <div className={dashStyles.ringCenter}>
                  <span className={dashStyles.ringLabel}>
                    {setupComplete ? 'Today' : 'Setup'}
                  </span>
                  <span className={`${dashStyles.ringValue} tabular-nums`}>
                    {setupComplete ? `${todayDailyPct}%` : `${completedCount}/7`}
                  </span>
                </div>
              </div>

              <div className={dashStyles.statsFoot}>
                <div className={dashStyles.statBubble}>
                  <span className={dashStyles.statCircle}>
                    <Scale size={14} />
                  </span>
                  <span className={`${dashStyles.statBubbleVal} tabular-nums`}>
                    {displayWeight ? `${displayWeight}kg` : '—'}
                  </span>
                  <span className={dashStyles.statBubbleLbl}>Weight</span>
                </div>
                <div className={dashStyles.statBubble}>
                  <span className={`${dashStyles.statCircle} ${dashStyles.statCircleAccent}`}>
                    <Flame size={14} />
                  </span>
                  <span className={`${dashStyles.statBubbleVal} tabular-nums`}>
                    {todayCalories}
                  </span>
                  <span className={dashStyles.statBubbleLbl}>kcal</span>
                </div>
                <div className={dashStyles.statBubble}>
                  <span className={dashStyles.statCircle}>
                    <Activity size={14} />
                  </span>
                  <span className={`${dashStyles.statBubbleVal} tabular-nums`}>
                    {weekMinutes}m
                  </span>
                  <span className={dashStyles.statBubbleLbl}>Week</span>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Eating Times · Selected Key Nutrients (+250ml Water) · 3-Day Pillar Check */}
        <DailyInsightsStrip
          schedule={nutritionPlan.schedule}
          eatingWindow={nutritionPlan.eatingWindow}
          selectedNutrients={selectedNutrients}
          todayTotals={todayTotals}
          targets={{
            calories: nutritionPlan.dailyCalories,
            proteinG: nutritionPlan.proteinTargetG,
            carbsG: nutritionPlan.carbsTargetG,
            fatG: nutritionPlan.fatTargetG,
            hydrationMl: hydrationTargetMl,
          }}
          hydrationLogs={hydrationLogs}
          meals={meals}
          workouts={workouts}
          addingWater={addingWater}
          onAddWater={handleAddWater}
        />
      </div>
    </>
  );
}
