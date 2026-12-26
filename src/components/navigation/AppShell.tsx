'use client';

import React from 'react';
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
} from 'lucide-react';
import { BodyflowMark, CentraqubeBadge } from '@/components/brand/Brand';
import { useAuth } from '@/context/AuthContext';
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
  const { profile, logout } = useAuth();

  const handleSignOut = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className={styles.viewport}>
      <div className={styles.frame}>
        {/* Futuristic Graphite Top Chrome Bar (Inspired by reference) */}
        <header className={styles.chromeBar}>
          <div className={styles.brandTab}>
            <Link href="/home" className={styles.brandLink}>
              <BodyflowMark size="sm" />
            </Link>
          </div>

          <nav className={styles.topPills} aria-label="Workspace navigation">
            {TOP_PILLS.map(({ href, label, icon: Icon }) => {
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
            <Link
              href="/profile"
              className={`${styles.profileChip} ${pathname === '/profile' ? styles.profileChipActive : ''}`}
              title="Profile & Settings"
            >
              <span className={styles.avatarHex}>
                {(profile?.fullName || 'B').charAt(0).toUpperCase()}
              </span>
              <span className={styles.profileName}>
                {(profile?.fullName || 'Member').split(' ')[0]}
              </span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className={styles.chromeIconBtn}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </header>

        {/* Sculpted Warm Stone Canvas */}
        <main className={styles.canvas}>
          <div className={styles.canvasInner}>{children}</div>

          <footer className={styles.canvasFooter}>
            <Link href="/about" className={styles.footerLink}>
              About BODYFLOW
            </Link>
            <CentraqubeBadge variant="footer" />
          </footer>
        </main>
      </div>

      {/* Floating Bottom Pill Dock (Primary mobile nav + compact quick dock) */}
      <nav className={styles.floatingDock} aria-label="Primary navigation">
        {MOBILE_DOCK.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`${styles.dockItem} ${active ? styles.dockItemActive : ''}`}
            >
              <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
