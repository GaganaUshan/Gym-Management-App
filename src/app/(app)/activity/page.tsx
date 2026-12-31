'use client';

import React, { useEffect, useState } from 'react';
import { Activity, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { addWorkoutLog, deleteWorkoutLog, getWorkoutLogs } from '@/services/bodyflowService';
import { getLocalDateKey } from '@/lib/date';
import type { WorkoutLog } from '@/lib/types/database';
import { Button, Card, Input, Select, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

const QUICK_PRESETS = [
  { title: 'Upper Body Strength', category: 'strength' as const, duration: 45, intensity: 'moderate' as const },
  { title: 'Lower Body & Core', category: 'strength' as const, duration: 45, intensity: 'moderate' as const },
  { title: 'Brisk Walk', category: 'cardio' as const, duration: 30, intensity: 'light' as const },
  { title: 'Running / Jogging', category: 'cardio' as const, duration: 30, intensity: 'vigorous' as const },
  { title: 'Mobility & Stretching', category: 'mobility' as const, duration: 20, intensity: 'light' as const },
];

export default function ActivityPage() {
  const { firebaseUser } = useAuth();
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [date, setDate] = useState(getLocalDateKey());
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkoutLog['category']>('strength');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [intensity, setIntensity] = useState<WorkoutLog['intensity']>('moderate');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!firebaseUser) return;
    getWorkoutLogs(firebaseUser.uid)
      .then(setLogs)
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

  const ms7 = 7 * 86400000;
  const nowMs = Date.now();
  const weekLogs = logs.filter((l) => nowMs - new Date(l.date).getTime() <= ms7);
  const weekMinutes = weekLogs.reduce((sum, l) => sum + l.durationMinutes, 0);
  const totalMinutes = logs.reduce((sum, l) => sum + l.durationMinutes, 0);

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Movement &amp; Training</span>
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
            <span className={styles.metricLabel}>Sessions</span>
            <span className={`${styles.metricValue} tabular-nums`}>{logs.length}</span>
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
              No activity logged yet. Pick a preset or enter your session on the left to start
              tracking your weekly movement.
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
    </div>
  );
}
