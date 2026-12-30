'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, Compass, Layers, Shield, Sparkles } from 'lucide-react';
import { BodyflowMark, CentraqubeBadge } from '@/components/brand/Brand';
import { useAuth } from '@/context/AuthContext';
import { Button, PolygonBackdrop } from '@/components/ui';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import styles from './about.module.css';

export default function AboutPage() {
  const { firebaseUser } = useAuth();
  const isSignedIn = Boolean(firebaseUser);

  return (
    <div className={styles.viewport}>
      <div className={styles.frame}>
        <header className={styles.chromeBar}>
          <div className={styles.brandTab}>
            <Link href={isSignedIn ? '/home' : '/'}>
              <BodyflowMark size="sm" />
            </Link>
          </div>

          <nav className={styles.navPills} aria-label="About navigation">
            <Link href={isSignedIn ? '/home' : '/'} className={styles.navPill}>
              {isSignedIn ? 'Dashboard' : 'Overview'}
            </Link>
            <Link href="/about" className={`${styles.navPill} ${styles.navPillActive}`}>
              About
            </Link>
          </nav>

          <div className={styles.chromeActions}>
            <ThemeToggle />
            {isSignedIn ? (
              <Link href="/home">
                <Button variant="sage" size="sm">
                  <ArrowLeft size={14} />
                  <span>Back to Dashboard</span>
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className={styles.signInPill}>
                  Sign In
                </Link>
                <Link href="/register">
                  <Button variant="sage" size="sm">
                    <span>Get Started</span>
                    <ArrowRight size={14} />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </header>

        <main className={styles.canvas}>
          <PolygonBackdrop variant="subtle" />

          <div className={styles.inner}>
            <section className={`${styles.heroRow} anim-fade-up`}>
              <div className={styles.heroCopy}>
                <CentraqubeBadge variant="pill" />
                <h1 className={styles.title}>
                  BODYFLOW — <span style={{ color: 'var(--text-secondary)' }}>Build Your Balance.</span>
                </h1>
                <p className={styles.lead}>
                  A personal body and wellness management platform developed by{' '}
                  <strong>CENTRAQUBE</strong>. Designed around individual body characteristics,
                  real schedules, and cultural food habits — never rigid one-size templates.
                </p>
              </div>

              <div className={styles.metaStrip}>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Parent Brand</span>
                  <span className={styles.metaVal}>CENTRAQUBE</span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Release</span>
                  <span className={styles.metaVal}>v0.1.0</span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Stage</span>
                  <span className={styles.metaVal}>Phase 1</span>
                </div>
              </div>
            </section>

            <section className={`${styles.grid} anim-fade-up anim-delay-1`}>
              <div className={styles.pillarCard}>
                <span className={styles.nodeHex}>
                  <Compass size={16} />
                </span>
                <h2 className={styles.cardTitle}>Philosophy</h2>
                <p className={styles.cardBody}>
                  Clarity over clutter. BODYFLOW avoids guilt-driven streaks and harsh restrictions,
                  focusing on calm, steady consistency.
                </p>
              </div>

              <div className={styles.pillarCard}>
                <span className={styles.nodeHex}>
                  <Sparkles size={16} />
                </span>
                <h2 className={styles.cardTitle}>Real-Life Fit</h2>
                <p className={styles.cardBody}>
                  Built for real work/study schedules, Sri Lankan &amp; global foods, and progress
                  signals beyond scale weight alone.
                </p>
              </div>

              <div className={styles.pillarCard}>
                <span className={`${styles.nodeHex} ${styles.nodeHexDark}`}>
                  <Layers size={16} />
                </span>
                <h2 className={styles.cardTitle}>Modular Vision</h2>
                <p className={styles.cardBody}>
                  Expanding phase by phase from personal assessment and My Body Journey into
                  adaptive nutrition, movement, and analytics.
                </p>
              </div>

              <div className={styles.pillarCard}>
                <span className={`${styles.nodeHex} ${styles.nodeHexDark}`}>
                  <Shield size={16} />
                </span>
                <h2 className={styles.cardTitle}>Privacy &amp; Safety</h2>
                <p className={styles.cardBody}>
                  Strict user-isolated Firestore rules, deterministic safety guardrails, and clear
                  non-medical wellness boundaries.
                </p>
              </div>
            </section>

            <footer className={styles.footer}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span className={styles.cqWordmark}>CENTRAQUBE</span>
                <span className={styles.footerNote}>Modular brand architecture</span>
              </div>
              <span className={styles.footerNote}>
                BODYFLOW does not provide medical diagnosis or treatment.
              </span>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
