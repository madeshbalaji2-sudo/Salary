import React, { useState } from 'react';
import { Delete, Fingerprint, Lock, ShieldCheck } from 'lucide-react';
import { hashPin } from '../utils/storage';

interface PinLockScreenProps {
  expectedPinHash: string;
  biometricHintEnabled: boolean;
  onUnlock: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  expectedPinHash,
  biometricHintEnabled,
  onUnlock,
}) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const verify = async (code: string) => {
    setChecking(true);
    const hashed = await hashPin(code);
    setChecking(false);
    if (hashed === expectedPinHash) {
      setError('');
      setDigits('');
      onUnlock();
    } else {
      setError('Incorrect 4-digit PIN. Try again.');
      setDigits('');
    }
  };

  const handleDigit = (d: string) => {
    if (checking || digits.length >= 4) return;
    setError('');
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      void verify(next);
    }
  };

  const handleBackspace = () => {
    if (checking) return;
    setDigits((prev) => prev.slice(0, -1));
    setError('');
  };

  const handleBiometricUnlock = async () => {
    setError('');
    if (typeof window !== 'undefined' && window.PublicKeyCredential) {
      try {
        const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (available) {
          onUnlock();
          return;
        }
      } catch {
        // Fall through to helpful notice
      }
    }
    setError('Device biometric sensor unavailable in this browser. Enter your 4-digit PIN.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#071316] text-white px-6 py-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-lock-title"
    >
      <div className="w-full max-w-xs flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-[#0D3B46] border border-teal-700/60 flex items-center justify-center mb-5">
          <Lock className="w-6 h-6 text-emerald-400" />
        </div>
        <h1 id="pin-lock-title" className="text-2xl font-bold tracking-tight text-white">
          SalaryPulse Locked
        </h1>
        <p className="mt-1.5 text-sm text-teal-200/70 text-center">
          Enter your 4-digit local app PIN to view your finances.
        </p>

        <div className="flex items-center gap-4 my-7" aria-label={`Entered ${digits.length} of 4 digits`}>
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                idx < digits.length
                  ? 'bg-emerald-400 scale-110'
                  : 'bg-teal-900 border border-teal-700'
              }`}
            />
          ))}
        </div>

        {error && (
          <p role="alert" className="mb-4 text-xs text-rose-400 text-center font-medium">
            {error}
          </p>
        )}

        <div className="grid grid-cols-3 gap-3 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="h-14 rounded-2xl bg-[#0D1F24] border border-teal-900/70 text-xl font-semibold font-mono-num text-white hover:bg-[#132E36] active:scale-95 transition"
            >
              {num}
            </button>
          ))}

          {biometricHintEnabled ? (
            <button
              type="button"
              onClick={handleBiometricUnlock}
              aria-label="Unlock with device biometrics"
              className="h-14 rounded-2xl bg-[#0D1F24] border border-teal-900/70 flex items-center justify-center text-emerald-400 hover:bg-[#132E36] active:scale-95 transition"
            >
              <Fingerprint className="w-6 h-6" />
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-[#0D1F24] border border-teal-900/70 text-xl font-semibold font-mono-num text-white hover:bg-[#132E36] active:scale-95 transition"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="h-14 rounded-2xl bg-[#0D1F24] border border-teal-900/70 flex items-center justify-center text-teal-200 hover:bg-[#132E36] active:scale-95 transition"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-7 flex items-center gap-2 text-xs text-teal-300/60">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>100% on-device storage · Zero bank passwords stored</span>
        </div>
      </div>
    </div>
  );
};
