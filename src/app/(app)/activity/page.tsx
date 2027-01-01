'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Clock,
  Dumbbell,
  Home,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  addWorkoutLog,
  deleteWorkoutLog,
  deleteWorkoutSchedule,
  getWorkoutLogs,
  getWorkoutSchedules,
  saveWorkoutSchedule,
} from '@/services/bodyflowService';
import { getLocalDateKey } from '@/lib/date';
import type {
  WorkoutLog,
  WorkoutSchedule,
  WorkoutScheduleExercise,
} from '@/lib/types/database';
import {
  WorkoutPlayerModal,
  formatSecondsClock,
} from '@/components/activity/WorkoutPlayerModal';
import { Button, Card, Input, Modal, Select, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

const QUICK_PRESETS = [
  { title: 'Upper Body Strength', category: 'strength' as const, duration: 45, intensity: 'moderate' as const },
  { title: 'Lower Body & Core', category: 'strength' as const, duration: 45, intensity: 'moderate' as const },
  { title: 'Brisk Walk', category: 'cardio' as const, duration: 30, intensity: 'light' as const },
  { title: 'Running / Jogging', category: 'cardio' as const, duration: 30, intensity: 'vigorous' as const },
  { title: 'Mobility & Stretching', category: 'mobility' as const, duration: 20, intensity: 'light' as const },
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const REST_PRESETS = [
  { label: '30s', sec: 30 },
  { label: '60s', sec: 60 },
  { label: '90s', sec: 90 },
  { label: '2m', sec: 120 },
  { label: '3m', sec: 180 },
];

function createEmptyExercise(): WorkoutScheduleExercise {
  return {
    id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    sets: 3,
    reps: '10',
    restSeconds: 180,
    weightKg: null,
  };
}

export default function ActivityPage() {
  const { firebaseUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'schedules' | 'log'>('schedules');

  // Session logs state
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [schedules, setSchedules] = useState<WorkoutSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Manual log form state
  const [date, setDate] = useState(getLocalDateKey());
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkoutLog['category']>('strength');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [intensity, setIntensity] = useState<WorkoutLog['intensity']>('moderate');
  const [notes, setNotes] = useState('');

  // Schedules filter & live player state
  const [envFilter, setEnvFilter] = useState<'all' | 'home' | 'gym'>('all');
  const [playingSchedule, setPlayingSchedule] = useState<WorkoutSchedule | null>(null);

  // Create / Edit Schedule modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [schedTitle, setSchedTitle] = useState('');
  const [schedEnv, setSchedEnv] = useState<'home' | 'gym'>('home');
  const [schedFlow, setSchedFlow] = useState<'circuit' | 'straight'>('circuit');
  const [schedDays, setSchedDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [schedExercises, setSchedExercises] = useState<WorkoutScheduleExercise[]>([
    createEmptyExercise(),
  ]);
  const [savingSched, setSavingSched] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    Promise.all([getWorkoutLogs(firebaseUser.uid), getWorkoutSchedules(firebaseUser.uid)])
      .then(([loadedLogs, loadedSchedules]) => {
        setLogs(loadedLogs);
        setSchedules(loadedSchedules);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !title.trim()) return;
    setSaving(true);
    try {
      const created = await addWorkoutLog(firebaseUser.uid, {
        date,
        title: title.trim(),
        category,
        durationMinutes: Math.max(5, Number(durationMinutes) || 30),
        intensity,
        notes: notes.trim() || undefined,
      });
      setLogs((prev) => [created, ...prev]);
      setTitle('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!firebaseUser) return;
    await deleteWorkoutLog(firebaseUser.uid, id);
    setLogs((prev) => prev.filter((l) => l.id !== id));
  };

  const openNewSchedule = (preset?: 'home_circuit') => {
    setEditingId(undefined);
    if (preset === 'home_circuit') {
      setSchedTitle('Home Upper & Core Circuit');
      setSchedEnv('home');
      setSchedFlow('circuit');
      setSchedDays(['Mon', 'Wed', 'Fri']);
      setSchedExercises([
        { id: 'ex-1', name: 'Push Ups', sets: 3, reps: '10', restSeconds: 180, weightKg: null },
        { id: 'ex-2', name: 'Leg Crunches', sets: 3, reps: '10', restSeconds: 180, weightKg: null },
        { id: 'ex-3', name: 'Tricep Pushups', sets: 3, reps: '10', restSeconds: 180, weightKg: null },
      ]);
    } else {
      setSchedTitle('');
      setSchedEnv('home');
      setSchedFlow('circuit');
      setSchedDays(['Mon', 'Wed', 'Fri']);
      setSchedExercises([createEmptyExercise()]);
    }
    setEditorOpen(true);
  };

  const openEditSchedule = (sched: WorkoutSchedule) => {
    setEditingId(sched.id);
    setSchedTitle(sched.title);
    setSchedEnv(sched.environment);
    setSchedFlow(sched.flowMode);
    setSchedDays(sched.scheduledDays || []);
    setSchedExercises(
      sched.exercises.length > 0 ? sched.exercises.map((e) => ({ ...e })) : [createEmptyExercise()]
    );
    setEditorOpen(true);
  };

  const toggleSchedDay = (day: string) => {
    setSchedDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const updateExercise = (
    idx: number,
    patch: Partial<WorkoutScheduleExercise>
  ) => {
    setSchedExercises((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const moveExercise = (idx: number, dir: -1 | 1) => {
    setSchedExercises((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const removeExercise = (idx: number) => {
    setSchedExercises((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !schedTitle.trim()) return;
    const validExercises = schedExercises
      .map((ex) => ({
        ...ex,
        name: ex.name.trim(),
        sets: Math.max(1, Number(ex.sets) || 1),
        reps: ex.reps.trim() || '10',
        restSeconds: Math.max(0, Number(ex.restSeconds) || 0),
        weightKg: ex.weightKg ? Number(ex.weightKg) : null,
      }))
      .filter((ex) => ex.name.length > 0);

    if (validExercises.length === 0) return;

    setSavingSched(true);
    try {
      const saved = await saveWorkoutSchedule(
        firebaseUser.uid,
        {
          title: schedTitle.trim(),
          environment: schedEnv,
          flowMode: schedFlow,
          scheduledDays: schedDays,
          exercises: validExercises,
        },
        editingId
      );
      setSchedules((prev) =>
        editingId ? prev.map((s) => (s.id === editingId ? saved : s)) : [saved, ...prev]
      );
      setEditorOpen(false);
    } finally {
      setSavingSched(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!firebaseUser) return;
    await deleteWorkoutSchedule(firebaseUser.uid, id);
    setSchedules((prev) => prev.filter((s) => s.id !== id));
  };

  const handlePlayerComplete = async (
    sched: WorkoutSchedule,
    durationMin: number,
    summaryNote: string
  ) => {
    if (!firebaseUser) return;
    const created = await addWorkoutLog(firebaseUser.uid, {
      date: getLocalDateKey(),
      title: sched.title,
      category: 'strength',
      durationMinutes: durationMin,
      intensity: 'moderate',
      notes: summaryNote,
    });
    setLogs((prev) => [created, ...prev]);
  };

  const todayWeekday = new Date().toLocaleDateString('en-US', { weekday: 'short' });
  const filteredSchedules = schedules.filter(
    (s) => envFilter === 'all' || s.environment === envFilter
  );

  const ms7 = 7 * 86400000;
  const nowMs = Date.now();
  const weekLogs = logs.filter((l) => nowMs - new Date(l.date).getTime() <= ms7);
  const weekMinutes = weekLogs.reduce((sum, l) => sum + l.durationMinutes, 0);
  const totalMinutes = logs.reduce((sum, l) => sum + l.durationMinutes, 0);

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Movement, Schedules &amp; Training</span>
          <h1 className={styles.pageTitle}>Activity</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>This Week</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {weekMinutes}
              <span className={styles.metricUnit}>min</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Schedules</span>
            <span className={`${styles.metricValue} tabular-nums`}>{schedules.length}</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Total Time</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {totalMinutes}
              <span className={styles.metricUnit}>min</span>
            </span>
          </div>
        </div>
      </section>

      {/* Clean 2-Tab Sub-Navigation */}
      <div className={styles.pillRow} role="tablist" aria-label="Activity sections">
        {[
          { id: 'schedules' as const, label: `My Schedules (${schedules.length})`, icon: Dumbbell },
          { id: 'log' as const, label: `Log & History (${logs.length})`, icon: Activity },
        ].map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={styles.modulePill}
              style={{
                cursor: 'pointer',
                background: active ? 'var(--text-primary)' : undefined,
                color: active ? 'var(--text-inverse)' : undefined,
                borderColor: active ? 'var(--text-primary)' : undefined,
              }}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SAVED HOME & GYM WORKOUT SCHEDULES + GUIDED PLAYER */}
      {activeTab === 'schedules' && (
        <div className={styles.stack}>
          <div className={styles.rowBetween} style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
            <div className={styles.pillRow}>
              {(
                [
                  { id: 'all' as const, label: 'All' },
                  { id: 'home' as const, label: 'Home' },
                  { id: 'gym' as const, label: 'Gym' },
                ]
              ).map((f) => {
                const active = envFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEnvFilter(f.id)}
                    className={styles.modulePill}
                    style={{
                      cursor: 'pointer',
                      padding: '0.36rem 0.8rem',
                      fontSize: '0.76rem',
                      background: active ? 'var(--volt)' : undefined,
                      color: active ? 'var(--volt-ink)' : undefined,
                      borderColor: active ? 'var(--volt)' : undefined,
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className={styles.pillRow}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => openNewSchedule('home_circuit')}
              >
                <Sparkles size={14} />
                <span>Home Circuit Template</span>
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={() => openNewSchedule()}>
                <Plus size={14} />
                <span>New Schedule</span>
              </Button>
            </div>
          </div>

          {loading ? (
            <Card padding="lg">
              <p className={styles.muted}>Loading your workout schedules...</p>
            </Card>
          ) : filteredSchedules.length === 0 ? (
            <Card padding="lg">
              <h2 className={styles.sectionTitle}>No saved workout schedules yet</h2>
              <p className={styles.muted} style={{ marginBottom: '0.85rem' }}>
                Build reusable <strong>Home</strong> or <strong>Gym</strong> routines with custom
                sets, reps, and rest timers — then hit <strong>Play</strong> to follow them live.
              </p>
              <div className={styles.pillRow}>
                <Button
                  type="button"
                  variant="sage"
                  size="sm"
                  onClick={() => openNewSchedule('home_circuit')}
                >
                  <Sparkles size={14} />
                  <span>Try 3×10 Home Circuit Example</span>
                </Button>
                <Button type="button" variant="primary" size="sm" onClick={() => openNewSchedule()}>
                  <Plus size={14} />
                  <span>Create Custom Schedule</span>
                </Button>
              </div>
            </Card>
          ) : (
            <div className={styles.grid2}>
              {filteredSchedules.map((sched) => {
                const isToday = sched.scheduledDays?.includes(todayWeekday);
                const totalSets = sched.exercises.reduce((s, e) => s + Math.max(1, e.sets), 0);
                return (
                  <Card key={sched.id} padding="lg">
                    <div className={styles.rowBetween} style={{ marginBottom: '0.55rem', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <StatusBadge tone={isToday ? 'completed' : 'upcoming'}>
                          {sched.environment === 'home' ? 'Home' : 'Gym'}
                        </StatusBadge>
                        <StatusBadge tone="in_progress">
                          {sched.flowMode === 'circuit' ? 'Circuit Rounds' : 'Straight Sets'}
                        </StatusBadge>
                        {isToday && <StatusBadge tone="completed">Scheduled Today</StatusBadge>}
                      </div>

                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <button
                          type="button"
                          onClick={() => openEditSchedule(sched)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            padding: 4,
                          }}
                          aria-label="Edit schedule"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSchedule(sched.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: 4,
                          }}
                          aria-label="Delete schedule"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <h2 className={styles.sectionTitle} style={{ marginBottom: '0.2rem' }}>
                      {sched.title}
                    </h2>
                    <p className={styles.smallMuted} style={{ marginBottom: '0.75rem' }}>
                      {sched.exercises.length} exercises · {totalSets} total sets
                      {sched.scheduledDays?.length ? ` · ${sched.scheduledDays.join(', ')}` : ''}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.38rem',
                        marginBottom: '0.9rem',
                      }}
                    >
                      {sched.exercises.map((ex, i) => (
                        <div
                          key={ex.id || i}
                          className={styles.rowBetween}
                          style={{
                            padding: '0.45rem 0.68rem',
                            borderRadius: 12,
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--line-subtle)',
                            fontSize: '0.78rem',
                          }}
                        >
                          <span>
                            <strong>{ex.name}</strong> · {ex.sets} × {ex.reps}
                            {ex.weightKg ? ` (${ex.weightKg}kg)` : ''}
                          </span>
                          <span
                            className="tabular-nums"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              color: 'var(--text-secondary)',
                              fontSize: '0.72rem',
                            }}
                          >
                            <Clock size={11} />
                            <span>{formatSecondsClock(ex.restSeconds)} rest</span>
                          </span>
                        </div>
                      ))}
                    </div>

                    <Button
                      type="button"
                      variant="sage"
                      size="sm"
                      onClick={() => setPlayingSchedule(sched)}
                      style={{ width: '100%' }}
                    >
                      <Play size={14} />
                      <span>Play Workout</span>
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXISTING MANUAL LOG & HISTORY (UNTOUCHED) */}
      {activeTab === 'log' && (
        <div className={styles.grid2}>
          {/* Log Session Form */}
          <Card padding="lg">
            <h2 className={styles.sectionTitle} style={{ marginBottom: '0.6rem' }}>
              Log Activity
            </h2>
            <div className={styles.pillRow} style={{ marginBottom: '0.9rem' }}>
              {QUICK_PRESETS.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  className={styles.modulePill}
                  style={{ cursor: 'pointer', fontSize: '0.74rem', padding: '0.35rem 0.75rem' }}
                  onClick={() => {
                    setTitle(p.title);
                    setCategory(p.category);
                    setDurationMinutes(String(p.duration));
                    setIntensity(p.intensity);
                  }}
                >
                  {p.title}
                </button>
              ))}
            </div>

            <form onSubmit={handleSave} className={styles.formGrid}>
              <div className={styles.grid2}>
                <Input
                  label="Session Name"
                  placeholder="e.g. Push Day, Evening Walk..."
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <Input
                  label="Date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className={styles.grid3}>
                <Select
                  label="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WorkoutLog['category'])}
                  options={[
                    { value: 'strength', label: 'Strength' },
                    { value: 'cardio', label: 'Cardio' },
                    { value: 'mobility', label: 'Mobility' },
                    { value: 'sports', label: 'Sports' },
                  ]}
                />
                <Input
                  label="Duration (min)"
                  type="number"
                  min="5"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
                <Select
                  label="Intensity"
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value as WorkoutLog['intensity'])}
                  options={[
                    { value: 'light', label: 'Light' },
                    { value: 'moderate', label: 'Moderate' },
                    { value: 'vigorous', label: 'Vigorous' },
                  ]}
                />
              </div>

              <Input
                label="Notes (optional)"
                placeholder="Energy level, sets/reps, how it felt..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />

              <Button type="submit" variant="primary" size="sm" loading={saving}>
                <Plus size={14} />
                <span>Save Session</span>
              </Button>
            </form>
          </Card>

          {/* Session History */}
          <Card padding="lg">
            <h2 className={styles.sectionTitle} style={{ marginBottom: '0.75rem' }}>
              Recent Sessions
            </h2>

            {loading ? (
              <p className={styles.muted}>Loading sessions...</p>
            ) : logs.length === 0 ? (
              <p className={styles.muted}>
                No activity logged yet. Pick a preset, play a saved schedule, or log a session to
                track your weekly movement.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 320, overflowY: 'auto' }}>
                {logs.map((item) => (
                  <div
                    key={item.id}
                    className={styles.rowBetween}
                    style={{
                      padding: '0.65rem 0.85rem',
                      borderRadius: 12,
                      background: 'var(--bg-card-pure)',
                      border: '1px solid var(--line-subtle)',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Activity size={13} />
                        <strong style={{ fontSize: '0.86rem' }}>{item.title}</strong>
                        <StatusBadge tone="upcoming">{item.category}</StatusBadge>
                      </div>
                      <div className={styles.smallMuted}>
                        {item.date} · {item.durationMinutes} min · {item.intensity}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                      aria-label="Delete session"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Create / Edit Workout Schedule Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Edit Workout Schedule' : 'Create Workout Schedule'}
      >
        <form onSubmit={handleSaveSchedule} className={styles.formGrid}>
          <Input
            label="Schedule Name"
            placeholder="e.g. Home Upper Circuit, Gym Push Day..."
            required
            value={schedTitle}
            onChange={(e) => setSchedTitle(e.target.value)}
          />

          <div className={styles.grid2}>
            <div>
              <span className={styles.dateLabel}>Environment</span>
              <div className={styles.pillRow} style={{ marginTop: '0.3rem' }}>
                <button
                  type="button"
                  onClick={() => setSchedEnv('home')}
                  className={styles.modulePill}
                  style={{
                    cursor: 'pointer',
                    padding: '0.38rem 0.8rem',
                    background: schedEnv === 'home' ? 'var(--volt)' : undefined,
                    color: schedEnv === 'home' ? 'var(--volt-ink)' : undefined,
                    borderColor: schedEnv === 'home' ? 'var(--volt)' : undefined,
                  }}
                >
                  <Home size={13} />
                  <span>Home</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSchedEnv('gym')}
                  className={styles.modulePill}
                  style={{
                    cursor: 'pointer',
                    padding: '0.38rem 0.8rem',
                    background: schedEnv === 'gym' ? 'var(--volt)' : undefined,
                    color: schedEnv === 'gym' ? 'var(--volt-ink)' : undefined,
                    borderColor: schedEnv === 'gym' ? 'var(--volt)' : undefined,
                  }}
                >
                  <Dumbbell size={13} />
                  <span>Gym</span>
                </button>
              </div>
            </div>

            <Select
              label="Workout Flow"
              value={schedFlow}
              onChange={(e) => setSchedFlow(e.target.value as 'circuit' | 'straight')}
              options={[
                { value: 'circuit', label: 'Circuit (Rotate exercises each round)' },
                { value: 'straight', label: 'Straight Sets (Finish all sets per exercise)' },
              ]}
            />
          </div>

          <div>
            <span className={styles.dateLabel}>Scheduled Days (Optional)</span>
            <div className={styles.pillRow} style={{ marginTop: '0.3rem' }}>
              {WEEKDAYS.map((day) => {
                const active = schedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleSchedDay(day)}
                    className={styles.modulePill}
                    style={{
                      cursor: 'pointer',
                      padding: '0.28rem 0.62rem',
                      fontSize: '0.72rem',
                      background: active ? 'var(--text-primary)' : undefined,
                      color: active ? 'var(--text-inverse)' : undefined,
                      borderColor: active ? 'var(--text-primary)' : undefined,
                    }}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div className={styles.rowBetween}>
              <span className={styles.dateLabel} style={{ marginBottom: 0 }}>
                Exercises &amp; Custom Rest Timers
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSchedExercises((prev) => [...prev, createEmptyExercise()])}
              >
                <Plus size={13} />
                <span>Add Exercise</span>
              </Button>
            </div>

            {schedExercises.map((ex, idx) => (
              <div
                key={ex.id}
                style={{
                  padding: '0.75rem',
                  borderRadius: 14,
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--line-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div className={styles.rowBetween}>
                  <strong style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    Exercise {idx + 1}
                  </strong>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      type="button"
                      onClick={() => moveExercise(idx, -1)}
                      disabled={idx === 0}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                      aria-label="Move up"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveExercise(idx, 1)}
                      disabled={idx === schedExercises.length - 1}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                      aria-label="Move down"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExercise(idx)}
                      disabled={schedExercises.length <= 1}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                      aria-label="Remove exercise"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <Input
                  label="Exercise Name"
                  placeholder="e.g. Push Ups, Leg Crunches, Tricep Pushups..."
                  required
                  value={ex.name}
                  onChange={(e) => updateExercise(idx, { name: e.target.value })}
                />

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: schedEnv === 'gym' ? 'repeat(4, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))',
                    gap: '0.45rem',
                  }}
                >
                  <Input
                    label="Sets"
                    type="number"
                    min="1"
                    max="20"
                    value={String(ex.sets)}
                    onChange={(e) => updateExercise(idx, { sets: Number(e.target.value) || 1 })}
                  />
                  <Input
                    label="Reps / Time"
                    placeholder="10 or 30s"
                    value={ex.reps}
                    onChange={(e) => updateExercise(idx, { reps: e.target.value })}
                  />
                  <Input
                    label="Rest (sec)"
                    type="number"
                    min="0"
                    max="600"
                    value={String(ex.restSeconds)}
                    onChange={(e) =>
                      updateExercise(idx, { restSeconds: Math.max(0, Number(e.target.value) || 0) })
                    }
                  />
                  {schedEnv === 'gym' && (
                    <Input
                      label="Weight (kg)"
                      type="number"
                      min="0"
                      placeholder="Opt."
                      value={ex.weightKg ? String(ex.weightKg) : ''}
                      onChange={(e) =>
                        updateExercise(idx, {
                          weightKg: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                    />
                  )}
                </div>

                <div className={styles.pillRow}>
                  {REST_PRESETS.map((p) => (
                    <button
                      key={p.sec}
                      type="button"
                      onClick={() => updateExercise(idx, { restSeconds: p.sec })}
                      className={styles.modulePill}
                      style={{
                        cursor: 'pointer',
                        padding: '0.2rem 0.52rem',
                        fontSize: '0.68rem',
                        background: ex.restSeconds === p.sec ? 'var(--volt)' : undefined,
                        color: ex.restSeconds === p.sec ? 'var(--volt-ink)' : undefined,
                        borderColor: ex.restSeconds === p.sec ? 'var(--volt)' : undefined,
                      }}
                    >
                      Rest {p.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className={styles.actionsRow}>
            <Button type="submit" variant="primary" loading={savingSched}>
              <span>{editingId ? 'Save Changes' : 'Save Schedule'}</span>
            </Button>
            <Button type="button" variant="secondary" onClick={() => setEditorOpen(false)}>
              <span>Cancel</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* Focused Live Guided Workout Player */}
      <WorkoutPlayerModal
        schedule={playingSchedule}
        onClose={() => setPlayingSchedule(null)}
        onComplete={handlePlayerComplete}
      />
    </div>
  );
}
