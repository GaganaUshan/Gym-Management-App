'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button, Input } from '@/components/ui';
import { useAuth, mapAuthError } from '@/context/AuthContext';
import styles from '@/components/auth/AuthLayout.module.css';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const oobCode = searchParams.get('oobCode') || '';
  const { completePasswordReset, configured } = useAuth();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!oobCode) {
      setError('This reset link is missing its verification code. Please request a new reset email.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await completePasswordReset(oobCode, password);
      setDone(true);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className={styles.successBox} role="status">
        <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Password updated.</strong> You can now{' '}
          <Link href="/login" className={styles.link}>
            sign in with your new password
          </Link>
          .
        </div>
      </div>
    );
  }

  return (
    <>
      {error && (
        <div className={styles.errorBox} role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <Input
          label="New password"
          type="password"
          placeholder="At least 6 characters"
          required
          minLength={6}
          leftIcon={<Lock size={16} />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Input
          label="Confirm new password"
          type="password"
          placeholder="Re-enter your new password"
          required
          minLength={6}
          leftIcon={<Lock size={16} />}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          fullWidth
          loading={submitting}
          disabled={!configured}
        >
          Update Password
        </Button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Enter a fresh, secure password for your BODYFLOW account."
      footer={
        <Link href="/login" className={styles.link}>
          Return to sign in
        </Link>
      }
    >
      <Suspense fallback={<p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading...</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
