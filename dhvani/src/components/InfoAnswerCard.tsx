import { useEffect, useRef } from 'react';
import { Check, PhoneCall, Pill, Volume2 } from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { InfoAnswerCardData, LanguageMode } from '../types';
import { ContactAvatar } from './ContactAvatar';

interface InfoAnswerCardProps {
  data: InfoAnswerCardData;
  languageMode: LanguageMode;
  onClose: () => void;
  onReplay: () => void;
  onTapCallItem?: (itemId: string) => void;
}

export function InfoAnswerCard({
  data,
  languageMode,
  onClose,
  onReplay,
  onTapCallItem,
}: InfoAnswerCardProps) {
  const okButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    okButtonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const titleText =
    languageMode === 'kn'
      ? data.titleKn
      : languageMode === 'en'
        ? data.titleEn
        : `${data.titleEn} · ${data.titleKn}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-answer-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/80 backdrop-blur-sm overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-3xl bg-[#FAF8F4] dark:bg-[#13181E] border-4 border-[#0F5E59] dark:border-yellow-400 p-6 sm:p-8 shadow-2xl flex flex-col gap-6 my-auto">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-stone-200 dark:border-slate-800">
          <h2
            id="info-answer-title"
            className="text-xl sm:text-2xl font-extrabold text-[#0F5E59] dark:text-yellow-300"
          >
            {titleText}
          </h2>
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[52px] px-4 rounded-2xl bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-stone-300 dark:border-slate-700 text-[#0F5E59] dark:text-yellow-300 text-base font-extrabold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>
              {languageMode === 'kn'
                ? BILINGUAL_DICT.common.hearAgain.kn
                : languageMode === 'en'
                  ? BILINGUAL_DICT.common.hearAgain.en
                  : `${BILINGUAL_DICT.common.hearAgain.en} / ${BILINGUAL_DICT.common.hearAgain.kn}`}
            </span>
          </button>
        </div>

        {/* Hero Value / Emoji */}
        <div className="flex flex-col items-center text-center gap-4 py-1">
          {data.emoji && (
            <div className="text-6xl sm:text-7xl leading-none select-none" aria-hidden="true">
              {data.emoji}
            </div>
          )}

          {data.bigValue && (
            <div className="font-mono tabular-nums text-5xl sm:text-6xl font-black tracking-tight text-stone-950 dark:text-white">
              {data.bigValue}
            </div>
          )}

          <div className="space-y-2 max-w-lg">
            {languageMode !== 'en' && (
              <p className="font-kannada text-2xl sm:text-3xl font-extrabold text-stone-950 dark:text-white leading-snug">
                {data.primaryKn}
              </p>
            )}
            {languageMode !== 'kn' && (
              <p
                className={`${
                  languageMode === 'en'
                    ? 'text-2xl sm:text-3xl font-extrabold text-stone-950 dark:text-white'
                    : 'text-2xl font-bold text-stone-800 dark:text-slate-200'
                } leading-snug`}
              >
                {data.primaryEn}
              </p>
            )}

            {(data.secondaryEn || data.secondaryKn) && (
              <div className="pt-2 space-y-1.5 border-t border-stone-200 dark:border-slate-800">
                {languageMode !== 'en' && data.secondaryKn && (
                  <p className="font-kannada text-xl sm:text-2xl font-semibold text-stone-800 dark:text-slate-200 leading-relaxed">
                    {data.secondaryKn}
                  </p>
                )}
                {languageMode !== 'kn' && data.secondaryEn && (
                  <p className="text-xl sm:text-2xl font-semibold text-stone-700 dark:text-slate-300 leading-relaxed">
                    {data.secondaryEn}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Optional Items List (Today's Medicines or Today's Calls) */}
        {data.items && data.items.length > 0 && (
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {data.items.map((item) => {
              const isCallItem = data.kind === 'today_calls' && Boolean(onTapCallItem);
              const content = (
                <div className="flex items-center gap-4 text-left w-full">
                  {data.kind === 'today_calls' ? (
                    <ContactAvatar
                      nameEn={item.titleEn}
                      photoUrl={item.photoUrl}
                      quickRole={item.quickRole ?? 'other'}
                      size="md"
                    />
                  ) : item.photoUrl ? (
                    <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0">
                      <img
                        src={item.photoUrl}
                        alt={item.titleEn}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-teal-50 dark:bg-teal-950 text-[#0F5E59] dark:text-yellow-300 flex items-center justify-center shrink-0">
                      <Pill className="w-8 h-8" aria-hidden="true" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-xl font-extrabold text-stone-950 dark:text-white leading-snug">
                      {languageMode === 'kn' ? item.titleKn : item.titleEn}
                    </div>
                    {(languageMode === 'bilingual' ||
                      (data.kind === 'medicines' && languageMode === 'en')) && (
                      <div className="font-kannada text-lg font-extrabold text-[#0F5E59] dark:text-teal-300">
                        {item.titleKn}
                      </div>
                    )}
                    {data.kind === 'medicines' ? (
                      <div className="space-y-0.5">
                        <div className="font-kannada text-base sm:text-lg font-bold text-stone-800 dark:text-slate-200">
                          {item.subtitleKn}
                        </div>
                        {languageMode !== 'kn' && (
                          <div className="text-sm sm:text-base font-semibold text-stone-600 dark:text-slate-400">
                            {item.subtitleEn}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-base sm:text-lg font-semibold text-stone-700 dark:text-slate-300">
                        {languageMode === 'kn'
                          ? item.subtitleKn
                          : languageMode === 'en'
                            ? item.subtitleEn
                            : `${item.subtitleEn} · ${item.subtitleKn}`}
                      </div>
                    )}
                    {(item.statusLabelEn || item.statusLabelKn) && (
                      <div className="text-base font-extrabold text-[#0F5E59] dark:text-yellow-300">
                        {languageMode === 'kn'
                          ? item.statusLabelKn
                          : languageMode === 'en' && data.kind !== 'medicines'
                            ? item.statusLabelEn
                            : `${item.statusLabelEn} · ${item.statusLabelKn}`}
                      </div>
                    )}
                  </div>

                  {isCallItem && (
                    <PhoneCall
                      className="w-7 h-7 text-emerald-700 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );

              if (isCallItem && onTapCallItem) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTapCallItem(item.id)}
                    className="w-full min-h-[84px] p-4 rounded-2xl border-2 border-stone-300 hover:border-emerald-700 dark:border-slate-700 dark:hover:border-yellow-400 bg-white hover:bg-emerald-50/50 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {content}
                  </button>
                );
              }

              return (
                <div
                  key={item.id}
                  className="w-full p-4 rounded-2xl border-2 border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-800/80"
                >
                  {content}
                </div>
              );
            })}
          </div>
        )}

        {/* Huge OK / ಸರಿ Button */}
        <button
          ref={okButtonRef}
          type="button"
          onClick={onClose}
          className="w-full min-h-[76px] px-6 py-4 rounded-3xl bg-[#0F5E59] hover:bg-[#0B4B47] dark:bg-yellow-400 dark:hover:bg-yellow-300 text-white dark:text-slate-950 text-2xl sm:text-3xl font-extrabold flex items-center justify-center gap-3 shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
        >
          <Check className="w-8 h-8 shrink-0" strokeWidth={3} aria-hidden="true" />
          <span>
            {languageMode === 'kn'
              ? BILINGUAL_DICT.common.ok.kn
              : languageMode === 'en'
                ? BILINGUAL_DICT.common.ok.en
                : `${BILINGUAL_DICT.common.ok.en} / ${BILINGUAL_DICT.common.ok.kn}`}
          </span>
        </button>
      </div>
    </div>
  );
}
