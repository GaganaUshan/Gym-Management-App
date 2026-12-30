'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Pencil,
  Save,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getAssessment, getGoals, saveAssessmentProgress } from '@/services/bodyflowService';
import { validateWeightGoalSafety } from '@/lib/calculations/bodyMetrics';
import { hasHealthTextEntry } from '@/lib/calculations/nutritionEngine';
import { Button, Card, Input, ProgressBar, Select, StatusBadge } from '@/components/ui';
import styles from '../appPages.module.css';

function formatOptionLabel(raw?: string | null): string {
  if (!raw) return 'Not set';
  const map: Record<string, string> = {
    sri_lankan_mixed: 'Sri Lankan & Global Mixed',
    office_study: 'Office / Study',
    shift_work: 'Shift Work',
    remote_flexible: 'Remote / Flexible',
    physical_field: 'Active / Field Work',
    '0_1': '0–1 days / week',
    '2_3': '2–3 days / week',
    '4_5': '4–5 days / week',
    '6_7': '6–7 days / week',
    prefer_not_to_say: 'Prefer not to say',
    body_recomposition: 'Body Recomposition',
    weight_loss: 'Weight Loss',
    weight_gain: 'Weight Gain',
    muscle_development: 'Muscle Development',
    fat_reduction: 'Fat Reduction',
    general_fitness: 'General Fitness',
    lifestyle_consistency: 'Lifestyle Consistency',
  };
  if (map[raw]) return map[raw];
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const STAGE_TITLES = [
  'Personal Information',
  'Body Characteristics',
  'Eating Behaviour',
  'Lifestyle & Rhythm',
  'Goals & Timeframe',
  'Health & Safety (Optional)',
];

export default function OnboardingPage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const router = useRouter();

  const [stage, setStage] = useState(1);
  const [assessmentCompleted, setAssessmentCompleted] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [saveError, setSaveError] = useState('');

  // Stage 1 — Personal
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [biologicalSex, setBiologicalSex] = useState<'female' | 'male' | 'prefer_not_to_say'>('prefer_not_to_say');
  const [heightCm, setHeightCm] = useState('');
  const [currentWeightKg, setCurrentWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [country, setCountry] = useState('Sri Lanka');
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');

  // Stage 2 — Body Characteristics
  const [bodyBuild, setBodyBuild] = useState('balanced');
  const [gainTendency, setGainTendency] = useState('moderate');
  const [loseTendency, setLoseTendency] = useState('moderate');
  const [fatArea, setFatArea] = useState('even');
  const [muscleLevel, setMuscleLevel] = useState('moderate');
  const [compositionGoal, setCompositionGoal] = useState('recomposition');

  // Stage 3 — Eating Behaviour
  const [mealsPerDay, setMealsPerDay] = useState('3');
  const [firstMealTime, setFirstMealTime] = useState('08:00');
  const [lastMealTime, setLastMealTime] = useState('20:00');
  const [snacking, setSnacking] = useState('sometimes');
  const [sugaryDrinks, setSugaryDrinks] = useState('rarely');
  const [dietPreference, setDietPreference] = useState('sri_lankan_mixed');
  const [allergies, setAllergies] = useState('');
  const [favouriteFoods, setFavouriteFoods] = useState('Red rice, dhal, chicken curry, eggs');

  // Stage 4 — Lifestyle
  const [wakeTime, setWakeTime] = useState('06:30');
  const [sleepTime, setSleepTime] = useState('22:30');
  const [scheduleType, setScheduleType] = useState('office_study');
  const [dailyActivity, setDailyActivity] = useState('light');
  const [sittingHours, setSittingHours] = useState('7');
  const [exerciseFreq, setExerciseFreq] = useState('2_3');
  const [sleepQuality, setSleepQuality] = useState('good');
  const [stressLevel, setStressLevel] = useState('moderate');

  // Stage 5 — Goals
  const [primaryGoal, setPrimaryGoal] = useState('body_recomposition');
  const [targetWeightKg, setTargetWeightKg] = useState('');
  const [timeframeWeeks, setTimeframeWeeks] = useState('12');
  const [motivation, setMotivation] = useState('');
  const [weeklyMinutes, setWeeklyMinutes] = useState('150');
  const [commitment, setCommitment] = useState('moderate');

  // Stage 6 — Health & Safety (Voluntary)
  const [medicalConditions, setMedicalConditions] = useState('');
  const [medications, setMedications] = useState('');
  const [digestiveIssues, setDigestiveIssues] = useState('');
  const [eatingDisorderConcern, setEatingDisorderConcern] = useState(false);
  const [pregnantOrBreastfeeding, setPregnantOrBreastfeeding] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    getAssessment(firebaseUser.uid)
      .then((saved) => {
        if (profile) {
          setFullName(profile.fullName || '');
          if (profile.dateOfBirth) setDateOfBirth(profile.dateOfBirth);
          if (profile.biologicalSex) setBiologicalSex(profile.biologicalSex);
          if (profile.heightCm) setHeightCm(String(profile.heightCm));
          if (profile.currentWeightKg) setCurrentWeightKg(String(profile.currentWeightKg));
          if (profile.waistCm) setWaistCm(String(profile.waistCm));
          if (profile.country) setCountry(profile.country);
          if (profile.unitSystem) setUnitSystem(profile.unitSystem);
        }
        const alreadyDone = Boolean(saved?.isCompleted || profile?.onboardingCompleted);
        setAssessmentCompleted(alreadyDone);
        setIsEditing(!alreadyDone);

        if (saved) {
          // If already completed, open at Stage 01 when editing; otherwise resume where left off
          if (saved.currentStage && !saved.isCompleted) {
            setStage(saved.currentStage);
          } else {
            setStage(1);
          }
          const s2 = saved.stage2BodyCharacteristics as Record<string, string> | undefined;
          if (s2) {
            if (s2.bodyBuild) setBodyBuild(s2.bodyBuild);
            if (s2.gainTendency) setGainTendency(s2.gainTendency);
            if (s2.loseTendency) setLoseTendency(s2.loseTendency);
            if (s2.fatArea) setFatArea(s2.fatArea);
            if (s2.muscleLevel) setMuscleLevel(s2.muscleLevel);
            if (s2.compositionGoal) setCompositionGoal(s2.compositionGoal);
          }
          const s3 = saved.stage3EatingBehaviour as Record<string, string> | undefined;
          if (s3) {
            if (s3.mealsPerDay) setMealsPerDay(s3.mealsPerDay);
            if (s3.firstMealTime) setFirstMealTime(s3.firstMealTime);
            if (s3.lastMealTime) setLastMealTime(s3.lastMealTime);
            if (s3.snacking) setSnacking(s3.snacking);
            if (s3.sugaryDrinks) setSugaryDrinks(s3.sugaryDrinks);
            if (s3.dietPreference) setDietPreference(s3.dietPreference);
            if (s3.allergies) setAllergies(s3.allergies);
            if (s3.favouriteFoods) setFavouriteFoods(s3.favouriteFoods);
          }
          const s4 = saved.stage4Lifestyle as Record<string, string> | undefined;
          if (s4) {
            if (s4.wakeTime) setWakeTime(s4.wakeTime);
            if (s4.sleepTime) setSleepTime(s4.sleepTime);
            if (s4.scheduleType) setScheduleType(s4.scheduleType);
            if (s4.dailyActivity) setDailyActivity(s4.dailyActivity);
            if (s4.sittingHours) setSittingHours(s4.sittingHours);
            if (s4.exerciseFreq) setExerciseFreq(s4.exerciseFreq);
            if (s4.sleepQuality) setSleepQuality(s4.sleepQuality);
            if (s4.stressLevel) setStressLevel(s4.stressLevel);
          }
          const s5 = saved.stage5Goals as Record<string, string> | undefined;
          if (s5) {
            if (s5.primaryGoal) setPrimaryGoal(s5.primaryGoal);
            if (s5.targetWeightKg) setTargetWeightKg(s5.targetWeightKg);
            if (s5.timeframeWeeks) setTimeframeWeeks(s5.timeframeWeeks);
            if (s5.motivation) setMotivation(s5.motivation);
            if (s5.weeklyMinutes) setWeeklyMinutes(s5.weeklyMinutes);
            if (s5.commitment) setCommitment(s5.commitment);
          }
          const s6 = saved.stage6HealthSafety as Record<string, unknown> | undefined;
          if (s6) {
            if (typeof s6.medicalConditions === 'string') setMedicalConditions(s6.medicalConditions);
            if (typeof s6.medications === 'string') setMedications(s6.medications);
            if (typeof s6.digestiveIssues === 'string') setDigestiveIssues(s6.digestiveIssues);
            setEatingDisorderConcern(Boolean(s6.eatingDisorderConcern));
            setPregnantOrBreastfeeding(Boolean(s6.pregnantOrBreastfeeding));
          }
        }
      })
      .finally(() => setLoading(false));
  }, [firebaseUser, profile]);

  const safetyCheck =
    currentWeightKg && targetWeightKg && timeframeWeeks
      ? validateWeightGoalSafety(Number(currentWeightKg), Number(targetWeightKg), Number(timeframeWeeks))
      : { safe: true };

  const needsGuidance = Boolean(
    eatingDisorderConcern ||
      pregnantOrBreastfeeding ||
      hasHealthTextEntry(medicalConditions) ||
      hasHealthTextEntry(medications)
  );

  const persist = async (nextStage: number, complete = false) => {
    if (!firebaseUser) return;
    setSaving(true);
    setStatusMsg('');
    setSaveError('');
    try {
      await saveAssessmentProgress(
        firebaseUser.uid,
        {
          currentStage: nextStage,
          isCompleted: complete,
          completedAt: complete ? new Date().toISOString() : null,
          requiresProfessionalGuidance: needsGuidance,
          stage1Personal: {
            fullName,
            dateOfBirth,
            biologicalSex,
            heightCm: heightCm ? Number(heightCm) : null,
            currentWeightKg: currentWeightKg ? Number(currentWeightKg) : null,
            waistCm: waistCm ? Number(waistCm) : null,
            country,
            unitSystem,
          },
          stage2BodyCharacteristics: {
            bodyBuild,
            gainTendency,
            loseTendency,
            fatArea,
            muscleLevel,
            compositionGoal,
          },
          stage3EatingBehaviour: {
            mealsPerDay,
            firstMealTime,
            lastMealTime,
            snacking,
            sugaryDrinks,
            dietPreference,
            allergies,
            favouriteFoods,
          },
          stage4Lifestyle: {
            wakeTime,
            sleepTime,
            scheduleType,
            dailyActivity,
            sittingHours,
            exerciseFreq,
            sleepQuality,
            stressLevel,
          },
          stage5Goals: {
            primaryGoal,
            targetWeightKg,
            timeframeWeeks,
            motivation,
            weeklyMinutes,
            commitment,
          },
          stage6HealthSafety: {
            medicalConditions,
            medications,
            digestiveIssues,
            eatingDisorderConcern,
            pregnantOrBreastfeeding,
          },
        },
        {
          fullName: fullName.trim() || profile?.fullName || 'BODYFLOW Member',
          dateOfBirth: dateOfBirth || undefined,
          biologicalSex,
          heightCm: heightCm ? Number(heightCm) : null,
          currentWeightKg: currentWeightKg ? Number(currentWeightKg) : null,
          waistCm: waistCm ? Number(waistCm) : null,
          country,
          unitSystem,
          ...(complete ? { onboardingCompleted: true } : {}),
        }
      );

      await refreshProfile().catch(() => {});
      if (complete) {
        if (assessmentCompleted) {
          setIsEditing(false);
          setStatusMsg('User info updated!');
          setTimeout(() => setStatusMsg(''), 3000);
        } else {
          setAssessmentCompleted(true);
          const existingGoals = await getGoals(firebaseUser.uid).catch(() => []);
          router.push(existingGoals.length > 0 ? '/journey' : '/goals');
        }
      } else {
        setStage(nextStage);
        setStatusMsg('Progress saved');
        setTimeout(() => setStatusMsg(''), 2000);
      }
    } catch (err) {
      console.error('Failed to save assessment:', err);
      setSaveError('Could not save assessment. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.stack}>
        <p className={styles.muted}>Loading your saved user info...</p>
      </div>
    );
  }

  // Read-Only User Info View for already-registered / completed users
  if (assessmentCompleted && !isEditing) {
    const startEditAt = (targetStage: number) => {
      setStage(targetStage);
      setIsEditing(true);
    };

    const infoRow = (label: string, value: string) => (
      <div
        key={label}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: '0.75rem',
          padding: '0.42rem 0',
          borderBottom: '1px solid var(--line-subtle)',
          fontSize: '0.84rem',
        }}
      >
        <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
        <strong style={{ color: 'var(--text-primary)', textAlign: 'right' }}>{value}</strong>
      </div>
    );

    return (
      <div className={`${styles.stack} anim-fade-up`}>
        <section className={styles.telemetryBar}>
          <div>
            <span className={styles.dateLabel}>Personal Body &amp; Lifestyle Profile</span>
            <h1 className={styles.pageTitle}>User Info</h1>
          </div>

          <div className={styles.actionsRow}>
            {statusMsg && <StatusBadge tone="completed">{statusMsg}</StatusBadge>}
            <Button type="button" variant="primary" size="sm" onClick={() => startEditAt(1)}>
              <Pencil size={14} />
              <span>Edit User Info</span>
            </Button>
          </div>
        </section>

        <div className={styles.grid2}>
          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                01 · Personal Info
              </h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => startEditAt(1)}>
                <Pencil size={13} />
                <span>Edit</span>
              </Button>
            </div>
            {infoRow('Full Name', fullName || 'Not set')}
            {infoRow('Date of Birth', dateOfBirth || 'Not set')}
            {infoRow('Biological Sex', formatOptionLabel(biologicalSex))}
            {infoRow('Height', heightCm ? `${heightCm} cm` : 'Not set')}
            {infoRow('Current Weight', currentWeightKg ? `${currentWeightKg} kg` : 'Not set')}
            {infoRow('Waist', waistCm ? `${waistCm} cm` : 'Optional')}
            {infoRow('Country & Units', `${country || '—'} · ${formatOptionLabel(unitSystem)}`)}
          </Card>

          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                02 · Body Characteristics
              </h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => startEditAt(2)}>
                <Pencil size={13} />
                <span>Edit</span>
              </Button>
            </div>
            {infoRow('Current Build', formatOptionLabel(bodyBuild))}
            {infoRow('Weight Gain Tendency', formatOptionLabel(gainTendency))}
            {infoRow('Weight Loss Tendency', formatOptionLabel(loseTendency))}
            {infoRow('Primary Fat Distribution', formatOptionLabel(fatArea))}
            {infoRow('Muscle Development', formatOptionLabel(muscleLevel))}
            {infoRow('Composition Focus', formatOptionLabel(compositionGoal))}
          </Card>

          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                03 · Eating Behaviour
              </h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => startEditAt(3)}>
                <Pencil size={13} />
                <span>Edit</span>
              </Button>
            </div>
            {infoRow('Meals Per Day', mealsPerDay || '3')}
            {infoRow('First Meal Time', firstMealTime || '08:00')}
            {infoRow('Last Meal Time', lastMealTime || '20:00')}
            {infoRow('Diet Preference', formatOptionLabel(dietPreference))}
            {infoRow('Snacking / Sugary Drinks', `${formatOptionLabel(snacking)} · ${formatOptionLabel(sugaryDrinks)}`)}
            {infoRow('Allergies', hasHealthTextEntry(allergies) ? allergies : 'None')}
            {infoRow('Favourite Foods', favouriteFoods || 'Not set')}
          </Card>

          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                04 · Lifestyle &amp; Rest
              </h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => startEditAt(4)}>
                <Pencil size={13} />
                <span>Edit</span>
              </Button>
            </div>
            {infoRow('Wake-Up Time', wakeTime || '06:30')}
            {infoRow('Sleep Time', sleepTime || '22:30')}
            {infoRow('Work / Study Schedule', formatOptionLabel(scheduleType))}
            {infoRow('Daily Activity Level', formatOptionLabel(dailyActivity))}
            {infoRow('Average Sitting Hours', `${sittingHours || '7'} hrs/day`)}
            {infoRow('Exercise Frequency', formatOptionLabel(exerciseFreq))}
            {infoRow('Sleep Quality & Stress', `${formatOptionLabel(sleepQuality)} · ${formatOptionLabel(stressLevel)}`)}
          </Card>

          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                05 · Goals &amp; Timeframe
              </h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => startEditAt(5)}>
                <Pencil size={13} />
                <span>Edit</span>
              </Button>
            </div>
            {infoRow('Primary Goal', formatOptionLabel(primaryGoal))}
            {infoRow('Target Weight', targetWeightKg ? `${targetWeightKg} kg` : 'Not set')}
            {infoRow('Target Timeframe', `${timeframeWeeks || '12'} weeks`)}
            {infoRow('Weekly Exercise Target', `${weeklyMinutes || '150'} min/week`)}
            {infoRow('Commitment Level', formatOptionLabel(commitment))}
            {infoRow('Main Motivation', motivation || 'Not set')}
          </Card>

          <Card padding="lg">
            <div className={styles.rowBetween} style={{ marginBottom: '0.65rem' }}>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                06 · Health &amp; Safety
              </h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => startEditAt(6)}>
                <Pencil size={13} />
                <span>Edit</span>
              </Button>
            </div>
            {infoRow('Medical Conditions', hasHealthTextEntry(medicalConditions) ? medicalConditions : 'None')}
            {infoRow('Medications', hasHealthTextEntry(medications) ? medications : 'None')}
            {infoRow('Digestive Notes', hasHealthTextEntry(digestiveIssues) ? digestiveIssues : 'None')}
            {infoRow('Safety Guidance Mode', needsGuidance ? 'Gentle / Safety Active' : 'Standard')}
          </Card>
        </div>
      </div>
    );
  }

  const pct = Math.round((stage / 6) * 100);

  return (
    <div className={`${styles.stack} anim-fade-up`}>
      {/* Telemetry Header */}
      <section className={styles.telemetryBar}>
        <div>
          <span className={styles.dateLabel}>
            Stage 0{stage} of 06 · {assessmentCompleted ? 'Edit User Info' : 'Personal Assessment'}
          </span>
          <h1 className={styles.pageTitle}>{STAGE_TITLES[stage - 1]}</h1>
        </div>

        <div className={styles.metricsStrip} style={{ alignItems: 'center' }}>
          {assessmentCompleted && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsEditing(false)}
            >
              <ArrowLeft size={14} />
              <span>Back to User Info</span>
            </Button>
          )}
          <div className={styles.metricItem}>
            <span className={styles.metricLabel}>Progress</span>
            <span className={`${styles.metricValue} tabular-nums`}>
              {pct}
              <span className={styles.metricUnit}>%</span>
            </span>
          </div>
          <Button
            type="button"
            variant="sage"
            size="sm"
            loading={saving}
            onClick={() => persist(stage, true)}
          >
            <CheckCircle2 size={14} />
            <span>{statusMsg || (assessmentCompleted ? 'Save Changes' : 'Save & Complete')}</span>
          </Button>
        </div>
      </section>

      {/* Interactive 6-Node Stage Rail */}
      <div className={styles.railNodes} role="tablist" aria-label="Assessment stages">
        {STAGE_TITLES.map((title, idx) => {
          const num = idx + 1;
          return (
            <button
              key={title}
              type="button"
              role="tab"
              aria-selected={stage === num}
              onClick={() => persist(num, false)}
              className={[
                styles.railNodeBtn,
                num < stage ? styles.railNodeDone : '',
                stage === num ? styles.railNodeActive : '',
              ]
                .filter(Boolean)
                .join(' ')}
              title={`Stage 0${num}: ${title}`}
            >
              0{num}
            </button>
          );
        })}
      </div>

      {/* Active Stage Form Card */}
      <Card padding="lg" className="anim-scale-in">
        {stage === 1 && (
          <div className={styles.grid3}>
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Date of Birth" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
            <Select
              label="Biological Sex (Optional)"
              value={biologicalSex}
              onChange={(e) => setBiologicalSex(e.target.value as 'female' | 'male' | 'prefer_not_to_say')}
              options={[
                { value: 'prefer_not_to_say', label: 'Prefer not to say' },
                { value: 'female', label: 'Female' },
                { value: 'male', label: 'Male' },
              ]}
            />
            <Input label="Height (cm)" type="number" placeholder="172" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
            <Input label="Current Weight (kg)" type="number" step="0.1" placeholder="68.5" value={currentWeightKg} onChange={(e) => setCurrentWeightKg(e.target.value)} />
            <Input label="Waist (cm, optional)" type="number" step="0.1" placeholder="80" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} />
            <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
            <Select
              label="Preferred Units"
              value={unitSystem}
              onChange={(e) => setUnitSystem(e.target.value as 'metric' | 'imperial')}
              options={[
                { value: 'metric', label: 'Metric (kg, cm)' },
                { value: 'imperial', label: 'Imperial (lb, ft/in)' },
              ]}
            />
          </div>
        )}

        {stage === 2 && (
          <div className={styles.grid3}>
            <Select
              label="How do you describe your build?"
              value={bodyBuild}
              onChange={(e) => setBodyBuild(e.target.value)}
              options={[
                { value: 'lean', label: 'Lean / lighter frame' },
                { value: 'balanced', label: 'Balanced / medium frame' },
                { value: 'broad', label: 'Broad / solid frame' },
              ]}
            />
            <Select
              label="Tendency to gain weight"
              value={gainTendency}
              onChange={(e) => setGainTendency(e.target.value)}
              options={[
                { value: 'hard', label: 'Hard to gain' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'easy', label: 'Gains easily' },
              ]}
            />
            <Select
              label="Tendency to lose weight"
              value={loseTendency}
              onChange={(e) => setLoseTendency(e.target.value)}
              options={[
                { value: 'hard', label: 'Slow to lose' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'easy', label: 'Loses quickly' },
              ]}
            />
            <Select
              label="Primary fat distribution"
              value={fatArea}
              onChange={(e) => setFatArea(e.target.value)}
              options={[
                { value: 'even', label: 'Evenly distributed' },
                { value: 'midsection', label: 'Midsection / waist' },
                { value: 'lower_body', label: 'Hips & thighs' },
                { value: 'upper_body', label: 'Upper body' },
              ]}
            />
            <Select
              label="Current muscle development"
              value={muscleLevel}
              onChange={(e) => setMuscleLevel(e.target.value)}
              options={[
                { value: 'beginner', label: 'Starting out' },
                { value: 'moderate', label: 'Moderate base' },
                { value: 'athletic', label: 'Well developed' },
              ]}
            />
            <Select
              label="Composition focus"
              value={compositionGoal}
              onChange={(e) => setCompositionGoal(e.target.value)}
              options={[
                { value: 'recomposition', label: 'Balanced recomposition' },
                { value: 'fat_loss', label: 'Reduce body fat' },
                { value: 'lean_mass', label: 'Build lean muscle' },
                { value: 'maintain', label: 'Maintain & feel energized' },
              ]}
            />
          </div>
        )}

        {stage === 3 && (
          <div className={styles.grid3}>
            <Select
              label="Typical meals per day"
              value={mealsPerDay}
              onChange={(e) => setMealsPerDay(e.target.value)}
              options={[
                { value: '2', label: '2 meals' },
                { value: '3', label: '3 meals' },
                { value: '4', label: '4+ smaller meals' },
              ]}
            />
            <Input label="Usual first meal time" type="time" value={firstMealTime} onChange={(e) => setFirstMealTime(e.target.value)} />
            <Input label="Usual last meal time" type="time" value={lastMealTime} onChange={(e) => setLastMealTime(e.target.value)} />
            <Select
              label="Snacking habits"
              value={snacking}
              onChange={(e) => setSnacking(e.target.value)}
              options={[
                { value: 'rarely', label: 'Rarely' },
                { value: 'sometimes', label: '1–2 times/day' },
                { value: 'frequently', label: 'Frequently' },
              ]}
            />
            <Select
              label="Sugary drinks"
              value={sugaryDrinks}
              onChange={(e) => setSugaryDrinks(e.target.value)}
              options={[
                { value: 'never', label: 'Almost never' },
                { value: 'rarely', label: 'Occasionally' },
                { value: 'daily', label: 'Daily' },
              ]}
            />
            <Select
              label="Dietary preference"
              value={dietPreference}
              onChange={(e) => setDietPreference(e.target.value)}
              options={[
                { value: 'sri_lankan_mixed', label: 'Sri Lankan & International (Mixed)' },
                { value: 'vegetarian', label: 'Vegetarian' },
                { value: 'pescatarian', label: 'Pescatarian' },
                { value: 'vegan', label: 'Plant-based / Vegan' },
              ]}
            />
            <Input label="Food allergies / restrictions" placeholder="e.g., Nuts, lactose (or None)" value={allergies} onChange={(e) => setAllergies(e.target.value)} />
            <Input label="Favourite everyday foods" placeholder="Red rice, dhal, eggs, chicken..." value={favouriteFoods} onChange={(e) => setFavouriteFoods(e.target.value)} />
          </div>
        )}

        {stage === 4 && (
          <div className={styles.grid3}>
            <Input label="Typical wake-up time" type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} />
            <Input label="Typical sleep time" type="time" value={sleepTime} onChange={(e) => setSleepTime(e.target.value)} />
            <Select
              label="Work / study schedule"
              value={scheduleType}
              onChange={(e) => setScheduleType(e.target.value)}
              options={[
                { value: 'office_study', label: 'Regular daytime work / study' },
                { value: 'flexible', label: 'Flexible / remote' },
                { value: 'shift', label: 'Shift / rotating schedule' },
              ]}
            />
            <Select
              label="Daily activity level"
              value={dailyActivity}
              onChange={(e) => setDailyActivity(e.target.value)}
              options={[
                { value: 'sedentary', label: 'Mostly seated' },
                { value: 'light', label: 'Light movement' },
                { value: 'moderate', label: 'Moderately active' },
                { value: 'active', label: 'Physically active job' },
              ]}
            />
            <Input label="Average sitting hours / day" type="number" min="0" max="20" value={sittingHours} onChange={(e) => setSittingHours(e.target.value)} />
            <Select
              label="Current exercise frequency"
              value={exerciseFreq}
              onChange={(e) => setExerciseFreq(e.target.value)}
              options={[
                { value: 'none', label: 'Not exercising currently' },
                { value: '1_2', label: '1–2 days / week' },
                { value: '2_3', label: '2–3 days / week' },
                { value: '4_plus', label: '4+ days / week' },
              ]}
            />
            <Select
              label="Sleep quality"
              value={sleepQuality}
              onChange={(e) => setSleepQuality(e.target.value)}
              options={[
                { value: 'poor', label: 'Often restless' },
                { value: 'fair', label: 'Average' },
                { value: 'good', label: 'Restful & consistent' },
              ]}
            />
            <Select
              label="General stress level"
              value={stressLevel}
              onChange={(e) => setStressLevel(e.target.value)}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'moderate', label: 'Moderate' },
                { value: 'high', label: 'High' },
              ]}
            />
          </div>
        )}

        {stage === 5 && (
          <div className={styles.stack}>
            <div className={styles.grid3}>
              <Select
                label="Primary wellness goal"
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value)}
                options={[
                  { value: 'weight_loss', label: 'Weight Loss' },
                  { value: 'weight_gain', label: 'Weight Gain' },
                  { value: 'muscle_development', label: 'Muscle Development' },
                  { value: 'fat_reduction', label: 'Fat Reduction' },
                  { value: 'body_recomposition', label: 'Body Recomposition' },
                  { value: 'general_fitness', label: 'General Fitness' },
                  { value: 'lifestyle_consistency', label: 'Lifestyle Consistency' },
                ]}
              />
              <Input label="Target Weight (kg, optional)" type="number" step="0.1" placeholder="65" value={targetWeightKg} onChange={(e) => setTargetWeightKg(e.target.value)} />
              <Input label="Desired Timeframe (weeks)" type="number" min="2" max="104" value={timeframeWeeks} onChange={(e) => setTimeframeWeeks(e.target.value)} />
              <Input label="Available exercise (min / week)" type="number" min="0" value={weeklyMinutes} onChange={(e) => setWeeklyMinutes(e.target.value)} />
              <Select
                label="Preferred commitment"
                value={commitment}
                onChange={(e) => setCommitment(e.target.value)}
                options={[
                  { value: 'light', label: 'Gentle & flexible' },
                  { value: 'moderate', label: 'Steady & balanced' },
                  { value: 'dedicated', label: 'Focused & structured' },
                ]}
              />
              <Input label="Main motivation" placeholder="Feel stronger, steady energy..." value={motivation} onChange={(e) => setMotivation(e.target.value)} />
            </div>

            {!safetyCheck.safe && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '0.8rem 1rem',
                  borderRadius: 14,
                  background: 'var(--state-warning-bg)',
                  color: 'var(--state-warning)',
                  fontSize: '0.82rem',
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{safetyCheck.warning}</span>
              </div>
            )}
          </div>
        )}

        {stage === 6 && (
          <div className={styles.stack}>
            <p className={styles.muted}>
              All questions below are optional. We ask only to flag where professional medical
              guidance is recommended. BODYFLOW does not diagnose or treat medical conditions.
            </p>
            <div className={styles.grid3}>
              <Input label="Relevant medical conditions" placeholder="Leave blank if none" value={medicalConditions} onChange={(e) => setMedicalConditions(e.target.value)} />
              <Input label="Medications affecting nutrition/weight" placeholder="Leave blank if none" value={medications} onChange={(e) => setMedications(e.target.value)} />
              <Input label="Digestive sensitivities" placeholder="Leave blank if none" value={digestiveIssues} onChange={(e) => setDigestiveIssues(e.target.value)} />
            </div>

            <div className={styles.pillRow}>
              <label className={styles.modulePill} style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={eatingDisorderConcern}
                  onChange={(e) => setEatingDisorderConcern(e.target.checked)}
                />
                <span>Previous or current eating disorder concerns</span>
              </label>
              <label className={styles.modulePill} style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={pregnantOrBreastfeeding}
                  onChange={(e) => setPregnantOrBreastfeeding(e.target.checked)}
                />
                <span>Currently pregnant or breastfeeding</span>
              </label>
            </div>

            {needsGuidance && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '0.8rem 1rem',
                  borderRadius: 14,
                  background: 'var(--state-warning-bg)',
                  color: 'var(--state-warning)',
                  fontSize: '0.82rem',
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Because you shared a health or safety consideration, BODYFLOW will avoid
                  restrictive calorie or fasting recommendations and encourages consulting a
                  qualified healthcare professional.
                </span>
              </div>
            )}
          </div>
        )}

        {saveError && (
          <p style={{ color: 'var(--state-danger)', fontSize: '0.82rem', marginTop: '0.75rem' }}>
            {saveError}
          </p>
        )}

        <div style={{ marginTop: '1rem' }}>
          <ProgressBar value={pct} label={`Stage 0${stage} / 06`} />
        </div>

        <div className={styles.rowBetween} style={{ marginTop: '1rem', flexWrap: 'wrap', gap: '0.6rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={stage === 1 || saving}
              onClick={() => persist(stage - 1, false)}
            >
              <ArrowLeft size={14} />
              <span>Previous</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={saving}
              onClick={() => persist(stage, false)}
            >
              <Save size={14} />
              <span>Save Draft</span>
            </Button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {stage < 6 && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={saving}
                onClick={() => persist(stage, true)}
              >
                <CheckCircle2 size={14} />
                <span>Skip Rest &amp; Complete</span>
              </Button>
            )}
            {stage < 6 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={saving}
                onClick={() => persist(stage + 1, false)}
              >
                <span>Save &amp; Next</span>
                <ArrowRight size={14} />
              </Button>
            ) : (
              <Button
                type="button"
                variant="sage"
                size="sm"
                loading={saving}
                onClick={() => persist(6, true)}
              >
                <CheckCircle2 size={15} />
                <span>Complete &amp; Save</span>
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
