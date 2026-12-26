'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Utensils } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { addMealLog, deleteMealLog, getMealLogs } from '@/services/bodyflowService';
import type { MealLog } from '@/lib/types/database';
import { Button, Card, Input, Select } from '@/components/ui';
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

export default function NutritionPage() {
  const { firebaseUser } = useAuth();
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [search, setSearch] = useState('');
  const [mealLabel, setMealLabel] = useState('First Meal');
  const [servings, setServings] = useState('1');

  useEffect(() => {
    if (!firebaseUser) return;
    getMealLogs(firebaseUser.uid)
      .then(setLogs)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const handleQuickLog = async (food: FoodItem) => {
    if (!firebaseUser) return;
    setSaving(true);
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
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!firebaseUser) return;
    await deleteMealLog(firebaseUser.uid, id);
    setLogs((prev) => prev.filter((l) => l.id !== id));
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

  const filteredFoods = FOOD_CATALOGUE.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.origin.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>Today · Estimated Intake</span>
          <h1 className={styles.pageTitle}>Nutrition</h1>
        </div>

        <div className={styles.metricsStrip}>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Calories</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {totals.calories}
              <span className={styles.metricUnit}>kcal</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Protein</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {totals.protein}
              <span className={styles.metricUnit}>g</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Carbs</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {totals.carbs}
              <span className={styles.metricUnit}>g</span>
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Fat</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {totals.fat}
              <span className={styles.metricUnit}>g</span>
            </span>
          </div>
        </div>
      </section>

      <div className={styles.grid2}>
        {/* Sri Lankan & Global Quick Food Picker */}
        <Card padding="lg">
          <div className={styles.rowBetween} style={{ marginBottom: '0.75rem' }}>
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              Log Food (Sri Lankan &amp; Global)
            </h2>
          </div>

          <div className={styles.grid3} style={{ marginBottom: '0.85rem' }}>
            <Input
              placeholder="Search rice, dhal, pittu, eggs..."
              leftIcon={<Search size={15} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              value={mealLabel}
              onChange={(e) => setMealLabel(e.target.value)}
              options={[
                { value: 'First Meal', label: 'First Meal' },
                { value: 'Midday Meal', label: 'Midday Meal' },
                { value: 'Evening Meal', label: 'Evening Meal' },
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: 270, overflowY: 'auto' }}>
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
                  disabled={saving}
                  onClick={() => handleQuickLog(food)}
                >
                  <Plus size={13} />
                  <span>Add</span>
                </Button>
              </div>
            ))}
          </div>
          <p className={styles.smallMuted} style={{ marginTop: '0.6rem' }}>
            Values are practical estimates and vary by home preparation and portion size.
          </p>
        </Card>

        {/* Today's Logged Meals */}
        <Card padding="lg">
          <div className={styles.rowBetween} style={{ marginBottom: '0.75rem' }}>
            <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
              Today&apos;s Meal Log
            </h2>
            <span className={styles.smallMuted}>{todayLogs.length} items</span>
          </div>

          {loading ? (
            <p className={styles.muted}>Loading meal log...</p>
          ) : todayLogs.length === 0 ? (
            <p className={styles.muted}>
              No meals logged today. Tap <strong>Add</strong> on any Sri Lankan or international
              food item to start tracking your daily balance.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 300, overflowY: 'auto' }}>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Utensils size={13} />
                      <strong style={{ fontSize: '0.84rem' }}>{log.foodName}</strong>
                    </div>
                    <div className={styles.smallMuted}>
                      {log.mealLabel} · {log.servings}× ({log.portionLabel}) · {log.calories} kcal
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
    </div>
  );
}
