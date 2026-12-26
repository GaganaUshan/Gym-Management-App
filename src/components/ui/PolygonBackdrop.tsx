import styles from './PolygonBackdrop.module.css';

interface PolygonBackdropProps {
  variant?: 'hero' | 'subtle' | 'auth';
}

export function PolygonBackdrop({ variant = 'hero' }: PolygonBackdropProps) {
  return (
    <div className={`${styles.backdrop} ${styles[variant]}`} aria-hidden="true">
      <svg
        className={styles.svg}
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Soft pastel low-poly architectural facets */}
        <g className={styles.driftSlow}>
          <polygon
            points="980,40 1320,140 1160,390"
            fill="var(--accent-sage-soft)"
            fillOpacity="0.85"
            stroke="var(--accent-sage-border)"
            strokeWidth="1"
          />
          <polygon
            points="1160,390 1320,140 1440,360"
            fill="var(--accent-mist-soft)"
            fillOpacity="0.7"
            stroke="var(--accent-mist-border)"
            strokeWidth="1"
          />
          <polygon
            points="860,260 980,40 1160,390"
            fill="#FFFFFF"
            fillOpacity="0.65"
            stroke="var(--border-subtle)"
            strokeWidth="1"
          />
        </g>

        <g className={styles.driftReverse}>
          <polygon
            points="-40,560 220,440 310,720"
            fill="var(--accent-lavender-soft)"
            fillOpacity="0.8"
            stroke="var(--accent-lavender-border)"
            strokeWidth="1"
          />
          <polygon
            points="220,440 460,590 310,720"
            fill="var(--accent-peach-soft)"
            fillOpacity="0.65"
            stroke="var(--accent-peach-border)"
            strokeWidth="1"
          />
          <polygon
            points="-40,560 310,720 80,900"
            fill="#FFFFFF"
            fillOpacity="0.55"
            stroke="var(--border-subtle)"
            strokeWidth="1"
          />
        </g>

        {/* Minimal geometric wirelines */}
        <polyline
          points="140,120 260,80 340,175 210,220 140,120"
          stroke="var(--border-subtle)"
          strokeWidth="1"
          fill="var(--accent-peach-soft)"
          fillOpacity="0.35"
        />
        <polygon
          points="1180,620 1310,560 1380,690 1250,760"
          stroke="var(--accent-sage-border)"
          strokeWidth="1"
          fill="var(--accent-sage-soft)"
          fillOpacity="0.45"
        />
      </svg>
    </div>
  );
}
