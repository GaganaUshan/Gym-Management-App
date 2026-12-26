import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  GitBranch,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { BodyflowMark, CentraqubeBadge } from '@/components/brand/Brand';
import { BodyModel } from '@/components/body/BodyModel';
import { Button, Card, PolygonBackdrop, ProgressBar, StatusBadge } from '@/components/ui';
import { INITIAL_JOURNEY_STAGES } from '@/lib/types/database';
import styles from './page.module.css';

const CAPABILITIES = [
  {
    title: 'Personal Body Assessment',
    description:
      'A thoughtful multi-stage assessment capturing body metrics, habits, schedule, and safety considerations.',
    icon: Compass,
    bg: 'var(--accent-sage-soft)',
    color: 'var(--accent-sage-deep)',
  },
  {
    title: 'Realistic Goal Architecture',
    description:
      'Configure weight, body composition, or consistency goals without treating the scale as the only signal.',
    icon: Target,
    bg: 'var(--accent-lavender-soft)',
    color: '#6b5ea6',
  },
  {
    title: 'My Body Journey',
    description:
      'An interactive 7-stage progression path that preserves your milestones and adapts when life gets busy.',
    icon: GitBranch,
    bg: 'var(--accent-peach-soft)',
    color: '#a96b52',
  },
  {
    title: 'Built to Expand',
    description:
      'Architected for future Sri Lankan & global nutrition tracking, adaptive eating schedules, and activity logs.',
    icon: Layers,
    bg: 'var(--accent-mist-soft)',
    color: '#4d7894',
  },
];

export default function LandingPage() {
  return (
    <div className={styles.page}>
      {/* Navigation */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/">
            <BodyflowMark size="md" />
          </Link>

          <nav className={styles.navLinks} aria-label="Landing navigation">
            <a href="#capabilities">Capabilities</a>
            <a href="#philosophy">Philosophy</a>
            <a href="#journey">My Body Journey</a>
            <Link href="/about">About</Link>
          </nav>

          <div className={styles.headerActions}>
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="primary" size="sm">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className={styles.hero}>
        <PolygonBackdrop variant="hero" />

        <div className={styles.heroInner}>
          <div className={`${styles.heroCopy} anim-fade-up`}>
            <CentraqubeBadge variant="pill" />

            <h1 className={styles.heroTitle}>
              Understand Your Body.
              <br />
              <span className={styles.heroAccent}>Build Your Balance.</span>
            </h1>

            <p className={styles.heroSubtitle}>
              BODYFLOW helps you understand your body, define realistic goals, and develop a calmer,
              more structured approach to your personal wellness journey.
            </p>

            <div className={styles.heroCtas}>
              <Link href="/register">
                <Button variant="primary" size="lg">
                  <span>Get Started</span>
                  <ArrowRight size={16} />
                </Button>
              </Link>
              <a href="#capabilities">
                <Button variant="secondary" size="lg">
                  Discover BODYFLOW
                </Button>
              </a>
            </div>

            <div className={styles.heroHighlights}>
              <span className={styles.heroHighlightItem}>
                <ShieldCheck size={14} color="var(--accent-sage-deep)" />
                Private by design
              </span>
              <span className={styles.heroHighlightItem}>
                <Sparkles size={14} color="var(--accent-lavender)" />
                Mobile-first PWA
              </span>
            </div>
          </div>

          <div className={`${styles.heroVisualCard} anim-fade-up anim-delay-2`}>
            <BodyModel defaultVariant="female" />
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className={`${styles.section} ${styles.sectionAlt}`}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionHead}>
            <span className={styles.eyebrow}>Core Capabilities</span>
            <h2 className={styles.sectionTitle}>Designed around real life, not rigid templates.</h2>
            <p className={styles.sectionDesc}>
              Instead of overwhelming dashboards or generic routines, BODYFLOW builds a clear
              foundation around your measurements, schedule, and preferences.
            </p>
          </div>

          <div className={styles.capGrid}>
            {CAPABILITIES.map(({ title, description, icon: Icon, bg, color }) => (
              <Card key={title} interactive padding="lg" className={styles.capCard}>
                <div className={styles.capIcon} style={{ background: bg, color }}>
                  <Icon size={19} />
                </div>
                <h3 className={styles.capTitle}>{title}</h3>
                <p className={styles.capText}>{description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Philosophy & Dashboard Preview */}
      <section id="philosophy" className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.splitGrid}>
            <div className={styles.sectionHead} style={{ marginBottom: 0 }}>
              <span className={styles.eyebrow}>Personalisation Philosophy</span>
              <h2 className={styles.sectionTitle}>
                Clarity over clutter. Consistency over perfection.
              </h2>
              <p className={styles.sectionDesc}>
                Missing a day never erases your progress. BODYFLOW adapts to your wake-up rhythm,
                cultural food preferences, and realistic commitment level — keeping wellness calm,
                honest, and sustainable.
              </p>
              <div style={{ marginTop: '0.75rem' }}>
                <Link href="/about">
                  <Button variant="secondary" size="md">
                    Read our philosophy
                  </Button>
                </Link>
              </div>
            </div>

            <div className={styles.previewFrame} aria-label="BODYFLOW dashboard preview">
              <div className={styles.previewTop}>
                <div>
                  <span className={styles.eyebrow}>Dashboard Preview</span>
                  <h3 style={{ fontSize: '1.05rem', marginTop: 2 }}>Personal Overview</h3>
                </div>
                <StatusBadge tone="in_progress">Stage 01 Active</StatusBadge>
              </div>

              <div className={styles.previewStats}>
                <div className={styles.previewStat}>
                  <span className={styles.previewStatLabel}>Assessment</span>
                  <span className={`${styles.previewStatVal} tabular-nums`}>6 Stages</span>
                </div>
                <div className={styles.previewStat}>
                  <span className={styles.previewStatLabel}>Journey Path</span>
                  <span className={`${styles.previewStatVal} tabular-nums`}>7 Milestones</span>
                </div>
                <div className={styles.previewStat}>
                  <span className={styles.previewStatLabel}>Units</span>
                  <span className={styles.previewStatVal}>Metric / Imp</span>
                </div>
              </div>

              <Card tint="sage" padding="sm">
                <ProgressBar value={28} label="My Body Journey Foundation" />
              </Card>

              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                No fabricated metrics — your personal workspace populates directly from your own
                assessment, goals, and measurements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* My Body Journey */}
      <section id="journey" className={`${styles.section} ${styles.sectionAlt}`}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionHead}>
            <span className={styles.eyebrow}>Signature Feature</span>
            <h2 className={styles.sectionTitle}>My Body Journey</h2>
            <p className={styles.sectionDesc}>
              A structured 7-stage progression workflow guiding you from initial understanding to
              continuous improvement — unlocking step by step as you move forward.
            </p>
          </div>

          <div className={styles.journeyList}>
            {INITIAL_JOURNEY_STAGES.map((stage) => (
              <div key={stage.stageKey} className={styles.journeyItem}>
                <div
                  className={styles.stageHex}
                  style={{
                    background:
                      stage.stageNumber <= 2
                        ? 'var(--accent-sage-soft)'
                        : 'var(--accent-lavender-soft)',
                    color: stage.stageNumber <= 2 ? 'var(--accent-sage-deep)' : '#6b5ea6',
                  }}
                >
                  0{stage.stageNumber}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '0.25rem',
                    }}
                  >
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{stage.title}</h3>
                    <StatusBadge tone={stage.phaseAvailable ? 'in_progress' : 'coming_soon'}>
                      {stage.phaseAvailable ? 'Core Stage' : 'Roadmap'}
                    </StatusBadge>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {stage.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CENTRAQUBE Section */}
      <section className={styles.section}>
        <div className={styles.sectionInner}>
          <div className={styles.cqBand}>
            <div style={{ maxWidth: 620, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <CentraqubeBadge variant="inline" />
              <div className={styles.cqWordmark}>CENTRAQUBE</div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', lineHeight: 1.65 }}>
                BODYFLOW is crafted under CENTRAQUBE with a focus on thoughtful architecture,
                minimalist interfaces, and long-term human utility.
              </p>
            </div>
            <Link href="/about">
              <Button variant="secondary" size="md">
                About BODYFLOW &amp; CENTRAQUBE
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerRow}>
            <BodyflowMark size="sm" showTagline />
            <div className={styles.footerLinks}>
              <Link href="/about">About</Link>
              <Link href="/login">Sign In</Link>
              <Link href="/register">Create Account</Link>
            </div>
          </div>

          <div className={styles.footerNote}>
            <span>
              BODYFLOW is a personal wellness management system and does not provide medical
              diagnosis or treatment.
            </span>
            <CentraqubeBadge variant="footer" />
          </div>
        </div>
      </footer>
    </div>
  );
}
