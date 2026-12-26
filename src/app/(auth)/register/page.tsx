'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { User, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { AuthLayout, GoogleIcon } from '@/components/auth/AuthLayout';
import { Button, Input } from '@/components/ui';
import { useAuth, mapAuthError } from '@/context/AuthContext';
import styles from '@/components/auth/AuthLayout.module.css';

export default function RegisterPage() {
  const { firebaseUser, registerWithEmail, continueWithGoogle, configured } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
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

    if (fullName.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (password.length < 6) {
      setError('Please choose a password with at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail(fullName, email, password);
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
      title="Create your account"
      subtitle="Start building a calmer, more structured approach to your wellness."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className={styles.link}>
            Sign in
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

      <div className={styles.divider}>or register with email</div>

      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <Input
          label="Full name"
          type="text"
          placeholder="Your name"
          autoComplete="name"
          required
          leftIcon={<User size={16} />}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />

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
          placeholder="At least 6 characters"
          autoComplete="new-password"
          hint="Use a strong password you don't reuse elsewhere."
          required
          minLength={6}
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

        <Button
          type="submit"
          variant="primary"
          size="md"
          fullWidth
          loading={submitting}
          disabled={!configured || googleLoading}
        >
          Create Account
        </Button>
      </form>
    </AuthLayout>
  );
}
