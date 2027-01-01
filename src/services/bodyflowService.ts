import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
  updateDoc,
  collection,
  getDocs,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import type {
  BodyAssessment,
  BodyMeasurement,
  FitnessGoal,
  GoalStatus,
  HydrationLog,
  JourneyStageKey,
  MealLog,
  WeeklyReview,
  WorkoutLog,
  WorkoutSchedule,
} from '@/lib/types/database';

/* ---------------- Journey Stage Updates ---------------- */
export async function setJourneyStageStatus(
  userId: string,
  stageKey: JourneyStageKey,
  status: 'completed' | 'in_progress' | 'upcoming' | 'needs_attention',
  completionPct: number
): Promise<void> {
  if (!db) return;
  const now = new Date().toISOString();
  await setDoc(
    doc(db, 'users', userId, 'body_journey_stages', stageKey),
    {
      status,
      completionPct,
      phaseAvailable: true,
      ...(status === 'completed' ? { completedAt: now } : {}),
      ...(status === 'in_progress' ? { unlockedAt: now } : {}),
      updatedAt: now,
    },
    { merge: true }
  );
}

/* ---------------- Body Assessment (Save & Resume) ---------------- */
export async function getAssessment(userId: string): Promise<BodyAssessment | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', userId, 'body_assessments', 'current'));
  return snap.exists() ? (snap.data() as BodyAssessment) : null;
}

export async function saveAssessmentProgress(
  userId: string,
  data: Partial<BodyAssessment>,
  profileSync?: {
    fullName?: string;
    dateOfBirth?: string;
    biologicalSex?: 'female' | 'male' | 'prefer_not_to_say';
    heightCm?: number | null;
    currentWeightKg?: number | null;
    waistCm?: number | null;
    country?: string;
    unitSystem?: 'metric' | 'imperial';
    onboardingCompleted?: boolean;
  }
): Promise<void> {
  if (!db) return;
  const now = new Date().toISOString();
  await setDoc(
    doc(db, 'users', userId, 'body_assessments', 'current'),
    {
      id: 'current',
      userId,
      ...data,
      updatedAt: now,
    },
    { merge: true }
  );

  if (profileSync) {
    await setDoc(
      doc(db, 'users', userId),
      { ...profileSync, updatedAt: now },
      { merge: true }
    );
  }

  if (data.isCompleted) {
    await setJourneyStageStatus(userId, 'initial_assessment', 'completed', 100);
    await setJourneyStageStatus(userId, 'goal_configuration', 'in_progress', 10);
  } else if (data.currentStage) {
    const pct = Math.min(95, Math.round((data.currentStage / 6) * 100));
    await setJourneyStageStatus(userId, 'initial_assessment', 'in_progress', pct);
  }
}

/* ---------------- Fitness Goals ---------------- */
export async function getGoals(userId: string): Promise<FitnessGoal[]> {
  if (!db) return [];
  const q = query(collection(db, 'users', userId, 'fitness_goals'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FitnessGoal, 'id'>) }));
}

export async function createGoal(
  userId: string,
  input: Omit<FitnessGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<FitnessGoal> {
  const now = new Date().toISOString();
  const payload = { ...input, userId, createdAt: now, updatedAt: now };
  if (!db) return { id: `local-${Date.now()}`, ...payload };
  const ref = await addDoc(collection(db, 'users', userId, 'fitness_goals'), payload);
  await setJourneyStageStatus(userId, 'goal_configuration', 'completed', 100);
  await setJourneyStageStatus(userId, 'nutrition_analysis', 'in_progress', 20);
  return { id: ref.id, ...payload };
}

export async function updateGoalStatus(
  userId: string,
  goalId: string,
  status: GoalStatus
): Promise<void> {
  if (!db) return;
  await updateDoc(doc(db, 'users', userId, 'fitness_goals', goalId), {
    status,
    updatedAt: new Date().toISOString(),
  });
  await setJourneyStageStatus(userId, 'goal_configuration', 'completed', 100);
}

export async function deleteGoal(userId: string, goalId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'users', userId, 'fitness_goals', goalId));
}

/* ---------------- Body Measurements ---------------- */
export async function getMeasurements(userId: string): Promise<BodyMeasurement[]> {
  if (!db) return [];
  const q = query(
    collection(db, 'users', userId, 'body_measurements'),
    orderBy('recordedOn', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BodyMeasurement, 'id'>) }));
}

export async function addMeasurement(
  userId: string,
  input: Omit<BodyMeasurement, 'id' | 'userId' | 'createdAt'>
): Promise<BodyMeasurement> {
  const now = new Date().toISOString();
  const payload = { ...input, userId, createdAt: now };
  if (!db) return { id: `local-${Date.now()}`, ...payload };
  const ref = await addDoc(collection(db, 'users', userId, 'body_measurements'), payload);
  if (input.weightKg) {
    await setDoc(
      doc(db, 'users', userId),
      { currentWeightKg: input.weightKg, updatedAt: now },
      { merge: true }
    );
  }
  return { id: ref.id, ...payload };
}

export async function deleteMeasurement(userId: string, measurementId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'users', userId, 'body_measurements', measurementId));
}

/* ---------------- Meal Logs (Nutrition) ---------------- */
export async function getMealLogs(userId: string): Promise<MealLog[]> {
  if (!db) return [];
  const q = query(collection(db, 'users', userId, 'meal_logs'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MealLog, 'id'>) }));
}

export async function addMealLog(
  userId: string,
  input: Omit<MealLog, 'id' | 'userId' | 'createdAt'>
): Promise<MealLog> {
  const now = new Date().toISOString();
  const payload = { ...input, userId, createdAt: now };
  if (!db) return { id: `local-${Date.now()}`, ...payload };
  const ref = await addDoc(collection(db, 'users', userId, 'meal_logs'), payload);
  await setJourneyStageStatus(userId, 'nutrition_analysis', 'completed', 100);
  await setJourneyStageStatus(userId, 'daily_execution', 'in_progress', 35);
  return { id: ref.id, ...payload };
}

export async function deleteMealLog(userId: string, logId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'users', userId, 'meal_logs', logId));
}

/* ---------------- Workout / Activity Logs ---------------- */
export async function getWorkoutLogs(userId: string): Promise<WorkoutLog[]> {
  if (!db) return [];
  const q = query(collection(db, 'users', userId, 'workout_logs'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkoutLog, 'id'>) }));
}

export async function addWorkoutLog(
  userId: string,
  input: Omit<WorkoutLog, 'id' | 'userId' | 'createdAt'>
): Promise<WorkoutLog> {
  const now = new Date().toISOString();
  const payload = { ...input, userId, createdAt: now };
  if (!db) return { id: `local-${Date.now()}`, ...payload };
  const ref = await addDoc(collection(db, 'users', userId, 'workout_logs'), payload);
  await setJourneyStageStatus(userId, 'daily_execution', 'in_progress', 60);
  return { id: ref.id, ...payload };
}

export async function deleteWorkoutLog(userId: string, logId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'users', userId, 'workout_logs', logId));
}

/* ---------------- Weekly Reviews ---------------- */
export async function getWeeklyReviews(userId: string): Promise<WeeklyReview[]> {
  if (!db) return [];
  const q = query(collection(db, 'users', userId, 'weekly_reviews'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WeeklyReview, 'id'>) }));
}

export async function addWeeklyReview(
  userId: string,
  input: Omit<WeeklyReview, 'id' | 'userId' | 'createdAt'>
): Promise<WeeklyReview> {
  const now = new Date().toISOString();
  const payload = { ...input, userId, createdAt: now };
  if (!db) return { id: `local-${Date.now()}`, ...payload };
  const ref = await addDoc(collection(db, 'users', userId, 'weekly_reviews'), payload);
  await setJourneyStageStatus(userId, 'weekly_review', 'completed', 100);
  await setJourneyStageStatus(userId, 'continuous_improvement', 'in_progress', 75);
  return { id: ref.id, ...payload };
}

/* ---------------- Hydration Logs ---------------- */
export async function getHydrationLogs(userId: string): Promise<HydrationLog[]> {
  if (!db) return [];
  const q = query(collection(db, 'users', userId, 'hydration_logs'), orderBy('date', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as HydrationLog);
}

export async function addWaterIntake(
  userId: string,
  date: string,
  deltaMl = 250
): Promise<HydrationLog> {
  const now = new Date().toISOString();
  if (!db) {
    return { date, totalMl: Math.max(0, deltaMl), glasses: Math.round(deltaMl / 250), updatedAt: now };
  }
  const ref = doc(db, 'users', userId, 'hydration_logs', date);
  const existing = await getDoc(ref);
  const prevMl = existing.exists() ? ((existing.data() as HydrationLog).totalMl || 0) : 0;
  const nextMl = Math.max(0, prevMl + deltaMl);
  const updated: HydrationLog = {
    date,
    totalMl: nextMl,
    glasses: Math.round((nextMl / 250) * 10) / 10,
    updatedAt: now,
  };
  await setDoc(ref, updated, { merge: true });
  return updated;
}

/* ---------------- Workout Schedules (Home & Gym Routines) ---------------- */
export async function getWorkoutSchedules(userId: string): Promise<WorkoutSchedule[]> {
  if (!db) return [];
  const q = query(collection(db, 'users', userId, 'workout_plans'), orderBy('updatedAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkoutSchedule, 'id'>) }));
}

export async function saveWorkoutSchedule(
  userId: string,
  input: Omit<WorkoutSchedule, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<WorkoutSchedule> {
  const now = new Date().toISOString();
  if (!db) {
    return {
      id: existingId || `local-plan-${Date.now()}`,
      userId,
      ...input,
      createdAt: now,
      updatedAt: now,
    };
  }
  if (existingId) {
    const ref = doc(db, 'users', userId, 'workout_plans', existingId);
    await setDoc(ref, { ...input, userId, updatedAt: now }, { merge: true });
    return { id: existingId, userId, ...input, createdAt: now, updatedAt: now };
  }
  const payload = { ...input, userId, createdAt: now, updatedAt: now };
  const ref = await addDoc(collection(db, 'users', userId, 'workout_plans'), payload);
  return { id: ref.id, ...payload };
}

export async function deleteWorkoutSchedule(userId: string, scheduleId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'users', userId, 'workout_plans', scheduleId));
}
