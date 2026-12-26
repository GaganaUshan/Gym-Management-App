import styles from './Brand.module.css';

interface BodyflowMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function BodyflowMark({ size = 'md', showTagline = false }: BodyflowMarkProps) {
  return (
    <div className={`${styles.markWrap} ${styles[size]}`}>
      <span className={styles.polygonEmblem} aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none" className={styles.emblemSvg}>
          <polygon
            points="18,2 32,10 32,26 18,34 4,26 4,10"
            fill="var(--accent-sage-soft)"
            stroke="var(--accent-sage)"
            strokeWidth="1.5"
          />
          <polygon
            points="18,2 32,10 18,18 4,10"
            fill="var(--accent-lavender-soft)"
            fillOpacity="0.85"
          />
          <polygon
            points="18,18 32,26 18,34"
            fill="var(--accent-sage)"
            fillOpacity="0.28"
          />
          <circle cx="18" cy="18" r="3" fill="var(--accent-sage-deep)" />
        </svg>
      </span>
      <div className={styles.wordmarkGroup}>
        <span className={styles.wordmark}>BODYFLOW</span>
        {showTagline && (
          <span className={styles.tagline}>Personal Body &amp; Wellness</span>
        )}
      </div>
    </div>
  );
}

interface CentraqubeBadgeProps {
  variant?: 'inline' | 'pill' | 'footer';
}

export function CentraqubeBadge({ variant = 'pill' }: CentraqubeBadgeProps) {
  return (
    <span className={`${styles.centraqube} ${styles[`cq_${variant}`]}`}>
      <span className={styles.cqDot} aria-hidden="true" />
      <span>A CENTRAQUBE PRODUCT</span>
    </span>
  );
}
