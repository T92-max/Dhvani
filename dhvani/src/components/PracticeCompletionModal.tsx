import { useEffect, useRef } from 'react';
import { Award, Home, RotateCcw } from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { LanguageMode } from '../types';

interface PracticeCompletionModalProps {
  languageMode: LanguageMode;
  onGoHome: () => void;
  onPracticeAgain: () => void;
}

export function PracticeCompletionModal({
  languageMode,
  onGoHome,
  onPracticeAgain,
}: PracticeCompletionModalProps) {
  const homeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    homeBtnRef.current?.focus();
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-done-title"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border-4 border-emerald-700 dark:border-yellow-400 p-7 sm:p-9 shadow-2xl text-center flex flex-col items-center gap-6 my-auto">
        <div className="w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-950 border-4 border-emerald-500 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
          <Award className="w-14 h-14" strokeWidth={2.2} aria-hidden="true" />
        </div>

        <div className="space-y-3">
          {languageMode !== 'kn' && (
            <h2
              id="practice-done-title"
              className="text-3xl sm:text-4xl font-black text-slate-950 dark:text-white leading-tight"
            >
              {BILINGUAL_DICT.practice.completionTitle.en}
            </h2>
          )}
          {languageMode !== 'en' && (
            <p
              id={languageMode === 'kn' ? 'practice-done-title' : undefined}
              className="font-kannada text-2xl sm:text-3xl font-black text-emerald-800 dark:text-yellow-300 leading-tight"
            >
              {BILINGUAL_DICT.practice.completionTitle.kn}
            </p>
          )}

          {languageMode !== 'kn' && (
            <p className="text-xl sm:text-2xl font-semibold text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
              {BILINGUAL_DICT.practice.completionBody.en}
            </p>
          )}
          {languageMode !== 'en' && (
            <p className="font-kannada text-xl sm:text-2xl font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
              {BILINGUAL_DICT.practice.completionBody.kn}
            </p>
          )}
        </div>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <button
            type="button"
            onClick={onPracticeAgain}
            className="min-h-[72px] px-5 py-4 rounded-2xl border-2 border-slate-400 dark:border-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-950 dark:text-white text-xl font-extrabold flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <RotateCcw className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>
              {languageMode === 'kn'
                ? BILINGUAL_DICT.practice.runAgainBtn.kn
                : BILINGUAL_DICT.practice.runAgainBtn.en}
            </span>
          </button>

          <button
            ref={homeBtnRef}
            type="button"
            onClick={onGoHome}
            className="min-h-[72px] px-5 py-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 dark:bg-yellow-400 dark:hover:bg-yellow-300 text-white dark:text-slate-950 text-xl font-black flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
          >
            <Home className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>
              {languageMode === 'kn'
                ? BILINGUAL_DICT.practice.backHomeBtn.kn
                : BILINGUAL_DICT.practice.backHomeBtn.en}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
