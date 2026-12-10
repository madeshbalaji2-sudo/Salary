import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  Moon,
  PiggyBank,
  Plus,
  ReceiptText,
  Settings,
  Sun,
} from 'lucide-react';
import {
  AppState,
  BudgetAllocation,
  Expense,
  NavTab,
  NotificationSettings,
  RecurringBill,
  SavingsGoal,
  TransactionsSubTab,
} from './types/finance';
import {
  computeCycleMetrics,
  generateDerivedAlerts,
  toDateISO,
} from './utils/finance';
import { createSeedState } from './utils/seedData';
import { loadAppState, saveAppState } from './utils/storage';
import { HomeDashboard } from './components/HomeDashboard';
import { TransactionsView } from './components/TransactionsView';
import { SavingsView } from './components/SavingsView';
import { SettingsView } from './components/SettingsView';
import { ExpenseModal } from './components/ExpenseModal';
import { SalaryBudgetModal } from './components/SalaryBudgetModal';
import { PinLockScreen } from './components/PinLockScreen';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'transactions', label: 'Transactions', icon: ReceiptText },
  { id: 'savings', label: 'Savings', icon: PiggyBank },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [transactionsSubTab, setTransactionsSubTab] = useState<TransactionsSubTab>('expenses');
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const initial = loadAppState();
    return Boolean(initial.settings.pinEnabled && initial.settings.pinHash);
  });
  const [toast, setToast] = useState<string | null>(null);

  // Persist every state change to local device storage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Keep HTML .dark class and theme-color meta synced
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', state.settings.theme === 'dark' ? '#071316' : '#0D3B46');
    }
  }, [state.settings.theme]);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const metrics = useMemo(() => computeCycleMetrics(state, new Date()), [state]);
  const alerts = useMemo(() => generateDerivedAlerts(state, metrics, new Date()), [state, metrics]);

  const recentCycleExpenses = useMemo(
    () => [...metrics.cycleExpenses].sort((a, b) => b.date.localeCompare(a.date)),
    [metrics.cycleExpenses]
  );

  // Handlers
  const handleSaveExpense = (
    expenseData: Omit<Expense, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          expenses: prev.expenses.map((e) =>
            e.id === existingId ? { ...e, ...expenseData } : e
          ),
        };
      }
      const nextExpense: Expense = {
        ...expenseData,
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: toDateISO(new Date()),
      };
      return {
        ...prev,
        expenses: [nextExpense, ...prev.expenses],
      };
    });
    setEditingExpense(null);
    showToast(existingId ? 'Expense updated.' : 'Expense added.');
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    showToast('Expense deleted.');
  };

  const handleSaveSalaryPlan = (payload: {
    monthlySalary: number;
    salaryPaymentDay: number;
    budgetAllocation: BudgetAllocation;
    note?: string;
  }) => {
    const cycleKey = metrics.cycle.cycleKey;
    const todayISO = toDateISO(new Date());
    setState((prev) => {
      const existingIdx = prev.salaryRecords.findIndex((r) => r.monthKey === cycleKey);
      const nextRecords = [...prev.salaryRecords];
      if (existingIdx >= 0) {
        nextRecords[existingIdx] = {
          ...nextRecords[existingIdx],
          amount: payload.monthlySalary,
          note: payload.note ?? nextRecords[existingIdx].note,
        };
      } else {
        nextRecords.unshift({
          id: `sal-${Date.now()}`,
          monthKey: cycleKey,
          amount: payload.monthlySalary,
          paymentDate: todayISO,
          note: payload.note || 'Monthly take-home salary',
        });
      }
      return {
        ...prev,
        settings: {
          ...prev.settings,
          monthlySalary: payload.monthlySalary,
          salaryPaymentDay: payload.salaryPaymentDay,
          budgetAllocation: payload.budgetAllocation,
        },
        salaryRecords: nextRecords,
      };
    });
    showToast('Salary and monthly budget plan saved.');
  };

  const handleAddBill = (billData: Omit<RecurringBill, 'id'>) => {
    setState((prev) => ({
      ...prev,
      recurringBills: [
        {
          ...billData,
          id: `bill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
        ...prev.recurringBills,
      ],
    }));
    showToast('Recurring bill added.');
  };

  const handlePayBill = (billId: string, logAsExpense: boolean) => {
    const cycleKey = metrics.cycle.cycleKey;
    const todayISO = toDateISO(new Date());
    setState((prev) => {
      const target = prev.recurringBills.find((b) => b.id === billId);
      if (!target || target.lastPaidMonthKey === cycleKey) {
        return prev;
      }

      // Guard against double-counting: check if an expense linked to this bill already exists in this cycle
      const alreadyLogged = prev.expenses.some(
        (e) =>
          e.billId === billId &&
          e.date >= metrics.cycle.startDate &&
          e.date <= metrics.cycle.endDate
      );

      const nextExpenses =
        logAsExpense && !alreadyLogged
          ? [
              {
                id: `exp-bill-${Date.now()}`,
                amount: target.amount,
                category: target.category,
                date: todayISO,
                description: `${target.name} (Recurring Bill)`,
                paymentMethod: target.paymentMethod,
                bucket: 'bills' as const,
                billId: target.id,
                createdAt: todayISO,
              },
              ...prev.expenses,
            ]
          : prev.expenses;

      return {
        ...prev,
        expenses: nextExpenses,
        recurringBills: prev.recurringBills.map((b) =>
          b.id === billId ? { ...b, lastPaidMonthKey: cycleKey } : b
        ),
      };
    });
    showToast(logAsExpense ? 'Bill marked paid and logged as expense.' : 'Bill marked paid.');
  };

  const handleDeleteBill = (billId: string) => {
    setState((prev) => ({
      ...prev,
      recurringBills: prev.recurringBills.filter((b) => b.id !== billId),
    }));
    showToast('Recurring bill removed.');
  };

  const handleCreateGoal = (goalData: Omit<SavingsGoal, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      savingsGoals: [
        {
          ...goalData,
          id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: toDateISO(new Date()),
        },
        ...prev.savingsGoals,
      ],
    }));
    showToast(`Savings goal "${goalData.name}" created.`);
  };

  const handleDeleteGoal = (goalId: string) => {
    setState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.filter((g) => g.id !== goalId),
    }));
    showToast('Savings goal deleted.');
  };

  const handleAddSavingsContribution = (payload: {
    amount: number;
    goalId?: string;
    note: string;
  }) => {
    const todayISO = toDateISO(new Date());
    const cycleKey = metrics.cycle.cycleKey;
    setState((prev) => ({
      ...prev,
      savingsContributions: [
        {
          id: `sav-${Date.now()}`,
          monthKey: cycleKey,
          date: todayISO,
          amount: payload.amount,
          goalId: payload.goalId,
          note: payload.note,
        },
        ...prev.savingsContributions,
      ],
      savingsGoals: payload.goalId
        ? prev.savingsGoals.map((g) =>
            g.id === payload.goalId
              ? { ...g, savedAmount: g.savedAmount + payload.amount }
              : g
          )
        : prev.savingsGoals,
    }));
    showToast('Savings contribution recorded.');
  };

  const handleDismissAlert = (alertId: string) => {
    setState((prev) => ({
      ...prev,
      dismissedAlertIds: [...prev.dismissedAlertIds, alertId],
    }));
  };

  const handleThemeChange = (theme: 'light' | 'dark') => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
  };

  const handleUpdateNotifications = (notifications: NotificationSettings) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, notifications },
    }));
  };

  const handleUpdatePin = (
    pinEnabled: boolean,
    pinHash: string | null,
    biometricHintEnabled = true
  ) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, pinEnabled, pinHash, biometricHintEnabled },
    }));
  };

  const handleNavigate = (tab: NavTab, subTab?: TransactionsSubTab) => {
    setActiveTab(tab);
    if (subTab) setTransactionsSubTab(subTab);
  };

  const pageTitle =
    activeTab === 'home'
      ? 'Home Dashboard'
      : activeTab === 'transactions'
        ? 'Transactions & Reports'
        : activeTab === 'savings'
          ? 'Savings & Goals'
          : 'Settings & Backup';

  return (
    <div className="min-h-screen bg-[#F3F7F6] dark:bg-[#071316] text-slate-900 dark:text-slate-100 transition-colors">
      {/* PIN Lock Overlay */}
      {isLocked && state.settings.pinHash && (
        <PinLockScreen
          expectedPinHash={state.settings.pinHash}
          biometricHintEnabled={state.settings.biometricHintEnabled}
          onUnlock={() => setIsLocked(false)}
        />
      )}

      <div className="lg:flex lg:min-h-screen">
        {/* Desktop Left Navigation Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white dark:bg-[#0B1B20] border-r border-slate-200/90 dark:border-teal-900/60 px-5 py-6 justify-between">
          <div>
            <div className="flex items-center gap-3 px-2 mb-8">
              <img
                src="/icon.svg"
                alt="SalaryPulse logo"
                className="w-9 h-9 rounded-xl shrink-0"
              />
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                SalaryPulse
              </span>
            </div>

            <nav aria-label="Primary navigation" className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-[#0D3B46] text-white dark:bg-emerald-600/20 dark:text-emerald-300'
                        : 'text-slate-600 dark:text-teal-200/75 hover:bg-slate-100 dark:hover:bg-teal-950/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 pt-6 border-t border-slate-100 dark:border-teal-900/50">
              <PWAInstallButton />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-teal-900/50 flex items-center justify-between px-2">
            <span className="text-xs text-slate-500 dark:text-teal-300/70">Offline Local Storage</span>
            <button
              type="button"
              onClick={() =>
                handleThemeChange(state.settings.theme === 'dark' ? 'light' : 'dark')
              }
              aria-label={`Switch to ${state.settings.theme === 'dark' ? 'light' : 'dark'} theme`}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-teal-200 hover:bg-slate-100 dark:hover:bg-teal-950 transition"
            >
              {state.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </aside>

        {/* Main Viewport Area */}
        <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
          {/* Compact Top Header (56px mobile, clean desktop header) */}
          <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/90 dark:bg-[#0B1B20]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-teal-900/60 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/icon.svg"
                alt="SalaryPulse"
                className="w-7 h-7 rounded-lg lg:hidden shrink-0"
              />
              <h1 className="font-display text-base lg:text-xl font-bold text-slate-900 dark:text-white truncate">
                <span className="lg:hidden">SalaryPulse</span>
                <span className="hidden lg:inline">{pageTitle}</span>
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleThemeChange(state.settings.theme === 'dark' ? 'light' : 'dark')
                }
                aria-label={`Switch to ${state.settings.theme === 'dark' ? 'light' : 'dark'} theme`}
                className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-teal-200 hover:bg-slate-100 dark:hover:bg-teal-950 transition"
              >
                {state.settings.theme === 'dark' ? (
                  <Sun className="w-5 h-5" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingExpense(null);
                  setIsExpenseModalOpen(true);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 active:scale-[0.98] transition whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Expense</span>
              </button>
            </div>
          </header>

          {/* Main Content Container */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-10">
            {activeTab === 'home' && (
              <HomeDashboard
                metrics={metrics}
                alerts={alerts}
                recentExpenses={recentCycleExpenses}
                onAddExpense={() => {
                  setEditingExpense(null);
                  setIsExpenseModalOpen(true);
                }}
                onEditExpense={(exp) => {
                  setEditingExpense(exp);
                  setIsExpenseModalOpen(true);
                }}
                onDeleteExpense={handleDeleteExpense}
                onOpenSalaryModal={() => setIsSalaryModalOpen(true)}
                onDismissAlert={handleDismissAlert}
                onNavigate={handleNavigate}
              />
            )}

            {activeTab === 'transactions' && (
              <TransactionsView
                state={state}
                currentCycleKey={metrics.cycle.cycleKey}
                activeSubTab={transactionsSubTab}
                onSubTabChange={setTransactionsSubTab}
                onAddExpense={() => {
                  setEditingExpense(null);
                  setIsExpenseModalOpen(true);
                }}
                onEditExpense={(exp) => {
                  setEditingExpense(exp);
                  setIsExpenseModalOpen(true);
                }}
                onDeleteExpense={handleDeleteExpense}
                onAddBill={handleAddBill}
                onPayBill={handlePayBill}
                onDeleteBill={handleDeleteBill}
              />
            )}

            {activeTab === 'savings' && (
              <SavingsView
                state={state}
                metrics={metrics}
                onCreateGoal={handleCreateGoal}
                onDeleteGoal={handleDeleteGoal}
                onAddContribution={handleAddSavingsContribution}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                state={state}
                onOpenSalaryModal={() => setIsSalaryModalOpen(true)}
                onThemeChange={handleThemeChange}
                onUpdateNotifications={handleUpdateNotifications}
                onUpdatePin={handleUpdatePin}
                onLockNow={() => setIsLocked(true)}
                onRestoreState={(nextState) => {
                  setState(nextState);
                  setIsLocked(false);
                }}
                onResetDemoData={() => {
                  const fresh = createSeedState();
                  setState(fresh);
                  setIsLocked(false);
                  showToast('Demo data restored.');
                }}
                onNotify={showToast}
              />
            )}
          </main>
        </div>
      </div>

      {/* Mobile Fixed 4-Tab Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B1B20]/95 backdrop-blur-md border-t border-slate-200 dark:border-teal-900/60 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition ${
                  active
                    ? 'text-teal-900 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-teal-300/60 hover:text-slate-800 dark:hover:text-teal-100'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <ExpenseModal
        isOpen={isExpenseModalOpen}
        editingExpense={editingExpense}
        onClose={() => {
          setIsExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      <SalaryBudgetModal
        isOpen={isSalaryModalOpen}
        monthlySalary={state.settings.monthlySalary}
        salaryPaymentDay={state.settings.salaryPaymentDay}
        budgetAllocation={state.settings.budgetAllocation}
        salaryRecords={state.salaryRecords}
        onClose={() => setIsSalaryModalOpen(false)}
        onSave={handleSaveSalaryPlan}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto z-50 rounded-xl bg-[#0D3B46] dark:bg-emerald-700 text-white px-4 py-3 text-sm font-medium shadow-xl sm:max-w-sm"
        >
          {toast}
        </div>
      )}

      <OfflineBanner />
    </div>
  );
}
