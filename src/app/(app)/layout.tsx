import React from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AppShell } from '@/components/navigation/AppShell';
import { HydrationReminderManager } from '@/components/pwa/HydrationReminderManager';

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <HydrationReminderManager />
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
