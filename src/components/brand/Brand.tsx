import styles from './Brand.module.css';

interface BodyflowLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  framed?: boolean;
}

export function BodyflowLogo({ size = 'md', framed = true }: BodyflowLogoProps) {
  return (
    <span
      className={`${styles.logoFrame} ${styles[`logo_${size}`]} ${framed ? styles.logoFramed : ''}`}
      aria-hidden="true"
    >
      <span className={styles.logoMask} />
    </span>
  );
}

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
      <BodyflowLogo size={size} framed />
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
