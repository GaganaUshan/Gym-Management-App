import type {
  BodyAssessment,
  BodyJourneyStage,
  BodyMeasurement,
  FitnessGoal,
  MealLog,
  UserProfile,
  WeeklyReview,
  WorkoutLog,
} from '@/lib/types/database';
import { INITIAL_JOURNEY_STAGES } from '@/lib/types/database';
import { buildNutritionPlan, type NutritionPlanSummary } from '@/lib/calculations/nutritionEngine';

export interface PersonalPlan {
  ready: boolean;
  nutrition: NutritionPlanSummary;
  hydrationLiters: number;
  sleepWindow: string;
  weeklyActivityTargetMin: number;
  trainingSplit: { day: string; focus: string; duration: string }[];
  safetyNote?: string;
}

export interface WeeklySummaryMetrics {
  workoutsLast7: number;
  minutesLast7: number;
  targetMinutes: number;
  mealsLoggedLast7: number;
  avgDailyCalories: number;
  latestWeightKg: number | null;
  weightDeltaKg: number | null;
}

export interface ImprovementRecommendation {
  title: string;
  detail: string;
  priority: 'keep' | 'adjust' | 'action';
}

export function generatePersonalPlan(
  profile: UserProfile | null,
  assessment: BodyAssessment | null,
  activeGoal: FitnessGoal | null,
  overrideCalories?: number | null
): PersonalPlan {
  const nutrition = buildNutritionPlan(profile, assessment, activeGoal, overrideCalories);
  const s4 = (assessment?.stage4Lifestyle || {}) as Record<string, string>;
  const s5 = (assessment?.stage5Goals || {}) as Record<string, string>;

  const weightKg = profile?.currentWeightKg || 68;
  const hydrationLiters = Math.round(Math.max(2.0, Math.min(4.0, weightKg * 0.035)) * 10) / 10;
  const sleepWindow = `${s4.sleepTime || '22:30'} → ${s4.wakeTime || '06:30'}`;
  const weeklyActivityTargetMin =
    activeGoal?.weeklyExerciseMinutes || Number(s5.weeklyMinutes) || 150;

  let trainingSplit: { day: string; focus: string; duration: string }[];
  if (nutrition.goalDirection === 'gain') {
    trainingSplit = [
      { day: 'Mon', focus: 'Upper Body Strength', duration: '45 min' },
      { day: 'Tue', focus: 'Lower Body Strength', duration: '45 min' },
      { day: 'Wed', focus: 'Active Recovery / Walk', duration: '20 min' },
      { day: 'Thu', focus: 'Push / Pull Hypertrophy', duration: '45 min' },
      { day: 'Fri', focus: 'Core & Full Body', duration: '35 min' },
      { day: 'Sat–Sun', focus: 'Rest & Light Mobility', duration: 'Optional' },
    ];
  } else if (nutrition.goalDirection === 'lose') {
    trainingSplit = [
      { day: 'Mon', focus: 'Full Body Strength', duration: '40 min' },
      { day: 'Tue', focus: 'Brisk Walk / Cardio', duration: '30 min' },
      { day: 'Wed', focus: 'Upper & Core Strength', duration: '40 min' },
      { day: 'Thu', focus: 'Light Mobility / Walk', duration: '25 min' },
      { day: 'Fri', focus: 'Lower Body & Conditioning', duration: '40 min' },
      { day: 'Sat–Sun', focus: 'Outdoor Walk & Rest', duration: '20–30 min' },
    ];
  } else {
    trainingSplit = [
      { day: 'Mon', focus: 'Strength Foundation', duration: '40 min' },
      { day: 'Wed', focus: 'Cardio & Core Balance', duration: '30 min' },
      { day: 'Fri', focus: 'Full Body Resistance', duration: '40 min' },
      { day: 'Sat', focus: 'Mobility / Sport / Walk', duration: '30 min' },
    ];
  }

  return {
    ready: Boolean(profile?.onboardingCompleted || assessment?.isCompleted || activeGoal),
    nutrition,
    hydrationLiters,
    sleepWindow,
    weeklyActivityTargetMin,
    trainingSplit,
    safetyNote: assessment?.requiresProfessionalGuidance
      ? 'Health/safety considerations were noted in your assessment — keep intensity gentle and consult a qualified healthcare professional.'
      : undefined,
  };
}

export function computeWeeklySummary(
  workouts: WorkoutLog[],
  meals: MealLog[],
  measurements: BodyMeasurement[],
  targetMinutes: number
): WeeklySummaryMetrics {
  const cutoff = Date.now() - 7 * 86400000;
  const recentWorkouts = workouts.filter((w) => new Date(w.date).getTime() >= cutoff);
  const recentMeals = meals.filter((m) => new Date(m.date).getTime() >= cutoff);

  const minutesLast7 = recentWorkouts.reduce((s, w) => s + w.durationMinutes, 0);
  const mealDays = new Set(recentMeals.map((m) => m.date)).size;
  const totalCalLast7 = recentMeals.reduce((s, m) => s + m.calories, 0);
  const avgDailyCalories = mealDays > 0 ? Math.round(totalCalLast7 / mealDays) : 0;

  const weightEntries = measurements.filter((m) => m.weightKg != null);
  const latestWeightKg = weightEntries[0]?.weightKg ?? null;
  const prevWeightKg = weightEntries[1]?.weightKg ?? null;
  const weightDeltaKg =
    latestWeightKg != null && prevWeightKg != null
      ? Math.round((latestWeightKg - prevWeightKg) * 10) / 10
      : null;

  return {
    workoutsLast7: recentWorkouts.length,
    minutesLast7,
    targetMinutes,
    mealsLoggedLast7: recentMeals.length,
    avgDailyCalories,
    latestWeightKg,
    weightDeltaKg,
  };
}

export function generateImprovementRecommendations(
  plan: PersonalPlan,
  weekly: WeeklySummaryMetrics,
  reviews: WeeklyReview[]
): ImprovementRecommendation[] {
  const recs: ImprovementRecommendation[] = [];

  if (weekly.minutesLast7 >= weekly.targetMinutes) {
    recs.push({
      title: 'Movement target achieved',
      detail: `You logged ${weekly.minutesLast7} min this week (target ${weekly.targetMinutes} min). Keep your current routine steady or add 5–10% progressive challenge.`,
      priority: 'keep',
    });
  } else {
    const gap = Math.max(15, weekly.targetMinutes - weekly.minutesLast7);
    recs.push({
      title: 'Build weekly movement momentum',
      detail: `You're ${gap} min away from your ${weekly.targetMinutes} min/week goal. Two short 20-minute walks or one strength session will close the gap.`,
      priority: 'action',
    });
  }

  if (weekly.avgDailyCalories > 0) {
    const diff = weekly.avgDailyCalories - plan.nutrition.dailyCalories;
    if (Math.abs(diff) <= 220) {
      recs.push({
        title: 'Nutrition aligned with your target',
        detail: `Averaging ~${weekly.avgDailyCalories} kcal/day against your ~${plan.nutrition.dailyCalories} kcal estimate. Keep prioritizing protein at each meal.`,
        priority: 'keep',
      });
    } else if (diff > 220 && plan.nutrition.goalDirection === 'lose') {
      recs.push({
        title: 'Gentle portion calibration',
        detail: `Average intake (~${weekly.avgDailyCalories} kcal) is slightly above your ${plan.nutrition.dailyCalories} kcal target. Try swapping one refined snack for boiled eggs, curd, or fruit.`,
        priority: 'adjust',
      });
    } else if (diff < -220 && plan.nutrition.goalDirection === 'gain') {
      recs.push({
        title: 'Add an easy calorie bridge',
        detail: `Average intake (~${weekly.avgDailyCalories} kcal) is below your ${plan.nutrition.dailyCalories} kcal gain target. Use your afternoon Optional Snack window (oats, banana, curd, or roti).`,
        priority: 'adjust',
      });
    }
  } else {
    recs.push({
      title: 'Log 3 days of meals to calibrate',
      detail:
        'Use Suggested Meals in Nutrition for a few days so BODYFLOW can compare your real intake against your target.',
      priority: 'action',
    });
  }

  if (weekly.latestWeightKg == null) {
    recs.push({
      title: 'Record a baseline measurement',
      detail: 'Add a weight or waist check-in in Progress once a week to track long-term balance.',
      priority: 'action',
    });
  } else if (reviews.length === 0) {
    recs.push({
      title: 'Save your first Weekly Review',
      detail: 'Logging how your energy and consistency felt helps tailor next week without burnout.',
      priority: 'action',
    });
  } else {
    recs.push({
      title: 'Steady continuous loop active',
      detail: `Latest reflection logged (${reviews[0].weekOf}). Review your goals every 4 weeks or whenever your schedule changes.`,
      priority: 'keep',
    });
  }

  return recs;
}

/**
 * Computes strictly sequential, honest status for all 7 My Body Journey stages.
 * No stage can skip ahead or auto-complete without real user action.
 */
export function computeLiveJourneyStages(input: {
  profile: UserProfile | null;
  assessment: BodyAssessment | null;
  goals: FitnessGoal[];
  meals: MealLog[];
  workouts: WorkoutLog[];
  reviews: WeeklyReview[];
  planAcceptedAt?: string | null;
}): BodyJourneyStage[] {
  const now = new Date().toISOString();

  // Real, verifiable completion criteria (strictly sequential)
  const s1Done = Boolean(input.profile?.onboardingCompleted || input.assessment?.isCompleted);
  const s2Done = s1Done && input.goals.length > 0;
  const s3Done = s2Done && input.meals.length > 0;
  const s4Done = s3Done && Boolean(input.planAcceptedAt);

  // Stage 05 requires real multi-day execution (at least 3 distinct days with meals or workouts)
  const activeDates = new Set([
    ...input.meals.map((m) => m.date),
    ...input.workouts.map((w) => w.date),
  ]);
  const s5Done = s4Done && activeDates.size >= 3 && input.workouts.length > 0;
  const s6Done = s5Done && input.reviews.length > 0;

  return INITIAL_JOURNEY_STAGES.map((base) => {
    let status: BodyJourneyStage['status'] = 'upcoming';
    let pct = 0;

    switch (base.stageKey) {
      case 'initial_assessment':
        if (s1Done) {
          status = 'completed';
          pct = 100;
        } else {
          status = 'in_progress';
          pct = input.assessment?.currentStage
            ? Math.min(85, Math.round(((input.assessment.currentStage - 1) / 6) * 100))
            : 0;
        }
        break;

      case 'goal_configuration':
        if (s2Done) {
          status = 'completed';
          pct = 100;
        } else if (s1Done) {
          status = 'in_progress';
          pct = 0;
        }
        break;

      case 'nutrition_analysis':
        if (s3Done) {
          status = 'completed';
          pct = 100;
        } else if (s2Done) {
          status = 'in_progress';
          pct = 0;
        }
        break;

      case 'personal_plan_generation':
        if (s4Done) {
          status = 'completed';
          pct = 100;
        } else if (s3Done) {
          status = 'in_progress';
          pct = 0;
        }
        break;

      case 'daily_execution':
        if (s5Done) {
          status = 'completed';
          pct = 100;
        } else if (s4Done) {
          status = 'in_progress';
          pct = Math.min(90, Math.round((Math.min(activeDates.size, 3) / 3) * 100));
        }
        break;

      case 'weekly_review':
        if (s6Done) {
          status = 'completed';
          pct = 100;
        } else if (s5Done) {
          status = 'in_progress';
          pct = 0;
        }
        break;

      case 'continuous_improvement':
        if (s6Done) {
          status = 'in_progress';
          pct = 50;
        }
        break;
    }

    return {
      ...base,
      phaseAvailable: true,
      status,
      completionPct: pct,
      updatedAt: now,
    };
  });
}
