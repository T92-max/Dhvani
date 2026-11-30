import { FormEvent, useEffect, useRef, useState } from 'react';
import { AudioLines, Check, Clock, Mic, MicOff, Pill, Send, Volume2 } from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { ActiveMedicineAlert, LanguageMode, VoiceProvider } from '../types';
import { formatHHmm12h } from '../utils/dateTimeKannada';

interface MedicineReminderOverlayProps {
  alert: ActiveMedicineAlert;
  languageMode: LanguageMode;
  voiceProvider: VoiceProvider;
  isListeningForReply: boolean;
  replyTranscript: string;
  onTaken: () => void;
  onLater: () => void;
  onReplayKannada: () => void;
  onToggleVoiceReply: () => void;
  onWisprReplyText: (text: string) => void;
}

export function MedicineReminderOverlay({
  alert,
  languageMode,
  voiceProvider,
  isListeningForReply,
  replyTranscript,
  onTaken,
  onLater,
  onReplayKannada,
  onToggleVoiceReply,
  onWisprReplyText,
}: MedicineReminderOverlayProps) {
  const { reminder, scheduledTime, attempt, isTest } = alert;
  const [imgFailed, setImgFailed] = useState(false);
  const [wisprText, setWisprText] = useState('');
  const takenBtnRef = useRef<HTMLButtonElement | null>(null);
  const wisprInputRef = useRef<HTMLInputElement | null>(null);
  const isWisprMode = voiceProvider === 'keyboard_dictation';

  useEffect(() => {
    setImgFailed(false);
    if (isWisprMode) {
      wisprInputRef.current?.focus();
    } else {
      takenBtnRef.current?.focus();
    }
  }, [reminder.id, attempt, isWisprMode]);

  // Auto-submit Wispr Flow reply ("taken / ತೆಗೆದುಕೊಂಡೆ" or "later / ನಂತರ") after brief pause
  useEffect(() => {
    const cleaned = wisprText.trim();
    if (!isWisprMode || !cleaned) return;
    const t = window.setTimeout(() => {
      setWisprText('');
      onWisprReplyText(cleaned);
    }, 950);
    return () => window.clearTimeout(t);
  }, [isWisprMode, onWisprReplyText, wisprText]);

  const handleWisprSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = wisprText.trim();
    if (!cleaned) return;
    setWisprText('');
    onWisprReplyText(cleaned);
  };

  const formattedTime = formatHHmm12h(scheduledTime);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="medicine-alert-heading"
      className="fixed inset-0 z-50 bg-stone-950/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#13181E] border-4 border-emerald-700 dark:border-yellow-400 p-6 sm:p-8 shadow-2xl flex flex-col gap-6 my-auto">
        {/* Top Reminder Status & Kannada Voice Replay */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-stone-200 dark:border-slate-800">
          <div className="text-lg sm:text-xl font-black text-[#0F5E59] dark:text-yellow-300">
            {isTest
              ? languageMode === 'kn'
                ? 'ಪರೀಕ್ಷಾ ಔಷಧಿ ನೆನಪಿಸುವಿಕೆ'
                : 'Test Medicine Reminder · ಪರೀಕ್ಷಾ ನೆನಪಿಸುವಿಕೆ'
              : languageMode === 'kn'
                ? `ಔಷಧಿ ಸಮಯ · ನೆನಪಿಸುವಿಕೆ ${attempt} / 3`
                : languageMode === 'en'
                  ? `Medicine Time · Reminder ${attempt} of 3`
                  : `Medicine Time · ನೆನಪಿಸುವಿಕೆ ${attempt} / 3`}
          </div>

          <button
            type="button"
            onClick={onReplayKannada}
            className="min-h-[54px] px-4 rounded-2xl bg-[#EEF6F5] hover:bg-teal-100 border-2 border-[#0F5E59] dark:border-yellow-400 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0F5E59] dark:text-yellow-300 text-base font-black flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="font-kannada">ಕನ್ನಡ ಧ್ವನಿ · Hear in Kannada</span>
          </button>
        </div>

        {/* Medicine Photo, Name, Scheduled Time & Dose Note */}
        <div className="flex flex-col items-center text-center gap-5">
          {reminder.photoUrl && !imgFailed ? (
            <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-3xl overflow-hidden border-4 border-emerald-200 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 shadow-md">
              <img
                src={reminder.photoUrl}
                alt={reminder.nameEn}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-40 h-40 rounded-3xl bg-emerald-100 dark:bg-emerald-950 border-4 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shadow-md">
              <Pill className="w-20 h-20" strokeWidth={2.2} aria-hidden="true" />
            </div>
          )}

          <div className="space-y-2 max-w-xl">
            <div className="font-mono tabular-nums text-xl sm:text-2xl font-extrabold text-[#0F5E59] dark:text-yellow-300">
              {languageMode === 'kn'
                ? formattedTime.kn
                : `${formattedTime.en} · ${formattedTime.kn}`}
            </div>

            {languageMode === 'kn' ? (
              <>
                <h2
                  id="medicine-alert-heading"
                  className="font-kannada text-3xl sm:text-4xl font-black text-stone-950 dark:text-white leading-tight [text-wrap:balance]"
                >
                  {reminder.nameKn}
                </h2>
                <p className="text-xl font-bold text-stone-600 dark:text-slate-400">
                  {reminder.nameEn}
                </p>
              </>
            ) : (
              <>
                <h2
                  id="medicine-alert-heading"
                  className="text-3xl sm:text-4xl font-black text-stone-950 dark:text-white leading-tight [text-wrap:balance]"
                >
                  {reminder.nameEn}
                </h2>
                <p className="font-kannada text-2xl sm:text-3xl font-extrabold text-[#0F5E59] dark:text-teal-300">
                  {reminder.nameKn}
                </p>
              </>
            )}

            <div className="pt-2 space-y-1">
              <p className="font-kannada text-2xl font-bold text-stone-800 dark:text-slate-200 leading-snug">
                {reminder.doseKn}
              </p>
              {languageMode !== 'kn' && (
                <p className="text-xl sm:text-2xl font-semibold text-stone-700 dark:text-slate-300 leading-snug">
                  {reminder.doseEn}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Hands-Free Reply: Either Wispr Flow Auto-Focused Box OR Mic Voice Reply */}
        {isWisprMode ? (
          <form onSubmit={handleWisprSubmit} className="flex gap-2.5">
            <div className="relative flex-1">
              <AudioLines
                className="w-6 h-6 text-[#0F5E59] dark:text-yellow-300 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={wisprInputRef}
                type="text"
                value={wisprText}
                onChange={(e) => setWisprText(e.target.value)}
                placeholder='Wispr Flow: say "Taken / ತೆಗೆದುಕೊಂಡೆ" or "Later / ನಂತರ"...'
                className="w-full min-h-[64px] pl-12 pr-4 rounded-2xl border-2 border-[#0F5E59] dark:border-yellow-400 bg-[#FAF8F4] dark:bg-slate-950 text-stone-950 dark:text-white text-lg font-extrabold"
              />
            </div>
            <button
              type="submit"
              disabled={!wisprText.trim()}
              className="min-h-[64px] px-5 rounded-2xl bg-[#0F5E59] dark:bg-yellow-400 text-white dark:text-slate-950 font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={onToggleVoiceReply}
            className={`w-full min-h-[64px] px-5 py-3.5 rounded-2xl border-2 font-extrabold text-lg sm:text-xl flex items-center justify-center gap-3 transition-colors cursor-pointer ${
              isListeningForReply
                ? 'bg-[#0F5E59] text-white border-[#0B4A46] dark:bg-yellow-400 dark:text-slate-950 dark:border-yellow-200'
                : 'bg-[#FAF8F4] hover:bg-stone-200/70 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-950 dark:text-white border-stone-300 dark:border-slate-700'
            }`}
          >
            {isListeningForReply ? (
              <MicOff className="w-7 h-7 shrink-0" aria-hidden="true" />
            ) : (
              <Mic className="w-7 h-7 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isListeningForReply
                ? replyTranscript
                  ? `“${replyTranscript}”`
                  : languageMode === 'kn'
                    ? '“ತೆಗೆದುಕೊಂಡೆ” ಅಥವಾ “ನಂತರ” ಎಂದು ಹೇಳಿ...'
                    : 'Listening... Say “Taken” or “Later”'
                : languageMode === 'kn'
                  ? BILINGUAL_DICT.medicine.voiceReplyPrompt.kn
                  : languageMode === 'en'
                    ? BILINGUAL_DICT.medicine.voiceReplyPrompt.en
                    : `${BILINGUAL_DICT.medicine.voiceReplyPrompt.en} / ${BILINGUAL_DICT.medicine.voiceReplyPrompt.kn}`}
            </span>
          </button>
        )}

        {/* Two Huge Primary Buttons: Green Taken & Neutral Remind Me Later */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <button
            ref={takenBtnRef}
            type="button"
            onClick={onTaken}
            className="min-h-[88px] px-6 py-4 rounded-3xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white flex items-center justify-center gap-3.5 shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
          >
            <Check className="w-9 h-9 shrink-0" strokeWidth={3} aria-hidden="true" />
            <div className="text-left leading-tight">
              {languageMode !== 'kn' && (
                <div className="text-2xl sm:text-3xl font-black">
                  {BILINGUAL_DICT.medicine.takenBtn.en}
                </div>
              )}
              {languageMode !== 'en' && (
                <div
                  className={`font-kannada ${
                    languageMode === 'kn'
                      ? 'text-2xl sm:text-3xl font-black'
                      : 'text-xl font-extrabold text-emerald-100'
                  }`}
                >
                  {BILINGUAL_DICT.medicine.takenBtn.kn}
                </div>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={onLater}
            className="min-h-[88px] px-6 py-4 rounded-3xl border-3 border-stone-500 dark:border-slate-500 bg-[#FAF8F4] hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-950 dark:text-white flex items-center justify-center gap-3.5 transition-transform active:scale-[0.98] cursor-pointer"
          >
            <Clock className="w-8 h-8 shrink-0 text-stone-800 dark:text-yellow-300" strokeWidth={2.6} aria-hidden="true" />
            <div className="text-left leading-tight">
              {languageMode !== 'kn' && (
                <div className="text-2xl font-black">
                  {BILINGUAL_DICT.medicine.laterBtn.en}
                </div>
              )}
              {languageMode !== 'en' && (
                <div
                  className={`font-kannada ${
                    languageMode === 'kn'
                      ? 'text-2xl sm:text-3xl font-black'
                      : 'text-xl font-extrabold text-stone-700 dark:text-slate-300'
                  }`}
                >
                  {BILINGUAL_DICT.medicine.laterBtn.kn}
                </div>
              )}
              <div className="text-sm font-bold text-stone-700 dark:text-slate-300 mt-0.5">
                {languageMode === 'kn' ? '10 ನಿಮಿಷ' : '10 min snooze'}
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
