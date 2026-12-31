'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Flame,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getUserPreferences } from '@/services/userService';
import {
  addMealLog,
  deleteMealLog,
  getAssessment,
  getGoals,
  getMealLogs,
} from '@/services/bodyflowService';
import {
  buildNutritionPlan,
  estimateCustomFoodNutrition,
  getSuggestedMealsForSlot,
  type FastingProtocol,
  type MealSlot,
  type SuggestedMeal,
} from '@/lib/calculations/nutritionEngine';
import { getLocalDateKey } from '@/lib/date';
import type { BodyAssessment, FitnessGoal, MealLog } from '@/lib/types/database';
import { Button, Card, Input, Modal, ProgressBar, Select, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

interface FoodItem {
  name: string;
  origin: 'Sri Lankan' | 'Global';
  portion: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

const FOOD_CATALOGUE: FoodItem[] = [
  { name: 'Red Rice (Cooked)', origin: 'Sri Lankan', portion: '1 cup (180g)', calories: 215, proteinG: 5, carbsG: 45, fatG: 1.5 },
  { name: 'White Rice (Cooked)', origin: 'Sri Lankan', portion: '1 cup (180g)', calories: 230, proteinG: 4.3, carbsG: 50, fatG: 0.4 },
  { name: 'Dhal Curry (Parippu)', origin: 'Sri Lankan', portion: '1/2 cup (120g)', calories: 165, proteinG: 8, carbsG: 18, fatG: 7 },
  { name: 'String Hoppers (Red)', origin: 'Sri Lankan', portion: '6 pieces', calories: 180, proteinG: 4, carbsG: 39, fatG: 0.8 },
  { name: 'Pittu', origin: 'Sri Lankan', portion: '1 medium piece (120g)', calories: 260, proteinG: 5, carbsG: 44, fatG: 7 },
  { name: 'Pol Roti (Coconut Roti)', origin: 'Sri Lankan', portion: '1 roti', calories: 245, proteinG: 5, carbsG: 34, fatG: 10 },
  { name: 'Egg Hopper', origin: 'Sri Lankan', portion: '1 hopper', calories: 195, proteinG: 8, carbsG: 22, fatG: 8 },
  { name: 'Sri Lankan Chicken Curry', origin: 'Sri Lankan', portion: '1 serving (150g)', calories: 260, proteinG: 26, carbsG: 6, fatG: 14 },
  { name: 'Fish Ambul Thiyal', origin: 'Sri Lankan', portion: '1 piece (120g)', calories: 190, proteinG: 25, carbsG: 3, fatG: 8 },
  { name: 'Pol Sambol', origin: 'Sri Lankan', portion: '2 tbsp (30g)', calories: 95, proteinG: 1.2, carbsG: 4, fatG: 8.5 },
  { name: 'Gotukola Mallum', origin: 'Sri Lankan', portion: '1/2 cup', calories: 65, proteinG: 2, carbsG: 6, fatG: 4 },
  { name: 'Boiled Eggs', origin: 'Global', portion: '2 large eggs', calories: 155, proteinG: 13, carbsG: 1, fatG: 11 },
  { name: 'Rolled Oats with Milk', origin: 'Global', portion: '1 bowl (250g)', calories: 260, proteinG: 10, carbsG: 42, fatG: 5.5 },
  { name: 'Grilled Chicken Breast', origin: 'Global', portion: '150g', calories: 245, proteinG: 45, carbsG: 0, fatG: 5.5 },
  { name: 'Banana (Medium)', origin: 'Global', portion: '1 banana', calories: 105, proteinG: 1.3, carbsG: 27, fatG: 0.4 },
  { name: 'Plain Curd / Yogurt', origin: 'Sri Lankan', portion: '1/2 cup (125g)', calories: 95, proteinG: 5, carbsG: 6, fatG: 5.5 },
];

const FASTING_HOURS: Record<FastingProtocol, number> = {
  off: 0,
  '12:12': 12,
  '14:10': 14,
  '16:8': 16,
};

const FAST_STORAGE_KEY = 'bodyflow_active_fast';

export default function NutritionPage() {
  const { firebaseUser, profile } = useAuth();

  const [tab, setTab] = useState<'suggestions' | 'schedule' | 'quicklog'>('suggestions');
  const [mealSlot, setMealSlot] = useState<MealSlot>('Breakfast');
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [assessment, setAssessment] = useState<BodyAssessment | null>(null);
  const [activeGoal, setActiveGoal] = useState<FitnessGoal | null>(null);
  const [calorieOverride, setCalorieOverride] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Quick log & search state
  const [mealSearch, setMealSearch] = useState('');
  const [search, setSearch] = useState('');
  const [mealLabel, setMealLabel] = useState<MealSlot | 'Snack'>('Breakfast');
  const [servings, setServings] = useState('1');

  // Smart Custom Food Modal state
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customSlot, setCustomSlot] = useState<MealSlot | 'Snack'>('Breakfast');
  const [customSize, setCustomSize] = useState<'small' | 'regular' | 'large'>('regular');
  const [customCal, setCustomCal] = useState('');
  const [customP, setCustomP] = useState('');
  const [customC, setCustomC] = useState('');
  const [customF, setCustomF] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [savingCustom, setSavingCustom] = useState(false);

  // Optional fasting state (persisted locally for live timer)
  const [fastingProtocol, setFastingProtocol] = useState<FastingProtocol>('off');
  const [fastStartedAt, setFastStartedAt] = useState<number | null>(null);
  const [nowTs, setNowTs] = useState<number>(() => Date.now());

  const today = getLocalDateKey();

  useEffect(() => {
    if (!firebaseUser) return;
    Promise.all([
      getMealLogs(firebaseUser.uid),
      getAssessment(firebaseUser.uid),
      getGoals(firebaseUser.uid),
      getUserPreferences(firebaseUser.uid),
    ])
      .then(([loadedLogs, loadedAssessment, loadedGoals, prefs]) => {
        setLogs(loadedLogs);
        setAssessment(loadedAssessment);
        setActiveGoal(loadedGoals.find((g) => g.status === 'active') || loadedGoals[0] || null);
        if (prefs?.dailyCalorieTarget) setCalorieOverride(prefs.dailyCalorieTarget);
      })
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { protocol: FastingProtocol; startedAt: number | null };
        if (parsed.protocol) setFastingProtocol(parsed.protocol);
        if (parsed.startedAt) setFastStartedAt(parsed.startedAt);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!fastStartedAt) return;
    const id = setInterval(() => setNowTs(Date.now()), 30000);
    return () => clearInterval(id);
  }, [fastStartedAt]);

  const plan = useMemo(
    () => buildNutritionPlan(profile, assessment, activeGoal, calorieOverride),
    [profile, assessment, activeGoal, calorieOverride]
  );

  const suggestedMeals = useMemo(() => {
    const base = getSuggestedMealsForSlot(mealSlot, plan.dietPreference, plan.goalDirection);
    const q = mealSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.itemsSummary.toLowerCase().includes(q) ||
        m.origin.toLowerCase().includes(q)
    );
  }, [mealSlot, mealSearch, plan.dietPreference, plan.goalDirection]);

  // Auto-estimate nutrition whenever custom food name or portion size changes
  useEffect(() => {
    if (!customName.trim()) {
      setCustomCal('');
      setCustomP('');
      setCustomC('');
      setCustomF('');
      setCustomCategory('');
      return;
    }
    const est = estimateCustomFoodNutrition(customName, customSize);
    setCustomCal(String(est.calories));
    setCustomP(String(est.proteinG));
    setCustomC(String(est.carbsG));
    setCustomF(String(est.fatG));
    setCustomCategory(est.matchedCategory);
  }, [customName, customSize]);

  const openCustomModal = (prefillName = '', slot: MealSlot | 'Snack' = mealSlot) => {
    setCustomName(prefillName);
    setCustomSlot(slot);
    setCustomSize('regular');
    setCustomOpen(true);
  };

  const handleSaveCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !customName.trim()) return;
    setSavingCustom(true);
    try {
      const est = estimateCustomFoodNutrition(customName, customSize);
      const created = await addMealLog(firebaseUser.uid, {
        date: today,
        mealLabel: customSlot,
        foodName: customName.trim(),
        portionLabel: `${customSize} portion (${est.matchedCategory})`,
        servings: 1,
        calories: Number(customCal) || est.calories,
        proteinG: Number(customP) || est.proteinG,
        carbsG: Number(customC) || est.carbsG,
        fatG: Number(customF) || est.fatG,
      });
      setLogs((prev) => [created, ...prev]);
      setCustomOpen(false);
      setCustomName('');
      setMealSearch('');
    } finally {
      setSavingCustom(false);
    }
  };

  const todayLogs = logs.filter((l) => l.date === today);
  const totals = todayLogs.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: Math.round((acc.protein + item.proteinG) * 10) / 10,
      carbs: Math.round((acc.carbs + item.carbsG) * 10) / 10,
      fat: Math.round((acc.fat + item.fatG) * 10) / 10,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const handleSelectSuggested = async (meal: SuggestedMeal) => {
    if (!firebaseUser) return;
    setSavingId(meal.id);
    try {
      const created = await addMealLog(firebaseUser.uid, {
        date: today,
        mealLabel: meal.slot,
        foodName: meal.title,
        portionLabel: meal.itemsSummary,
        servings: 1,
        calories: meal.calories,
        proteinG: meal.proteinG,
        carbsG: meal.carbsG,
        fatG: meal.fatG,
      });
      setLogs((prev) => [created, ...prev]);
    } finally {
      setSavingId(null);
    }
  };

  type PlateLevel = 'light' | 'balanced' | 'heavy' | 'skipped';

  const handlePlateCheckIn = async (slot: MealSlot, level: PlateLevel) => {
    if (!firebaseUser) return;
    const key = `plate-${slot}-${level}`;
    setSavingId(key);
    try {
      const slotPlan = plan.schedule.find((s) => s.slot === slot);
      const baseCal = slotPlan?.targetCalories || Math.round(plan.dailyCalories * 0.33);
      const share = baseCal / Math.max(1, plan.dailyCalories);

      const mult =
        level === 'skipped' ? 0 : level === 'light' ? 0.75 : level === 'heavy' ? 1.25 : 1;

      const labelMap: Record<PlateLevel, string> = {
        light: `Light ${slot} Plate`,
        balanced: `Balanced ${slot} Plate`,
        heavy: `Heavy ${slot} Plate`,
        skipped: `${slot} Skipped`,
      };

      const portionMap: Record<PlateLevel, string> = {
        light: 'Quick check-in (~75% target)',
        balanced: 'Quick check-in (ate as planned)',
        heavy: 'Quick check-in (~125% target)',
        skipped: 'No meal taken · stay hydrated',
      };

      const created = await addMealLog(firebaseUser.uid, {
        date: today,
        mealLabel: slot,
        foodName: labelMap[level],
        portionLabel: portionMap[level],
        servings: 1,
        calories: Math.round(baseCal * mult),
        proteinG: Math.round(plan.proteinTargetG * share * mult),
        carbsG: Math.round(plan.carbsTargetG * share * mult),
        fatG: Math.round(plan.fatTargetG * share * mult),
      });
      setLogs((prev) => [created, ...prev]);
    } finally {
      setSavingId(null);
    }
  };

  const handleQuickLog = async (food: FoodItem) => {
    if (!firebaseUser) return;
    setSavingId(food.name);
    const mult = Math.max(0.25, Number(servings) || 1);
    try {
      const created = await addMealLog(firebaseUser.uid, {
        date: today,
        mealLabel,
        foodName: food.name,
        portionLabel: food.portion,
        servings: mult,
        calories: Math.round(food.calories * mult),
        proteinG: Math.round(food.proteinG * mult * 10) / 10,
        carbsG: Math.round(food.carbsG * mult * 10) / 10,
        fatG: Math.round(food.fatG * mult * 10) / 10,
      });
      setLogs((prev) => [created, ...prev]);
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!firebaseUser) return;
    await deleteMealLog(firebaseUser.uid, id);
    setLogs((prev) => prev.filter((l) => l.id !== id));
  };

  const updateFasting = (protocol: FastingProtocol, startedAt: number | null) => {
    setFastingProtocol(protocol);
    setFastStartedAt(startedAt);
    setNowTs(Date.now());
    try {
      localStorage.setItem(FAST_STORAGE_KEY, JSON.stringify({ protocol, startedAt }));
    } catch {
      // ignore
    }
  };

  const fastTargetHours = FASTING_HOURS[fastingProtocol];
  const elapsedMs = fastStartedAt ? Math.max(0, nowTs - fastStartedAt) : 0;
  const elapsedHours = elapsedMs / 3600000;
  const fastPct =
    fastTargetHours > 0 ? Math.min(100, Math.round((elapsedHours / fastTargetHours) * 100)) : 0;

  const filteredFoods = FOOD_CATALOGUE.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.origin.toLowerCase().includes(search.toLowerCase())
  );

  const calPct = Math.min(100, Math.round((totals.calories / plan.dailyCalories) * 100));

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      {/* Telemetry Header */}
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>{plan.goalLabel} · Adaptive Nutrition</span>
          <h1 className={styles.pageTitle}>Nutrition</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Today / Target</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {totals.calories}
              <span className={styles.metricUnit}>/ {plan.dailyCalories} kcal</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Protein</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {totals.protein}
              <span className={styles.metricUnit}>/ {plan.proteinTargetG}g</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Eating Window</span>
            <span className={styles.metricValue} style={{ fontSize: '0.95rem' }}>
              {plan.eatingWindow}
            </span>
          </div>
        </div>
      </section>

      {/* 1-Tap Quick Plate Check-In (Light / Balanced / Heavy / Skipped) */}
      <Card padding="md">
        <div className={styles.rowBetween} style={{ marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.4rem' }}>
          <div>
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              1-Tap Meal Check-In
            </h2>
            <p className={styles.smallMuted}>
              Skip searching — tap how you ate for each meal (or mark Skipped).
            </p>
          </div>
          <StatusBadge tone="in_progress">
            {(['Breakfast', 'Lunch', 'Dinner'] as MealSlot[]).filter((s) =>
              todayLogs.some((l) => l.mealLabel.toLowerCase() === s.toLowerCase())
            ).length}{' '}
            / 3 Checked In
          </StatusBadge>
        </div>

        <div className={styles.grid3}>
          {(['Breakfast', 'Lunch', 'Dinner'] as MealSlot[]).map((slot) => {
            const slotPlan = plan.schedule.find((s) => s.slot === slot);
            const slotLogs = todayLogs.filter(
              (l) => l.mealLabel.toLowerCase() === slot.toLowerCase()
            );
            const latestSlotLog = slotLogs[0];
            const isSkipped = latestSlotLog?.foodName.toLowerCase().includes('skipped');
            const slotTotalCal = slotLogs.reduce((sum, l) => sum + l.calories, 0);

            return (
              <div
                key={slot}
                style={{
                  padding: '0.78rem 0.85rem',
                  borderRadius: 16,
                  background: 'var(--bg-surface)',
                  border: latestSlotLog
                    ? '1px solid var(--text-primary)'
                    : '1px solid var(--line-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div className={styles.rowBetween}>
                  <div>
                    <strong style={{ fontSize: '0.88rem', display: 'block' }}>{slot}</strong>
                    <span className={styles.smallMuted} style={{ fontSize: '0.71rem' }}>
                      {slotPlan ? `${slotPlan.timeRange} · ~${slotPlan.targetCalories} kcal` : ''}
                    </span>
                  </div>
                  {latestSlotLog && (
                    <button
                      type="button"
                      onClick={() => handleDelete(latestSlotLog.id)}
                      className={styles.modulePill}
                      style={{ cursor: 'pointer', padding: '0.2rem 0.55rem', fontSize: '0.7rem' }}
                      title="Undo check-in"
                    >
                      Undo
                    </button>
                  )}
                </div>

                {latestSlotLog ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.4rem',
                      padding: '0.42rem 0.65rem',
                      borderRadius: 12,
                      background: isSkipped ? 'var(--bg-card-pure)' : 'var(--volt-soft)',
                      border: '1px solid var(--line-subtle)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                      <Check size={13} />
                      <span>{isSkipped ? 'Skipped' : latestSlotLog.foodName}</span>
                    </span>
                    <strong className="tabular-nums">
                      {isSkipped ? '0 kcal' : `${slotTotalCal} kcal`}
                    </strong>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {(
                      [
                        { id: 'light' as const, label: 'Light' },
                        { id: 'balanced' as const, label: 'Balanced' },
                        { id: 'heavy' as const, label: 'Heavy' },
                        { id: 'skipped' as const, label: 'Skipped' },
                      ]
                    ).map((opt) => {
                      const busy = savingId === `plate-${slot}-${opt.id}`;
                      const isBalanced = opt.id === 'balanced';
                      const isSkip = opt.id === 'skipped';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(savingId)}
                          onClick={() => handlePlateCheckIn(slot, opt.id)}
                          className={styles.modulePill}
                          style={{
                            cursor: savingId ? 'not-allowed' : 'pointer',
                            padding: '0.32rem 0.64rem',
                            fontSize: '0.73rem',
                            fontWeight: isBalanced ? 700 : 500,
                            background: isBalanced
                              ? 'var(--volt)'
                              : isSkip
                                ? 'transparent'
                                : 'var(--bg-card-pure)',
                            color: isBalanced
                              ? 'var(--volt-ink)'
                              : isSkip
                                ? 'var(--text-muted)'
                                : 'var(--text-primary)',
                            borderColor: isBalanced ? 'var(--volt)' : 'var(--line-subtle)',
                          }}
                        >
                          {busy ? '...' : opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Clean 3-Tab Sub-Navigation Pills */}
      <div className={styles.pillRow} role="tablist" aria-label="Nutrition sections">
        {[
          { id: 'suggestions' as const, label: 'Suggested Meals', icon: Sparkles },
          { id: 'schedule' as const, label: 'Eating Times & Fasting', icon: Clock },
          { id: 'quicklog' as const, label: `Quick Log (${todayLogs.length})`, icon: Utensils },
        ].map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={styles.modulePill}
              style={{
                cursor: 'pointer',
                background: active ? 'var(--text-primary)' : undefined,
                color: active ? 'var(--text-inverse)' : undefined,
                borderColor: active ? 'var(--text-primary)' : undefined,
              }}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SUGGESTED MEALS FOR BREAKFAST, LUNCH, DINNER */}
      {tab === 'suggestions' && (
        <div className={styles.grid2}>
          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.85rem', flexWrap: 'wrap' }}>
              <div>
                <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                  Choose Your {mealSlot}
                </h2>
                <p className={styles.smallMuted}>
                  Suggested from your assessment ({plan.goalLabel}) — tap to select &amp; log.
                </p>
              </div>
              <div className={styles.pillRow}>
                {(['Breakfast', 'Lunch', 'Dinner'] as MealSlot[]).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setMealSlot(slot)}
                    className={styles.modulePill}
                    style={{
                      cursor: 'pointer',
                      padding: '0.35rem 0.78rem',
                      fontSize: '0.76rem',
                      background: mealSlot === slot ? 'var(--volt)' : undefined,
                      color: mealSlot === slot ? 'var(--volt-ink)' : undefined,
                      borderColor: mealSlot === slot ? 'var(--volt)' : undefined,
                    }}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Bar + Add Custom Food CTA */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.85rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 190 }}>
                <Input
                  placeholder={`Search ${mealSlot.toLowerCase()} (roti, parata, shawarma, omelette...)`}
                  leftIcon={<Search size={15} />}
                  value={mealSearch}
                  onChange={(e) => setMealSearch(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => openCustomModal(mealSearch.trim(), mealSlot)}
              >
                <Plus size={14} />
                <span>Add Custom Food</span>
              </Button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: 330, overflowY: 'auto' }}>
              {suggestedMeals.length === 0 ? (
                <div
                  style={{
                    padding: '1.25rem',
                    borderRadius: 16,
                    background: 'var(--bg-card-pure)',
                    border: '1px solid var(--line-subtle)',
                    textAlign: 'center',
                  }}
                >
                  <p className={styles.muted} style={{ marginBottom: '0.75rem' }}>
                    &ldquo;{mealSearch}&rdquo; isn&apos;t in the preset list yet — we can
                    auto-estimate its calories &amp; macros for you.
                  </p>
                  <Button
                    type="button"
                    variant="sage"
                    size="sm"
                    onClick={() => openCustomModal(mealSearch.trim(), mealSlot)}
                  >
                    <Sparkles size={14} />
                    <span>
                      Add &ldquo;{mealSearch}&rdquo; (~
                      {estimateCustomFoodNutrition(mealSearch).calories} kcal)
                    </span>
                  </Button>
                </div>
              ) : (
                suggestedMeals.map((meal) => {
                  const alreadyLogged = todayLogs.some(
                    (l) => l.mealLabel === meal.slot && l.foodName === meal.title
                  );
                  const isBest = meal.goals.includes(plan.goalDirection);
                  return (
                    <div
                      key={meal.id}
                      className={styles.rowBetween}
                      style={{
                        padding: '0.8rem 0.95rem',
                        borderRadius: 16,
                        background: 'var(--bg-card-pure)',
                        border: '1px solid var(--line-subtle)',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.88rem' }}>{meal.title}</strong>
                          {isBest && <StatusBadge tone="in_progress">Goal Fit</StatusBadge>}
                        </div>
                        <p className={styles.smallMuted} style={{ marginTop: 2 }}>
                          {meal.itemsSummary}
                        </p>
                        <p className={styles.smallMuted} style={{ marginTop: 3 }}>
                          ~{meal.calories} kcal · P {meal.proteinG}g · C {meal.carbsG}g · F {meal.fatG}g
                        </p>
                      </div>

                      <Button
                        variant={alreadyLogged ? 'secondary' : 'sage'}
                        size="sm"
                        loading={savingId === meal.id}
                        onClick={() => handleSelectSuggested(meal)}
                      >
                        {alreadyLogged ? (
                          <>
                            <Check size={13} />
                            <span>Add Again</span>
                          </>
                        ) : (
                          <>
                            <Plus size={13} />
                            <span>Select</span>
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          {/* Today's Selected Meal Plan Summary */}
          <Card padding="lg">
            <h2 className={styles.sectionTitle} style={{ marginBottom: '0.65rem' }}>
              Today&apos;s Selected Meals
            </h2>
            <ProgressBar value={calPct} label={`Daily Target (${totals.calories} / ${plan.dailyCalories} kcal)`} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '1rem' }}>
              {(['Breakfast', 'Lunch', 'Dinner', 'Snack'] as (MealSlot | 'Snack')[]).map((slot) => {
                const slotLogs = todayLogs.filter((l) => l.mealLabel === slot);
                if (slot === 'Snack' && slotLogs.length === 0) return null;
                const slotPlan = plan.schedule.find((s) => s.slot === slot);
                return (
                  <div
                    key={slot}
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: 14,
                      background: 'var(--bg-card-pure)',
                      border: '1px solid var(--line-subtle)',
                    }}
                  >
                    <div className={styles.rowBetween}>
                      <strong style={{ fontSize: '0.86rem' }}>{slot}</strong>
                      <span className={styles.smallMuted}>{slotPlan?.timeRange}</span>
                    </div>
                    {slotLogs.length === 0 ? (
                      <p className={styles.smallMuted} style={{ marginTop: 4 }}>
                        Not selected yet · Target ~{slotPlan?.targetCalories} kcal
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
                        {slotLogs.map((l) => (
                          <div key={l.id} className={styles.rowBetween} style={{ fontSize: '0.8rem' }}>
                            <span>
                              {l.foodName} <span className={styles.smallMuted}>({l.calories} kcal)</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDelete(l.id)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                              aria-label="Remove meal"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <p className={styles.smallMuted} style={{ marginTop: '0.75rem' }}>
              Calorie and macro figures are practical estimates based on standard portions.
            </p>
          </Card>
        </div>
      )}

      {/* TAB 2: ADAPTIVE EATING TIMES & OPTIONAL SMART FASTING */}
      {tab === 'schedule' && (
        <div className={styles.grid2}>
          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.75rem' }}>
              <div>
                <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                  Your Adaptive Eating Schedule
                </h2>
                <p className={styles.smallMuted}>
                  Built from your wake/sleep rhythm &amp; {plan.goalLabel} goal
                </p>
              </div>
              <StatusBadge tone="in_progress">{plan.eatingWindow}</StatusBadge>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {plan.schedule.map((item) => (
                <div
                  key={item.slot}
                  style={{
                    padding: '0.8rem 0.95rem',
                    borderRadius: 14,
                    background: 'var(--bg-card-pure)',
                    border: '1px solid var(--line-subtle)',
                  }}
                >
                  <div className={styles.rowBetween}>
                    <strong style={{ fontSize: '0.88rem' }}>{item.slot}</strong>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.6rem',
                        borderRadius: 999,
                        background: 'var(--volt)',
                        color: 'var(--volt-ink)',
                      }}
                    >
                      {item.timeRange}
                    </span>
                  </div>
                  <p className={styles.smallMuted} style={{ marginTop: 4 }}>
                    ~{item.targetCalories} kcal · {item.note}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {/* Optional Smart Fasting */}
          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Flame size={16} />
                <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                  Optional Smart Fasting
                </h2>
              </div>
              <StatusBadge tone={fastStartedAt ? 'in_progress' : 'upcoming'}>
                {fastStartedAt ? 'Active' : 'Optional'}
              </StatusBadge>
            </div>

            {!plan.fastingAllowed ? (
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  padding: '0.9rem 1rem',
                  borderRadius: 14,
                  background: 'var(--state-warning-bg)',
                  color: 'var(--state-warning)',
                  fontSize: '0.82rem',
                  lineHeight: 1.55,
                }}
              >
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{plan.fastingBlockedReason}</span>
              </div>
            ) : (
              <div className={styles.stack} style={{ gap: '0.9rem' }}>
                <p className={styles.muted}>
                  Fasting is always optional in BODYFLOW.{' '}
                  {plan.goalDirection === 'gain'
                    ? 'For weight gain / muscle building, regular meals without fasting are usually recommended.'
                    : `Based on your profile, a gentle ${plan.recommendedFasting === 'off' ? '12:12' : plan.recommendedFasting} overnight window is a comfortable option.`}
                </p>

                <div className={styles.pillRow}>
                  {(['off', '12:12', '14:10', '16:8'] as FastingProtocol[]).map((proto) => (
                    <button
                      key={proto}
                      type="button"
                      onClick={() => updateFasting(proto, proto === 'off' ? null : fastStartedAt)}
                      className={styles.modulePill}
                      style={{
                        cursor: 'pointer',
                        background: fastingProtocol === proto ? 'var(--text-primary)' : undefined,
                        color: fastingProtocol === proto ? 'var(--text-inverse)' : undefined,
                        borderColor: fastingProtocol === proto ? 'var(--text-primary)' : undefined,
                      }}
                    >
                      {proto === 'off' ? 'Off (Regular Meals)' : `${proto} Window`}
                    </button>
                  ))}
                </div>

                {fastingProtocol !== 'off' && (
                  <div
                    style={{
                      padding: '0.9rem 1rem',
                      borderRadius: 16,
                      background: 'var(--bg-card-pure)',
                      border: '1px solid var(--line-subtle)',
                    }}
                  >
                    <ProgressBar
                      value={fastPct}
                      label={
                        fastStartedAt
                          ? `${elapsedHours.toFixed(1)}h / ${fastTargetHours}h elapsed`
                          : `Ready for ${fastTargetHours}h overnight fast`
                      }
                    />
                    <div className={styles.actionsRow}>
                      {!fastStartedAt ? (
                        <Button
                          variant="sage"
                          size="sm"
                          onClick={() => updateFasting(fastingProtocol, Date.now())}
                        >
                          Start Fasting Window
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => updateFasting(fastingProtocol, null)}
                        >
                          End Fast
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: QUICK INDIVIDUAL FOOD LOG */}
      {tab === 'quicklog' && (
        <div className={styles.grid2}>
          <Card padding="lg">
            <h2 className={styles.sectionTitle} style={{ marginBottom: '0.75rem' }}>
              Individual Food Catalogue
            </h2>
            <div className={styles.grid3} style={{ marginBottom: '0.85rem' }}>
              <Input
                placeholder="Search rice, dhal, pittu, eggs..."
                leftIcon={<Search size={15} />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Select
                value={mealLabel}
                onChange={(e) => setMealLabel(e.target.value as MealSlot | 'Snack')}
                options={[
                  { value: 'Breakfast', label: 'Breakfast' },
                  { value: 'Lunch', label: 'Lunch' },
                  { value: 'Dinner', label: 'Dinner' },
                  { value: 'Snack', label: 'Snack' },
                ]}
              />
              <Select
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                options={[
                  { value: '0.5', label: '0.5× portion' },
                  { value: '1', label: '1× portion' },
                  { value: '1.5', label: '1.5× portion' },
                  { value: '2', label: '2× portion' },
                ]}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: 260, overflowY: 'auto' }}>
              {filteredFoods.map((food) => (
                <div
                  key={food.name}
                  className={styles.rowBetween}
                  style={{
                    padding: '0.55rem 0.8rem',
                    borderRadius: 12,
                    background: 'var(--bg-card-pure)',
                    border: '1px solid var(--line-subtle)',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '0.84rem' }}>{food.name}</strong>
                    <div className={styles.smallMuted}>
                      {food.portion} · ~{food.calories} kcal · P {food.proteinG}g · C {food.carbsG}g
                    </div>
                  </div>
                  <Button
                    variant="sage"
                    size="sm"
                    disabled={savingId === food.name}
                    onClick={() => handleQuickLog(food)}
                  >
                    <Plus size={13} />
                    <span>Add</span>
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.75rem' }}>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                Today&apos;s Logged Items
              </h2>
              <span className={styles.smallMuted}>{todayLogs.length} items</span>
            </div>

            {loading ? (
              <p className={styles.muted}>Loading meal log...</p>
            ) : todayLogs.length === 0 ? (
              <p className={styles.muted}>
                No meals logged today yet. Pick a suggested Breakfast, Lunch, or Dinner, or add
                individual items on the left.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 290, overflowY: 'auto' }}>
                {todayLogs.map((log) => (
                  <div
                    key={log.id}
                    className={styles.rowBetween}
                    style={{
                      padding: '0.6rem 0.85rem',
                      borderRadius: 12,
                      background: 'var(--bg-card-pure)',
                      border: '1px solid var(--line-subtle)',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.84rem' }}>{log.foodName}</strong>
                      <div className={styles.smallMuted}>
                        {log.mealLabel} · {log.calories} kcal · P {log.proteinG}g
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(log.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                      aria-label="Delete meal"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Smart Custom Food Modal */}
      <Modal
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        title="Add Custom Food (Smart Estimator)"
      >
        <form onSubmit={handleSaveCustomFood} className={styles.formGrid}>
          <Input
            label="Food Name"
            placeholder="e.g. Cheese Roll, Chicken Bun, Chicken Kottu..."
            required
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
          />

          <div className={styles.grid2}>
            <Select
              label="Meal"
              value={customSlot}
              onChange={(e) => setCustomSlot(e.target.value as MealSlot | 'Snack')}
              options={[
                { value: 'Breakfast', label: 'Breakfast' },
                { value: 'Lunch', label: 'Lunch' },
                { value: 'Dinner', label: 'Dinner' },
                { value: 'Snack', label: 'Snack' },
              ]}
            />
            <Select
              label="Portion Size"
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value as 'small' | 'regular' | 'large')}
              options={[
                { value: 'small', label: 'Small (0.75×)' },
                { value: 'regular', label: 'Regular (1×)' },
                { value: 'large', label: 'Large (1.35×)' },
              ]}
            />
          </div>

          {customCategory && (
            <div className={styles.rowBetween}>
              <span className={styles.smallMuted}>Detected: {customCategory}</span>
              <StatusBadge tone="in_progress">Auto-Estimated</StatusBadge>
            </div>
          )}

          <div className={styles.grid2}>
            <Input
              label="Calories (kcal)"
              type="number"
              value={customCal}
              onChange={(e) => setCustomCal(e.target.value)}
            />
            <Input
              label="Protein (g)"
              type="number"
              step="0.1"
              value={customP}
              onChange={(e) => setCustomP(e.target.value)}
            />
            <Input
              label="Carbs (g)"
              type="number"
              step="0.1"
              value={customC}
              onChange={(e) => setCustomC(e.target.value)}
            />
            <Input
              label="Fat (g)"
              type="number"
              step="0.1"
              value={customF}
              onChange={(e) => setCustomF(e.target.value)}
            />
          </div>

          <p className={styles.smallMuted}>
            Values are smart estimates based on typical preparation — you can adjust any number
            before saving.
          </p>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button type="button" variant="secondary" size="sm" onClick={() => setCustomOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="sage" size="sm" loading={savingCustom}>
              <Plus size={14} />
              <span>Log Food</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
