import Link from 'next/link';
import { ArrowLeft, Compass, Layers, Shield, Sparkles } from 'lucide-react';
import { BodyflowMark, CentraqubeBadge } from '@/components/brand/Brand';
import { Button, Card, PolygonBackdrop } from '@/components/ui';
import styles from './about.module.css';

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <PolygonBackdrop variant="subtle" />

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.backLink}>
            <ArrowLeft size={15} />
            <span>Back</span>
          </Link>
          <BodyflowMark size="sm" />
          <Link href="/register">
            <Button variant="primary" size="sm">
              Get Started
            </Button>
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <section className={`${styles.hero} anim-fade-up`}>
          <CentraqubeBadge variant="pill" />
          <h1 className={styles.title}>BODYFLOW</h1>
          <p className={styles.subtitle}>Understand your body. Build your balance.</p>
          <p className={styles.lead}>
            BODYFLOW is a personal body and wellness management platform developed by{' '}
            <strong>CENTRAQUBE</strong>. Rather than forcing everyone into the same routine,
            BODYFLOW builds a structured, calm experience around your individual body
            characteristics, lifestyle, food culture, and realistic goals.
          </p>
        </section>

        <section className={styles.grid}>
          <Card padding="lg" tint="sage">
            <div className={styles.iconHex} style={{ background: '#FFFFFF', color: 'var(--accent-sage-deep)' }}>
              <Compass size={18} />
            </div>
            <h2 className={styles.cardTitle}>Product Philosophy</h2>
            <p className={styles.cardBody}>
              Sustainable wellbeing starts with self-awareness. BODYFLOW avoids harsh restrictions,
              guilt-driven streaks, and cluttered fitness noise — focusing instead on steady,
              measurable clarity.
            </p>
          </Card>

          <Card padding="lg" tint="lavender">
            <div className={styles.iconHex} style={{ background: '#FFFFFF', color: '#6b5ea6' }}>
              <Sparkles size={18} />
            </div>
            <h2 className={styles.cardTitle}>What BODYFLOW Solves</h2>
            <p className={styles.cardBody}>
              Generic trackers assume identical meal times, imported diets, and scale-only metrics.
              BODYFLOW is built from the ground up to respect real schedules, Sri Lankan and global
              foods, and multi-dimensional progress.
            </p>
          </Card>

          <Card padding="lg" tint="mist">
            <div className={styles.iconHex} style={{ background: '#FFFFFF', color: '#4d7894' }}>
              <Layers size={18} />
            </div>
            <h2 className={styles.cardTitle}>Long-Term Vision</h2>
            <p className={styles.cardBody}>
              Growing modularly from personal assessment, goal architecture, and My Body Journey
              into adaptive nutrition, optional smart fasting, personalised exercise plans, and
              thoughtful analytics.
            </p>
          </Card>

          <Card padding="lg" tint="peach">
            <div className={styles.iconHex} style={{ background: '#FFFFFF', color: '#a96b52' }}>
              <Shield size={18} />
            </div>
            <h2 className={styles.cardTitle}>Privacy &amp; Safety First</h2>
            <p className={styles.cardBody}>
              Your personal wellness records remain isolated to your account. BODYFLOW is a
              personal wellness management platform and is not intended for medical diagnosis or
              treatment.
            </p>
          </Card>
        </section>

        <Card padding="lg" className={styles.companyCard}>
          <div>
            <span className={styles.eyebrow}>Developed By</span>
            <div className={styles.cqWordmark}>CENTRAQUBE</div>
            <p className={styles.cardBody} style={{ marginTop: '0.6rem', maxWidth: 560 }}>
              BODYFLOW is a product developed under CENTRAQUBE. Our brand architecture is designed
              modularly so the official CENTRAQUBE emblem integrates seamlessly as the platform
              matures.
            </p>
          </div>
          <div className={styles.metaList}>
            <div className={styles.metaRow}>
              <span>Product</span>
              <strong>BODYFLOW</strong>
            </div>
            <div className={styles.metaRow}>
              <span>Parent Brand</span>
              <strong>CENTRAQUBE</strong>
            </div>
            <div className={styles.metaRow}>
              <span>Release Phase</span>
              <strong>Phase 1 — Foundation (v0.1.0)</strong>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
}
