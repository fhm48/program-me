
import { HabitState } from './types';

export const DEFAULT_HABITS = [
  'Sleep',
  'Diet',
  'Gym',
  'SE (-.-.-.-)',
  'Reading',
  'Qur’an',
  'No phone',
  'Brush',
  'Shower'
];

export const CATEGORIES = [
  { id: 'finance', label: 'Finance', icon: '💰' },
  { id: 'macros', label: 'Macros', icon: '🥗' },
  { id: 'whoop', label: 'Whoop', icon: '🧠' },
  { id: 'je', label: 'JE (Habits)', icon: '📊' }
];

export const COLOR_CLASSES = {
  [HabitState.SKIPPED]: 'bg-red-600 hover:bg-red-700',
  [HabitState.REST]: 'bg-slate-900 hover:bg-slate-800',
  [HabitState.DONE]: 'bg-blue-600 hover:bg-blue-700'
};

export const INITIAL_GOALS = {
  income: 5000,
  macros: {
    calories: 2000,
    protein: 150,
    carbs: 200,
    fat: 65
  },
  whoop: {
    sleep: 85,
    recovery: 70,
    strain: 15
  }
};
