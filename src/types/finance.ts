export type ExpenseCategory =
  | 'Food'
  | 'Transportation'
  | 'Shopping'
  | 'Rent'
  | 'Electricity'
  | 'Mobile recharge'
  | 'Internet'
  | 'EMI'
  | 'Medical'
  | 'Entertainment'
  | 'Other';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Transportation',
  'Shopping',
  'Rent',
  'Electricity',
  'Mobile recharge',
  'Internet',
  'EMI',
  'Medical',
  'Entertainment',
  'Other',
];

export const BILL_CATEGORIES: ExpenseCategory[] = [
  'Rent',
  'Electricity',
  'Mobile recharge',
  'Internet',
  'EMI',
];

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank';

export const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Cash', 'Bank'];

export type BudgetBucket = 'savings' | 'bills' | 'daily';

export type NavTab = 'home' | 'transactions' | 'savings' | 'settings';

export type TransactionsSubTab = 'expenses' | 'bills' | 'analytics';

export interface BudgetAllocation {
  savings: number;
  bills: number;
  daily: number;
}

export interface SalaryRecord {
  id: string;
  monthKey: string; // YYYY-MM
  amount: number;
  paymentDate: string; // YYYY-MM-DD
  note?: string;
}

export interface Expense {
  id: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  description: string;
  paymentMethod: PaymentMethod;
  bucket?: 'bills' | 'daily';
  billId?: string; // Links expense to a paid recurring bill to avoid double-counting
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  deadline?: string; // YYYY-MM-DD
  icon: 'shield' | 'bike' | 'car' | 'plane' | 'smartphone' | 'target';
  createdAt: string;
}

export interface SavingsContribution {
  id: string;
  monthKey: string; // YYYY-MM
  date: string; // YYYY-MM-DD
  amount: number;
  goalId?: string;
  note: string;
}

export interface RecurringBill {
  id: string;
  name: string;
  category: ExpenseCategory;
  amount: number;
  dueDay: number; // 1..31
  paymentMethod: PaymentMethod;
  reminderDaysBefore: number;
  lastPaidMonthKey?: string; // YYYY-MM
  active: boolean;
}

export interface NotificationSettings {
  upcomingBills: boolean;
  dailyLimitExceeded: boolean;
  monthlyBudgetExceeded: boolean;
  salaryReceived: boolean;
  savingsProgress: boolean;
  browserPushEnabled: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  currencySymbol: string;
  monthlySalary: number;
  salaryPaymentDay: number; // 1..28
  budgetAllocation: BudgetAllocation;
  pinEnabled: boolean;
  pinHash: string | null;
  biometricHintEnabled: boolean;
  notifications: NotificationSettings;
}

export interface DerivedAlert {
  id: string;
  type: 'bill' | 'daily_limit' | 'budget' | 'salary' | 'savings';
  severity: 'info' | 'warning' | 'danger' | 'success';
  title: string;
  message: string;
  date: string;
}

export interface AppState {
  version: number;
  settings: AppSettings;
  salaryRecords: SalaryRecord[];
  expenses: Expense[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
  recurringBills: RecurringBill[];
  dismissedAlertIds: string[];
}
