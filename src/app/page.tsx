import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { BodyflowMark, CentraqubeBadge } from '@/components/brand/Brand';
import { Button, PolygonBackdrop } from '@/components/ui';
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
            <a href="#flow" className={styles.navPill}>
              System Flow
            </a>
            <a href="#principles" className={styles.navPill}>
              Philosophy
            </a>
            <Link href="/about" className={styles.navPill}>
              About
            </Link>
          </nav>

          <div className={styles.chromeActions}>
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

        {/* Sculpted Warm Stone Canvas */}
        <main className={styles.canvas}>
          <PolygonBackdrop variant="hero" />

          <div className={styles.inner}>
            {/* Minimalist Hero */}
            <section className={`${styles.hero} anim-fade-up`}>
              <CentraqubeBadge variant="pill" />

              <h1 className={styles.heroTitle}>
                Understand Your Body.
                <br />
                <span className={styles.heroMuted}>Build Your Balance.</span>
              </h1>

              <p className={styles.heroSub}>
                A calm, structured personal body and wellness system. Define realistic goals, follow
                your interactive journey, and move at a pace built for real life.
              </p>

              <div className={styles.heroActions}>
                <Link href="/register">
                  <Button variant="primary" size="lg">
                    <span>Get Started</span>
                    <ArrowRight size={16} />
                  </Button>
                </Link>
                <a href="#flow">
                  <Button variant="secondary" size="lg">
                    Discover BODYFLOW
                  </Button>
                </a>
              </div>
            </section>

            {/* Futuristic Connected Node-Flow Preview (No cluttered cards or 2D body graphic) */}
            <section id="flow" className={`${styles.flowSection} anim-fade-up anim-delay-2`}>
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
                      Capture your body metrics, daily rhythm, food culture, and safety preferences
                      at your own pace.
                    </p>
                    <div className={styles.waveWrap} aria-hidden="true">
                      <svg viewBox="0 0 220 32" width="100%" height="28" fill="none">
                        <path
                          d="M0 22 Q 35 8, 70 18 T 140 14 T 220 10"
                          stroke="#1A1C1B"
                          strokeWidth="1.6"
                        />
                        <path
                          d="M0 22 Q 35 8, 70 18 T 140 14 T 220 10 L 220 32 L 0 32 Z"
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
                      Configure sustainable targets across weight, composition, and consistency —
                      never scale-only.
                    </p>
                    <div className={styles.waveWrap} aria-hidden="true">
                      <svg viewBox="0 0 220 32" width="100%" height="28" fill="none">
                        <polyline
                          points="0,24 38,20 74,22 110,14 148,16 184,9 220,12"
                          stroke="#1A1C1B"
                          strokeWidth="1.6"
                        />
                        <circle cx="184" cy="9" r="3.5" fill="#E8FF47" stroke="#1A1C1B" strokeWidth="1.2" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Node 03 */}
                <div className={styles.flowColumn}>
                  <div className={styles.nodeRow}>
                    <span className={`${styles.nodeHex} ${styles.nodeHexDark}`}>
                      <Plus size={15} />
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
                      A persistent timeline from baseline to continuous improvement. Missing a day
                      never resets your progress.
                    </p>
                    <div className={styles.waveWrap} aria-hidden="true">
                      <svg viewBox="0 0 220 32" width="100%" height="28" fill="none">
                        <line x1="8" y1="16" x2="212" y2="16" stroke="#C4C7BE" strokeWidth="1.5" />
                        <circle cx="28" cy="16" r="5" fill="#1A1C1B" />
                        <circle cx="84" cy="16" r="5" fill="#E8FF47" stroke="#1A1C1B" strokeWidth="1.2" />
                        <circle cx="140" cy="16" r="4" fill="#FFFFFF" stroke="#8A8D89" strokeWidth="1.2" />
                        <circle cx="194" cy="16" r="4" fill="#FFFFFF" stroke="#8A8D89" strokeWidth="1.2" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Quiet 3-Pillar Philosophy */}
            <section id="principles" className={styles.pillars}>
              <div className={styles.pillarItem}>
                <span className={styles.pillarNum}>01 / MINIMAL</span>
                <h2 className={styles.pillarTitle}>Calm by architecture</h2>
                <p className={styles.pillarDesc}>
                  Zero visual noise, zero fabricated metrics. Every surface exists to clarify your
                  next step.
                </p>
              </div>

              <div className={styles.pillarItem}>
                <span className={styles.pillarNum}>02 / PERSONAL</span>
                <h2 className={styles.pillarTitle}>Built for your rhythm</h2>
                <p className={styles.pillarDesc}>
                  Architected for real schedules and Sri Lankan &amp; global food culture — never
                  generic imported templates.
                </p>
              </div>

              <div className={styles.pillarItem}>
                <span className={styles.pillarNum}>03 / PRIVATE</span>
                <h2 className={styles.pillarTitle}>Isolated &amp; portable</h2>
                <p className={styles.pillarDesc}>
                  Protected by user-scoped Firestore rules with one-click JSON export and offline
                  PWA support.
                </p>
              </div>
            </section>

            {/* Quiet Footer */}
            <footer className={styles.footer}>
              <div className={styles.footerRow}>
                <CentraqubeBadge variant="inline" />
                <div className={styles.footerLinks}>
                  <Link href="/about">About</Link>
                  <Link href="/login">Sign In</Link>
                  <Link href="/register">Create Account</Link>
                </div>
              </div>
              <p className={styles.footerNote}>
                BODYFLOW is a personal wellness management system developed by CENTRAQUBE and does
                not provide medical diagnosis or treatment.
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
