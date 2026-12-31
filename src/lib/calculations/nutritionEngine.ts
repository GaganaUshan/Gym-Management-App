import type { BodyAssessment, FitnessGoal, UserProfile } from '@/lib/types/database';

export type MealSlot = 'Breakfast' | 'Lunch' | 'Dinner';
export type FastingProtocol = 'off' | '12:12' | '14:10' | '16:8';

export interface EatingSlotPlan {
  slot: MealSlot | 'Optional Snack';
  timeRange: string;
  targetCalories: number;
  note: string;
}

export interface SuggestedMeal {
  id: string;
  slot: MealSlot;
  title: string;
  itemsSummary: string;
  origin: 'Sri Lankan' | 'Global';
  diets: ('sri_lankan_mixed' | 'vegetarian' | 'pescatarian' | 'vegan')[];
  goals: ('lose' | 'gain' | 'maintain')[];
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface NutritionPlanSummary {
  dailyCalories: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  goalDirection: 'lose' | 'gain' | 'maintain';
  goalLabel: string;
  eatingWindow: string;
  windowStartHHMM: string;
  windowEndHHMM: string;
  breakfastHHMM: string;
  breakfastEndHHMM: string;
  lunchHHMM: string;
  lunchEndHHMM: string;
  dinnerHHMM: string;
  dinnerEndHHMM: string;
  sleepHHMM: string;
  schedule: EatingSlotPlan[];
  fastingAllowed: boolean;
  fastingBlockedReason?: string;
  recommendedFasting: FastingProtocol;
  dietPreference: string;
}

function parseTimeToMinutes(timeStr: string, fallbackMinutes: number): number {
  const parts = timeStr?.split(':').map(Number);
  if (!parts || parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return fallbackMinutes;
  }
  return parts[0] * 60 + parts[1];
}

function formatMinutes(totalMin: number): string {
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function formatMinutes24(totalMin: number): string {
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getAgeYears(dob?: string | null): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const diff = Date.now() - birth.getTime();
  return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
}

export function hasHealthTextEntry(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const cleaned = value.trim().toLowerCase();
  if (!cleaned) return false;
  return !/^(none|no|n\/a|na|nil|nothing|nope|-+|—+)$/.test(cleaned);
}

export function buildNutritionPlan(
  profile: UserProfile | null,
  assessment: BodyAssessment | null,
  activeGoal: FitnessGoal | null,
  overrideCalories?: number | null
): NutritionPlanSummary {
  const s3 = (assessment?.stage3EatingBehaviour || {}) as Record<string, string>;
  const s4 = (assessment?.stage4Lifestyle || {}) as Record<string, string>;
  const s5 = (assessment?.stage5Goals || {}) as Record<string, string>;
  const s6 = (assessment?.stage6HealthSafety || {}) as Record<string, unknown>;

  const weightKg = profile?.currentWeightKg || 68;
  const heightCm = profile?.heightCm || 170;
  const age = getAgeYears(profile?.dateOfBirth) ?? 26;
  const sex = profile?.biologicalSex || 'prefer_not_to_say';

  // Mifflin-St Jeor BMR estimate (using actual measurements, never pseudoscientific body types)
  const sexOffset = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset;

  const activityMap: Record<string, number> = {
    sedentary: 1.25,
    light: 1.38,
    moderate: 1.52,
    active: 1.68,
  };
  const multiplier = activityMap[s4.dailyActivity || 'light'] ?? 1.38;
  const maintenance = Math.round(bmr * multiplier);

  const rawGoal = activeGoal?.goalType || s5.primaryGoal || 'body_recomposition';
  let goalDirection: 'lose' | 'gain' | 'maintain' = 'maintain';
  let goalLabel = 'Balanced Recomposition';
  let calorieAdjust = 0;

  if (rawGoal === 'weight_loss' || rawGoal === 'fat_reduction') {
    goalDirection = 'lose';
    goalLabel = rawGoal === 'weight_loss' ? 'Gentle Weight Loss' : 'Fat Reduction';
    calorieAdjust = -350;
  } else if (rawGoal === 'weight_gain' || rawGoal === 'muscle_development') {
    goalDirection = 'gain';
    goalLabel = rawGoal === 'weight_gain' ? 'Healthy Weight Gain' : 'Muscle Development';
    calorieAdjust = 300;
  } else {
    goalDirection = 'maintain';
    goalLabel =
      rawGoal === 'general_fitness'
        ? 'General Fitness'
        : rawGoal === 'lifestyle_consistency'
          ? 'Lifestyle Consistency'
          : 'Body Recomposition';
  }

  // Safe floor so the system never recommends extreme calorie restriction
  const computedCalories = Math.max(1450, Math.round((maintenance + calorieAdjust) / 50) * 50);
  const dailyCalories = overrideCalories && overrideCalories >= 1200 ? overrideCalories : computedCalories;

  const proteinFactor = goalDirection === 'gain' ? 1.7 : goalDirection === 'lose' ? 1.6 : 1.5;
  const proteinTargetG = Math.round(weightKg * proteinFactor);
  const fatTargetG = Math.round((dailyCalories * 0.27) / 9);
  const carbsTargetG = Math.max(
    80,
    Math.round((dailyCalories - proteinTargetG * 4 - fatTargetG * 9) / 4)
  );

  // Adaptive eating times derived from user's wake/sleep & meal window
  const wakeMin = parseTimeToMinutes(s4.wakeTime || '06:30', 390);
  const sleepMin = parseTimeToMinutes(s4.sleepTime || '22:30', 1350);
  const firstMealPref = parseTimeToMinutes(s3.firstMealTime || '08:00', wakeMin + 90);
  const lastMealPref = parseTimeToMinutes(s3.lastMealTime || '20:00', sleepMin - 150);

  const startMin = Math.max(wakeMin + 45, Math.min(firstMealPref, wakeMin + 240));
  const endMin = Math.min(sleepMin - 120, Math.max(lastMealPref, startMin + 480));
  const midMin = Math.round((startMin + endMin) / 2);

  const schedule: EatingSlotPlan[] = [
    {
      slot: 'Breakfast',
      timeRange: `${formatMinutes(startMin)} – ${formatMinutes(startMin + 60)}`,
      targetCalories: Math.round(dailyCalories * 0.27),
      note:
        goalDirection === 'gain'
          ? 'Start with complex carbs + protein within 90 min of waking.'
          : 'Balanced protein + fibre to keep morning energy steady.',
    },
    {
      slot: 'Lunch',
      timeRange: `${formatMinutes(midMin - 30)} – ${formatMinutes(midMin + 45)}`,
      targetCalories: Math.round(dailyCalories * 0.38),
      note: 'Main nourishing meal — pair rice or whole grains with lean protein and greens.',
    },
    {
      slot: 'Dinner',
      timeRange: `${formatMinutes(endMin - 75)} – ${formatMinutes(endMin)}`,
      targetCalories: Math.round(dailyCalories * (goalDirection === 'gain' ? 0.25 : 0.35)),
      note: 'Finish 2–3 hours before sleep for comfortable digestion and better rest.',
    },
  ];

  if (goalDirection === 'gain') {
    const snackMin = Math.round((midMin + endMin) / 2);
    schedule.splice(2, 0, {
      slot: 'Optional Snack',
      timeRange: `${formatMinutes(snackMin - 15)} – ${formatMinutes(snackMin + 30)}`,
      targetCalories: Math.round(dailyCalories * 0.1),
      note: 'Easy calorie & protein bridge (curd, banana, eggs, or nuts).',
    });
  }

  // Strict safety screening for Optional Smart Fasting
  let fastingAllowed = true;
  let fastingBlockedReason: string | undefined;
  if (age < 18) {
    fastingAllowed = false;
    fastingBlockedReason = 'Fasting schedules are disabled for users under 18.';
  } else if (Boolean(s6.eatingDisorderConcern)) {
    fastingAllowed = false;
    fastingBlockedReason =
      'Optional fasting is disabled based on your safety preferences. Focus on regular, nourishing meals.';
  } else if (Boolean(s6.pregnantOrBreastfeeding)) {
    fastingAllowed = false;
    fastingBlockedReason =
      'Fasting is not recommended during pregnancy or breastfeeding without medical guidance.';
  } else if (
    hasHealthTextEntry(s6.medicalConditions) ||
    hasHealthTextEntry(s6.medications)
  ) {
    fastingAllowed = false;
    fastingBlockedReason =
      'Because you noted a medical condition or medication, consult a healthcare professional before trying fasting.';
  }

  const recommendedFasting: FastingProtocol = !fastingAllowed
    ? 'off'
    : goalDirection === 'gain'
      ? 'off'
      : goalDirection === 'lose'
        ? '14:10'
        : '12:12';

  return {
    dailyCalories,
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
    goalDirection,
    goalLabel,
    eatingWindow: `${formatMinutes(startMin)} – ${formatMinutes(endMin)}`,
    windowStartHHMM: formatMinutes24(startMin),
    windowEndHHMM: formatMinutes24(endMin),
    breakfastHHMM: formatMinutes24(startMin),
    breakfastEndHHMM: formatMinutes24(startMin + 60),
    lunchHHMM: formatMinutes24(midMin - 30),
    lunchEndHHMM: formatMinutes24(midMin + 45),
    dinnerHHMM: formatMinutes24(endMin - 75),
    dinnerEndHHMM: formatMinutes24(endMin),
    sleepHHMM: formatMinutes24(sleepMin),
    schedule,
    fastingAllowed,
    fastingBlockedReason,
    recommendedFasting,
    dietPreference: s3.dietPreference || 'sri_lankan_mixed',
  };
}

export const SUGGESTED_MEALS: SuggestedMeal[] = [
  // BREAKFAST
  {
    id: 'bf-string-hoppers-eggs',
    slot: 'Breakfast',
    title: 'Red String Hoppers, Dhal & Boiled Eggs',
    itemsSummary: '6 red string hoppers · 1/2 cup parippu · 2 boiled eggs',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'pescatarian'],
    goals: ['lose', 'maintain', 'gain'],
    calories: 500,
    proteinG: 25,
    carbsG: 58,
    fatG: 18,
  },
  {
    id: 'bf-roti-chicken-curry',
    slot: 'Breakfast',
    title: 'Pol Roti with Chicken Curry',
    itemsSummary: '2 pol roti · 1 serving chicken curry · light lunu miris',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed'],
    goals: ['gain', 'maintain'],
    calories: 690,
    proteinG: 34,
    carbsG: 72,
    fatG: 28,
  },
  {
    id: 'bf-parata-dhal-egg',
    slot: 'Breakfast',
    title: 'Parata with Dhal Curry & Boiled Egg',
    itemsSummary: '2 parata · 1/2 cup dhal curry · 1 boiled egg',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'pescatarian'],
    goals: ['gain', 'maintain'],
    calories: 620,
    proteinG: 20,
    carbsG: 78,
    fatG: 24,
  },
  {
    id: 'bf-omelette-toast',
    slot: 'Breakfast',
    title: '2-Egg Omelette & Wholegrain Toast',
    itemsSummary: '2-egg onion & chilli omelette · 2 slices toast',
    origin: 'Global',
    diets: ['sri_lankan_mixed', 'vegetarian', 'pescatarian'],
    goals: ['lose', 'maintain'],
    calories: 390,
    proteinG: 19,
    carbsG: 32,
    fatG: 20,
  },
  {
    id: 'bf-boiled-eggs-banana',
    slot: 'Breakfast',
    title: 'Boiled Eggs & Banana (Quick Office Start)',
    itemsSummary: '3 boiled eggs · 1 medium banana · black coffee / tea',
    origin: 'Global',
    diets: ['sri_lankan_mixed', 'vegetarian', 'pescatarian'],
    goals: ['lose', 'maintain'],
    calories: 335,
    proteinG: 20,
    carbsG: 29,
    fatG: 16,
  },
  {
    id: 'bf-oats-banana-curd',
    slot: 'Breakfast',
    title: 'Rolled Oats, Banana & Curd Bowl',
    itemsSummary: '1 bowl oats · 1 medium banana · 1/2 cup plain curd',
    origin: 'Global',
    diets: ['sri_lankan_mixed', 'vegetarian', 'pescatarian'],
    goals: ['gain', 'maintain'],
    calories: 460,
    proteinG: 16,
    carbsG: 75,
    fatG: 11,
  },
  {
    id: 'bf-egg-hoppers-sambol',
    slot: 'Breakfast',
    title: '2 Egg Hoppers & Light Pol Sambol',
    itemsSummary: '2 egg hoppers · 1 tbsp pol sambol',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'pescatarian'],
    goals: ['lose', 'maintain'],
    calories: 435,
    proteinG: 17,
    carbsG: 46,
    fatG: 20,
  },
  {
    id: 'bf-pittu-dhal',
    slot: 'Breakfast',
    title: 'Kurakkan / Red Pittu & Dhal Curry',
    itemsSummary: '1 medium pittu · 3/4 cup parippu · greens',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'vegetarian', 'pescatarian', 'vegan'],
    goals: ['gain', 'maintain'],
    calories: 495,
    proteinG: 17,
    carbsG: 71,
    fatG: 16,
  },
  {
    id: 'bf-chickpea-bowl',
    slot: 'Breakfast',
    title: 'Boiled Chickpeas (Kadala) & Coconut',
    itemsSummary: '1 cup boiled kadala · light grated coconut · onion & lime',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'vegetarian', 'pescatarian', 'vegan'],
    goals: ['lose', 'maintain', 'gain'],
    calories: 380,
    proteinG: 16,
    carbsG: 54,
    fatG: 11,
  },

  // LUNCH
  {
    id: 'ln-red-rice-chicken',
    slot: 'Lunch',
    title: 'Red Rice, Chicken Curry, Dhal & Gotukola',
    itemsSummary: '1.25 cups red rice · chicken curry · 1/2 cup dhal · gotukola mallum',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed'],
    goals: ['maintain', 'gain'],
    calories: 740,
    proteinG: 42,
    carbsG: 80,
    fatG: 26,
  },
  {
    id: 'ln-shawarma-wrap',
    slot: 'Lunch',
    title: 'Chicken Shawarma Wrap',
    itemsSummary: '1 regular grilled chicken shawarma wrap · garlic sauce & salad',
    origin: 'Global',
    diets: ['sri_lankan_mixed'],
    goals: ['maintain', 'gain'],
    calories: 560,
    proteinG: 32,
    carbsG: 52,
    fatG: 24,
  },
  {
    id: 'ln-parata-chicken',
    slot: 'Lunch',
    title: 'Parata with Chicken Curry & Gravy',
    itemsSummary: '2 parata · 1 serving chicken curry · cucumber salad',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed'],
    goals: ['gain', 'maintain'],
    calories: 710,
    proteinG: 34,
    carbsG: 76,
    fatG: 29,
  },
  {
    id: 'ln-red-rice-fish-lean',
    slot: 'Lunch',
    title: 'Red Rice, Fish Ambul Thiyal & Mallum',
    itemsSummary: '1 cup red rice · fish ambul thiyal · 1/2 cup dhal · gotukola mallum',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'pescatarian'],
    goals: ['lose', 'maintain'],
    calories: 615,
    proteinG: 40,
    carbsG: 72,
    fatG: 18,
  },
  {
    id: 'ln-grilled-chicken-plate',
    slot: 'Lunch',
    title: 'Grilled Chicken, Red Rice & Steamed Veggies',
    itemsSummary: '150g grilled chicken · 1 cup red rice · mixed vegetables',
    origin: 'Global',
    diets: ['sri_lankan_mixed'],
    goals: ['lose', 'maintain', 'gain'],
    calories: 560,
    proteinG: 52,
    carbsG: 55,
    fatG: 11,
  },
  {
    id: 'ln-veg-rice-curry',
    slot: 'Lunch',
    title: 'Red Rice, Dhal, Soya / Chickpea & Mallum',
    itemsSummary: '1 cup red rice · 3/4 cup dhal · spiced soya/chickpea · gotukola',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'vegetarian', 'pescatarian', 'vegan'],
    goals: ['lose', 'maintain', 'gain'],
    calories: 590,
    proteinG: 26,
    carbsG: 82,
    fatG: 16,
  },

  // DINNER
  {
    id: 'dn-roti-chicken-curry',
    slot: 'Dinner',
    title: 'Roti with Chicken Curry',
    itemsSummary: '2 pol / flat roti · 1 serving chicken curry · cucumber salad',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed'],
    goals: ['gain', 'maintain'],
    calories: 660,
    proteinG: 33,
    carbsG: 68,
    fatG: 27,
  },
  {
    id: 'dn-shawarma-light',
    slot: 'Dinner',
    title: 'Grilled Chicken Shawarma Wrap',
    itemsSummary: '1 chicken shawarma wrap (light sauce) · side salad',
    origin: 'Global',
    diets: ['sri_lankan_mixed'],
    goals: ['lose', 'maintain', 'gain'],
    calories: 510,
    proteinG: 32,
    carbsG: 48,
    fatG: 20,
  },
  {
    id: 'dn-parata-omelette',
    slot: 'Dinner',
    title: 'Parata with 2-Egg Omelette & Curry',
    itemsSummary: '2 parata · 2-egg omelette · light gravy',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'pescatarian'],
    goals: ['gain', 'maintain'],
    calories: 640,
    proteinG: 24,
    carbsG: 72,
    fatG: 28,
  },
  {
    id: 'dn-string-hoppers-fish',
    slot: 'Dinner',
    title: 'String Hoppers & Fish Curry (Light)',
    itemsSummary: '6 red string hoppers · fish ambul thiyal · mallum',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'pescatarian'],
    goals: ['lose', 'maintain'],
    calories: 435,
    proteinG: 31,
    carbsG: 48,
    fatG: 13,
  },
  {
    id: 'dn-eggs-avocado-toast',
    slot: 'Dinner',
    title: 'Boiled Eggs, Wholegrain Toast & Greens',
    itemsSummary: '3 boiled eggs · 2 wholegrain slices · leafy salad',
    origin: 'Global',
    diets: ['sri_lankan_mixed', 'vegetarian', 'pescatarian'],
    goals: ['lose', 'maintain'],
    calories: 440,
    proteinG: 25,
    carbsG: 34,
    fatG: 21,
  },
  {
    id: 'dn-plant-dhal-roti',
    slot: 'Dinner',
    title: 'Kurakkan Roti, Parippu & Stir-Fried Greens',
    itemsSummary: '2 kurakkan roti · 3/4 cup dhal · leafy stir-fry',
    origin: 'Sri Lankan',
    diets: ['sri_lankan_mixed', 'vegetarian', 'pescatarian', 'vegan'],
    goals: ['lose', 'maintain', 'gain'],
    calories: 470,
    proteinG: 18,
    carbsG: 66,
    fatG: 14,
  },
];

export function getSuggestedMealsForSlot(
  slot: MealSlot,
  dietPreference: string,
  goalDirection: 'lose' | 'gain' | 'maintain'
): SuggestedMeal[] {
  const bySlot = SUGGESTED_MEALS.filter((m) => m.slot === slot);
  const dietMatched = bySlot.filter((m) =>
    m.diets.includes(dietPreference as SuggestedMeal['diets'][number])
  );
  const pool = dietMatched.length > 0 ? dietMatched : bySlot;
  // Prioritize meals suited for the user's goal direction first
  return [...pool].sort((a, b) => {
    const aMatch = a.goals.includes(goalDirection) ? 0 : 1;
    const bMatch = b.goals.includes(goalDirection) ? 0 : 1;
    return aMatch - bMatch;
  });
}

export interface EstimatedFoodResult {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  matchedCategory: string;
}

/**
 * Intelligent deterministic nutrition estimator for custom Sri Lankan & international foods
 * (e.g. "Cheese Roll", "Chicken Bun", "Chicken Kottu", "Beef Shawarma", "Milk Tea", etc.).
 */
export function estimateCustomFoodNutrition(
  rawName: string,
  portionSize: 'small' | 'regular' | 'large' = 'regular'
): EstimatedFoodResult {
  const q = rawName.toLowerCase().trim();
  const mult = portionSize === 'small' ? 0.75 : portionSize === 'large' ? 1.35 : 1;

  // Base food patterns (ordered most specific first)
  const rules: {
    match: RegExp;
    label: string;
    cal: number;
    p: number;
    c: number;
    f: number;
  }[] = [
    { match: /cheese\s*roll|cheese\s*bun|cheese\s*pastry/, label: 'Cheese Bakery / Short Eat', cal: 320, p: 11, c: 30, f: 17 },
    { match: /chicken\s*bun|fish\s*bun|egg\s*bun|sausage\s*bun|seeni\s*sambol\s*bun/, label: 'Sri Lankan Savoury Bun', cal: 310, p: 13, c: 38, f: 12 },
    { match: /fish\s*roll|chicken\s*roll|egg\s*roll|veg\s*roll|spring\s*roll|cutlet|patty|samosa|ulundu\s*vadai|vadai/, label: 'Sri Lankan Short Eat', cal: 240, p: 8, c: 26, f: 12 },
    { match: /shawarma|wrap|burrito|submarine|sub\b/, label: 'Wrap / Shawarma / Sub', cal: 520, p: 28, c: 50, f: 22 },
    { match: /cheese\s*kottu/, label: 'Cheese Kottu', cal: 860, p: 32, c: 82, f: 44 },
    { match: /kottu/, label: 'Kottu', cal: 680, p: 28, c: 78, f: 28 },
    { match: /fried\s*rice|nasigoreng|biryani|biriyani/, label: 'Fried Rice / Biryani', cal: 650, p: 24, c: 82, f: 24 },
    { match: /parata|paratha/, label: 'Parata', cal: 280, p: 6, c: 38, f: 11 },
    { match: /roti|rotti|chapati/, label: 'Roti', cal: 245, p: 5, c: 34, f: 10 },
    { match: /omelette|omelet|scrambled/, label: 'Egg Omelette', cal: 210, p: 14, c: 2, f: 16 },
    { match: /boiled\s*egg|eggs?\b/, label: 'Eggs', cal: 155, p: 13, c: 1, f: 11 },
    { match: /burger|cheeseburger/, label: 'Burger', cal: 540, p: 26, c: 44, f: 28 },
    { match: /pizza/, label: 'Pizza Slice', cal: 290, p: 12, c: 34, f: 12 },
    { match: /sandwich|toast/, label: 'Sandwich / Toast', cal: 310, p: 13, c: 36, f: 12 },
    { match: /noodles|pasta|spaghetti|macaroni/, label: 'Noodles / Pasta', cal: 460, p: 15, c: 64, f: 15 },
    { match: /kiribath|milk\s*rice/, label: 'Kiribath (Milk Rice)', cal: 310, p: 6, c: 48, f: 10 },
    { match: /dosa|thosai|idli|vada/, label: 'South Indian / Thosai', cal: 270, p: 7, c: 44, f: 7 },
    { match: /hopper/, label: 'Hopper', cal: 150, p: 4, c: 24, f: 4 },
    { match: /pastry|puff|croissant|cake|donut|doughnut|muffin/, label: 'Bakery / Pastry', cal: 340, p: 6, c: 42, f: 17 },
    { match: /iced\s*coffee|milk\s*tea|latte|cappuccino|milo|faluda/, label: 'Sweetened Beverage', cal: 165, p: 4, c: 26, f: 5 },
    { match: /protein\s*shake|whey/, label: 'Protein Shake', cal: 160, p: 26, c: 8, f: 3 },
    { match: /smoothie|juice/, label: 'Smoothie / Juice', cal: 190, p: 4, c: 38, f: 2 },
    { match: /salad/, label: 'Fresh Salad', cal: 180, p: 8, c: 16, f: 9 },
    { match: /curry|chicken|fish|beef|pork|prawn/, label: 'Protein Dish / Curry', cal: 270, p: 26, c: 8, f: 15 },
    { match: /rice/, label: 'Rice Meal', cal: 420, p: 12, c: 68, f: 10 },
  ];

  let base = { label: 'General Mixed Food', cal: 280, p: 10, c: 34, f: 11 };
  for (const r of rules) {
    if (r.match.test(q)) {
      base = { label: r.label, cal: r.cal, p: r.p, c: r.c, f: r.f };
      break;
    }
  }

  // Ingredient modifiers (only apply when not already baked into exact match)
  let cal = base.cal;
  let p = base.p;
  let c = base.c;
  let f = base.f;

  if (/cheese/.test(q) && !/cheese/.test(base.label.toLowerCase())) {
    cal += 95;
    p += 6;
    f += 8;
  }
  if (/chicken|beef|tuna|fish|prawn|turkey/.test(q) && p < 16) {
    cal += 80;
    p += 12;
    f += 3;
  }
  if (/egg/.test(q) && !/egg/i.test(base.label)) {
    cal += 75;
    p += 6;
    f += 5;
  }
  if (/fried|devilled|crispy/.test(q) && !/fried|kottu/i.test(base.label)) {
    cal += 85;
    f += 8;
  }
  if (/double|extra/.test(q)) {
    cal *= 1.35;
    p *= 1.35;
    c *= 1.25;
    f *= 1.35;
  }

  return {
    calories: Math.round((cal * mult) / 5) * 5,
    proteinG: Math.round(p * mult * 10) / 10,
    carbsG: Math.round(c * mult * 10) / 10,
    fatG: Math.round(f * mult * 10) / 10,
    matchedCategory: base.label,
  };
}
