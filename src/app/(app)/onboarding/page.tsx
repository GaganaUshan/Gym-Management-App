'use client';

import React from 'react';
import Link from 'next/link';
import { ClipboardList, ArrowRight } from 'lucide-react';
import { Button, Card, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

const STAGES = [
  { num: '01', title: 'Personal Information', desc: 'Name, age, height, weight, optional waist, country & units.' },
  { num: '02', title: 'Body Characteristics', desc: 'Build description, weight trends, muscle & composition context.' },
  { num: '03', title: 'Eating Behaviour', desc: 'Meal rhythm, snacking, dietary preferences, allergies & favourite foods.' },
  { num: '04', title: 'Lifestyle', desc: 'Wake/sleep times, work/study rhythm, daily activity, sleep & stress.' },
  { num: '05', title: 'Goals', desc: 'Target outcomes, realistic timeframe, motivation & weekly time.' },
  { num: '06', title: 'Health & Safety', desc: 'Voluntary medical, medication & safety screening with clear guardrails.' },
];

export default function OnboardingFoundationPage() {
  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.dateLabel}>Stage 01 · Personalisation</span>
          <h1 className={styles.pageTitle}>Personal Body Assessment</h1>
          <p className={styles.pageSub}>
            A 6-stage, save-and-resume interactive assessment (20–25 thoughtful questions).
          </p>
        </div>
        <StatusBadge tone="in_progress">Phase 2 Ready</StatusBadge>
      </div>

      <Card padding="lg" tint="lavender">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '0.5rem' }}>
          <ClipboardList size={18} color="#6b5ea6" />
          <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
            Phase 1 Foundation Complete
          </h2>
        </div>
        <p className={styles.muted}>
          Your Firestore schema (<code>users/{'{uid}'}/body_assessments</code>) and security rules
          are provisioned. The interactive 6-stage questionnaire with save-and-resume persistence
          is scheduled next in <strong>Phase 2 — Personalisation</strong>.
        </p>
      </Card>

      <div className={styles.grid3}>
        {STAGES.map((s) => (
          <Card key={s.num} padding="md">
            <span className={styles.dateLabel}>Stage {s.num}</span>
            <h3 className={styles.sectionTitle}>{s.title}</h3>
            <p className={styles.muted}>{s.desc}</p>
          </Card>
        ))}
      </div>

      <div>
        <Link href="/home">
          <Button variant="secondary" size="sm">
            <span>Return to Dashboard</span>
            <ArrowRight size={14} />
          </Button>
        </Link>
      </div>
    </div>
  );
}
