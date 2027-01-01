export type UnitSystem = 'metric' | 'imperial';
export type BodyModelVariant = 'female' | 'male';
export type BiologicalSex = 'female' | 'male' | 'prefer_not_to_say';
export type ThemeMode = 'light' | 'dark';
export type AccentPreset = 'volt' | 'sky' | 'mint' | 'lavender' | 'peach' | 'rose';

export type GoalType =
  | 'weight_loss'
  | 'weight_gain'
  | 'muscle_development'
  | 'fat_reduction'
  | 'body_recomposition'
  | 'general_fitness'
  | 'lifestyle_consistency';

export type GoalStatus = 'active' | 'paused' | 'completed';

export type JourneyStageStatus =
  | 'completed'
  | 'in_progress'
  | 'upcoming'
  | 'needs_attention';

export type JourneyStageKey =
  | 'initial_assessment'
  | 'goal_configuration'
  | 'nutrition_analysis'
  | 'personal_plan_generation'
  | 'daily_execution'
  | 'weekly_review'
  | 'continuous_improvement';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  photoURL?: string | null;
  authProvider: 'password' | 'google';
  dateOfBirth?: string | null;
  biologicalSex?: BiologicalSex | null;
  heightCm?: number | null;
  currentWeightKg?: number | null;
  waistCm?: number | null;
  country?: string | null;
  unitSystem: UnitSystem;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NutrientKey = 'protein' | 'carbs' | 'fat' | 'calories' | 'hydration';

export interface HydrationSettings {
  enabled: boolean;
  dailyTargetMl: number;
  intervalMinutes: number;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
}

export interface ReminderScheduleSettings {
  // Eating window start & close
  eatingWindowEnabled: boolean;
  windowOpenTime: string; // HH:mm
  windowCloseTime: string; // HH:mm
  preCloseWarningMinutes: 0 | 15 | 30 | 45;

  // Individual meal nudges (start & close per meal)
  mealRemindersEnabled: boolean;
  breakfastTime: string; // HH:mm (start)
  breakfastEndTime?: string; // HH:mm (close)
  lunchTime: string; // HH:mm (start)
  lunchEndTime?: string; // HH:mm (close)
  dinnerTime: string; // HH:mm (start)
  dinnerEndTime?: string; // HH:mm (close)

  // Sleep wind-down
  sleepReminderEnabled: boolean;
  sleepTargetTime: string; // HH:mm
  sleepLeadMinutes: 15 | 30 | 45 | 60;
}

export interface HydrationLog {
  date: string; // YYYY-MM-DD
  totalMl: number;
  glasses: number;
  updatedAt: string;
}

export interface PushSubscriptionRecord {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  enabled: boolean;
  timezoneName: string;
  timezoneOffsetMinutes: number;
  userAgent?: string;
  updatedAt: string;
}

export interface CustomMotivationAvatar {
  name: string;
  motto: string;
  dataUrl: string;
  updatedAt: string;
}

export interface UserPreferences {
  unitSystem: UnitSystem;
  bodyModelVariant: BodyModelVariant;
  themeMode?: ThemeMode;
  accentPreset?: AccentPreset;
  motivationAvatarId?: string | null;
  customAvatar?: CustomMotivationAvatar | null;
  reducedMotion?: boolean;
  dailyCalorieTarget?: number | null;
  weeklyActivityTargetMin?: number | null;
  planAcceptedAt?: string | null;
  hydration?: HydrationSettings;
  reminders?: ReminderScheduleSettings;
  fastingAllowed?: boolean;
  timezoneName?: string;
  timezoneOffsetMinutes?: number;
  selectedNutrients?: NutrientKey[];
  allowOfflineCache: boolean;
  notifications: {
    eatingReminders: boolean;
    hydrationReminders: boolean;
    exerciseReminders: boolean;
    weeklyReviewReminders: boolean;
    optionalFastingReminders: boolean;
  };
  updatedAt: string;
}

export interface BodyAssessment {
  id: string;
  userId: string;
  currentStage: number; // 1..6
  isCompleted: boolean;
  stage1Personal?: Record<string, unknown>;
  stage2BodyCharacteristics?: Record<string, unknown>;
  stage3EatingBehaviour?: Record<string, unknown>;
  stage4Lifestyle?: Record<string, unknown>;
  stage5Goals?: Record<string, unknown>;
  stage6HealthSafety?: Record<string, unknown>;
  requiresProfessionalGuidance: boolean;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FitnessGoal {
  id: string;
  userId: string;
  goalType: GoalType;
  status: GoalStatus;
  targetWeightKg?: number | null;
  targetDate?: string | null;
  motivation?: string | null;
  commitmentLevel?: 'light' | 'moderate' | 'dedicated' | null;
  weeklyExerciseMinutes?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface BodyMeasurement {
  id: string;
  userId: string;
  recordedOn: string; // YYYY-MM-DD
  weightKg?: number | null;
  waistCm?: number | null;
  chestCm?: number | null;
  armsCm?: number | null;
  thighsCm?: number | null;
  notes?: string | null;
  createdAt: string;
}

export interface BodyJourneyStage {
  stageKey: JourneyStageKey;
  stageNumber: number;
  title: string;
  description: string;
  status: JourneyStageStatus;
  completionPct: number;
  phaseAvailable: boolean;
  unlockedAt?: string | null;
  completedAt?: string | null;
  updatedAt: string;
}

export interface MealLog {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  mealLabel: string; // e.g., First Meal, Midday, Evening, Snack
  foodName: string;
  portionLabel: string;
  servings: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  createdAt: string;
}

export interface WorkoutLog {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: 'strength' | 'cardio' | 'mobility' | 'sports';
  durationMinutes: number;
  intensity: 'light' | 'moderate' | 'vigorous';
  notes?: string;
  createdAt: string;
}

export interface WorkoutScheduleExercise {
  id: string;
  name: string;
  sets: number;
  reps: string; // e.g. "10" or "30s"
  restSeconds: number; // customizable per exercise (e.g. 180 = 3 min)
  weightKg?: number | null;
}

export interface WorkoutSchedule {
  id: string;
  userId: string;
  title: string;
  environment: 'home' | 'gym';
  flowMode: 'circuit' | 'straight';
  scheduledDays: string[]; // e.g. ['Mon', 'Wed', 'Fri']
  exercises: WorkoutScheduleExercise[];
  createdAt: string;
  updatedAt: string;
}

export const INITIAL_JOURNEY_STAGES: Omit<BodyJourneyStage, 'updatedAt'>[] = [
  {
    stageKey: 'initial_assessment',
    stageNumber: 1,
    title: 'Initial Assessment',
    description: 'Understand your body, lifestyle, eating habits, and current baseline.',
    status: 'in_progress',
    completionPct: 0,
    phaseAvailable: true,
    unlockedAt: new Date().toISOString(),
    completedAt: null,
  },
  {
    stageKey: 'goal_configuration',
    stageNumber: 2,
    title: 'Goal Configuration',
    description: 'Define realistic personal targets aligned with your schedule and wellbeing.',
    status: 'upcoming',
    completionPct: 0,
    phaseAvailable: true,
    unlockedAt: null,
    completedAt: null,
  },
  {
    stageKey: 'nutrition_analysis',
    stageNumber: 3,
    title: 'Nutrition Analysis',
    description: 'Calculated daily calorie & macro targets, dietary preferences, and Sri Lankan & global meal foundations.',
    status: 'upcoming',
    completionPct: 0,
    phaseAvailable: true,
    unlockedAt: null,
    completedAt: null,
  },
  {
    stageKey: 'personal_plan_generation',
    stageNumber: 4,
    title: 'Personal Plan Generation',
    description: 'Automatically generated eating window, weekly training split, hydration, and sleep plan from your assessment.',
    status: 'upcoming',
    completionPct: 0,
    phaseAvailable: true,
    unlockedAt: null,
    completedAt: null,
  },
  {
    stageKey: 'daily_execution',
    stageNumber: 5,
    title: 'Daily Execution',
    description: 'Track daily meals, hydration, and movement sessions with calm consistency.',
    status: 'upcoming',
    completionPct: 0,
    phaseAvailable: true,
    unlockedAt: null,
    completedAt: null,
  },
  {
    stageKey: 'weekly_review',
    stageNumber: 6,
    title: 'Weekly Review',
    description: 'Review your 7-day nutrition, movement, measurements, and log a quick weekly reflection.',
    status: 'upcoming',
    completionPct: 0,
    phaseAvailable: true,
    unlockedAt: null,
    completedAt: null,
  },
  {
    stageKey: 'continuous_improvement',
    stageNumber: 7,
    title: 'Continuous Improvement',
    description: 'Adaptive next-week recommendations and plan recalibration as your body and goals evolve.',
    status: 'upcoming',
    completionPct: 0,
    phaseAvailable: true,
    unlockedAt: null,
    completedAt: null,
  },
];

export interface WeeklyReview {
  id: string;
  userId: string;
  weekOf: string; // YYYY-MM-DD
  energyLevel: 'low' | 'steady' | 'high';
  adherence: 'needs_reset' | 'consistent' | 'strong';
  notes: string;
  createdAt: string;
}
