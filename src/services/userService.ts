import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  writeBatch,
  orderBy,
  query,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { db } from '@/lib/firebase/client';
import {
  INITIAL_JOURNEY_STAGES,
  type BodyJourneyStage,
  type UserPreferences,
  type UserProfile,
} from '@/lib/types/database';

export async function ensureUserProvisioned(
  fbUser: FirebaseUser,
  provider: 'password' | 'google' = 'password',
  fallbackName?: string
): Promise<UserProfile | null> {
  if (!db) return null;

  const userRef = doc(db, 'users', fbUser.uid);
  const existing = await getDoc(userRef);
  const now = new Date().toISOString();

  if (existing.exists()) {
    return existing.data() as UserProfile;
  }

  const profile: UserProfile = {
    id: fbUser.uid,
    fullName: fbUser.displayName || fallbackName?.trim() || 'BODYFLOW Member',
    email: fbUser.email || '',
    photoURL: fbUser.photoURL || null,
    authProvider: provider,
    dateOfBirth: null,
    biologicalSex: null,
    heightCm: null,
    currentWeightKg: null,
    waistCm: null,
    country: null,
    unitSystem: 'metric',
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
  };

  const defaultPrefs: UserPreferences = {
    unitSystem: 'metric',
    bodyModelVariant: 'female',
    allowOfflineCache: true,
    notifications: {
      eatingReminders: false,
      hydrationReminders: false,
      exerciseReminders: false,
      weeklyReviewReminders: true,
      optionalFastingReminders: false,
    },
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(userRef, profile);
  batch.set(doc(db, 'users', fbUser.uid, 'preferences', 'default'), defaultPrefs);

  for (const stage of INITIAL_JOURNEY_STAGES) {
    const stageRef = doc(db, 'users', fbUser.uid, 'body_journey_stages', stage.stageKey);
    batch.set(stageRef, {
      ...stage,
      updatedAt: now,
    });
  }

  await batch.commit();
  return profile;
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', userId));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<Omit<UserProfile, 'id' | 'createdAt'>>
): Promise<void> {
  if (!db) return;
  await setDoc(
    doc(db, 'users', userId),
    { ...updates, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export async function getUserPreferences(userId: string): Promise<UserPreferences | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', userId, 'preferences', 'default'));
  return snap.exists() ? (snap.data() as UserPreferences) : null;
}

export async function updateUserPreferences(
  userId: string,
  updates: Partial<UserPreferences>
): Promise<void> {
  if (!db) return;
  await setDoc(
    doc(db, 'users', userId, 'preferences', 'default'),
    { ...updates, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export async function getJourneyStages(userId: string): Promise<BodyJourneyStage[]> {
  if (!db) {
    const now = new Date().toISOString();
    return INITIAL_JOURNEY_STAGES.map((s) => ({ ...s, updatedAt: now }));
  }
  const q = query(
    collection(db, 'users', userId, 'body_journey_stages'),
    orderBy('stageNumber', 'asc')
  );
  const snap = await getDocs(q);
  if (snap.empty) {
    const now = new Date().toISOString();
    return INITIAL_JOURNEY_STAGES.map((s) => ({ ...s, updatedAt: now }));
  }
  return snap.docs.map((d) => d.data() as BodyJourneyStage);
}

export async function exportUserData(userId: string): Promise<Record<string, unknown>> {
  const [profile, preferences, journeyStages] = await Promise.all([
    getUserProfile(userId),
    getUserPreferences(userId),
    getJourneyStages(userId),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    product: 'BODYFLOW by CENTRAQUBE',
    profile,
    preferences,
    journeyStages,
  };
}
