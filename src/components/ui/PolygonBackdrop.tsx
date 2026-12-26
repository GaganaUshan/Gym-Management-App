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
        {/* Ultra-minimalist architectural polygon facets & precision circuit hairlines */}
        <g className={styles.driftSlow}>
          <polygon
            points="1060,60 1340,150 1190,370"
            fill="#F7F8F4"
            fillOpacity="0.65"
            stroke="#CFD2C9"
            strokeWidth="1"
          />
          <polygon
            points="1190,370 1340,150 1460,340"
            fill="#E8FF47"
            fillOpacity="0.16"
            stroke="#CFD2C9"
            strokeWidth="1"
          />
        </g>

        <g className={styles.driftReverse}>
          <polygon
            points="-40,580 180,470 260,720"
            fill="#F7F8F4"
            fillOpacity="0.55"
            stroke="#CFD2C9"
            strokeWidth="1"
          />
          <polygon
            points="180,470 380,610 260,720"
            fill="#ECE9F7"
            fillOpacity="0.45"
            stroke="#CFD2C9"
            strokeWidth="1"
          />
        </g>

        {/* Precision horizontal & angled rail lines inspired by futuristic medical/wellness HUDs */}
        <path
          d="M 0 210 H 240 L 280 250 H 520"
          stroke="#C9CCC3"
          strokeWidth="1"
          fill="none"
        />
        <circle cx="240" cy="210" r="3" fill="#E8FF47" stroke="#1A1C1B" strokeWidth="1" />
        <path
          d="M 1440 660 H 1180 L 1140 620 H 920"
          stroke="#C9CCC3"
          strokeWidth="1"
          fill="none"
        />
        <circle cx="1180" cy="660" r="3" fill="#1A1C1B" />
      </svg>
    </div>
  );
}
