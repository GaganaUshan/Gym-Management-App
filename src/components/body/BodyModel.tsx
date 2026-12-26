'use client';

import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import type { BodyModelVariant } from '@/lib/types/database';
import styles from './BodyModel.module.css';

interface BodyModelProps {
  defaultVariant?: BodyModelVariant;
  compact?: boolean;
  showControls?: boolean;
  showDisclaimer?: boolean;
  onVariantChange?: (variant: BodyModelVariant) => void;
}

export function BodyModel({
  defaultVariant = 'female',
  compact = false,
  showControls = true,
  showDisclaimer = true,
  onVariantChange,
}: BodyModelProps) {
  const [variant, setVariant] = useState<BodyModelVariant>(defaultVariant);
  const [view, setView] = useState<'front' | 'back'>('front');
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleVariant = (next: BodyModelVariant) => {
    setVariant(next);
    onVariantChange?.(next);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -ny * 6, y: nx * 10 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  return (
    <div className={`${styles.wrapper} ${compact ? styles.compact : ''}`}>
      {showControls && (
        <div className={styles.controls}>
          <div className={styles.segmented} role="group" aria-label="Body representation">
            <button
              type="button"
              className={`${styles.segBtn} ${variant === 'female' ? styles.segActive : ''}`}
              onClick={() => handleVariant('female')}
            >
              Female
            </button>
            <button
              type="button"
              className={`${styles.segBtn} ${variant === 'male' ? styles.segActive : ''}`}
              onClick={() => handleVariant('male')}
            >
              Male
            </button>
          </div>

          <button
            type="button"
            className={styles.viewToggle}
            onClick={() => setView((v) => (v === 'front' ? 'back' : 'front'))}
            aria-label="Toggle front and back view"
          >
            <RotateCw size={13} />
            <span>{view === 'front' ? 'Front' : 'Back'}</span>
          </button>
        </div>
      )}

      <div
        className={styles.stage}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
      >
        {/* Subtle studio polygon ring */}
        <svg className={styles.stageRing} viewBox="0 0 260 360" fill="none" aria-hidden="true">
          <polygon
            points="130,14 238,76 238,284 130,346 22,284 22,76"
            stroke="var(--border-subtle)"
            strokeWidth="1"
            fill="var(--bg-canvas)"
            fillOpacity="0.6"
          />
          <polygon
            points="130,36 218,88 218,272 130,324 42,272 42,88"
            stroke="var(--accent-sage-border)"
            strokeWidth="1"
            strokeDasharray="3 4"
            fill="none"
          />
        </svg>

        <div
          className={styles.figurePlane}
          style={{
            transform: `perspective(800px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
        >
          {variant === 'female' ? (
            <FemaleFacetedFigure view={view} />
          ) : (
            <MaleFacetedFigure view={view} />
          )}
        </div>

        <div className={styles.floorShadow} aria-hidden="true" />
      </div>

      {showDisclaimer && (
        <p className={styles.disclaimer}>
          Illustrative anatomical representation only — not a medical body scan or predicted
          physical outcome.
        </p>
      )}
    </div>
  );
}

function FemaleFacetedFigure({ view }: { view: 'front' | 'back' }) {
  const isBack = view === 'back';
  return (
    <svg
      viewBox="0 0 200 360"
      className={styles.figureSvg}
      role="img"
      aria-label={`Illustrative faceted female body representation (${view} view)`}
    >
      <defs>
        <linearGradient id="alabasterLight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#ECEEF2" />
          <stop offset="100%" stopColor="#D7DCE3" />
        </linearGradient>
        <linearGradient id="alabasterMid" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F4F5F7" />
          <stop offset="100%" stopColor="#CFD5DE" />
        </linearGradient>
        <linearGradient id="alabasterShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DFE3EA" />
          <stop offset="100%" stopColor="#C1C8D3" />
        </linearGradient>
      </defs>

      {/* Head (faceted polyhedron) */}
      <polygon points="100,18 113,26 111,45 100,52 89,45 87,26" fill="url(#alabasterLight)" stroke="#CBD1DB" strokeWidth="0.9" />
      <polygon points="100,18 113,26 100,35" fill="#FFFFFF" fillOpacity="0.85" />
      <polygon points="100,35 111,45 100,52" fill="#D5DBE4" fillOpacity="0.65" />

      {/* Neck */}
      <polygon points="94,51 106,51 108,65 92,65" fill="url(#alabasterShade)" stroke="#CBD1DB" strokeWidth="0.8" />

      {/* Upper torso & shoulders */}
      <polygon points="100,64 128,72 121,116 100,122 79,116 72,72" fill="url(#alabasterLight)" stroke="#C6CDD8" strokeWidth="0.9" />
      <polygon points="100,64 128,72 100,96" fill="#FFFFFF" fillOpacity="0.8" />
      <polygon points="100,64 72,72 100,96" fill="url(#alabasterMid)" fillOpacity="0.85" />
      <polygon points="100,96 121,116 100,122" fill={isBack ? '#D2D8E2' : '#E7EBF0'} />
      <polygon points="100,96 79,116 100,122" fill={isBack ? '#C9D0DC' : '#DCE1E9'} />

      {/* Waist & pelvis (balanced natural proportions) */}
      <polygon points="79,116 100,122 121,116 116,142 100,147 84,142" fill="url(#alabasterMid)" stroke="#C6CDD8" strokeWidth="0.9" />
      <polygon points="84,142 100,147 116,142 126,174 100,188 74,174" fill="url(#alabasterLight)" stroke="#C6CDD8" strokeWidth="0.9" />
      <polygon points="100,147 126,174 100,188" fill="#DCE1E9" fillOpacity="0.7" />

      {/* Left arm */}
      <polygon points="72,72 60,78 52,130 62,132 74,94" fill="url(#alabasterMid)" stroke="#C6CDD8" strokeWidth="0.85" />
      <polygon points="52,130 62,132 54,186 46,184" fill="url(#alabasterShade)" stroke="#C6CDD8" strokeWidth="0.85" />

      {/* Right arm */}
      <polygon points="128,72 140,78 148,130 138,132 126,94" fill="url(#alabasterLight)" stroke="#C6CDD8" strokeWidth="0.85" />
      <polygon points="148,130 138,132 146,186 154,184" fill="url(#alabasterMid)" stroke="#C6CDD8" strokeWidth="0.85" />

      {/* Left leg */}
      <polygon points="74,174 99,188 94,256 76,256" fill="url(#alabasterMid)" stroke="#C6CDD8" strokeWidth="0.9" />
      <polygon points="76,256 94,256 89,330 78,330" fill="url(#alabasterShade)" stroke="#C6CDD8" strokeWidth="0.9" />
      <polygon points="78,330 89,330 92,340 73,340" fill="#CFD5DF" stroke="#C0C7D3" strokeWidth="0.8" />

      {/* Right leg */}
      <polygon points="126,174 101,188 106,256 124,256" fill="url(#alabasterLight)" stroke="#C6CDD8" strokeWidth="0.9" />
      <polygon points="124,256 106,256 111,330 122,330" fill="url(#alabasterMid)" stroke="#C6CDD8" strokeWidth="0.9" />
      <polygon points="111,330 122,330 127,340 108,340" fill="#DCE1E9" stroke="#C0C7D3" strokeWidth="0.8" />

      {/* Subtle architectural symmetry spine / centerline */}
      <line x1="100" y1="54" x2="100" y2="186" stroke={isBack ? '#9EB6A9' : '#B8C0CC'} strokeWidth="1" strokeDasharray="2 3" />
      <circle cx="100" cy="96" r="2.6" fill="var(--accent-sage)" />
      <circle cx="100" cy="147" r="2.6" fill="var(--accent-lavender)" />
    </svg>
  );
}

function MaleFacetedFigure({ view }: { view: 'front' | 'back' }) {
  const isBack = view === 'back';
  return (
    <svg
      viewBox="0 0 200 360"
      className={styles.figureSvg}
      role="img"
      aria-label={`Illustrative faceted male body representation (${view} view)`}
    >
      <defs>
        <linearGradient id="mAlabasterLight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#ECEEF2" />
          <stop offset="100%" stopColor="#D5DBE3" />
        </linearGradient>
        <linearGradient id="mAlabasterMid" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F3F5F8" />
          <stop offset="100%" stopColor="#CCD3DD" />
        </linearGradient>
        <linearGradient id="mAlabasterShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DDE2E9" />
          <stop offset="100%" stopColor="#BFC7D3" />
        </linearGradient>
      </defs>

      {/* Head */}
      <polygon points="100,16 114,25 112,46 100,53 88,46 86,25" fill="url(#mAlabasterLight)" stroke="#C6CDD8" strokeWidth="0.9" />
      <polygon points="100,16 114,25 100,35" fill="#FFFFFF" fillOpacity="0.85" />
      <polygon points="100,35 112,46 100,53" fill="#D5DBE4" fillOpacity="0.65" />

      {/* Neck */}
      <polygon points="92,51 108,51 111,66 89,66" fill="url(#mAlabasterShade)" stroke="#C6CDD8" strokeWidth="0.85" />

      {/* Broad natural shoulders & chest */}
      <polygon points="100,64 136,72 126,122 100,127 74,122 64,72" fill="url(#mAlabasterLight)" stroke="#C2C9D5" strokeWidth="0.9" />
      <polygon points="100,64 136,72 100,98" fill="#FFFFFF" fillOpacity="0.82" />
      <polygon points="100,64 64,72 100,98" fill="url(#mAlabasterMid)" fillOpacity="0.85" />
      <polygon points="100,98 126,122 100,127" fill={isBack ? '#CFD6E0' : '#E5E9EF'} />
      <polygon points="100,98 74,122 100,127" fill={isBack ? '#C7CED9' : '#DAE0E8'} />

      {/* Midsection & hips */}
      <polygon points="74,122 100,127 126,122 121,154 100,158 79,154" fill="url(#mAlabasterMid)" stroke="#C2C9D5" strokeWidth="0.9" />
      <polygon points="79,154 100,158 121,154 123,182 100,192 77,182" fill="url(#mAlabasterLight)" stroke="#C2C9D5" strokeWidth="0.9" />

      {/* Left arm */}
      <polygon points="64,72 52,80 46,134 58,136 70,96" fill="url(#mAlabasterMid)" stroke="#C2C9D5" strokeWidth="0.85" />
      <polygon points="46,134 58,136 51,192 41,190" fill="url(#mAlabasterShade)" stroke="#C2C9D5" strokeWidth="0.85" />

      {/* Right arm */}
      <polygon points="136,72 148,80 154,134 142,136 130,96" fill="url(#mAlabasterLight)" stroke="#C2C9D5" strokeWidth="0.85" />
      <polygon points="154,134 142,136 149,192 159,190" fill="url(#mAlabasterMid)" stroke="#C2C9D5" strokeWidth="0.85" />

      {/* Left leg */}
      <polygon points="77,182 99,192 94,260 75,260" fill="url(#mAlabasterMid)" stroke="#C2C9D5" strokeWidth="0.9" />
      <polygon points="75,260 94,260 90,332 77,332" fill="url(#mAlabasterShade)" stroke="#C2C9D5" strokeWidth="0.9" />
      <polygon points="77,332 90,332 93,342 71,342" fill="#CFD5DF" stroke="#BCC4D0" strokeWidth="0.8" />

      {/* Right leg */}
      <polygon points="123,182 101,192 106,260 125,260" fill="url(#mAlabasterLight)" stroke="#C2C9D5" strokeWidth="0.9" />
      <polygon points="125,260 106,260 110,332 123,332" fill="url(#mAlabasterMid)" stroke="#C2C9D5" strokeWidth="0.9" />
      <polygon points="110,332 123,332 129,342 107,342" fill="#DCE1E9" stroke="#BCC4D0" strokeWidth="0.8" />

      {/* Subtle architectural symmetry spine / centerline */}
      <line x1="100" y1="54" x2="100" y2="190" stroke={isBack ? '#9EB6A9' : '#B8C0CC'} strokeWidth="1" strokeDasharray="2 3" />
      <circle cx="100" cy="98" r="2.6" fill="var(--accent-sage)" />
      <circle cx="100" cy="158" r="2.6" fill="var(--accent-mist)" />
    </svg>
  );
}
