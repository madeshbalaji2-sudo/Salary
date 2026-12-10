import { AppState, Expense, RecurringBill, SalaryRecord, SavingsContribution, SavingsGoal } from '../types/finance';
import { toDateISO, toMonthKey } from './finance';

function offsetMonth(base: Date, deltaMonths: number, day: number): string {
  const dt = new Date(base.getFullYear(), base.getMonth() + deltaMonths, 1);
  const lastDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  const clamped = new Date(dt.getFullYear(), dt.getMonth(), Math.min(Math.max(1, day), lastDay));
  return toDateISO(clamped);
}

function monthKeyOffset(base: Date, deltaMonths: number): string {
  const dt = new Date(base.getFullYear(), base.getMonth() + deltaMonths, 1);
  return toMonthKey(dt);
}

export function createSeedState(referenceDate: Date = new Date()): AppState {
  const todayISO = toDateISO(referenceDate);
  const todayDay = referenceDate.getDate();
  const currentMonthKey = toMonthKey(referenceDate);
  const prevMonthKey = monthKeyOffset(referenceDate, -1);

  const salaryRecords: SalaryRecord[] = [
    {
      id: 'sal-0',
      monthKey: currentMonthKey,
      amount: 25000,
      paymentDate: offsetMonth(referenceDate, 0, 1),
      note: 'Monthly take-home salary',
    },
    {
      id: 'sal-1',
      monthKey: prevMonthKey,
      amount: 25000,
      paymentDate: offsetMonth(referenceDate, -1, 1),
      note: 'Monthly take-home salary',
    },
    {
      id: 'sal-2',
      monthKey: monthKeyOffset(referenceDate, -2),
      amount: 24500,
      paymentDate: offsetMonth(referenceDate, -2, 1),
      note: 'Take-home salary',
    },
    {
      id: 'sal-3',
      monthKey: monthKeyOffset(referenceDate, -3),
      amount: 24500,
      paymentDate: offsetMonth(referenceDate, -3, 1),
      note: 'Take-home salary',
    },
    {
      id: 'sal-4',
      monthKey: monthKeyOffset(referenceDate, -4),
      amount: 23000,
      paymentDate: offsetMonth(referenceDate, -4, 1),
      note: 'Pre-appraisal salary',
    },
    {
      id: 'sal-5',
      monthKey: monthKeyOffset(referenceDate, -5),
      amount: 23000,
      paymentDate: offsetMonth(referenceDate, -5, 1),
      note: 'Pre-appraisal salary',
    },
  ];

  // Ensure current month expenses fall on or before today so they appear natural
  const safeDay = (target: number) => Math.min(target, Math.max(1, todayDay));

  const expenses: Expense[] = [
    // Current month bills paid so far
    {
      id: 'exp-c1',
      amount: 6500,
      category: 'Rent',
      date: offsetMonth(referenceDate, 0, safeDay(2)),
      description: 'Monthly apartment rent',
      paymentMethod: 'Bank',
      bucket: 'bills',
      billId: 'bill-rent',
      createdAt: offsetMonth(referenceDate, 0, safeDay(2)),
    },
    {
      id: 'exp-c2',
      amount: 799,
      category: 'Internet',
      date: offsetMonth(referenceDate, 0, safeDay(4)),
      description: 'Fiber broadband monthly plan',
      paymentMethod: 'UPI',
      bucket: 'bills',
      billId: 'bill-internet',
      createdAt: offsetMonth(referenceDate, 0, safeDay(4)),
    },
    // Current month daily expenses
    {
      id: 'exp-c3',
      amount: 220,
      category: 'Food',
      date: todayISO,
      description: 'South Indian lunch & filter coffee',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: todayISO,
    },
    {
      id: 'exp-c4',
      amount: 80,
      category: 'Transportation',
      date: todayISO,
      description: 'Metro card top-up & auto',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: todayISO,
    },
    {
      id: 'exp-c5',
      amount: 860,
      category: 'Food',
      date: offsetMonth(referenceDate, 0, Math.max(1, todayDay - 2)),
      description: 'Weekly groceries & fresh produce',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, 0, Math.max(1, todayDay - 2)),
    },
    {
      id: 'exp-c6',
      amount: 650,
      category: 'Shopping',
      date: offsetMonth(referenceDate, 0, Math.max(1, todayDay - 3)),
      description: 'Work shirt & everyday essentials',
      paymentMethod: 'Card',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, 0, Math.max(1, todayDay - 3)),
    },
    {
      id: 'exp-c7',
      amount: 480,
      category: 'Entertainment',
      date: offsetMonth(referenceDate, 0, Math.max(1, todayDay - 4)),
      description: 'Weekend movie tickets',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, 0, Math.max(1, todayDay - 4)),
    },
    {
      id: 'exp-c8',
      amount: 340,
      category: 'Medical',
      date: offsetMonth(referenceDate, 0, Math.max(1, todayDay - 5)),
      description: 'Pharmacy vitamins & essentials',
      paymentMethod: 'Cash',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, 0, Math.max(1, todayDay - 5)),
    },
    // Previous month expenses (for rich comparison & analytics)
    {
      id: 'exp-p1',
      amount: 6500,
      category: 'Rent',
      date: offsetMonth(referenceDate, -1, 2),
      description: 'Monthly apartment rent',
      paymentMethod: 'Bank',
      bucket: 'bills',
      createdAt: offsetMonth(referenceDate, -1, 2),
    },
    {
      id: 'exp-p2',
      amount: 1180,
      category: 'Electricity',
      date: offsetMonth(referenceDate, -1, 10),
      description: 'BESCOM electricity bill',
      paymentMethod: 'UPI',
      bucket: 'bills',
      createdAt: offsetMonth(referenceDate, -1, 10),
    },
    {
      id: 'exp-p3',
      amount: 799,
      category: 'Internet',
      date: offsetMonth(referenceDate, -1, 5),
      description: 'Fiber broadband plan',
      paymentMethod: 'UPI',
      bucket: 'bills',
      createdAt: offsetMonth(referenceDate, -1, 5),
    },
    {
      id: 'exp-p4',
      amount: 299,
      category: 'Mobile recharge',
      date: offsetMonth(referenceDate, -1, 14),
      description: '5G prepaid recharge',
      paymentMethod: 'UPI',
      bucket: 'bills',
      createdAt: offsetMonth(referenceDate, -1, 14),
    },
    {
      id: 'exp-p5',
      amount: 4250,
      category: 'Food',
      date: offsetMonth(referenceDate, -1, 18),
      description: 'Monthly groceries & dining',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, -1, 18),
    },
    {
      id: 'exp-p6',
      amount: 1850,
      category: 'Transportation',
      date: offsetMonth(referenceDate, -1, 20),
      description: 'Petrol & metro commute',
      paymentMethod: 'Card',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, -1, 20),
    },
    {
      id: 'exp-p7',
      amount: 2100,
      category: 'Shopping',
      date: offsetMonth(referenceDate, -1, 22),
      description: 'Running shoes & backpack',
      paymentMethod: 'Card',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, -1, 22),
    },
    // -2 months
    {
      id: 'exp-m2-1',
      amount: 8950,
      category: 'Rent',
      date: offsetMonth(referenceDate, -2, 3),
      description: 'Rent & fixed utilities',
      paymentMethod: 'Bank',
      bucket: 'bills',
      createdAt: offsetMonth(referenceDate, -2, 3),
    },
    {
      id: 'exp-m2-2',
      amount: 5400,
      category: 'Food',
      date: offsetMonth(referenceDate, -2, 16),
      description: 'Food & household supplies',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, -2, 16),
    },
    {
      id: 'exp-m2-3',
      amount: 2400,
      category: 'Transportation',
      date: offsetMonth(referenceDate, -2, 21),
      description: 'Commute & weekend travel',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, -2, 21),
    },
    // -3 months
    {
      id: 'exp-m3-1',
      amount: 9100,
      category: 'Rent',
      date: offsetMonth(referenceDate, -3, 3),
      description: 'Rent & monthly bills',
      paymentMethod: 'Bank',
      bucket: 'bills',
      createdAt: offsetMonth(referenceDate, -3, 3),
    },
    {
      id: 'exp-m3-2',
      amount: 7200,
      category: 'Food',
      date: offsetMonth(referenceDate, -3, 19),
      description: 'Groceries, dining & essentials',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, -3, 19),
    },
    // -4 months
    {
      id: 'exp-m4-1',
      amount: 8800,
      category: 'Rent',
      date: offsetMonth(referenceDate, -4, 3),
      description: 'Rent & utilities',
      paymentMethod: 'Bank',
      bucket: 'bills',
      createdAt: offsetMonth(referenceDate, -4, 3),
    },
    {
      id: 'exp-m4-2',
      amount: 6900,
      category: 'Shopping',
      date: offsetMonth(referenceDate, -4, 15),
      description: 'Daily expenses & festive shopping',
      paymentMethod: 'Card',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, -4, 15),
    },
    // -5 months
    {
      id: 'exp-m5-1',
      amount: 8700,
      category: 'Rent',
      date: offsetMonth(referenceDate, -5, 3),
      description: 'Rent & utilities',
      paymentMethod: 'Bank',
      bucket: 'bills',
      createdAt: offsetMonth(referenceDate, -5, 3),
    },
    {
      id: 'exp-m5-2',
      amount: 6600,
      category: 'Food',
      date: offsetMonth(referenceDate, -5, 17),
      description: 'Food & transit',
      paymentMethod: 'UPI',
      bucket: 'daily',
      createdAt: offsetMonth(referenceDate, -5, 17),
    },
  ];

  const savingsGoals: SavingsGoal[] = [
    {
      id: 'goal-emergency',
      name: 'Emergency fund',
      targetAmount: 100000,
      savedAmount: 54000,
      deadline: offsetMonth(referenceDate, 8, 1),
      icon: 'shield',
      createdAt: offsetMonth(referenceDate, -5, 1),
    },
    {
      id: 'goal-bike',
      name: 'Bike purchase',
      targetAmount: 145000,
      savedAmount: 42500,
      deadline: offsetMonth(referenceDate, 14, 1),
      icon: 'bike',
      createdAt: offsetMonth(referenceDate, -4, 1),
    },
    {
      id: 'goal-vacation',
      name: 'Vacation',
      targetAmount: 35000,
      savedAmount: 21000,
      deadline: offsetMonth(referenceDate, 4, 15),
      icon: 'plane',
      createdAt: offsetMonth(referenceDate, -3, 1),
    },
    {
      id: 'goal-mobile',
      name: 'Mobile purchase',
      targetAmount: 32000,
      savedAmount: 19500,
      deadline: offsetMonth(referenceDate, 3, 10),
      icon: 'smartphone',
      createdAt: offsetMonth(referenceDate, -2, 1),
    },
  ];

  const savingsContributions: SavingsContribution[] = [
    {
      id: 'sav-c1',
      monthKey: currentMonthKey,
      date: offsetMonth(referenceDate, 0, safeDay(3)),
      amount: 3500,
      goalId: 'goal-emergency',
      note: 'Monthly SIP & emergency transfer',
    },
    {
      id: 'sav-c2',
      monthKey: currentMonthKey,
      date: offsetMonth(referenceDate, 0, safeDay(5)),
      amount: 1500,
      goalId: 'goal-bike',
      note: 'Bike downpayment fund',
    },
    {
      id: 'sav-p1',
      monthKey: prevMonthKey,
      date: offsetMonth(referenceDate, -1, 3),
      amount: 6000,
      goalId: 'goal-emergency',
      note: 'Full monthly savings target met',
    },
    {
      id: 'sav-m2',
      monthKey: monthKeyOffset(referenceDate, -2),
      date: offsetMonth(referenceDate, -2, 4),
      amount: 5500,
      goalId: 'goal-bike',
      note: 'Monthly savings transfer',
    },
    {
      id: 'sav-m3',
      monthKey: monthKeyOffset(referenceDate, -3),
      date: offsetMonth(referenceDate, -3, 4),
      amount: 5800,
      goalId: 'goal-vacation',
      note: 'Monthly savings transfer',
    },
    {
      id: 'sav-m4',
      monthKey: monthKeyOffset(referenceDate, -4),
      date: offsetMonth(referenceDate, -4, 4),
      amount: 5000,
      goalId: 'goal-mobile',
      note: 'Monthly savings transfer',
    },
    {
      id: 'sav-m5',
      monthKey: monthKeyOffset(referenceDate, -5),
      date: offsetMonth(referenceDate, -5, 4),
      amount: 5200,
      goalId: 'goal-emergency',
      note: 'Monthly savings transfer',
    },
  ];

  // Set electricity due soon relative to today so reminders demonstrate live behavior
  const soonDueDay = Math.min(28, Math.max(1, todayDay + 2));
  const laterDueDay = Math.min(28, Math.max(1, todayDay + 6));

  const recurringBills: RecurringBill[] = [
    {
      id: 'bill-rent',
      name: 'Apartment Rent',
      category: 'Rent',
      amount: 6500,
      dueDay: 2,
      paymentMethod: 'Bank',
      reminderDaysBefore: 3,
      lastPaidMonthKey: currentMonthKey,
      active: true,
    },
    {
      id: 'bill-electricity',
      name: 'Electricity Bill',
      category: 'Electricity',
      amount: 1150,
      dueDay: soonDueDay,
      paymentMethod: 'UPI',
      reminderDaysBefore: 5,
      lastPaidMonthKey: prevMonthKey,
      active: true,
    },
    {
      id: 'bill-internet',
      name: 'Fiber Internet',
      category: 'Internet',
      amount: 799,
      dueDay: 4,
      paymentMethod: 'UPI',
      reminderDaysBefore: 3,
      lastPaidMonthKey: currentMonthKey,
      active: true,
    },
    {
      id: 'bill-mobile',
      name: 'Mobile Recharge',
      category: 'Mobile recharge',
      amount: 299,
      dueDay: laterDueDay,
      paymentMethod: 'UPI',
      reminderDaysBefore: 5,
      lastPaidMonthKey: prevMonthKey,
      active: true,
    },
    {
      id: 'bill-emi',
      name: 'Laptop No-Cost EMI',
      category: 'EMI',
      amount: 1500,
      dueDay: Math.min(28, Math.max(1, todayDay + 4)),
      paymentMethod: 'Bank',
      reminderDaysBefore: 5,
      lastPaidMonthKey: prevMonthKey,
      active: true,
    },
  ];

  return {
    version: 1,
    settings: {
      theme: 'dark',
      currencySymbol: '₹',
      monthlySalary: 25000,
      salaryPaymentDay: 1,
      budgetAllocation: {
        savings: 6000,
        bills: 9100,
        daily: 9900,
      },
      pinEnabled: false,
      pinHash: null,
      biometricHintEnabled: true,
      notifications: {
        upcomingBills: true,
        dailyLimitExceeded: true,
        monthlyBudgetExceeded: true,
        salaryReceived: true,
        savingsProgress: true,
        browserPushEnabled: false,
      },
    },
    salaryRecords,
    expenses,
    savingsGoals,
    savingsContributions,
    recurringBills,
    dismissedAlertIds: [],
  };
}
