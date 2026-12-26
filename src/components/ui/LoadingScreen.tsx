'use client';

import React, { useEffect, useState } from 'react';
import { BodyflowLogo, CentraqubeBadge } from '@/components/brand/Brand';
import { PolygonBackdrop } from '@/components/ui/PolygonBackdrop';
import styles from './LoadingScreen.module.css';

interface LoadingScreenProps {
  message?: string;
  hidden?: boolean;
}

export function LoadingScreen({
  message = 'Preparing your personal space...',
  hidden = false,
}: LoadingScreenProps) {
  return (
    <div
      className={`${styles.overlay} ${hidden ? styles.overlayHidden : ''}`}
      role="status"
      aria-live="polite"
      aria-busy={!hidden}
    >
      <div className={styles.panel}>
        <PolygonBackdrop variant="subtle" />

        <div aria-hidden="true" />

        <div className={styles.center}>
          <div className={styles.orbStage}>
            <div className={styles.pulseGlow} aria-hidden="true" />
            <svg className={styles.hexRing} viewBox="0 0 160 160" fill="none" aria-hidden="true">
              <polygon
                points="80,6 144,43 144,117 80,154 16,117 16,43"
                stroke="var(--line-strong)"
                strokeWidth="1.2"
                strokeDasharray="6 6"
              />
              <polygon
                points="80,18 134,49 134,111 80,142 26,111 26,49"
                stroke="var(--volt)"
                strokeWidth="1.5"
                strokeOpacity="0.8"
              />
            </svg>
            <div className={styles.logoWrap}>
              <BodyflowLogo size="xl" framed />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <h1 className={styles.wordmark}>BODYFLOW</h1>
            <p className={styles.message}>{message}</p>
          </div>

          <div className={styles.loaderTrack} aria-hidden="true">
            <div className={styles.loaderBar} />
          </div>
        </div>

        <div className={styles.footer}>
          <CentraqubeBadge variant="footer" />
        </div>
      </div>
    </div>
  );
}

const SPLASH_KEY = 'bodyflow_splash_shown';

export function AppSplash() {
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_KEY) === '1') {
        setVisible(false);
        setMounted(false);
        return;
      }
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {
      // ignore sessionStorage errors
    }

    const fadeTimer = setTimeout(() => setVisible(false), 850);
    const removeTimer = setTimeout(() => setMounted(false), 1250);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!mounted) return null;

  return (
    <LoadingScreen
      message="Understand your body. Build your balance."
      hidden={!visible}
    />
  );
}
