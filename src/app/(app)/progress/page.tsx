'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import {
  addMeasurement,
  deleteMeasurement,
  getMeasurements,
} from '@/services/bodyflowService';
import { calculateBmi } from '@/lib/calculations/bodyMetrics';
import { getLocalDateKey } from '@/lib/date';
import type { BodyMeasurement } from '@/lib/types/database';
import { Button, Card, Input } from '@/components/ui';
import styles from '../appPages.module.css';

export default function ProgressPage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const [entries, setEntries] = useState<BodyMeasurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [recordedOn, setRecordedOn] = useState(getLocalDateKey());
  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!firebaseUser) return;
    getMeasurements(firebaseUser.uid)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!weightKg && !waistCm && !chestCm && !armsCm && !thighsCm) return;
    setSaving(true);
    try {
      const created = await addMeasurement(firebaseUser.uid, {
        recordedOn,
        weightKg: weightKg ? Number(weightKg) : null,
        waistCm: waistCm ? Number(waistCm) : null,
        chestCm: chestCm ? Number(chestCm) : null,
        armsCm: armsCm ? Number(armsCm) : null,
        thighsCm: thighsCm ? Number(thighsCm) : null,
        notes: notes.trim() || null,
      });
      setEntries((prev) => [created, ...prev]);
      setWeightKg('');
      setWaistCm('');
      setChestCm('');
      setArmsCm('');
      setThighsCm('');
      setNotes('');
      await refreshProfile();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!firebaseUser) return;
    await deleteMeasurement(firebaseUser.uid, id);
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const latest = entries[0];
  const latestWeight = latest?.weightKg ?? profile?.currentWeightKg ?? null;
  const bmi =
    latestWeight && profile?.heightCm ? calculateBmi(latestWeight, profile.heightCm) : null;

  const chartData = [...entries]
    .reverse()
    .filter((e) => e.weightKg != null)
    .map((e) => ({
      date: e.recordedOn.slice(5),
      weight: e.weightKg,
      waist: e.waistCm ?? undefined,
    }));

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Measurements &amp; Trends</span>
          <h1 className={styles.pageTitle}>Progress</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Weight</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {latestWeight ?? '—'}
              {latestWeight && <span className={styles.metricUnit}>kg</span>}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Waist</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {latest?.waistCm ?? profile?.waistCm ?? '—'}
              {(latest?.waistCm ?? profile?.waistCm) && <span className={styles.metricUnit}>cm</span>}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>BMI (Ref)</span>
            <span className={`${styles.metricValue} tabular-nums`}>{bmi ?? '—'}</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Entries</span>
            <span className={`${styles.metricValue} tabular-nums`}>{entries.length}</span>
          </div>
        </div>
      </section>

      <div className={styles.grid2}>
        {/* Log Measurement Form */}
        <Card padding="lg">
          <h2 className={styles.sectionTitle} style={{ marginBottom: '0.85rem' }}>
            Log Measurements
          </h2>
          <form onSubmit={handleAdd} className={styles.formGrid}>
            <div className={styles.grid3}>
              <Input label="Date" type="date" value={recordedOn} onChange={(e) => setRecordedOn(e.target.value)} />
              <Input label="Weight (kg)" type="number" step="0.1" placeholder="68.0" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
              <Input label="Waist (cm)" type="number" step="0.1" placeholder="80" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} />
              <Input label="Chest (cm)" type="number" step="0.1" placeholder="96" value={chestCm} onChange={(e) => setChestCm(e.target.value)} />
              <Input label="Arms (cm)" type="number" step="0.1" placeholder="33" value={armsCm} onChange={(e) => setArmsCm(e.target.value)} />
              <Input label="Thighs (cm)" type="number" step="0.1" placeholder="54" value={thighsCm} onChange={(e) => setThighsCm(e.target.value)} />
            </div>
            <Input label="Notes (optional)" placeholder="Morning check-in, feeling rested..." value={notes} onChange={(e) => setNotes(e.target.value)} />
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              <Plus size={14} />
              <span>Save Entry</span>
            </Button>
          </form>
        </Card>

        {/* Weight Trend Chart & Recent Log */}
        <Card padding="lg">
          <h2 className={styles.sectionTitle} style={{ marginBottom: '0.75rem' }}>
            Weight Trend
          </h2>
          {loading ? (
            <p className={styles.muted}>Loading measurements...</p>
          ) : chartData.length === 0 ? (
            <p className={styles.muted}>
              Record your first weight entry on the left to visualize your trend line here.
            </p>
          ) : (
            <div style={{ width: '100%', height: 170 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="voltFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E8FF47" stopOpacity={0.65} />
                      <stop offset="95%" stopColor="#E8FF47" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D3D5CD" />
                  <XAxis dataKey="date" tick={{ fill: '#5D605D', fontSize: 11 }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fill: '#5D605D', fontSize: 11 }} width={36} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="weight"
                    stroke="#1A1C1B"
                    strokeWidth={2}
                    fill="url(#voltFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {entries.length > 0 && (
            <div style={{ marginTop: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {entries.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className={styles.rowBetween}
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: 12,
                    background: 'var(--bg-card-pure)',
                    border: '1px solid var(--line-subtle)',
                    fontSize: '0.8rem',
                  }}
                >
                  <span>
                    <strong>{item.recordedOn}</strong>
                    {item.weightKg ? ` · ${item.weightKg} kg` : ''}
                    {item.waistCm ? ` · Waist ${item.waistCm} cm` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                    aria-label="Delete measurement"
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
