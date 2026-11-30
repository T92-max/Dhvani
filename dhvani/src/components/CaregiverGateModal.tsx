import { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { LanguageMode } from '../types';
import { haptics } from '../utils/haptics';

interface CaregiverGateModalProps {
  expectedPin: string;
  languageMode: LanguageMode;
  onUnlock: () => void;
  onClose: () => void;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const;

export function CaregiverGateModal({
  expectedPin,
  languageMode,
  onUnlock,
  onClose,
}: CaregiverGateModalProps) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        setEntered((prev) => prev.slice(0, -1));
        setError(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered, expectedPin]);

  const handleDigit = (digit: string) => {
    haptics.tap();
    setError(false);
    setEntered((prev) => {
      if (prev.length >= 4) return prev;
      const next = prev + digit;
      if (next.length === 4) {
        if (next === expectedPin) {
          haptics.success();
          window.setTimeout(() => onUnlock(), 80);
        } else {
          haptics.error();
          setError(true);
          window.setTimeout(() => setEntered(''), 450);
        }
      }
      return next;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="caregiver-pin-title"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-4 border-slate-800 dark:border-yellow-400 p-6 sm:p-7 shadow-2xl space-y-6 my-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 dark:bg-yellow-400 text-white dark:text-slate-950 flex items-center justify-center shrink-0">
              <Lock className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="caregiver-pin-title"
                className="text-2xl font-black text-slate-950 dark:text-white leading-tight"
              >
                {languageMode === 'kn'
                  ? BILINGUAL_DICT.caregiver.gateTitle.kn
                  : languageMode === 'en'
                    ? BILINGUAL_DICT.caregiver.gateTitle.en
                    : `${BILINGUAL_DICT.caregiver.gateTitle.en} · ${BILINGUAL_DICT.caregiver.gateTitle.kn}`}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close PIN modal"
            className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <p className="text-base sm:text-lg font-semibold text-slate-700 dark:text-slate-300 leading-snug">
          {languageMode === 'kn'
            ? BILINGUAL_DICT.caregiver.gateSubtitle.kn
            : BILINGUAL_DICT.caregiver.gateSubtitle.en}
        </p>

        {/* PIN Dots */}
        <div className="flex items-center justify-center gap-4 py-2" aria-label={`Entered ${entered.length} of 4 digits`}>
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < entered.length;
            return (
              <div
                key={idx}
                className={`w-14 h-14 rounded-2xl border-3 flex items-center justify-center text-3xl font-black transition-colors ${
                  error
                    ? 'border-red-600 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                    : filled
                      ? 'border-blue-700 dark:border-yellow-400 bg-blue-50 dark:bg-slate-800 text-blue-900 dark:text-yellow-300'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
                }`}
              >
                {filled ? '●' : ''}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="text-center text-lg font-extrabold text-red-700 dark:text-red-300" role="alert">
            {languageMode === 'kn'
              ? BILINGUAL_DICT.caregiver.wrongPin.kn
              : BILINGUAL_DICT.caregiver.wrongPin.en}
          </p>
        )}

        {/* Touch-Friendly Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3">
          {DIGITS.map((key, idx) => {
            if (key === '') {
              return <div key={`empty-${idx}`} />;
            }
            if (key === 'back') {
              return (
                <button
                  key="backspace"
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setEntered((prev) => prev.slice(0, -1));
                    setError(false);
                  }}
                  aria-label="Delete last digit"
                  className="min-h-[64px] rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white flex items-center justify-center cursor-pointer"
                >
                  <Delete className="w-7 h-7" aria-hidden="true" />
                </button>
              );
            }
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleDigit(key)}
                className="min-h-[64px] rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-white hover:bg-blue-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-950 dark:text-white text-3xl font-black font-mono tabular-nums cursor-pointer active:scale-[0.97] transition-transform"
              >
                {key}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[56px] rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-lg font-extrabold cursor-pointer"
        >
          {languageMode === 'kn'
            ? BILINGUAL_DICT.common.cancel.kn
            : `${BILINGUAL_DICT.common.cancel.en} / ${BILINGUAL_DICT.common.cancel.kn}`}
        </button>
      </div>
    </div>
  );
}
