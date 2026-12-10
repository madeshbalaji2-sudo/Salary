import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  Moon,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import { AppState, NotificationSettings } from '../types/finance';
import { formatINR, formatMonthLabel } from '../utils/finance';
import {
  exportBackupJSON,
  exportExpensesCSV,
  exportWorkbookExcel,
  hashPin,
  validateBackupPayload,
} from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  state: AppState;
  onOpenSalaryModal: () => void;
  onThemeChange: (theme: 'light' | 'dark') => void;
  onUpdateNotifications: (prefs: NotificationSettings) => void;
  onUpdatePin: (enabled: boolean, pinHash: string | null, biometricHintEnabled?: boolean) => void;
  onLockNow: () => void;
  onRestoreState: (nextState: AppState) => void;
  onResetDemoData: () => void;
  onNotify: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onOpenSalaryModal,
  onThemeChange,
  onUpdateNotifications,
  onUpdatePin,
  onLockNow,
  onRestoreState,
  onResetDemoData,
  onNotify,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [showApkGuide, setShowApkGuide] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      setPinError('PIN must be exactly 4 numeric digits.');
      return;
    }
    if (pinInput !== pinConfirm) {
      setPinError('PINs do not match.');
      return;
    }
    const hashed = await hashPin(pinInput);
    onUpdatePin(true, hashed, state.settings.biometricHintEnabled);
    setPinInput('');
    setPinConfirm('');
    setPinError('');
    onNotify('4-digit local App Lock PIN enabled.');
  };

  const handleDisablePin = () => {
    onUpdatePin(false, null, state.settings.biometricHintEnabled);
    onNotify('App Lock PIN disabled.');
  };

  const handleToggleNotif = (key: keyof NotificationSettings) => {
    onUpdateNotifications({
      ...state.settings.notifications,
      [key]: !state.settings.notifications[key],
    });
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onNotify('Browser notifications are not supported here; in-app alerts remain active.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onUpdateNotifications({
        ...state.settings.notifications,
        browserPushEnabled: true,
      });
      new Notification('SalaryPulse Alerts Enabled', {
        body: 'You will receive local reminders for bills, daily limits, and salary cycles.',
      });
      onNotify('Local browser notifications enabled.');
    } else {
      onNotify('Notification permission was not granted. In-app reminders remain active.');
    }
  };

  const handleFileRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const check = validateBackupPayload(parsed);
        if (!check.valid || !check.state) {
          setRestoreError(check.error || 'Invalid backup file.');
          return;
        }
        onRestoreState(check.state);
        onNotify('Backup restored successfully.');
      } catch {
        setRestoreError('Could not read backup file. Ensure it is a valid SalaryPulse JSON backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Salary & Appearance */}
        <section className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Salary &amp; Cycle Configuration
              </h2>
              <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
                Current take-home salary and monthly budget plan
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSalaryModal}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#0D3B46] dark:bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-[#114B59] dark:hover:bg-emerald-700 transition whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Configure</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-teal-900/50 text-sm">
            <div>
              <p className="text-xs text-slate-500 dark:text-teal-300/70">Monthly Salary</p>
              <p className="font-mono-num font-bold text-slate-900 dark:text-white mt-0.5">
                {formatINR(state.settings.monthlySalary)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-teal-300/70">Salary Payment Day</p>
              <p className="font-mono-num font-bold text-slate-900 dark:text-white mt-0.5">
                Day {state.settings.salaryPaymentDay} of month
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-teal-300/70">Savings / Bills / Daily</p>
              <p className="font-mono-num text-xs font-semibold text-slate-800 dark:text-teal-100 mt-1">
                {formatINR(state.settings.budgetAllocation.savings)} · {formatINR(state.settings.budgetAllocation.bills)} ·{' '}
                {formatINR(state.settings.budgetAllocation.daily)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-teal-300/70">Salary History</p>
              <p className="font-mono-num text-xs font-semibold text-slate-800 dark:text-teal-100 mt-1">
                {state.salaryRecords.length} recorded months
              </p>
            </div>
          </div>

          {/* Theme Switcher */}
          <div className="pt-4 border-t border-slate-100 dark:border-teal-900/50">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">
              Appearance Theme
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onThemeChange('light')}
                aria-pressed={state.settings.theme === 'light'}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
                  state.settings.theme === 'light'
                    ? 'bg-[#0D3B46] text-white border-[#0D3B46]'
                    : 'bg-slate-50 dark:bg-[#08161A] text-slate-700 dark:text-teal-200 border-slate-200 dark:border-teal-800'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Light Theme</span>
              </button>
              <button
                type="button"
                onClick={() => onThemeChange('dark')}
                aria-pressed={state.settings.theme === 'dark'}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
                  state.settings.theme === 'dark'
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-slate-50 dark:bg-[#08161A] text-slate-700 dark:text-teal-200 border-slate-200 dark:border-teal-800'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>Dark Theme</span>
              </button>
            </div>
          </div>
        </section>

        {/* Security & PIN App Lock */}
        <section className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                App Lock &amp; Device Privacy
              </h2>
              <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
                Protect offline records with a 4-digit PIN. Never stores bank passwords, UPI PINs, or OTPs.
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>

          {state.settings.pinEnabled && state.settings.pinHash ? (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/50 px-4 py-3">
                <div className="text-xs">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-300">App PIN Lock is Active</p>
                  <p className="text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                    Stored as a one-way SHA-256 hash locally on this device.
                  </p>
                </div>
                <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onLockNow}
                  className="min-h-[44px] px-4 rounded-xl bg-[#0D3B46] dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-[#114B59] dark:hover:bg-emerald-700 transition"
                >
                  Lock App Now
                </button>
                <button
                  type="button"
                  onClick={handleDisablePin}
                  className="min-h-[44px] px-4 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                >
                  Disable PIN
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSavePin} noValidate className="space-y-3 pt-1">
              {pinError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {pinError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pin-new" className="block text-xs font-medium text-slate-600 dark:text-teal-200/80 mb-1">
                    4-Digit PIN
                  </label>
                  <input
                    id="pin-new"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                      if (pinError) setPinError('');
                    }}
                    className="w-full h-11 rounded-xl border border-slate-300 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3.5 text-base font-mono-num tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="pin-confirm" className="block text-xs font-medium text-slate-600 dark:text-teal-200/80 mb-1">
                    Confirm PIN
                  </label>
                  <input
                    id="pin-confirm"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={pinConfirm}
                    onChange={(e) => {
                      setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4));
                      if (pinError) setPinError('');
                    }}
                    className="w-full h-11 rounded-xl border border-slate-300 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-3.5 text-base font-mono-num tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
              >
                Enable 4-Digit PIN Lock
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Local Notifications + Export/Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Local Notifications &amp; Alerts
              </h2>
              <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
                Offline reminders calculated directly on your device
              </p>
            </div>
            <button
              type="button"
              onClick={handleRequestBrowserNotifications}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-teal-800 px-3 text-xs font-semibold text-slate-700 dark:text-teal-200 hover:bg-slate-100 dark:hover:bg-teal-950 transition whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Device Push</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-teal-900/50">
            {(
              [
                ['upcomingBills', 'Upcoming & overdue bill reminders'],
                ['dailyLimitExceeded', 'Daily spending limit exceeded warning'],
                ['monthlyBudgetExceeded', 'Monthly budget threshold alerts'],
                ['salaryReceived', 'Salary payday & cycle start alert'],
                ['savingsProgress', 'Savings target milestones'],
              ] as Array<[keyof NotificationSettings, string]>
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-4 py-3 cursor-pointer text-sm text-slate-800 dark:text-teal-100"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(state.settings.notifications[key])}
                  onChange={() => handleToggleNotif(key)}
                  className="w-5 h-5 rounded accent-emerald-600 shrink-0"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Data Export, Backup & Restore */}
        <section className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Local Backup, Restore &amp; Export
            </h2>
            <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
              Zero cloud database — export spreadsheets or keep portable local JSON snapshots
            </p>
          </div>

          {restoreError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {restoreError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                exportExpensesCSV(state);
                onNotify('Expenses exported as CSV.');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-4 text-sm font-semibold text-slate-800 dark:text-teal-100 hover:bg-slate-100 dark:hover:bg-teal-950 transition"
            >
              <FileText className="w-4 h-4 text-teal-700 dark:text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportWorkbookExcel(state);
                onNotify('Full workbook exported as Excel (.xlsx).');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-4 text-sm font-semibold text-slate-800 dark:text-teal-100 hover:bg-slate-100 dark:hover:bg-teal-950 transition"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Export Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportBackupJSON(state);
                onNotify('Local JSON backup downloaded.');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-4 text-sm font-semibold text-slate-800 dark:text-teal-100 hover:bg-slate-100 dark:hover:bg-teal-950 transition"
            >
              <Download className="w-4 h-4 text-teal-700 dark:text-emerald-400" />
              <span>Backup JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-teal-800 bg-slate-50 dark:bg-[#08161A] px-4 text-sm font-semibold text-slate-800 dark:text-teal-100 hover:bg-slate-100 dark:hover:bg-teal-950 transition"
            >
              <Upload className="w-4 h-4 text-teal-700 dark:text-emerald-400" />
              <span>Restore Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileRestore}
              className="hidden"
              aria-label="Upload JSON backup file"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-teal-900/50 flex flex-wrap items-center justify-between gap-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default Sample Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">Reset all local data?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmReset(false);
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-teal-800 text-xs font-medium text-slate-600 dark:text-teal-200"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Salary History & Installable Android PWA / APK Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
            Previous Months&apos; Salary Records
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-teal-900/50">
            {state.salaryRecords.map((rec) => (
              <div key={rec.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">{formatMonthLabel(rec.monthKey)}</span>
                  <span className="mx-2 text-slate-300 dark:text-teal-700">·</span>
                  <span className="text-xs text-slate-500 dark:text-teal-300/70">{rec.note || 'Monthly salary'}</span>
                </div>
                <span className="font-mono-num font-bold text-slate-900 dark:text-emerald-300">
                  {formatINR(rec.amount)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#0D1F24] border border-slate-200/90 dark:border-teal-900/60 p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Install on Android &amp; Offline APK Packaging
              </h2>
              <p className="text-xs text-slate-500 dark:text-teal-300/70 mt-0.5">
                Installable standalone PWA with offline Service Worker caching
              </p>
            </div>
            <Smartphone className="w-5 h-5 text-teal-700 dark:text-emerald-400 shrink-0" />
          </div>

          <PWAInstallButton alwaysShowGuide />

          <button
            type="button"
            onClick={() => setShowApkGuide((v) => !v)}
            aria-expanded={showApkGuide}
            className="text-xs font-semibold text-teal-800 dark:text-emerald-400 hover:underline min-h-[36px]"
          >
            {showApkGuide ? 'Hide Android APK Build Instructions' : 'View Android APK Build Instructions'}
          </button>

          {showApkGuide && (
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2 pt-2 border-t border-slate-100 dark:border-teal-900/50">
              <p className="font-semibold text-slate-900 dark:text-white">
                Generate a Signed Android APK from this Offline PWA:
              </p>
              <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                <li>
                  Run <code className="font-mono-num text-emerald-700 dark:text-emerald-300">npm run build</code> to produce the offline-ready <code className="font-mono-num">dist/</code> bundle.
                </li>
                <li>
                  <strong>Option A (Capacitor Offline APK):</strong> Install <code className="font-mono-num">@capacitor/core @capacitor/cli @capacitor/android</code>, run <code className="font-mono-num">npx cap init SalaryPulse com.salarypulse.app --web-dir=dist</code>, then <code className="font-mono-num">npx cap add android &amp;&amp; npx cap sync &amp;&amp; npx cap open android</code> to build the signed APK/AAB in Android Studio.
                </li>
                <li>
                  <strong>Option B (Trusted Web Activity APK):</strong> Deploy the PWA over HTTPS and run <code className="font-mono-num">npx @bubblewrap/cli init --manifest=&lt;your-url&gt;/manifest.webmanifest</code> followed by <code className="font-mono-num">bubblewrap build</code>.
                </li>
              </ol>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
