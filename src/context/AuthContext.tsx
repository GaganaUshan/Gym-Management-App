'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  confirmPasswordReset,
  sendEmailVerification,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '@/lib/firebase/client';
import { ensureUserProvisioned, getUserProfile } from '@/services/userService';
import type { UserProfile } from '@/lib/types/database';

export function mapAuthError(code?: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please check and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled. You can try again anytime.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    case 'auth/too-many-requests':
      return 'Too many attempts right now. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network connection unavailable. Please check your internet connection.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  continueWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (oobCode: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    const fresh = await getUserProfile(firebaseUser.uid);
    if (fresh) setProfile(fresh);
  }, [firebaseUser]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          const isGoogle = fbUser.providerData.some((p) => p.providerId === 'google.com');
          const ensured = await ensureUserProvisioned(fbUser, isGoogle ? 'google' : 'password');
          setProfile(ensured);
        } catch (err) {
          console.error('Failed to load user profile:', err);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return unsub;
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const ensured = await ensureUserProvisioned(cred.user, 'password');
    setProfile(ensured);
  };

  const registerWithEmail = async (fullName: string, email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: fullName.trim() });
    const ensured = await ensureUserProvisioned(cred.user, 'password', fullName.trim());
    setProfile(ensured);
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email is optional depending on Firebase project settings
    }
  };

  const continueWithGoogle = async () => {
    if (!auth || !googleProvider) throw new Error('Firebase is not configured.');
    const cred = await signInWithPopup(auth, googleProvider);
    const ensured = await ensureUserProvisioned(cred.user, 'google');
    setProfile(ensured);
  };

  const sendPasswordReset = async (email: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await sendPasswordResetEmail(auth, email.trim());
  };

  const completePasswordReset = async (oobCode: string, newPassword: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await confirmPasswordReset(auth, oobCode, newPassword);
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
    setProfile(null);
    try {
      localStorage.removeItem('bodyflow_avatar_id');
      localStorage.removeItem('bodyflow_custom_avatar');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        configured: isFirebaseConfigured,
        loginWithEmail,
        registerWithEmail,
        continueWithGoogle,
        sendPasswordReset,
        completePasswordReset,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
