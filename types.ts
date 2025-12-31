
export enum HabitState {
  SKIPPED = 'SKIPPED', // Red
  REST = 'REST',      // Black
  DONE = 'DONE'       // Blue
}

export interface FinanceData {
  salary: number;
  balance: number;
  expenses: {
    fixedBills: number;
    food: number;
    subscriptions: number;
    needs: number;
    hangouts: number;
    shopping: number;
  };
}

export interface MacrosData {
  intake: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  goals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

export interface WhoopData {
  metrics: {
    sleep: number;
    recovery: number;
    strain: number;
  };
  goals: {
    sleep: number;
    recovery: number;
    strain: number;
  };
}

export interface JEData {
  habits: Record<string, HabitState>;
  customHabits?: string[];
}

export interface DailyLog {
  date: string;
  finance?: FinanceData;
  macros?: MacrosData;
  whoop?: WhoopData;
  je?: JEData;
  scores: {
    cbe: number;
    na: number;
    rs: number;
    cr: number;
  };
}

export interface UserAccount {
  username: string;
  password?: string;
  logs: Record<string, DailyLog>;
  settings: {
    monthlyIncome: number;
    macrosGoals: MacrosData['goals'];
    whoopGoals: WhoopData['goals'];
    habits: string[];
  };
}
