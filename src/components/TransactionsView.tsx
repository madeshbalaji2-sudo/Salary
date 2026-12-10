import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AppState,
  BILL_CATEGORIES,
  Expense,
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  PAYMENT_METHODS,
  PaymentMethod,
  RecurringBill,
  TransactionsSubTab,
} from '../types/finance';
import {
  formatINR,
  formatMonthLabel,
  formatShortDate,
  getBillDueStatus,
  validatePositiveAmount,
} from '../utils/finance';
import { AnalyticsPanel } from './AnalyticsPanel';

interface TransactionsViewProps {
  state: AppState;
  currentCycleKey: string;
  activeSubTab: TransactionsSubTab;
  onSubTabChange: (tab: TransactionsSubTab) => void;
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
  onAddBill: (bill: Omit<RecurringBill, 'id'>) => void;
  onPayBill: (billId: string, logAsExpense: boolean) => void;
  onDeleteBill: (billId: string) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  state,
  currentCycleKey,
  activeSubTab,
  onSubTabChange,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onAddBill,
  onPayBill,
  onDeleteBill,
}) => {
  // Expense filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>('All');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [monthFilter, setMonthFilter] = useState<string>('all');

  // New Recurring Bill inline form state
  const [showBillForm, setShowBillForm] = useState(false);
  const [billName, setBillName] = useState('');
  const [billCategory, setBillCategory] = useState<ExpenseCategory>('Electricity');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('10');
  const [billMethod, setBillMethod] = useState<PaymentMethod>('UPI');
  const [billReminderDays, setBillReminderDays] = useState('5');
  const [billError, setBillError] = useState('');
  const [logExpenseOnPay, setLogExpenseOnPay] = useState(true);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>([currentCycleKey]);
    state.expenses.forEach((e) => keys.add(e.date.slice(0, 7)));
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [state.expenses, currentCycleKey]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.expenses]
      .filter((e) => {
        if (monthFilter !== 'all' && !e.date.startsWith(monthFilter)) return false;
        if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
        if (methodFilter !== 'All' && e.paymentMethod !== methodFilter) return false;
        if (q && !e.description.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.expenses, search, categoryFilter, methodFilter, monthFilter]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((acc, e) => acc + e.amount, 0),
    [filteredExpenses]
  );

  const handleBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = billName.trim();
    if (!cleanName) {
      setBillError('Enter a bill name (e.g., Electricity, Rent, Fiber Internet).');
      return;
    }
    const amtCheck = validatePositiveAmount(billAmount);
    if (!amtCheck.valid) {
      setBillError(amtCheck.error || 'Enter a valid bill amount.');
      return;
    }
    const dueDayNum = Math.round(Number(billDueDay));
    if (!Number.isFinite(dueDayNum) || dueDayNum < 1 || dueDayNum > 31) {
      setBillError('Due day must be between 1 and 31.');
      return;
    }
    const remDays = Math.max(0, Math.min(15, Math.round(Number(billReminderDays) || 3)));

    onAddBill({
      name: cleanName,
      category: billCategory,
      amount: amtCheck.value,
      dueDay: dueDayNum,
      paymentMethod: billMethod,
      reminderDaysBefore: remDays,
      active: true,
    });
    setBillName('');
    setBillAmount('');
    setBillDueDay('10');
    setBillError('');
    setShowBillForm(false);
  };

  const today = new Date();
  const totalMonthlyBills = state.recurringBills
    .filter((b) => b.active)
    .reduce((acc, b) => acc + b.amount, 0);

  return (
    <div className="space-y-6">
      {/* Sub-tab Segmented Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Transaction views"
          className="inline-flex items-center p-1 rounded-2xl bg-slate-200/75 dark:bg-[#0D1F24] border border-slate-200/80 dark:border-teal-900/60"
        >
          {(
            [
              { id: 'expenses', label: 'Expenses' },
              { id: 'bills', label: 'Recurring Bills' },
              { id: 'analytics', label: 'Reports & Charts' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={activeSubTab === t.id}
              onClick={() => onSubTabChange(t.id)}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold transition whitespace-nowrap ${
                activeSubTab === t.id
                  ? 'bg-[#0D3B46] text-white dark:bg-emerald-600 shadow-sm'
                  : 'text-slate-600 dark:text-teal-200/80 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeSubTab === 'expenses' && (
          <button
            type="button"
            onClick={onAddExpense}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.98] transition whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        )}

        {activeSubTab === 'bills' && (
          <button
            type="button"
            onClick={() => setShowBillForm((v) => !v)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.98] transition whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{showBillForm ? 'Close Form' : 'Add Recurring Bill'}</span>
          </button>
        )}
      </div>

      {/* EXPENSES TAB */}
      {activeSubTab === 'expenses' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <label htmlFor="expense-search" className="sr-only">
                  Search expenses
                </label>
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="expense-search"
                  type="search"
                  placeholder="Search description or category"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full h-11 rounded-xl border border-slate-200 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] pl-10 pr-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="filter-month" className="sr-only">
                  Filter by month
                </label>
                <select
                  id="filter-month"
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  className="w-full h-11 rounded-xl border border-slate-200 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="all">All Months</option>
                  {monthOptions.map((mk) => (
                    <option key={mk} value={mk}>
                      {formatMonthLabel(mk)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-category" className="sr-only">
                  Filter by category
                </label>
                <select
                  id="filter-category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'All' | ExpenseCategory)}
                  className="w-full h-11 rounded-xl border border-slate-200 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="All">All Categories</option>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-method" className="sr-only">
                  Filter by payment method
                </label>
                <select
                  id="filter-method"
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value as 'All' | PaymentMethod)}
                  className="w-full h-11 rounded-xl border border-slate-200 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="All">All Payment Methods</option>
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-teal-900/50 flex items-center justify-between text-xs text-slate-500 dark:text-teal-300/70">
              <span>
                Showing <strong className="font-mono-num text-slate-900 dark:text-white">{filteredExpenses.length}</strong> transactions
              </span>
              <span>
                Filtered total:{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">{formatINR(filteredTotal)}</strong>
              </span>
            </div>
          </div>

          <section className="rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 overflow-hidden">
            {filteredExpenses.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm text-slate-500 dark:text-teal-200/70">
                  No expenses match your active filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setCategoryFilter('All');
                    setMethodFilter('All');
                    setMonthFilter('all');
                  }}
                  className="mt-3 min-h-[40px] px-4 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-teal-900/50">
                {filteredExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-teal-950/30 transition"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {exp.description}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-teal-300/70 flex flex-wrap items-center gap-x-1.5">
                        <span>{exp.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{exp.paymentMethod}</span>
                        <span aria-hidden="true">·</span>
                        <span>{exp.bucket === 'bills' ? 'Bills' : 'Daily'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{formatShortDate(exp.date)}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-sm font-bold font-mono-num text-slate-900 dark:text-white mr-1">
                        -{formatINR(exp.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditExpense(exp)}
                        aria-label={`Edit expense ${exp.description}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-teal-700 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-teal-950 transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        aria-label={`Delete expense ${exp.description}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* RECURRING BILLS TAB */}
      {activeSubTab === 'bills' && (
        <div className="space-y-5">
          {showBillForm && (
            <form
              onSubmit={handleBillSubmit}
              noValidate
              className="rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900 dark:text-white">New Recurring Bill</h3>
              {billError && (
                <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {billError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="bill-name" className="block text-xs font-medium text-slate-600 dark:text-teal-200/80 mb-1">
                    Bill Name
                  </label>
                  <input
                    id="bill-name"
                    type="text"
                    placeholder="e.g. Broadband, Rent, EMI"
                    value={billName}
                    onChange={(e) => {
                      setBillName(e.target.value);
                      if (billError) setBillError('');
                    }}
                    className="w-full h-11 rounded-xl border border-slate-300 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="bill-category" className="block text-xs font-medium text-slate-600 dark:text-teal-200/80 mb-1">
                    Category
                  </label>
                  <select
                    id="bill-category"
                    value={billCategory}
                    onChange={(e) => setBillCategory(e.target.value as ExpenseCategory)}
                    className="w-full h-11 rounded-xl border border-slate-300 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {BILL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="bill-amount" className="block text-xs font-medium text-slate-600 dark:text-teal-200/80 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    id="bill-amount"
                    type="number"
                    min="1"
                    placeholder="e.g. 1200"
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-300 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3.5 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="bill-due-day" className="block text-xs font-medium text-slate-600 dark:text-teal-200/80 mb-1">
                    Monthly Due Day (1–31)
                  </label>
                  <input
                    id="bill-due-day"
                    type="number"
                    min="1"
                    max="31"
                    value={billDueDay}
                    onChange={(e) => setBillDueDay(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-300 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3.5 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="bill-method" className="block text-xs font-medium text-slate-600 dark:text-teal-200/80 mb-1">
                    Payment Method
                  </label>
                  <select
                    id="bill-method"
                    value={billMethod}
                    onChange={(e) => setBillMethod(e.target.value as PaymentMethod)}
                    className="w-full h-11 rounded-xl border border-slate-300 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="bill-reminder" className="block text-xs font-medium text-slate-600 dark:text-teal-200/80 mb-1">
                    Remind Days Before
                  </label>
                  <input
                    id="bill-reminder"
                    type="number"
                    min="0"
                    max="15"
                    value={billReminderDays}
                    onChange={(e) => setBillReminderDays(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-300 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3.5 text-sm font-mono-num text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBillForm(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-teal-800 text-sm font-medium text-slate-700 dark:text-teal-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
                >
                  Save Bill
                </button>
              </div>
            </form>
          )}

          <div className="rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-teal-900/50">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Monthly Recurring Bills
                </h2>
                <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
                  Total scheduled bills: <strong className="font-mono-num text-slate-900 dark:text-white">{formatINR(totalMonthlyBills)}</strong> / month
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-teal-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={logExpenseOnPay}
                  onChange={(e) => setLogExpenseOnPay(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-600"
                />
                <span>Also log expense once when marking paid</span>
              </label>
            </div>

            {state.recurringBills.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-teal-200/70">
                No recurring bills added yet. Add Rent, Electricity, Internet, Mobile recharge, or EMI.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-teal-900/50">
                {state.recurringBills.map((bill) => {
                  const due = getBillDueStatus(bill, today, currentCycleKey);
                  const statusText =
                    due.status === 'paid'
                      ? 'Paid this cycle'
                      : due.status === 'overdue'
                        ? `Overdue by ${Math.abs(due.daysUntilDue)}d`
                        : due.status === 'due_soon'
                          ? due.daysUntilDue === 0
                            ? 'Due today'
                            : `Due in ${due.daysUntilDue}d`
                          : `Due ${formatShortDate(due.dueDateISO)}`;

                  const statusColor =
                    due.status === 'paid'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : due.status === 'overdue'
                        ? 'text-rose-600 dark:text-rose-400'
                        : due.status === 'due_soon'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-500 dark:text-teal-300/70';

                  return (
                    <div
                      key={bill.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {bill.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-teal-300/70 flex flex-wrap items-center gap-x-1.5">
                          <span>{bill.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{bill.paymentMethod}</span>
                          <span aria-hidden="true">·</span>
                          <span>Day {bill.dueDay} monthly</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${statusColor}`}>{statusText}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-bold font-mono-num text-slate-900 dark:text-white mr-1">
                          {formatINR(bill.amount)}
                        </span>
                        {due.isPaidThisCycle ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 px-2.5 py-2">
                            <CheckCircle2 className="w-4 h-4" />
                            Paid
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onPayBill(bill.id, logExpenseOnPay)}
                            className="min-h-[40px] px-3.5 rounded-xl bg-[#0D3B46] dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-[#114B59] dark:hover:bg-emerald-700 transition whitespace-nowrap"
                          >
                            Mark Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteBill(bill.id)}
                          aria-label={`Delete bill ${bill.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ANALYTICS TAB */}
      {activeSubTab === 'analytics' && <AnalyticsPanel state={state} />}
    </div>
  );
};
