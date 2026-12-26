export function kgToLb(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / 2.20462) * 10) / 10;
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { feet, inches };
}

export function calculateBmi(weightKg: number, heightCm: number): number | null {
  if (weightKg <= 0 || heightCm <= 0) return null;
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export interface GoalSafetyCheck {
  safe: boolean;
  warning?: string;
}

/**
 * Deterministic safety guardrail for weight goals.
 * Prevents recommending extreme or unsafe weekly weight-change rates.
 */
export function validateWeightGoalSafety(
  currentWeightKg: number,
  targetWeightKg: number,
  weeks: number
): GoalSafetyCheck {
  if (weeks <= 0) {
    return { safe: false, warning: 'Please choose a realistic timeframe of at least 1 week.' };
  }
  const diffKg = Math.abs(currentWeightKg - targetWeightKg);
  const kgPerWeek = diffKg / weeks;

  if (targetWeightKg < currentWeightKg && kgPerWeek > 1.0) {
    return {
      safe: false,
      warning:
        'This target implies losing more than 1 kg per week, which may be unsustainable or unsafe. Consider a longer timeframe or a smaller initial milestone.',
    };
  }

  if (targetWeightKg > currentWeightKg && kgPerWeek > 0.75) {
    return {
      safe: false,
      warning:
        'Rapid weight gain targets above 0.75 kg per week can be difficult to maintain healthily. Consider a steadier pace.',
    };
  }

  return { safe: true };
}
