
import { FinanceData, MacrosData, WhoopData, JEData, HabitState } from '../types';

export const clamp = (val: number, min: number, max: number) => Math.min(Math.max(val, min), max);

/**
 * Calculates days remaining until the 27th of the current month, 
 * or the 27th of the next month if the current date is past the 27th.
 */
export function getDaysRemainingUntil27th(dateStr: string): number {
  const date = new Date(dateStr);
  // Reset time to midnight for accurate day difference
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  
  let targetDate = new Date(d.getFullYear(), d.getMonth(), 27);
  
  if (d > targetDate) {
    targetDate = new Date(d.getFullYear(), d.getMonth() + 1, 27);
  }
  
  const diffTime = targetDate.getTime() - d.getTime();
  return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
}

export function calculateCBE(data: FinanceData, dateStr: string): number {
  const S = data.salary;
  const B = data.balance;
  const Dt = 30;

  // Dr = days remaining until the 27th
  const Dr = getDaysRemainingUntil27th(dateStr);
  
  // Month progress (p) from 0 to 1
  const p = clamp((Dt - Dr) / Dt, 0, 1);
  
  // Progress-adjusted expected spend (E_expected)
  const E_expected = S * p;
  // Progress-adjusted expected balance (B_expected)
  const B_expected = S - E_expected;
  
  // If balance is on track or better, CBE is 100
  if (B >= B_expected) {
    return 100;
  }
  
  // overshootPct = only penalize if balance (B) is BELOW expected balance (B_expected)
  // Penalize relative to the total salary S
  const overshootPct = Math.max(0, ((B_expected - B) / (S || 1)) * 100);
  const CBE = clamp(100 - overshootPct, 0, 100);
  
  return parseFloat(CBE.toFixed(2));
}

export function calculateNA(data: MacrosData): number {
  const { intake, goals } = data;
  const U = 0.05; // 5% tolerance

  const sProt = clamp(100 * Math.min(intake.protein / (goals.protein * (1 + U) || 1), 1), 0, 100);
  const sCarb = clamp(100 * Math.min((goals.carbs * (1 + U)) / (intake.carbs || 1), 1), 0, 100);
  const sFat = clamp(100 * Math.min((goals.fat * (1 + U)) / (intake.fat || 1), 1), 0, 100);
  const sCal = clamp(100 * Math.min((goals.calories * (1 + U)) / (intake.calories || 1), 1), 0, 100);

  const NA = (sProt + sCarb + sFat + sCal) / 4;
  return parseFloat(NA.toFixed(2));
}

export function calculateRS(data: WhoopData): number {
  const { metrics, goals } = data;
  const U = 0.20; // 20% headroom

  const scoreHigh = (x: number, t: number) => clamp(100 * (x / (t * (1 + U) || 1)), 0, 100);

  const RS = (
    scoreHigh(metrics.sleep, goals.sleep) +
    scoreHigh(metrics.recovery, goals.recovery) +
    scoreHigh(metrics.strain, goals.strain)
  ) / 3;

  return parseFloat(RS.toFixed(2));
}

export function calculateCR(data: JEData, totalHabitsCount: number): number {
  const habitsValues = Object.values(data.habits);
  const blueCount = habitsValues.filter(h => h === HabitState.DONE).length;
  const blackCount = habitsValues.filter(h => h === HabitState.REST).length;
  
  // Use the total habits defined in settings, not just the ones logged for the day
  const total = totalHabitsCount || 1;

  const CR = ((blueCount + 0.5 * blackCount) / total) * 100;
  return parseFloat(CR.toFixed(2));
}
