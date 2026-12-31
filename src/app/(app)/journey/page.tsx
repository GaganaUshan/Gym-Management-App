'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Droplets,
  Moon,
  Sparkles,
  Target,
  Utensils,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getUserPreferences, updateUserPreferences } from '@/services/userService';
import {
  addWeeklyReview,
  getAssessment,
  getGoals,
  getMealLogs,
  getMeasurements,
  getWeeklyReviews,
  getWorkoutLogs,
} from '@/services/bodyflowService';
import {
  computeLiveJourneyStages,
  computeWeeklySummary,
  generateImprovementRecommendations,
  generatePersonalPlan,
} from '@/lib/calculations/journeyEngine';
import type {
  BodyAssessment,
  BodyJourneyStage,
  BodyMeasurement,
  FitnessGoal,
  MealLog,
  WeeklyReview,
  WorkoutLog,
} from '@/lib/types/database';
import { Button, Card, Input, ProgressBar, Select, Skeleton, StatusBadge } from '@/components/ui';
import { getLocalDateKey } from '@/lib/date';
import styles from '../appPages.module.css';

const STATUS_LABEL: Record<BodyJourneyStage['status'], string> = {
  completed: 'Completed',
  in_progress: 'In Progress',
  upcoming: 'Upcoming',
  needs_attention: 'Needs Attention',
};

export default function JourneyPage() {
  const { firebaseUser, profile } = useAuth();
  const [assessment, setAssessment] = useState<BodyAssessment | null>(null);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);
  const [planAcceptedAt, setPlanAcceptedAt] = useState<string | null>(null);
  const [acceptingPlan, setAcceptingPlan] = useState(false);
  const [selected, setSelected] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  // Weekly Review form state
  const [energyLevel, setEnergyLevel] = useState<WeeklyReview['energyLevel']>('steady');
  const [adherence, setAdherence] = useState<WeeklyReview['adherence']>('consistent');
  const [reviewNotes, setReviewNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    Promise.all([
      getAssessment(firebaseUser.uid),
      getGoals(firebaseUser.uid),
      getMealLogs(firebaseUser.uid),
      getWorkoutLogs(firebaseUser.uid),
      getMeasurements(firebaseUser.uid),
      getWeeklyReviews(firebaseUser.uid),
      getUserPreferences(firebaseUser.uid),
    ])
      .then(([a, g, m, w, meas, rev, prefs]) => {
        const accepted = prefs?.planAcceptedAt || null;
        setAssessment(a);
        setGoals(g);
        setMeals(m);
        setWorkouts(w);
        setMeasurements(meas);
        setReviews(rev);
        setPlanAcceptedAt(accepted);
        const live = computeLiveJourneyStages({
          profile,
          assessment: a,
          goals: g,
          meals: m,
          workouts: w,
          reviews: rev,
          planAcceptedAt: accepted,
        });
        const firstActive = live.find((s) => s.status === 'in_progress') || live[0];
        if (firstActive) setSelected(firstActive.stageNumber);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser, profile]);

  const stages = useMemo(
    () =>
      computeLiveJourneyStages({
        profile,
        assessment,
        goals,
        meals,
        workouts,
        reviews,
        planAcceptedAt,
      }),
    [profile, assessment, goals, meals, workouts, reviews, planAcceptedAt]
  );

  const handleAcceptPlan = async () => {
    if (!firebaseUser) return;
    setAcceptingPlan(true);
    try {
      const ts = new Date().toISOString();
      await updateUserPreferences(firebaseUser.uid, { planAcceptedAt: ts });
      setPlanAcceptedAt(ts);
    } finally {
      setAcceptingPlan(false);
    }
  };

  const activeGoal = useMemo(
    () => goals.find((g) => g.status === 'active') || goals[0] || null,
    [goals]
  );

  const plan = useMemo(
    () => generatePersonalPlan(profile, assessment, activeGoal),
    [profile, assessment, activeGoal]
  );

  const weekly = useMemo(
    () => computeWeeklySummary(workouts, meals, measurements, plan.weeklyActivityTargetMin),
    [workouts, meals, measurements, plan.weeklyActivityTargetMin]
  );

  const recommendations = useMemo(
    () => generateImprovementRecommendations(plan, weekly, reviews),
    [plan, weekly, reviews]
  );

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingReview(true);
    try {
      const created = await addWeeklyReview(firebaseUser.uid, {
        weekOf: getLocalDateKey(),
        energyLevel,
        adherence,
        notes: reviewNotes.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setReviewNotes('');
    } finally {
      setSavingReview(false);
    }
  };

  const completed = stages.filter((s) => s.status === 'completed').length;
  const pct = Math.round((completed / stages.length) * 100);
  const activeStage = stages.find((s) => s.stageNumber === selected) || stages[0];

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      {/* Telemetry Header */}
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Interactive 7-Stage Workflow</span>
          <h1 className={styles.pageTitle}>My Body Journey</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Completed</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {completed}
              <span className={styles.metricUnit}>/ 7</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Progress</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {pct}
              <span className={styles.metricUnit}>%</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Active Node</span>
            <span className={`${styles.metricValue} tabular-nums`}>0{selected}</span>
          </div>
        </div>
      </section>

      {loading ? (
        <Skeleton height={240} />
      ) : (
        <>
          {/* Interactive Horizontal 7-Node Rail */}
          <div className={styles.railNodes} role="tablist" aria-label="Body Journey Milestones">
            {stages.map((s) => {
              const isSelected = s.stageNumber === selected;
              const isDone = s.status === 'completed';
              return (
                <button
                  key={s.stageKey}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelected(s.stageNumber)}
                  className={[
                    styles.railNodeBtn,
                    isDone ? styles.railNodeDone : '',
                    isSelected ? styles.railNodeActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  title={`Stage 0${s.stageNumber}: ${s.title}`}
                >
                  0{s.stageNumber}
                </button>
              );
            })}
          </div>

          {/* Focused Stage Interactive Panel */}
          {activeStage && (
            <Card padding="lg" className="anim-scale-in">
              <div className={styles.rowBetween} style={{ marginBottom: '0.65rem', flexWrap: 'wrap' }}>
                <div>
                  <span className={styles.dateLabel}>Stage 0{activeStage.stageNumber}</span>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{activeStage.title}</h2>
                </div>
                <StatusBadge tone={activeStage.status}>
                  {STATUS_LABEL[activeStage.status]}
                </StatusBadge>
              </div>

              <p className={styles.muted} style={{ maxWidth: 680, marginBottom: '1rem' }}>
                {activeStage.description}
              </p>

              {/* STAGE 01: INITIAL ASSESSMENT */}
              {activeStage.stageNumber === 1 && (
                <div className={styles.actionsRow}>
                  <Link href="/onboarding">
                    <Button variant="primary" size="sm">
                      <ClipboardList size={14} />
                      <span>
                        {activeStage.status === 'completed'
                          ? 'Review / Update Assessment'
                          : 'Complete Initial Assessment'}
                      </span>
                      <ArrowRight size={14} />
                    </Button>
                  </Link>
                </div>
              )}

              {/* STAGE 02: GOAL CONFIGURATION */}
              {activeStage.stageNumber === 2 && (
                <div className={styles.stack} style={{ gap: '0.75rem' }}>
                  <p className={styles.smallMuted}>
                    {goals.length > 0
                      ? `You have ${goals.length} goal${goals.length > 1 ? 's' : ''} configured (${goals.filter((g) => g.status === 'active').length} active, ${goals.filter((g) => g.status === 'completed').length} completed). Stage 02 is complete!`
                      : 'Add at least one wellness goal in Goal Configuration to complete Stage 02.'}
                  </p>
                  <div className={styles.actionsRow} style={{ marginTop: 0 }}>
                    <Link href="/goals">
                      <Button variant="primary" size="sm">
                        <Target size={14} />
                        <span>Open Goal Configuration</span>
                        <ArrowRight size={14} />
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              {/* STAGE 03: NUTRITION ANALYSIS */}
              {activeStage.stageNumber === 3 && (
                <div className={styles.stack} style={{ gap: '0.9rem' }}>
                  <div className={styles.metricsStrip}>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Daily Target</span>
                      <span className={`${styles.metricValue} tabular-nums`}>
                        {plan.nutrition.dailyCalories}
                        <span className={styles.metricUnit}>kcal</span>
                      </span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Protein</span>
                      <span className={`${styles.metricValue} tabular-nums`}>
                        {plan.nutrition.proteinTargetG}
                        <span className={styles.metricUnit}>g</span>
                      </span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Carbs</span>
                      <span className={`${styles.metricValue} tabular-nums`}>
                        {plan.nutrition.carbsTargetG}
                        <span className={styles.metricUnit}>g</span>
                      </span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Eating Window</span>
                      <span className={styles.metricValue} style={{ fontSize: '0.95rem' }}>
                        {plan.nutrition.eatingWindow}
                      </span>
                    </div>
                  </div>
                  <div className={styles.actionsRow} style={{ marginTop: 0 }}>
                    <Link href="/nutrition">
                      <Button variant="primary" size="sm">
                        <Utensils size={14} />
                        <span>Open Suggested Meals &amp; Fasting</span>
                        <ArrowRight size={14} />
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              {/* STAGE 04: AUTOMATIC PERSONAL PLAN GENERATION */}
              {activeStage.stageNumber === 4 && (
                <div className={styles.stack} style={{ gap: '0.95rem' }}>
                  <div className={styles.metricsStrip}>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Plan Focus</span>
                      <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
                        {plan.nutrition.goalLabel}
                      </span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Calories</span>
                      <span className={`${styles.metricValue} tabular-nums`}>
                        {plan.nutrition.dailyCalories}
                        <span className={styles.metricUnit}>kcal</span>
                      </span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Hydration</span>
                      <span className={`${styles.metricValue} tabular-nums`}>
                        <Droplets size={13} style={{ display: 'inline', marginRight: 3 }} />
                        {plan.hydrationLiters}
                        <span className={styles.metricUnit}>L/day</span>
                      </span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Sleep Rhythm</span>
                      <span className={styles.metricValue} style={{ fontSize: '0.95rem' }}>
                        <Moon size={13} style={{ display: 'inline', marginRight: 4 }} />
                        {plan.sleepWindow}
                      </span>
                    </div>
                  </div>

                  <div className={styles.grid3}>
                    {plan.trainingSplit.map((item) => (
                      <div
                        key={item.day}
                        style={{
                          padding: '0.7rem 0.85rem',
                          borderRadius: 14,
                          background: 'var(--bg-card-pure)',
                          border: '1px solid var(--line-subtle)',
                        }}
                      >
                        <div className={styles.rowBetween}>
                          <strong style={{ fontSize: '0.82rem' }}>{item.day}</strong>
                          <span className={styles.smallMuted}>{item.duration}</span>
                        </div>
                        <p className={styles.smallMuted} style={{ marginTop: 3 }}>
                          {item.focus}
                        </p>
                      </div>
                    ))}
                  </div>

                  {plan.safetyNote && (
                    <p className={styles.smallMuted} style={{ color: 'var(--state-warning)' }}>
                      {plan.safetyNote}
                    </p>
                  )}

                  <div className={styles.actionsRow} style={{ marginTop: 0 }}>
                    {planAcceptedAt ? (
                      <StatusBadge tone="completed">
                        Plan Activated ({planAcceptedAt.slice(0, 10)})
                      </StatusBadge>
                    ) : (
                      <Button
                        variant="sage"
                        size="sm"
                        loading={acceptingPlan}
                        disabled={stages[2]?.status !== 'completed'}
                        onClick={handleAcceptPlan}
                      >
                        <CheckCircle2 size={14} />
                        <span>
                          {stages[2]?.status === 'completed'
                            ? 'Activate My Personal Plan'
                            : 'Complete Stage 03 First'}
                        </span>
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* STAGE 05: DAILY EXECUTION */}
              {activeStage.stageNumber === 5 && (
                <div className={styles.stack} style={{ gap: '0.85rem' }}>
                  <div className={styles.metricsStrip}>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Meals Logged (7d)</span>
                      <span className={`${styles.metricValue} tabular-nums`}>{weekly.mealsLoggedLast7}</span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Workouts (7d)</span>
                      <span className={`${styles.metricValue} tabular-nums`}>{weekly.workoutsLast7}</span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Active Minutes</span>
                      <span className={`${styles.metricValue} tabular-nums`}>
                        {weekly.minutesLast7}
                        <span className={styles.metricUnit}>/ {weekly.targetMinutes} min</span>
                      </span>
                    </div>
                  </div>
                  <div className={styles.actionsRow} style={{ marginTop: 0 }}>
                    <Link href="/nutrition">
                      <Button variant="primary" size="sm">
                        <Utensils size={14} />
                        <span>Log Today&apos;s Meals</span>
                      </Button>
                    </Link>
                    <Link href="/activity">
                      <Button variant="secondary" size="sm">
                        <Activity size={14} />
                        <span>Log Activity</span>
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              {/* STAGE 06: LIVE WEEKLY REVIEW */}
              {activeStage.stageNumber === 6 && (
                <div className={styles.grid2}>
                  <div className={styles.stack} style={{ gap: '0.75rem' }}>
                    <div className={styles.metricsStrip}>
                      <div className={styles.metricItem}>
                        <span className={styles.metricLabel}>7-Day Movement</span>
                        <span className={`${styles.metricValue} tabular-nums`}>
                          {weekly.minutesLast7}
                          <span className={styles.metricUnit}>/ {weekly.targetMinutes}m</span>
                        </span>
                      </div>
                      <div className={styles.metricItem}>
                        <span className={styles.metricLabel}>Avg Intake</span>
                        <span className={`${styles.metricValue} tabular-nums`}>
                          {weekly.avgDailyCalories || '—'}
                          {weekly.avgDailyCalories > 0 && <span className={styles.metricUnit}>kcal</span>}
                        </span>
                      </div>
                      <div className={styles.metricItem}>
                        <span className={styles.metricLabel}>Weight Trend</span>
                        <span className={`${styles.metricValue} tabular-nums`}>
                          {weekly.weightDeltaKg != null
                            ? `${weekly.weightDeltaKg > 0 ? '+' : ''}${weekly.weightDeltaKg} kg`
                            : weekly.latestWeightKg
                              ? `${weekly.latestWeightKg} kg`
                              : '—'}
                        </span>
                      </div>
                    </div>

                    {reviews.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        <span className={styles.dateLabel}>Recent Reflections</span>
                        {reviews.slice(0, 2).map((r) => (
                          <div
                            key={r.id}
                            style={{
                              padding: '0.6rem 0.8rem',
                              borderRadius: 12,
                              background: 'var(--bg-card-pure)',
                              border: '1px solid var(--line-subtle)',
                              fontSize: '0.8rem',
                            }}
                          >
                            <strong>{r.weekOf}</strong> · Energy: {r.energyLevel} · Rhythm:{' '}
                            {r.adherence.replace('_', ' ')}
                            {r.notes ? ` — "${r.notes}"` : ''}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSaveReview} className={styles.formGrid}>
                    <div className={styles.grid2}>
                      <Select
                        label="Energy this week"
                        value={energyLevel}
                        onChange={(e) => setEnergyLevel(e.target.value as WeeklyReview['energyLevel'])}
                        options={[
                          { value: 'low', label: 'Low / tired' },
                          { value: 'steady', label: 'Steady' },
                          { value: 'high', label: 'High & strong' },
                        ]}
                      />
                      <Select
                        label="Consistency"
                        value={adherence}
                        onChange={(e) => setAdherence(e.target.value as WeeklyReview['adherence'])}
                        options={[
                          { value: 'needs_reset', label: 'Needs gentle reset' },
                          { value: 'consistent', label: 'Consistent' },
                          { value: 'strong', label: 'Strong week' },
                        ]}
                      />
                    </div>
                    <Input
                      label="Weekly reflection note (optional)"
                      placeholder="What worked well? What felt busy?"
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                    />
                    <Button type="submit" variant="sage" size="sm" loading={savingReview}>
                      <CheckCircle2 size={14} />
                      <span>Save Weekly Review</span>
                    </Button>
                  </form>
                </div>
              )}

              {/* STAGE 07: LIVE CONTINUOUS IMPROVEMENT */}
              {activeStage.stageNumber === 7 && (
                <div className={styles.stack} style={{ gap: '0.85rem' }}>
                  <div className={styles.grid3}>
                    {recommendations.map((rec) => (
                      <div
                        key={rec.title}
                        style={{
                          padding: '0.85rem 0.95rem',
                          borderRadius: 16,
                          background: 'var(--bg-card-pure)',
                          border: '1px solid var(--line-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.35rem',
                        }}
                      >
                        <div className={styles.rowBetween}>
                          <Sparkles size={14} />
                          <StatusBadge
                            tone={
                              rec.priority === 'keep'
                                ? 'completed'
                                : rec.priority === 'adjust'
                                  ? 'needs_attention'
                                  : 'in_progress'
                            }
                          >
                            {rec.priority === 'keep'
                              ? 'On Track'
                              : rec.priority === 'adjust'
                                ? 'Calibrate'
                                : 'Next Step'}
                          </StatusBadge>
                        </div>
                        <strong style={{ fontSize: '0.88rem' }}>{rec.title}</strong>
                        <p className={styles.smallMuted}>{rec.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div className={styles.actionsRow} style={{ marginTop: 0 }}>
                    <Link href="/onboarding">
                      <Button variant="primary" size="sm">
                        Recalibrate Assessment
                      </Button>
                    </Link>
                    <Link href="/goals">
                      <Button variant="secondary" size="sm">
                        Adjust Goals
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              <div style={{ marginTop: '1.15rem' }}>
                <ProgressBar
                  value={pct}
                  label={`Journey Progress · ${completed} of 7 stages completed`}
                />
              </div>
            </Card>
          )}

          {/* Compact Stage Pill Strip */}
          <div className={styles.pillRow}>
            {stages.map((s) => (
              <button
                key={s.stageKey}
                type="button"
                onClick={() => setSelected(s.stageNumber)}
                className={styles.modulePill}
                style={{
                  cursor: 'pointer',
                  background: s.stageNumber === selected ? 'var(--text-primary)' : undefined,
                  color: s.stageNumber === selected ? 'var(--text-inverse)' : undefined,
                  borderColor: s.stageNumber === selected ? 'var(--text-primary)' : undefined,
                }}
              >
                <span style={{ opacity: 0.7 }}>0{s.stageNumber}</span>
                <span>{s.title}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
