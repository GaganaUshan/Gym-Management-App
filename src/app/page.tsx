import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { BodyflowMark, CentraqubeBadge } from '@/components/brand/Brand';
import { Button, PolygonBackdrop } from '@/components/ui';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import styles from './page.module.css';

export default function LandingPage() {
  return (
    <div className={styles.viewport}>
      <div className={styles.frame}>
        {/* Futuristic Graphite Top Chrome */}
        <header className={styles.chromeBar}>
          <div className={styles.brandTab}>
            <Link href="/">
              <BodyflowMark size="sm" />
            </Link>
          </div>

          <nav className={styles.navPills} aria-label="Landing navigation">
            <Link href="/about" className={styles.navPill}>
              Philosophy
            </Link>
            <Link href="/about" className={styles.navPill}>
              About
            </Link>
          </nav>

          <div className={styles.chromeActions}>
            <ThemeToggle />
            <Link href="/login" className={styles.signInPill}>
              Sign In
            </Link>
            <Link href="/register">
              <Button variant="sage" size="sm">
                <span>Get Started</span>
                <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        </header>

        {/* Viewport-Fitted Warm Stone Canvas */}
        <main className={styles.canvas}>
          <PolygonBackdrop variant="hero" />

          <div className={styles.inner}>
            {/* Top Band: Airy Hero + Minimalist Inline Telemetry */}
            <section className={`${styles.topBand} anim-fade-up`}>
              <div className={styles.hero}>
                <CentraqubeBadge variant="pill" />

                <h1 className={styles.heroTitle}>
                  Understand Your Body.{' '}
                  <span className={styles.heroMuted}>Build Your Balance.</span>
                </h1>

                <p className={styles.heroSub}>
                  A calm, structured personal body and wellness system. Define realistic goals and
                  follow your interactive journey at a pace built for real life.
                </p>

                <div className={styles.heroRow}>
                  <div className={styles.heroActions}>
                    <Link href="/register">
                      <Button variant="primary" size="md">
                        <span>Get Started</span>
                        <ArrowRight size={15} />
                      </Button>
                    </Link>
                    <Link href="/about">
                      <Button variant="secondary" size="md">
                        Discover BODYFLOW
                      </Button>
                    </Link>
                  </div>

                  <div className={styles.telemetryStrip}>
                    <div className={styles.telemetryItem}>
                      <span className={styles.telemetryLabel}>01 / Minimal</span>
                      <span className={styles.telemetryVal}>Calm Architecture</span>
                    </div>
                    <div className={styles.telemetryItem}>
                      <span className={styles.telemetryLabel}>02 / Personal</span>
                      <span className={styles.telemetryVal}>Adaptive Rhythm</span>
                    </div>
                    <div className={styles.telemetryItem}>
                      <span className={styles.telemetryLabel}>03 / Private</span>
                      <span className={styles.telemetryVal}>Isolated &amp; PWA</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Middle Band: Futuristic Connected Node-Flow Rail */}
            <section className={`${styles.flowSection} anim-fade-up anim-delay-2`}>
              <div className={styles.railTrack}>
                <div className={styles.railLine} aria-hidden="true" />

                {/* Node 01 */}
                <div className={styles.flowColumn}>
                  <div className={styles.nodeRow}>
                    <span className={styles.nodeHex}>01</span>
                    <div className={styles.nodeMeta}>
                      <span className={styles.nodeLabel}>Baseline</span>
                      <span className={styles.nodeTitle}>Initial Assessment</span>
                    </div>
                  </div>
                  <div className={styles.connector} aria-hidden="true" />
                  <div className={styles.flowCard}>
                    <div className={styles.cardTop}>
                      <span className={styles.pillTag}>6 Stages</span>
                      <span className={`${styles.pillTag} ${styles.pillTagSoft}`}>Save &amp; Resume</span>
                    </div>
                    <p className={styles.cardDesc}>
                      Capture body metrics, lifestyle rhythm, eating habits, and safety preferences.
                    </p>
                    <div className={styles.waveWrap} aria-hidden="true">
                      <svg viewBox="0 0 220 24" width="100%" height="20" fill="none">
                        <path
                          d="M0 18 Q 35 5, 70 14 T 140 10 T 220 6"
                          stroke="#1A1C1B"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M0 18 Q 35 5, 70 14 T 140 10 T 220 6 L 220 24 L 0 24 Z"
                          fill="#E8FF47"
                          fillOpacity="0.35"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Node 02 */}
                <div className={styles.flowColumn}>
                  <div className={styles.nodeRow}>
                    <span className={styles.nodeHex}>02</span>
                    <div className={styles.nodeMeta}>
                      <span className={styles.nodeLabel}>Direction</span>
                      <span className={styles.nodeTitle}>Goal Configuration</span>
                    </div>
                  </div>
                  <div className={styles.connector} aria-hidden="true" />
                  <div className={styles.flowCard}>
                    <div className={styles.cardTop}>
                      <span className={styles.pillTag}>Safe Guardrails</span>
                      <span className={`${styles.pillTag} ${styles.pillTagSoft}`}>Multi-Metric</span>
                    </div>
                    <p className={styles.cardDesc}>
                      Configure sustainable weight, body composition, and consistency targets.
                    </p>
                    <div className={styles.waveWrap} aria-hidden="true">
                      <svg viewBox="0 0 220 24" width="100%" height="20" fill="none">
                        <polyline
                          points="0,19 38,15 74,17 110,10 148,12 184,6 220,9"
                          stroke="#1A1C1B"
                          strokeWidth="1.5"
                        />
                        <circle cx="184" cy="6" r="3" fill="#E8FF47" stroke="#1A1C1B" strokeWidth="1.2" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Node 03 */}
                <div className={styles.flowColumn}>
                  <div className={styles.nodeRow}>
                    <span className={`${styles.nodeHex} ${styles.nodeHexDark}`}>
                      <Plus size={13} />
                    </span>
                    <div className={styles.nodeMeta}>
                      <span className={styles.nodeLabel}>Progression</span>
                      <span className={styles.nodeTitle}>My Body Journey</span>
                    </div>
                  </div>
                  <div className={styles.connector} aria-hidden="true" />
                  <div className={styles.flowCard}>
                    <div className={styles.cardTop}>
                      <span className={styles.pillTag}>7 Milestones</span>
                      <span className={`${styles.pillTag} ${styles.pillTagSoft}`}>Adaptive</span>
                    </div>
                    <p className={styles.cardDesc}>
                      Persistent timeline from baseline to continuous improvement without streak resets.
                    </p>
                    <div className={styles.waveWrap} aria-hidden="true">
                      <svg viewBox="0 0 220 24" width="100%" height="20" fill="none">
                        <line x1="8" y1="12" x2="212" y2="12" stroke="#C4C7BE" strokeWidth="1.4" />
                        <circle cx="28" cy="12" r="4" fill="#1A1C1B" />
                        <circle cx="84" cy="12" r="4" fill="#E8FF47" stroke="#1A1C1B" strokeWidth="1.2" />
                        <circle cx="140" cy="12" r="3.2" fill="#FFFFFF" stroke="#8A8D89" strokeWidth="1.2" />
                        <circle cx="194" cy="12" r="3.2" fill="#FFFFFF" stroke="#8A8D89" strokeWidth="1.2" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Bottom Band: Compact Single-Line Footer */}
            <footer className={styles.footer}>
              <CentraqubeBadge variant="footer" />
              <span className={styles.footerNote}>
                Personal wellness platform · Not for medical diagnosis or treatment.
              </span>
              <div className={styles.footerLinks}>
                <Link href="/about">About</Link>
                <Link href="/login">Sign In</Link>
                <Link href="/register">Create Account</Link>
              </div>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
