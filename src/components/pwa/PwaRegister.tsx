'use client';

import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import styles from './PwaRegister.module.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'bodyflow_pwa_install_dismissed';

export function PwaRegister() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [reconnected, setReconnected] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Ensure standalone PWA never holds a stale portrait orientation lock on tablets
    try {
      if (window.screen?.orientation && typeof window.screen.orientation.unlock === 'function') {
        window.screen.orientation.unlock();
      }
    } catch {
      // Ignore on browsers that disallow orientation.unlock()
    }

    // 1. Online / Offline status tracking
    setIsOffline(!navigator.onLine);
    const onOffline = () => {
      setIsOffline(true);
      setReconnected(false);
    };
    const onOnline = () => {
      setIsOffline(false);
      setReconnected(true);
      setTimeout(() => setReconnected(false), 2600);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    // 2. Install prompt handling (Chrome / Edge / Android + iOS Safari detection)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const dismissed = localStorage.getItem(DISMISS_KEY) === '1';

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (!isStandalone && !dismissed) {
        setInstallEvent(e as BeforeInstallPromptEvent);
      }
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIos && isSafari && !isStandalone && !dismissed) {
      setShowIosHint(true);
    }

    // 3. Service Worker registration & update detection
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          if (reg.waiting) setWaitingWorker(reg.waiting);
          reg.addEventListener('updatefound', () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener('statechange', () => {
              if (next.state === 'installed' && navigator.serviceWorker.controller) {
                setWaitingWorker(next);
              }
            });
          });
        })
        .catch(() => {
          // Ignore registration errors in restricted contexts
        });

      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });
    }

    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const handleUpdate = () => {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  const handleInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallEvent(null);
    }
  };

  const dismissInstall = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
    setInstallEvent(null);
    setShowIosHint(false);
  };

  const hasToast = Boolean(waitingWorker || isOffline || reconnected || installEvent || showIosHint);
  if (!hasToast) return null;

  return (
    <div className={styles.toastWrap} role="status" aria-live="polite">
      {waitingWorker && (
        <div className={styles.pill}>
          <div className={styles.left}>
            <RefreshCw size={14} color="var(--volt)" />
            <span>New BODYFLOW update ready</span>
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.actionBtn} onClick={handleUpdate}>
              Update
            </button>
          </div>
        </div>
      )}

      {isOffline && (
        <div className={styles.pill}>
          <div className={styles.left}>
            <WifiOff size={14} color="var(--volt)" />
            <span>Offline — changes sync when reconnected</span>
          </div>
        </div>
      )}

      {reconnected && !isOffline && (
        <div className={styles.pill}>
          <div className={styles.left}>
            <Wifi size={14} color="var(--volt)" />
            <span>Back online · Synced</span>
          </div>
        </div>
      )}

      {installEvent && !waitingWorker && (
        <div className={styles.pill}>
          <div className={styles.left}>
            <Download size={14} color="var(--volt)" />
            <span>Install BODYFLOW app</span>
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.actionBtn} onClick={handleInstall}>
              Install
            </button>
            <button
              type="button"
              className={styles.dismissBtn}
              onClick={dismissInstall}
              aria-label="Dismiss install prompt"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {showIosHint && !installEvent && !waitingWorker && (
        <div className={styles.pill}>
          <div className={styles.left}>
            <span className={styles.dot} />
            <span>Install on iPhone: Tap Share → Add to Home Screen</span>
          </div>
          <button
            type="button"
            className={styles.dismissBtn}
            onClick={dismissInstall}
            aria-label="Dismiss iPhone install hint"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
