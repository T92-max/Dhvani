import { CheckCircle2, GraduationCap, SkipForward, Volume2, X } from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { getPracticeStep } from '../services/practiceMode';
import { LanguageMode, PracticeStepNumber } from '../types';

interface PracticeBannerProps {
  step: PracticeStepNumber;
  justCelebratedStep?: PracticeStepNumber | null;
  languageMode: LanguageMode;
  onReplayStep: () => void;
  onSkipStep: () => void;
  onExitPractice: () => void;
}

export function PracticeBanner({
  step,
  justCelebratedStep,
  languageMode,
  onReplayStep,
  onSkipStep,
  onExitPractice,
}: PracticeBannerProps) {
  const stepDef = getPracticeStep(step);

  return (
    <div
      role="region"
      aria-label="Practice Mode Active"
      className="sticky top-0 z-40 bg-amber-400 dark:bg-amber-400 text-slate-950 border-b-4 border-amber-800 shadow-md"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 space-y-3">
        {/* Top unmistakably visible Practice warning strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <GraduationCap className="w-8 h-8 shrink-0 text-slate-950" strokeWidth={2.6} aria-hidden="true" />
            <div className="font-black text-xl sm:text-2xl tracking-tight leading-tight">
              {languageMode === 'kn'
                ? BILINGUAL_DICT.practice.bannerText.kn
                : languageMode === 'en'
                  ? BILINGUAL_DICT.practice.bannerText.en
                  : `${BILINGUAL_DICT.practice.bannerText.en} / ${BILINGUAL_DICT.practice.bannerText.kn}`}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-lg sm:text-xl font-black text-amber-950 tabular-nums">
              {languageMode === 'kn'
                ? `ಹಂತ ${step} / 6`
                : languageMode === 'en'
                  ? `Step ${step} of 6`
                  : `Step ${step} of 6 · ಹಂತ ${step} / 6`}
            </span>

            <button
              type="button"
              onClick={onExitPractice}
              className="min-h-[48px] px-4 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 font-extrabold text-base flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <X className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {languageMode === 'kn'
                  ? BILINGUAL_DICT.practice.exitBtn.kn
                  : BILINGUAL_DICT.practice.exitBtn.en}
              </span>
            </button>
          </div>
        </div>

        {/* Guided Step Coach Instruction + Quick Controls */}
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-800/40 px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            {justCelebratedStep ? (
              <div className="flex items-center gap-2 text-emerald-900 font-black text-xl sm:text-2xl">
                <CheckCircle2 className="w-7 h-7 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>
                  {languageMode === 'kn'
                    ? BILINGUAL_DICT.common.wellDone.kn
                    : languageMode === 'en'
                      ? BILINGUAL_DICT.common.wellDone.en
                      : `${BILINGUAL_DICT.common.wellDone.en} / ${BILINGUAL_DICT.common.wellDone.kn}`}
                </span>
              </div>
            ) : null}

            {languageMode !== 'kn' && (
              <p className="text-xl sm:text-2xl font-extrabold text-slate-950 leading-snug">
                {stepDef.coachEn}
              </p>
            )}
            {languageMode !== 'en' && (
              <p className="font-kannada text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                {stepDef.coachKn}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onReplayStep}
              className="min-h-[52px] px-4 rounded-xl bg-amber-200 hover:bg-amber-300 border-2 border-amber-800/40 text-slate-950 font-extrabold text-base sm:text-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{languageMode === 'kn' ? 'ಮತ್ತೆ ಕೇಳಿ' : 'Hear Step'}</span>
            </button>

            <button
              type="button"
              onClick={onSkipStep}
              className="min-h-[52px] px-4 rounded-xl bg-white hover:bg-amber-100 border-2 border-slate-900/30 text-slate-950 font-extrabold text-base sm:text-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <SkipForward className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {languageMode === 'kn'
                  ? BILINGUAL_DICT.common.skip.kn
                  : languageMode === 'en'
                    ? BILINGUAL_DICT.common.skip.en
                    : `${BILINGUAL_DICT.common.skip.en} / ${BILINGUAL_DICT.common.skip.kn}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
