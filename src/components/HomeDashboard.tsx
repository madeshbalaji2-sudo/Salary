import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Edit3,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { DerivedAlert, Expense, NavTab, TransactionsSubTab } from '../types/finance';
import {
  CycleMetrics,
  formatINR,
  formatMonthLabel,
  formatShortDate,
} from '../utils/finance';

interface HomeDashboardProps {
  metrics: CycleMetrics;
  alerts: DerivedAlert[];
  recentExpenses: Expense[];
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
  onOpenSalaryModal: () => void;
  onDismissAlert: (id: string) => void;
  onNavigate: (tab: NavTab, subTab?: TransactionsSubTab) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  metrics,
  alerts,
  recentExpenses,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onOpenSalaryModal,
  onDismissAlert,
  onNavigate,
}) => {
  const { cycle, dailyLimit, buckets } = metrics;

  return (
    <div className="space-y-6">
      {/* Top 2-Column Hero & Daily Spending Limit Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Focal Anchor: Dark Teal & Emerald Balance Card */}
        <section
          aria-label="Salary cycle overview"
          className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#0D3B46] via-[#0B323C] to-[#062128] text-white p-6 sm:p-7 flex flex-col justify-between shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-teal-200/80">
                Available Balance · {formatMonthLabel(cycle.cycleKey)}
              </p>
              <p
                data-testid="available-balance-value"
                className={`mt-1.5 text-4xl sm:text-[2.75rem] font-extrabold tracking-tight font-mono-num leading-none ${
                  metrics.availableBalance < 0 ? 'text-rose-300' : 'text-white'
                }`}
              >
                {formatINR(metrics.availableBalance)}
              </p>
              <p className="mt-2 text-xs text-teal-100/75">
                Cycle {formatShortDate(cycle.startDate)} – {formatShortDate(cycle.endDate)} · Next salary on{' '}
                <span className="font-mono-num text-emerald-300 font-medium">{formatShortDate(cycle.nextPayday)}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenSalaryModal}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white transition whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-300" />
              <span>Edit Salary &amp; Plan</span>
            </button>
          </div>

          {/* Key 4 KPI figures inside hero using hairline grid (no nested cards) */}
          <div className="mt-7 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-y-4 gap-x-5">
            <div>
              <p className="text-xs text-teal-200/75">Monthly Salary</p>
              <p data-testid="monthly-salary-value" className="mt-1 text-lg font-bold font-mono-num text-white">
                {formatINR(metrics.monthlyIncome)}
              </p>
            </div>
            <div>
              <p className="text-xs text-teal-200/75">Total Expenses</p>
              <p data-testid="total-expenses-value" className="mt-1 text-lg font-bold font-mono-num text-amber-200">
                {formatINR(metrics.totalExpenses)}
              </p>
            </div>
            <div>
              <p className="text-xs text-teal-200/75">Total Savings</p>
              <p data-testid="total-savings-value" className="mt-1 text-lg font-bold font-mono-num text-emerald-300">
                {formatINR(metrics.savingsContributions)}
              </p>
            </div>
            <div>
              <p className="text-xs text-teal-200/75">Next Salary In</p>
              <p className="mt-1 text-lg font-bold font-mono-num text-white">
                {cycle.daysUntilNextSalary} {cycle.daysUntilNextSalary === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>

          {/* Monthly Budget Utilization Strip */}
          <div className="mt-5 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-teal-100/80">Monthly Expense Budget Utilization</span>
              <span className="font-mono-num font-semibold text-emerald-300">
                {Math.round(metrics.overallBudgetUtilizationPct)}% used
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  metrics.overallBudgetUtilizationPct > 100
                    ? 'bg-rose-400'
                    : metrics.overallBudgetUtilizationPct > 85
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, metrics.overallBudgetUtilizationPct))}%` }}
              />
            </div>
          </div>
        </section>

        {/* Daily Spending Limit Card */}
        <section
          aria-label="Daily spending limit"
          className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Today&apos;s Spending Limit
                </h2>
                <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
                  {formatINR(dailyLimit.remainingDailyBudget)} daily budget left · {dailyLimit.remainingDays}{' '}
                  {dailyLimit.remainingDays === 1 ? 'day' : 'days'} in cycle
                </p>
              </div>
              <CalendarClock className="w-5 h-5 text-teal-700 dark:text-emerald-400 shrink-0" />
            </div>

            <div className="mt-5 flex items-baseline justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-teal-300/70">Daily Allowance</p>
                <p data-testid="today-limit-value" className="text-3xl font-extrabold font-mono-num text-slate-900 dark:text-white mt-0.5">
                  {formatINR(dailyLimit.todayLimit)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 dark:text-teal-300/70">
                  {dailyLimit.isExceeded ? 'Over Limit By' : 'Remaining Today'}
                </p>
                <p
                  data-testid="remaining-today-value"
                  className={`text-xl font-bold font-mono-num mt-0.5 ${
                    dailyLimit.isExceeded
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {dailyLimit.isExceeded
                    ? formatINR(dailyLimit.exceededBy)
                    : formatINR(Math.max(0, dailyLimit.remainingToday))}
                </p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-teal-200/80 mb-1.5">
                <span>
                  Spent today: <strong data-testid="spent-today-value" className="font-mono-num text-slate-900 dark:text-white">{formatINR(dailyLimit.spentToday)}</strong>
                </span>
                <span className="font-mono-num">
                  {Math.round(dailyLimit.utilizationPct)}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-teal-950 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    dailyLimit.isExceeded
                      ? 'bg-rose-500'
                      : dailyLimit.utilizationPct >= 80
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, dailyLimit.utilizationPct))}%` }}
                />
              </div>
            </div>

            {dailyLimit.isExceeded ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <span>
                  Daily limit exceeded by <strong className="font-mono-num">{formatINR(dailyLimit.exceededBy)}</strong>. Tomorrow&apos;s limit will automatically rebalance.
                </span>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>On track for your monthly daily expense budget.</span>
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-teal-900/50 flex items-center justify-between text-xs text-slate-500 dark:text-teal-300/70">
            <span>Daily Budget Allocation</span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
              {formatINR(dailyLimit.dailySpentInCycle)} / {formatINR(dailyLimit.dailyBudgetAllocated)}
            </span>
          </div>
        </section>
      </div>

      {/* Active Alerts & Reminders (only shown when alerts exist) */}
      {alerts.length > 0 && (
        <section aria-label="Active alerts and reminders" className="rounded-2xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Smart Alerts &amp; Reminders
            </h2>
            <span className="text-xs font-mono-num text-slate-500 dark:text-teal-300/70">
              {alerts.length} active
            </span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-teal-900/50">
            {alerts.slice(0, 4).map((alert) => {
              const colorClass =
                alert.severity === 'danger'
                  ? 'text-rose-600 dark:text-rose-400'
                  : alert.severity === 'warning'
                    ? 'text-amber-600 dark:text-amber-400'
                    : alert.severity === 'success'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-teal-700 dark:text-teal-300';
              return (
                <div key={alert.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${colorClass}`}>{alert.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{alert.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDismissAlert(alert.id)}
                    aria-label={`Dismiss alert ${alert.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-teal-200 hover:bg-slate-100 dark:hover:bg-teal-950 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Monthly Budget Planning + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Monthly Budget Planning */}
        <section
          aria-label="Monthly budget planning"
          className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6"
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Budget Split
              </h2>
              <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
                Allocated {formatINR(metrics.totalAllocatedBudget)} of {formatINR(metrics.monthlyIncome)}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSalaryModal}
              className="min-h-[40px] px-3 text-xs font-semibold text-teal-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Adjust Split
            </button>
          </div>

          <div className="space-y-5">
            {[buckets.savings, buckets.bills, buckets.daily].map((b) => {
              const barColor =
                b.bucket === 'savings'
                  ? 'bg-emerald-500'
                  : b.isExceeded
                    ? 'bg-rose-500'
                    : b.utilizationPct >= 85
                      ? 'bg-amber-500'
                      : 'bg-teal-600 dark:bg-teal-400';
              return (
                <div key={b.bucket} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{b.label}</span>
                    <span className="text-xs font-mono-num text-slate-600 dark:text-teal-200/80">
                      <strong className="text-slate-900 dark:text-white">{formatINR(b.spent)}</strong> / {formatINR(b.allocated)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-teal-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${Math.min(100, Math.max(0, b.utilizationPct))}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-teal-300/70">
                    <span className={`font-mono-num ${b.remaining < 0 && b.bucket !== 'savings' ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}`}>
                      {b.bucket === 'savings'
                        ? b.remaining <= 0
                          ? `Target exceeded by ${formatINR(Math.abs(b.remaining))}`
                          : `${formatINR(b.remaining)} to target`
                        : b.remaining < 0
                          ? `Over by ${formatINR(Math.abs(b.remaining))}`
                          : `${formatINR(b.remaining)} remaining`}
                    </span>
                    <span className="font-mono-num font-medium">{Math.round(b.utilizationPct)}%</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-teal-900/50 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-teal-300/70">Savings Rate This Cycle</span>
            <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
              {metrics.savingsPercentage.toFixed(1)}% of salary
            </span>
          </div>
        </section>

        {/* Recent Transactions */}
        <section
          aria-label="Recent transactions"
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6"
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
                Latest expenses in your current salary cycle
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions', 'expenses')}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentExpenses.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-500 dark:text-teal-200/70">No expenses logged in this cycle yet.</p>
              <button
                type="button"
                onClick={onAddExpense}
                className="mt-4 min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
              >
                Log First Expense
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-teal-900/50">
              {recentExpenses.slice(0, 6).map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {exp.description}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-teal-300/70 flex items-center flex-wrap gap-x-1.5">
                      <span>{exp.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{exp.paymentMethod}</span>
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
    </div>
  );
};
