'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { BodyflowMark } from '@/components/brand/Brand';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { firebaseUser, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !firebaseUser) {
      router.replace('/login');
    }
  }, [loading, firebaseUser, router]);

  if (loading || !firebaseUser) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          background: 'var(--bg-canvas)',
        }}
      >
        <BodyflowMark size="md" />
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Preparing your personal space...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
