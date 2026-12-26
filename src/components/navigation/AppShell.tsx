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
  Info,
  LogOut,
} from 'lucide-react';
import { BodyflowMark, CentraqubeBadge } from '@/components/brand/Brand';
import { useAuth } from '@/context/AuthContext';
import styles from './AppShell.module.css';

const PRIMARY_NAV = [
  { href: '/home', label: 'Home', icon: Home },
  { href: '/nutrition', label: 'Nutrition', icon: Utensils },
  { href: '/activity', label: 'Activity', icon: Activity },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
  { href: '/profile', label: 'Profile', icon: User },
];

const SECONDARY_NAV = [
  { href: '/journey', label: 'My Body Journey', icon: GitBranch },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/onboarding', label: 'Body Assessment', icon: ClipboardList },
  { href: '/about', label: 'About BODYFLOW', icon: Info },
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
    <div className={styles.shell}>
      {/* Desktop Sidebar */}
      <aside className={styles.sidebar} aria-label="Main navigation">
        <div className={styles.sidebarTop}>
          <Link href="/home" className={styles.brandLink}>
            <BodyflowMark size="sm" showTagline />
          </Link>

          <nav className={styles.navSection}>
            <span className={styles.navGroupLabel}>Workspace</span>
            {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`${styles.navLink} ${active ? styles.navActive : ''}`}
                >
                  <Icon size={17} strokeWidth={active ? 2.1 : 1.75} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <nav className={styles.navSection}>
            <span className={styles.navGroupLabel}>Personalisation</span>
            {SECONDARY_NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`${styles.navLink} ${active ? styles.navActive : ''}`}
                >
                  <Icon size={17} strokeWidth={active ? 2.1 : 1.75} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className={styles.sidebarBottom}>
          <div className={styles.userMini}>
            <div className={styles.avatar}>
              {(profile?.fullName || 'B').charAt(0).toUpperCase()}
            </div>
            <div className={styles.userMeta}>
              <span className={styles.userName}>{profile?.fullName || 'BODYFLOW Member'}</span>
              <span className={styles.userEmail}>{profile?.email || ''}</span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className={styles.signOutIcon}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
          <div className={styles.cqWrap}>
            <CentraqubeBadge variant="footer" />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={styles.mainColumn}>
        {/* Mobile Top Bar */}
        <header className={styles.mobileHeader}>
          <Link href="/home">
            <BodyflowMark size="sm" />
          </Link>
          <div className={styles.mobileActions}>
            <Link href="/journey" className={styles.mobilePill}>
              <GitBranch size={14} />
              <span>Journey</span>
            </Link>
          </div>
        </header>

        <main className={styles.content}>
          <div className={styles.contentInner}>{children}</div>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav className={styles.bottomNav} aria-label="Primary mobile navigation">
        {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`${styles.bottomItem} ${active ? styles.bottomActive : ''}`}
            >
              <span className={styles.bottomIconWrap}>
                <Icon size={19} strokeWidth={active ? 2.2 : 1.75} />
              </span>
              <span className={styles.bottomLabel}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
