import styles from './Brand.module.css';

interface BodyflowMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  tone?: 'dark' | 'light';
}

export function BodyflowMark({
  size = 'md',
  showTagline = false,
  tone = 'dark',
}: BodyflowMarkProps) {
  return (
    <div className={`${styles.markWrap} ${styles[size]} ${styles[`tone_${tone}`]}`}>
      <span className={styles.polygonEmblem} aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none" className={styles.emblemSvg}>
          <polygon
            points="18,2 32,10 32,26 18,34 4,26 4,10"
            fill={tone === 'light' ? '#252726' : '#E8FF47'}
            stroke={tone === 'light' ? '#E8FF47' : '#1A1C1B'}
            strokeWidth="1.5"
          />
          <polygon
            points="18,2 32,10 18,18 4,10"
            fill="#FFFFFF"
            fillOpacity={tone === 'light' ? '0.12' : '0.45'}
          />
          <circle cx="18" cy="18" r="3.2" fill={tone === 'light' ? '#E8FF47' : '#1A1C1B'} />
        </svg>
      </span>
      <div className={styles.wordmarkGroup}>
        <span className={styles.wordmark}>BODYFLOW</span>
        {showTagline && <span className={styles.tagline}>Personal Body System</span>}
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
