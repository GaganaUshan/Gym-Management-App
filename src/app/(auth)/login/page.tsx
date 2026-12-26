'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { AuthLayout, GoogleIcon } from '@/components/auth/AuthLayout';
import { Button, Input } from '@/components/ui';
import { useAuth, mapAuthError } from '@/context/AuthContext';
import styles from '@/components/auth/AuthLayout.module.css';

export default function LoginPage() {
  const { firebaseUser, loginWithEmail, continueWithGoogle, configured } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (firebaseUser) {
      router.replace('/home');
    }
  }, [firebaseUser, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
      router.push('/home');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      await continueWithGoogle();
      router.push('/home');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapAuthError(code));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue your personal body and wellness journey."
      footer={
        <>
          New to BODYFLOW?{' '}
          <Link href="/register" className={styles.link}>
            Create an account
          </Link>
        </>
      }
    >
      {error && (
        <div className={styles.errorBox} role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      <Button
        type="button"
        variant="secondary"
        size="md"
        fullWidth
        loading={googleLoading}
        disabled={!configured || submitting}
        onClick={handleGoogle}
      >
        {!googleLoading && <GoogleIcon />}
        <span>Continue with Google</span>
      </Button>

      <div className={styles.divider}>or continue with email</div>

      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
          leftIcon={<Mail size={16} />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          leftIcon={<Lock size={16} />}
          rightSlot={
            <button
              type="button"
              className={styles.eyeBtn}
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className={styles.rowBetween}>
          <span style={{ color: 'var(--text-muted)' }}>Keep your session private</span>
          <Link href="/forgot-password" className={styles.link}>
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          fullWidth
          loading={submitting}
          disabled={!configured || googleLoading}
        >
          Sign In
        </Button>
      </form>
    </AuthLayout>
  );
}
