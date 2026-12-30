'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Utensils,
  Activity,
  TrendingUp,
  User,
  GitBranch,
  Target,
  ClipboardList,
  LogOut,
  Menu,
  X,
  Info,
  Sun,
  Moon,
} from 'lucide-react';
import { BodyflowMark, CentraqubeBadge } from '@/components/brand/Brand';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { resolveActiveAvatar } from '@/lib/avatars';
import { updateUserPreferences } from '@/services/userService';
import styles from './AppShell.module.css';

const TOP_PILLS = [
  { href: '/home', label: 'Overview', icon: Home },
  { href: '/journey', label: 'Journey', icon: GitBranch },
  { href: '/onboarding', label: 'Assessment', icon: ClipboardList },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
  { href: '/nutrition', label: 'Nutrition', icon: Utensils },
  { href: '/activity', label: 'Activity', icon: Activity },
];

const MOBILE_QUICK_RAIL = [
  { href: '/journey', label: 'Journey', icon: GitBranch },
  { href: '/onboarding', label: 'Assessment', icon: ClipboardList },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/about', label: 'About', icon: Info },
];

const MOBILE_DOCK = [
  { href: '/home', label: 'Home', icon: Home },
  { href: '/nutrition', label: 'Nutrition', icon: Utensils },
  { href: '/activity', label: 'Activity', icon: Activity },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
  { href: '/profile', label: 'Profile', icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { firebaseUser, profile, logout } = useAuth();
  const { theme, setTheme, avatarId, customAvatar } = useTheme();
  const selectedAvatar = resolveActiveAvatar(avatarId, customAvatar);
  const [sheetOpen, setSheetOpen] = useState(false);

  const isRegistered = Boolean(profile?.onboardingCompleted);
  const resolvedTopPills = TOP_PILLS.map((item) =>
    item.href === '/onboarding' && isRegistered ? { ...item, label: 'User Info' } : item
  );
  const resolvedMobileRail = MOBILE_QUICK_RAIL.map((item) =>
    item.href === '/onboarding' && isRegistered ? { ...item, label: 'User Info' } : item
  );

  const handleToggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    if (firebaseUser) {
      updateUserPreferences(firebaseUser.uid, { themeMode: next }).catch(() => {});
    }
  };

  // Close mobile sheet on route change
  useEffect(() => {
    setSheetOpen(false);
  }, [pathname]);

  const handleSignOut = async () => {
    setSheetOpen(false);
    await logout();
    router.push('/');
  };

  return (
    <div className={styles.viewport}>
      <div className={styles.frame}>
        {/* Futuristic Graphite Top Chrome Bar (iOS safe-area aware) */}
        <header className={styles.chromeBar}>
          <div className={styles.brandTab}>
            <Link href="/home" className={styles.brandLink}>
              <BodyflowMark size="sm" />
            </Link>
          </div>

          <nav className={styles.topPills} aria-label="Workspace navigation">
            {resolvedTopPills.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`${styles.chromePill} ${active ? styles.chromePillActive : ''}`}
                >
                  <Icon size={14} strokeWidth={2} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className={styles.chromeRight}>
            <button
              type="button"
              onClick={handleToggleTheme}
              className={styles.chromeIconBtn}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <Link
              href="/profile"
              className={`${styles.profileChip} ${pathname === '/profile' ? styles.profileChipActive : ''}`}
              title="Profile & Settings"
            >
              <span className={styles.avatarHex}>
                {selectedAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedAvatar.image}
                    alt={selectedAvatar.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
                  />
                ) : (
                  (profile?.fullName || 'B').charAt(0).toUpperCase()
                )}
              </span>
              <span className={styles.profileName}>
                {(profile?.fullName || 'Member').split(' ')[0]}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setSheetOpen((v) => !v)}
              className={`${styles.chromeIconBtn} ${styles.mobileMenuBtn}`}
              aria-label={sheetOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={sheetOpen}
            >
              {sheetOpen ? <X size={17} /> : <Menu size={17} />}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className={`${styles.chromeIconBtn} ${styles.desktopSignOut}`}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </header>

        {/* Sculpted Warm Stone Canvas */}
        <main className={styles.canvas}>
          {/* Mobile Horizontal Quick-Access Rail (1-tap access to Journey, Assessment, Goals) */}
          <nav className={styles.mobileQuickRail} aria-label="Quick sections">
            {resolvedMobileRail.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`${styles.quickPill} ${active ? styles.quickPillActive : ''}`}
                >
                  <Icon size={13} strokeWidth={2} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className={styles.canvasInner}>{children}</div>

          <footer className={styles.canvasFooter}>
            <Link href="/about" className={styles.footerLink}>
              About BODYFLOW
            </Link>
            <CentraqubeBadge variant="footer" />
          </footer>
        </main>
      </div>

      {/* iOS-Style Slide-Up Quick Navigation Sheet (Mobile) */}
      {sheetOpen && (
        <div
          className={styles.sheetBackdrop}
          onClick={() => setSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className={`${styles.sheetPanel} anim-sheet-up`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.sheetHandle} aria-hidden="true" />
            <div className={styles.sheetHeader}>
              <div>
                <span className={styles.sheetLabel}>Navigation</span>
                <strong className={styles.sheetTitle}>{profile?.fullName || 'BODYFLOW'}</strong>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className={styles.sheetClose}
                aria-label="Close navigation menu"
              >
                <X size={16} />
              </button>
            </div>

            <div className={styles.sheetGrid}>
              {[...resolvedTopPills, { href: '/profile', label: 'Profile', icon: User }, { href: '/about', label: 'About', icon: Info }].map(
                ({ href, label, icon: Icon }) => {
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`${styles.sheetItem} ${active ? styles.sheetItemActive : ''}`}
                    >
                      <span className={styles.sheetHex}>
                        <Icon size={16} />
                      </span>
                      <span>{label}</span>
                    </Link>
                  );
                }
              )}
            </div>

            <button type="button" onClick={handleSignOut} className={styles.sheetSignOut}>
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Frosted Bottom Pill Dock (Apple iOS Home-Indicator Safe) */}
      <nav className={styles.floatingDock} aria-label="Primary mobile navigation">
        {MOBILE_DOCK.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`${styles.dockItem} ${active ? styles.dockItemActive : ''}`}
            >
              <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
