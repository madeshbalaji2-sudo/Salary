import * as XLSX from 'xlsx';
import { AppState } from '../types/finance';
import { createSeedState } from './seedData';

const STORAGE_KEY = 'salarypulse_local_state_v1';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState();
      saveAppState(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
      const seeded = createSeedState();
      saveAppState(seeded);
      return seeded;
    }
    const fallback = createSeedState();
    return {
      version: parsed.version ?? 1,
      settings: {
        ...fallback.settings,
        ...parsed.settings,
        budgetAllocation: {
          ...fallback.settings.budgetAllocation,
          ...(parsed.settings.budgetAllocation ?? {}),
        },
        notifications: {
          ...fallback.settings.notifications,
          ...(parsed.settings.notifications ?? {}),
        },
      },
      salaryRecords: Array.isArray(parsed.salaryRecords) ? parsed.salaryRecords : fallback.salaryRecords,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : fallback.expenses,
      savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : fallback.savingsGoals,
      savingsContributions: Array.isArray(parsed.savingsContributions)
        ? parsed.savingsContributions
        : fallback.savingsContributions,
      recurringBills: Array.isArray(parsed.recurringBills) ? parsed.recurringBills : fallback.recurringBills,
      dismissedAlertIds: Array.isArray(parsed.dismissedAlertIds) ? parsed.dismissedAlertIds : [],
    };
  } catch {
    return createSeedState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function hashPin(pin: string): Promise<string> {
  const salted = `salarypulse_pin_v1:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(salted);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback hash when Web Crypto is unavailable
  let hash = 2166136261;
  for (let i = 0; i < salted.length; i++) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv_${(hash >>> 0).toString(16)}`;
}

export function validateBackupPayload(data: unknown): { valid: boolean; state?: AppState; error?: string } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = data as Partial<AppState>;
  if (!obj.settings || typeof obj.settings.monthlySalary !== 'number' || obj.settings.monthlySalary < 0) {
    return { valid: false, error: 'Backup is missing valid salary settings.' };
  }
  if (!Array.isArray(obj.expenses) || !Array.isArray(obj.savingsGoals) || !Array.isArray(obj.recurringBills)) {
    return { valid: false, error: 'Backup is missing required financial tables.' };
  }
  const base = createSeedState();
  const merged: AppState = {
    version: 1,
    settings: {
      ...base.settings,
      ...obj.settings,
      budgetAllocation: {
        ...base.settings.budgetAllocation,
        ...(obj.settings.budgetAllocation ?? {}),
      },
      notifications: {
        ...base.settings.notifications,
        ...(obj.settings.notifications ?? {}),
      },
    },
    salaryRecords: Array.isArray(obj.salaryRecords) ? obj.salaryRecords : [],
    expenses: obj.expenses,
    savingsGoals: obj.savingsGoals,
    savingsContributions: Array.isArray(obj.savingsContributions) ? obj.savingsContributions : [],
    recurringBills: obj.recurringBills,
    dismissedAlertIds: Array.isArray(obj.dismissedAlertIds) ? obj.dismissedAlertIds : [],
  };
  return { valid: true, state: merged };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBackupJSON(state: AppState): void {
  // Never export raw PIN; keep only non-sensitive hash or clear lock on restore
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `salarypulse-backup-${dateTag}.json`);
}

function escapeCsvCell(val: string | number): string {
  const str = String(val);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportExpensesCSV(state: AppState): void {
  const headers = ['Date', 'Category', 'Description', 'Payment Method', 'Bucket', 'Amount (INR)'];
  const rows = [...state.expenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((e) => [
      e.date,
      e.category,
      e.description,
      e.paymentMethod,
      e.bucket ?? 'daily',
      e.amount,
    ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `salarypulse-expenses-${dateTag}.csv`);
}

export function exportWorkbookExcel(state: AppState): void {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    { Metric: 'Monthly Take-Home Salary (INR)', Value: state.settings.monthlySalary },
    { Metric: 'Salary Payment Day', Value: state.settings.salaryPaymentDay },
    { Metric: 'Savings Budget Allocation (INR)', Value: state.settings.budgetAllocation.savings },
    { Metric: 'Bills Budget Allocation (INR)', Value: state.settings.budgetAllocation.bills },
    { Metric: 'Daily Expense Budget Allocation (INR)', Value: state.settings.budgetAllocation.daily },
    { Metric: 'Total Expenses Logged', Value: state.expenses.length },
    { Metric: 'Total Savings Goals', Value: state.savingsGoals.length },
    { Metric: 'Active Recurring Bills', Value: state.recurringBills.filter((b) => b.active).length },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');

  const expenseRows = [...state.expenses]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((e) => ({
      Date: e.date,
      Category: e.category,
      Description: e.description,
      'Payment Method': e.paymentMethod,
      Bucket: e.bucket ?? 'daily',
      'Amount (INR)': e.amount,
    }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expenseRows), 'Expenses');

  const salaryRows = [...state.salaryRecords]
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey))
    .map((r) => ({
      Month: r.monthKey,
      'Payment Date': r.paymentDate,
      'Amount (INR)': r.amount,
      Note: r.note ?? '',
    }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(salaryRows), 'Salary History');

  const goalRows = state.savingsGoals.map((g) => ({
    Goal: g.name,
    'Saved (INR)': g.savedAmount,
    'Target (INR)': g.targetAmount,
    'Progress (%)': g.targetAmount > 0 ? Math.round((g.savedAmount / g.targetAmount) * 100) : 0,
    Deadline: g.deadline ?? '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(goalRows), 'Savings Goals');

  const billRows = state.recurringBills.map((b) => ({
    Bill: b.name,
    Category: b.category,
    'Amount (INR)': b.amount,
    'Due Day': b.dueDay,
    'Payment Method': b.paymentMethod,
    'Last Paid Month': b.lastPaidMonthKey ?? 'Unpaid',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(billRows), 'Recurring Bills');

  const arrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `salarypulse-report-${dateTag}.xlsx`);
}
