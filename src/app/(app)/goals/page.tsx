'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  createGoal,
  deleteGoal,
  getGoals,
  updateGoalStatus,
} from '@/services/bodyflowService';
import { validateWeightGoalSafety } from '@/lib/calculations/bodyMetrics';
import type { FitnessGoal, GoalStatus, GoalType } from '@/lib/types/database';
import { Button, Card, Input, Select, StatusBadge } from '@/components/ui';
import mobileStyles from '@/components/mobile/MobileViews.module.css';
import styles from '../appPages.module.css';

const GOAL_LABELS: Record<GoalType, string> = {
  weight_loss: 'Weight Loss',
  weight_gain: 'Weight Gain',
  muscle_development: 'Muscle Development',
  fat_reduction: 'Fat Reduction',
  body_recomposition: 'Body Recomposition',
  general_fitness: 'General Fitness',
  lifestyle_consistency: 'Lifestyle Consistency',
};

export default function GoalsPage() {
  const { firebaseUser, profile } = useAuth();
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [goalType, setGoalType] = useState<GoalType>('body_recomposition');
  const [targetWeightKg, setTargetWeightKg] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [weeklyMinutes, setWeeklyMinutes] = useState('150');
  const [commitment, setCommitment] = useState<'light' | 'moderate' | 'dedicated'>('moderate');
  const [motivation, setMotivation] = useState('');

  useEffect(() => {
    if (!firebaseUser) return;
    getGoals(firebaseUser.uid)
      .then(setGoals)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const weeksBetween = targetDate
    ? Math.max(1, Math.round((new Date(targetDate).getTime() - Date.now()) / (7 * 86400000)))
    : 12;

  const safetyCheck =
    profile?.currentWeightKg && targetWeightKg
      ? validateWeightGoalSafety(profile.currentWeightKg, Number(targetWeightKg), weeksBetween)
      : { safe: true };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setCreating(true);
    try {
      const created = await createGoal(firebaseUser.uid, {
        goalType,
        status: 'active',
        targetWeightKg: targetWeightKg ? Number(targetWeightKg) : null,
        targetDate: targetDate || null,
        weeklyExerciseMinutes: weeklyMinutes ? Number(weeklyMinutes) : null,
        commitmentLevel: commitment,
        motivation: motivation.trim() || null,
      });
      setGoals((prev) => [created, ...prev]);
      setTargetWeightKg('');
      setTargetDate('');
      setMotivation('');
    } finally {
      setCreating(false);
    }
  };

  const handleStatus = async (goalId: string, status: GoalStatus) => {
    if (!firebaseUser) return;
    await updateGoalStatus(firebaseUser.uid, goalId, status);
    setGoals((prev) => prev.map((g) => (g.id === goalId ? { ...g, status } : g)));
  };

  const handleDelete = async (goalId: string) => {
    if (!firebaseUser) return;
    await deleteGoal(firebaseUser.uid, goalId);
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
  };

  const activeCount = goals.filter((g) => g.status === 'active').length;
  const completedCount = goals.filter((g) => g.status === 'completed').length;
  const primaryActive = goals.find((g) => g.status === 'active') || goals[0] || null;

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      {/* Mobile Obsidian Paired-Card Hero (< 900px, Right Reference Inspiration) */}
      <div className={mobileStyles.mobileOnly}>
        <div className={mobileStyles.obsidianShell}>
          <div className={mobileStyles.miniTiles}>
            <div className={mobileStyles.miniTile}>
              <span className={mobileStyles.miniTileLabel}>Active Goals</span>
              <span className={`${mobileStyles.miniTileVal} tabular-nums`}>
                0{activeCount} active
              </span>
            </div>
            <div className={mobileStyles.miniTile}>
              <span className={mobileStyles.miniTileLabel}>Weekly Target</span>
              <span className={`${mobileStyles.miniTileVal} tabular-nums`}>
                {primaryActive?.weeklyExerciseMinutes ?? 150} min
              </span>
              <div className={mobileStyles.miniHatched}>
                <div
                  className={mobileStyles.miniHatchedFill}
                  style={{ width: activeCount > 0 ? '68%' : '18%' }}
                />
              </div>
            </div>
          </div>

          <div className={mobileStyles.pairedStack}>
            <div className={mobileStyles.pairTop}>
              <span className={mobileStyles.pairLabel}>Current Baseline</span>
              <div className={styles.rowBetween}>
                <span className={`${mobileStyles.pairBig} tabular-nums`}>
                  {profile?.currentWeightKg ? `${profile.currentWeightKg} kg` : 'Not set'}
                </span>
                <span style={{ fontSize: '0.74rem', opacity: 0.7 }}>
                  {profile?.heightCm ? `${profile.heightCm} cm` : 'Complete Assessment'}
                </span>
              </div>
            </div>

            <span className={mobileStyles.pairBridge} aria-hidden="true">
              <ArrowDownUp size={16} />
            </span>

            <div className={mobileStyles.pairBottom}>
              <span className={mobileStyles.pairLabel}>Active Target</span>
              <div className={styles.rowBetween}>
                <span className={`${mobileStyles.pairBig} tabular-nums`}>
                  {primaryActive?.targetWeightKg
                    ? `${primaryActive.targetWeightKg} kg`
                    : primaryActive
                      ? GOAL_LABELS[primaryActive.goalType]
                      : 'Set a Goal'}
                </span>
                {primaryActive?.targetDate && (
                  <span style={{ fontSize: '0.74rem', fontWeight: 600 }}>
                    By {primaryActive.targetDate}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className={mobileStyles.whitePillCta}
            onClick={() => {
              document
                .getElementById('goal-form-section')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            <Plus size={16} />
            <span>Configure Goal</span>
          </button>
        </div>
      </div>

      <section className={`${styles.telemetryBar} ${mobileStyles.desktopOnly}`}>
        <div>
          <span className={styles.dateLabel}>Stage 02 · Goal Architecture</span>
          <h1 className={styles.pageTitle}>Goals</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Active</span>
            <span className={`${styles.metricValue} tabular-nums`}>0{activeCount}</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Completed</span>
            <span className={`${styles.metricValue} tabular-nums`}>0{completedCount}</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Total</span>
            <span className={`${styles.metricValue} tabular-nums`}>0{goals.length}</span>
          </div>
        </div>
      </section>

      <div id="goal-form-section" className={styles.grid2}>
        {/* Create Goal Form */}
        <Card padding="lg">
          <h2 className={styles.sectionTitle} style={{ marginBottom: '0.85rem' }}>
            Configure New Goal
          </h2>
          <form onSubmit={handleCreate} className={styles.formGrid}>
            <Select
              label="Goal Focus"
              value={goalType}
              onChange={(e) => setGoalType(e.target.value as GoalType)}
              options={Object.entries(GOAL_LABELS).map(([value, label]) => ({ value, label }))}
            />

            <div className={styles.grid2}>
              <Input
                label="Target Weight (kg, optional)"
                type="number"
                step="0.1"
                placeholder="e.g. 65"
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
              />
              <Input
                label="Target Date (optional)"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>

            <div className={styles.grid2}>
              <Input
                label="Weekly Activity (min)"
                type="number"
                min="0"
                value={weeklyMinutes}
                onChange={(e) => setWeeklyMinutes(e.target.value)}
              />
              <Select
                label="Commitment"
                value={commitment}
                onChange={(e) => setCommitment(e.target.value as 'light' | 'moderate' | 'dedicated')}
                options={[
                  { value: 'light', label: 'Light & Flexible' },
                  { value: 'moderate', label: 'Moderate & Steady' },
                  { value: 'dedicated', label: 'Dedicated' },
                ]}
              />
            </div>

            <Input
              label="Personal Motivation"
              placeholder="e.g. Steady energy, stronger posture..."
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
            />

            {!safetyCheck.safe && (
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  padding: '0.7rem 0.9rem',
                  borderRadius: 12,
                  background: 'var(--state-warning-bg)',
                  color: 'var(--state-warning)',
                  fontSize: '0.78rem',
                }}
              >
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{safetyCheck.warning}</span>
              </div>
            )}

            <Button type="submit" variant="primary" size="sm" loading={creating}>
              <Plus size={14} />
              <span>Add Goal</span>
            </Button>
          </form>
        </Card>

        {/* Active Goals List */}
        <Card padding="lg">
          <h2 className={styles.sectionTitle} style={{ marginBottom: '0.85rem' }}>
            Your Goals
          </h2>

          {loading ? (
            <p className={styles.muted}>Loading goals...</p>
          ) : goals.length === 0 ? (
            <p className={styles.muted}>
              No goals yet. Add your first realistic wellness goal on the left to unlock Stage 02 of
              your Body Journey.
            </p>
          ) : (
            <div className={styles.stack} style={{ gap: '0.75rem' }}>
              {goals.map((g) => (
                <div
                  key={g.id}
                  style={{
                    padding: '0.9rem 1rem',
                    borderRadius: 16,
                    background: 'var(--bg-card-pure)',
                    border: '1px solid var(--line-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div className={styles.rowBetween}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Target size={15} />
                      <strong style={{ fontSize: '0.9rem' }}>{GOAL_LABELS[g.goalType]}</strong>
                    </div>
                    <StatusBadge
                      tone={
                        g.status === 'completed'
                          ? 'completed'
                          : g.status === 'active'
                            ? 'in_progress'
                            : 'upcoming'
                      }
                    >
                      {g.status}
                    </StatusBadge>
                  </div>

                  <p className={styles.smallMuted}>
                    {g.targetWeightKg ? `Target: ${g.targetWeightKg} kg · ` : ''}
                    {g.targetDate ? `By ${g.targetDate} · ` : ''}
                    {g.weeklyExerciseMinutes ? `${g.weeklyExerciseMinutes} min/wk` : ''}
                    {g.motivation ? ` — "${g.motivation}"` : ''}
                  </p>

                  <div className={styles.pillRow}>
                    {g.status !== 'active' && (
                      <Button variant="secondary" size="sm" onClick={() => handleStatus(g.id, 'active')}>
                        <PlayCircle size={13} />
                        <span>Resume</span>
                      </Button>
                    )}
                    {g.status === 'active' && (
                      <Button variant="secondary" size="sm" onClick={() => handleStatus(g.id, 'paused')}>
                        <PauseCircle size={13} />
                        <span>Pause</span>
                      </Button>
                    )}
                    {g.status !== 'completed' && (
                      <Button variant="sage" size="sm" onClick={() => handleStatus(g.id, 'completed')}>
                        <CheckCircle2 size={13} />
                        <span>Complete</span>
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(g.id)} aria-label="Delete goal">
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
