import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { AppState } from '../types/finance';
import {
  computeAnalyticsReport,
  formatCompactINR,
  formatINR,
  formatMonthLabel,
} from '../utils/finance';

interface AnalyticsPanelProps {
  state: AppState;
}

const CHART_COLORS = [
  '#0D9488',
  '#10B981',
  '#0F766E',
  '#34D399',
  '#F59E0B',
  '#0284C7',
  '#6366F1',
  '#EC4899',
  '#8B5CF6',
  '#64748B',
  '#14B8A6',
];

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ state }) => {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  const availableYears = useMemo(() => {
    const years = new Set<number>([now.getFullYear(), now.getFullYear() - 1]);
    state.expenses.forEach((e) => {
      const y = Number(e.date.slice(0, 4));
      if (Number.isFinite(y) && y > 2000) years.add(y);
    });
    state.salaryRecords.forEach((r) => {
      const y = Number(r.monthKey.slice(0, 4));
      if (Number.isFinite(y) && y > 2000) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [state.expenses, state.salaryRecords, now]);

  const report = useMemo(
    () => computeAnalyticsReport(state, selectedYear, selectedMonth),
    [state, selectedYear, selectedMonth]
  );

  const isDark = state.settings.theme === 'dark';
  const gridStroke = isDark ? 'rgba(45, 212, 191, 0.12)' : 'rgba(15, 23, 42, 0.08)';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0D1F24' : '#FFFFFF',
    borderColor: isDark ? '#134E4A' : '#E2E8F0',
    borderRadius: '12px',
    color: isDark ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Filter Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Financial Reports &amp; Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
            Viewing {formatMonthLabel(report.selectedMonthKey)} and {selectedYear} annual overview
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="analytics-month" className="sr-only">
            Filter month
          </label>
          <select
            id="analytics-month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="h-11 rounded-xl border border-slate-200 dark:border-teal-800 bg-white dark:bg-[#0D1F24] px-3.5 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <label htmlFor="analytics-year" className="sr-only">
            Filter year
          </label>
          <select
            id="analytics-year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="h-11 rounded-xl border border-slate-200 dark:border-teal-800 bg-white dark:bg-[#0D1F24] px-3.5 text-sm font-mono-num font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Previous Month Comparison + Yearly Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-5">
          <p className="text-xs text-slate-500 dark:text-teal-300/70">
            Expenses ({formatMonthLabel(report.selectedMonthKey)})
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
            {formatINR(report.monthExpensesTotal)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            {report.expenseChangePct <= 0 ? (
              <TrendingDown className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <TrendingUp className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span
              className={`font-mono-num font-medium ${
                report.expenseChangePct <= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {report.prevMonthExpenses > 0
                ? `${report.expenseChangePct > 0 ? '+' : ''}${report.expenseChangePct.toFixed(1)}% vs prev`
                : 'No prev month data'}
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-5">
          <p className="text-xs text-slate-500 dark:text-teal-300/70">
            Savings ({formatMonthLabel(report.selectedMonthKey)})
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400">
            {formatINR(report.monthSavingsTotal)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-teal-300/70 font-mono-num">
            Prev month: {formatINR(report.prevMonthSavings)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-5">
          <p className="text-xs text-slate-500 dark:text-teal-300/70">
            {selectedYear} Total Income
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
            {formatINR(report.yearlySummary.totalIncome)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-teal-300/70">
            Across {report.yearlySummary.monthsTracked} tracked {report.yearlySummary.monthsTracked === 1 ? 'month' : 'months'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-5">
          <p className="text-xs text-slate-500 dark:text-teal-300/70">
            {selectedYear} Total Savings
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400">
            {formatINR(report.yearlySummary.totalSavings)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-teal-300/70 font-mono-num">
            Avg rate: {report.yearlySummary.averageSavingsRate.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Income vs Expenses Bar Chart */}
      <section className="rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Income vs Expenses ({selectedYear})
            </h3>
            <p className="text-xs text-slate-500 dark:text-teal-300/70">
              Monthly take-home salary compared against total expenses and savings
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-teal-200/80">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0D3B46] dark:bg-teal-400" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
              Expenses
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              Savings
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.monthlySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => formatCompactINR(Number(v))}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: unknown) => formatINR(Number(value) || 0)}
              />
              <Bar dataKey="income" name="Income" fill={isDark ? '#2DD4BF' : '#0D3B46'} radius={[4, 4, 0, 0]} maxBarSize={22} />
              <Bar dataKey="expenses" name="Expenses" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={22} />
              <Bar dataKey="savings" name="Savings" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Category-Wise Spending + Monthly Savings Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Category-Wise Spending
          </h3>
          <p className="text-xs text-slate-500 dark:text-teal-300/70 mb-4">
            {formatMonthLabel(report.selectedMonthKey)} expense breakdown
          </p>

          {report.categoryBreakdown.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-teal-200/70">
              No expenses recorded for {formatMonthLabel(report.selectedMonthKey)}.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={report.categoryBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={2}
                    >
                      {report.categoryBreakdown.map((entry, idx) => (
                        <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value: unknown) => formatINR(Number(value) || 0)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {report.categoryBreakdown.map((item, idx) => (
                  <div key={item.category} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="font-medium text-slate-800 dark:text-teal-100 truncate">
                        {item.category}
                      </span>
                    </div>
                    <div className="font-mono-num text-right shrink-0">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatINR(item.amount)}
                      </span>
                      <span className="text-slate-400 dark:text-teal-300/60 ml-1.5">
                        {item.percentage.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Monthly Savings Trend ({selectedYear})
          </h3>
          <p className="text-xs text-slate-500 dark:text-teal-300/70 mb-4">
            Consistent monthly contributions toward long-term goals
          </p>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.monthlySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value: unknown) => formatINR(Number(value) || 0)}
                />
                <Area
                  type="monotone"
                  dataKey="savings"
                  name="Savings"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fill="url(#savingsFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-teal-900/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-teal-200/80">
            <span>
              Yearly Expenses: <strong className="font-mono-num text-slate-900 dark:text-white">{formatINR(report.yearlySummary.totalExpenses)}</strong>
            </span>
            <span>
              Unspent Surplus: <strong className="font-mono-num text-emerald-700 dark:text-emerald-400">{formatINR(report.yearlySummary.netSurplus)}</strong>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
