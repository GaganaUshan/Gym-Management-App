'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList } from 'lucide-react';
import { Button, Card, ProgressBar, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

const STAGES = [
  {
    num: 1,
    title: 'Personal Information',
    questions: '6 questions',
    desc: 'Name, age, biological sex (for physiological context), height, current weight, optional waist, country & unit preference.',
  },
  {
    num: 2,
    title: 'Body Characteristics',
    questions: '5 questions',
    desc: 'Current build description, weight-gain/loss tendencies, fat distribution notes, muscle baseline, and composition goals.',
  },
  {
    num: 3,
    title: 'Eating Behaviour',
    questions: '6 questions',
    desc: 'Typical meals, first/last meal window, snacking, sugary drinks, dietary preferences, allergies, and favourite foods.',
  },
  {
    num: 4,
    title: 'Lifestyle',
    questions: '5 questions',
    desc: 'Wake & sleep times, work/study rhythm, daily activity, sitting hours, exercise frequency, sleep quality, and stress.',
  },
  {
    num: 5,
    title: 'Goals',
    questions: '4 questions',
    desc: 'Primary wellness goals, optional target weight with safety guardrails, realistic timeframe, and weekly commitment.',
  },
  {
    num: 6,
    title: 'Health & Safety',
    questions: 'Voluntary',
    desc: 'Sensitive medical, medication, allergy, digestive, and safety questions — optional, transparent, and non-diagnostic.',
  },
];

export default function OnboardingFoundationPage() {
  const [selected, setSelected] = useState(1);
  const stage = STAGES[selected - 1];

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Stage 01 · Personalisation</span>
          <h1 className={styles.pageTitle}>Body Assessment</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Stages</span>
            <span className={`${styles.metricValue} tabular-nums`}>06</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Depth</span>
            <span className={`${styles.metricValue} tabular-nums`}>20–25 Q</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Persistence</span>
            <span className={styles.metricValue} style={{ fontSize: '1rem' }}>
              Save &amp; Resume
            </span>
          </div>
        </div>
      </section>

      <div className={styles.railNodes} role="tablist" aria-label="Assessment stages">
        {STAGES.map((s) => (
          <button
            key={s.num}
            type="button"
            role="tab"
            aria-selected={selected === s.num}
            onClick={() => setSelected(s.num)}
            className={`${styles.railNodeBtn} ${selected === s.num ? styles.railNodeActive : ''}`}
            title={s.title}
          >
            0{s.num}
          </button>
        ))}
      </div>

      <Card padding="lg" className="anim-scale-in">
        <div className={styles.rowBetween} style={{ marginBottom: '0.6rem' }}>
          <div>
            <span className={styles.dateLabel}>
              Stage 0{stage.num} · {stage.questions}
            </span>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{stage.title}</h2>
          </div>
          <StatusBadge tone="in_progress">Phase 2 Ready</StatusBadge>
        </div>

        <p className={styles.muted} style={{ maxWidth: 640, marginBottom: '1rem' }}>
          {stage.desc}
        </p>

        <ProgressBar value={Math.round((selected / 6) * 100)} label="Stage Preview Position" />

        <div className={styles.actionsRow}>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setSelected((prev) => (prev < 6 ? prev + 1 : 1))}
          >
            <ClipboardList size={14} />
            <span>Preview Next Stage</span>
            <ArrowRight size={14} />
          </Button>
          <Link href="/home">
            <Button variant="secondary" size="sm">
              Back to Overview
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
