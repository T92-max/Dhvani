import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Keyboard,
  Loader2,
  Mic,
  MicOff,
  Moon,
  Send,
  Sun,
  X,
} from 'lucide-react';
import { SAMPLE_VOICE_PHRASES } from '../data/defaultContacts';
import { LanguageMode, VoiceProvider } from '../types';

interface VoiceStageProps {
  languageMode: LanguageMode;
  onLanguageModeChange: (mode: LanguageMode) => void;
  highContrastDark: boolean;
  onToggleTheme: () => void;
  voiceProvider: VoiceProvider;
  onVoiceProviderChange: (provider: VoiceProvider) => void;
  isListening: boolean;
  isVoiceDetected: boolean;
  isResolvingNlp: boolean;
  interimTranscript: string;
  finalTranscript: string;
  nlpStatusText: { kn: string; en: string } | null;
  errorMessage: { kn: string; en: string } | null;
  audioLevels: number[];
  practiceHighlight?: 'mic' | 'phrase_son' | 'time_question' | null;
  dictationFocusTick?: number;
  onToggleSpeak: () => void;
  onSubmitCommand: (utterance: string) => void;
}

const WISPR_AUTO_SEND_MS = 1200;

export function VoiceStage({
  languageMode,
  onLanguageModeChange,
  highContrastDark,
  onToggleTheme,
  voiceProvider,
  onVoiceProviderChange,
  isListening,
  isVoiceDetected,
  isResolvingNlp,
  interimTranscript,
  finalTranscript,
  nlpStatusText,
  errorMessage,
  audioLevels,
  practiceHighlight = null,
  dictationFocusTick = 0,
  onToggleSpeak,
  onSubmitCommand,
}: VoiceStageProps) {
  const isWisprMode = voiceProvider === 'keyboard_dictation';
  const [typedInput, setTypedInput] = useState('');
  const [showKeyboardInput, setShowKeyboardInput] = useState(isWisprMode);
  const [wisprAutoSend, setWisprAutoSend] = useState(true);
  const [wisprCountdownPct, setWisprCountdownPct] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const autoSendTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const onSubmitRef = useRef(onSubmitCommand);

  useEffect(() => {
    onSubmitRef.current = onSubmitCommand;
  }, [onSubmitCommand]);

  const clearWisprTimers = () => {
    if (autoSendTimerRef.current !== null) {
      window.clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setWisprCountdownPct(0);
  };

  useEffect(() => {
    if (isWisprMode) {
      setShowKeyboardInput(true);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
    } else {
      clearWisprTimers();
    }
  }, [isWisprMode]);

  useEffect(() => {
    if (dictationFocusTick > 0) {
      setShowKeyboardInput(true);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
    }
  }, [dictationFocusTick]);

  // Hands-free Wispr Flow pause auto-submit: when Wispr Flow injects text into the focused box, run automatically after 1.2s pause
  useEffect(() => {
    clearWisprTimers();
    const cleaned = typedInput.trim();
    if (!isWisprMode || !wisprAutoSend || !cleaned || isResolvingNlp) {
      return;
    }

    const startedAt = Date.now();
    countdownIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setWisprCountdownPct(Math.min(100, Math.round((elapsed / WISPR_AUTO_SEND_MS) * 100)));
    }, 50);

    autoSendTimerRef.current = window.setTimeout(() => {
      clearWisprTimers();
      setTypedInput('');
      onSubmitRef.current(cleaned);
    }, WISPR_AUTO_SEND_MS);

    return () => {
      clearWisprTimers();
    };
  }, [isResolvingNlp, isWisprMode, typedInput, wisprAutoSend]);

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    clearWisprTimers();
    const cleaned = typedInput.trim();
    if (!cleaned || isResolvingNlp) return;
    onSubmitCommand(cleaned);
    setTypedInput('');
  };

  const activeTranscript = interimTranscript || finalTranscript;
  const isBusy = isResolvingNlp;

  return (
    <section
      aria-label="Voice and Wispr Flow Controls"
      className="bg-white dark:bg-[#13181E] border-2 border-stone-300 dark:border-slate-700 rounded-[28px] p-5 sm:p-7 flex flex-col gap-6 shadow-sm"
    >
      {/* Top Toolbar: Language + Input Mode (Mic / Wispr Flow) + High Contrast */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200 dark:border-slate-800">
        {/* Language Switcher */}
        <div
          role="group"
          aria-label="Language selection"
          className="inline-flex items-center p-1 bg-[#EFECE4] dark:bg-slate-900 rounded-2xl border border-stone-300 dark:border-slate-700"
        >
          {(
            [
              { id: 'bilingual', label: 'ಕನ್ನಡ + EN' },
              { id: 'kn', label: 'ಕನ್ನಡ' },
              { id: 'en', label: 'English' },
            ] as const
          ).map((opt) => {
            const active = languageMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onLanguageModeChange(opt.id)}
                aria-pressed={active}
                className={`min-h-[46px] px-3 sm:px-3.5 rounded-xl text-sm sm:text-base font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F5E59] dark:bg-yellow-400 text-white dark:text-slate-950 shadow-xs'
                    : 'text-stone-800 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Direct Voice Mic / Wispr Flow Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Voice input mode"
            className="inline-flex items-center p-1 bg-[#EFECE4] dark:bg-slate-900 rounded-2xl border border-stone-300 dark:border-slate-700"
          >
            <button
              type="button"
              onClick={() => onVoiceProviderChange('gemini_pcm')}
              aria-pressed={!isWisprMode}
              className={`min-h-[46px] px-3 sm:px-3.5 rounded-xl text-sm sm:text-base font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                !isWisprMode
                  ? 'bg-[#0F5E59] dark:bg-yellow-400 text-white dark:text-slate-950 shadow-xs'
                  : 'text-stone-800 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800'
              }`}
            >
              <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{languageMode === 'kn' ? 'ಮೈಕ್' : 'Voice Mic'}</span>
            </button>

            <button
              type="button"
              onClick={() => onVoiceProviderChange('keyboard_dictation')}
              aria-pressed={isWisprMode}
              className={`min-h-[46px] px-3 sm:px-3.5 rounded-xl text-sm sm:text-base font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isWisprMode
                  ? 'bg-[#0F5E59] dark:bg-yellow-400 text-white dark:text-slate-950 shadow-xs'
                  : 'text-stone-800 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800'
              }`}
            >
              <AudioLines className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Wispr Flow</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={highContrastDark}
            aria-label={highContrastDark ? 'Switch to daylight theme' : 'Switch to high-contrast dark theme'}
            className="min-h-[48px] px-3.5 rounded-2xl border-2 border-stone-300 dark:border-slate-700 bg-[#F6F3EC] dark:bg-slate-900 hover:bg-stone-200/70 dark:hover:bg-slate-800 text-stone-900 dark:text-yellow-300 text-sm sm:text-base font-extrabold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {highContrastDark ? (
              <>
                <Sun className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{languageMode === 'kn' ? 'ಹಗಲು' : 'Light'}</span>
              </>
            ) : (
              <>
                <Moon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{languageMode === 'kn' ? 'ರಾತ್ರಿ' : 'Night'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Central Focal Anchor: Either Wispr Flow Live Studio OR Tap-to-Speak Medallion */}
      {isWisprMode ? (
        <div className="rounded-3xl bg-[#F4F8F7] dark:bg-slate-900/90 border-2 border-[#0F5E59] dark:border-yellow-400 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#0F5E59] dark:text-yellow-300 font-black text-lg">
                <AudioLines className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>
                  {languageMode === 'kn'
                    ? 'ವಿಸ್ಪರ್ ಫ್ಲೋ ಧ್ವನಿ ಬರಹ (Wispr Flow)'
                    : 'Wispr Flow Hands-Free Dictation'}
                </span>
              </div>
              {languageMode !== 'en' && (
                <h1 className="font-kannada text-2xl sm:text-3xl font-black text-stone-950 dark:text-white leading-tight">
                  ವಿಸ್ಪರ್ ಫ್ಲೋ ಒತ್ತಿ ಮಾತನಾಡಿ — ತಾನಾಗಿಯೇ ಕೆಲಸ ಮಾಡುತ್ತದೆ
                </h1>
              )}
              {languageMode !== 'kn' && (
                <p className="text-lg sm:text-xl font-bold text-stone-700 dark:text-slate-300 leading-snug">
                  Tap the box below, press your Wispr Flow hotkey, and speak in Kannada or English.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setWisprAutoSend((v) => !v)}
              aria-pressed={wisprAutoSend}
              className={`min-h-[46px] px-4 rounded-xl border-2 text-sm font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                wisprAutoSend
                  ? 'bg-emerald-700 border-emerald-800 text-white'
                  : 'bg-white dark:bg-slate-800 border-stone-300 dark:border-slate-600 text-stone-800 dark:text-slate-200'
              }`}
            >
              {wisprAutoSend ? 'Auto-Run on Pause: ON' : 'Auto-Run on Pause: OFF'}
            </button>
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-3">
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                onClick={onToggleSpeak}
                placeholder={
                  languageMode === 'kn'
                    ? 'ಇಲ್ಲಿ ವಿಸ್ಪರ್ ಫ್ಲೋ ಮೂಲಕ ಮಾತನಾಡಿ... (ಉದಾ: ಮಗನಿಗೆ ಕಾಲ್ ಮಾಡು)'
                    : 'Dictate with Wispr Flow here... (e.g. Call my son, What time is it?)'
                }
                aria-label="Wispr Flow voice dictation box"
                className={`w-full min-h-[80px] pl-5 pr-14 rounded-2xl border-3 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-xl sm:text-2xl font-extrabold placeholder:text-stone-500 shadow-inner ${
                  practiceHighlight === 'mic'
                    ? 'border-amber-500 ring-4 ring-amber-400'
                    : 'border-[#0F5E59] dark:border-yellow-400'
                }`}
              />
              {typedInput && (
                <button
                  type="button"
                  onClick={() => {
                    clearWisprTimers();
                    setTypedInput('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear dictated text"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 text-stone-800 dark:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Smooth Auto-Submit Countdown Bar */}
            {wisprCountdownPct > 0 && (
              <div className="space-y-1">
                <div className="h-2.5 w-full rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 dark:bg-yellow-400 transition-all duration-75"
                    style={{ width: `${wisprCountdownPct}%` }}
                  />
                </div>
                <p className="text-sm font-bold text-emerald-800 dark:text-yellow-300">
                  {languageMode === 'kn'
                    ? 'ನಿಮ್ಮ ಆದೇಶವನ್ನು ತಾನಾಗಿಯೇ ಚಾಲನೆ ಮಾಡಲಾಗುತ್ತಿದೆ...'
                    : 'Running your Wispr Flow command automatically...'}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={!typedInput.trim() || isBusy}
              className="w-full min-h-[68px] px-6 rounded-2xl bg-[#0F5E59] hover:bg-[#0B4A46] dark:bg-yellow-400 dark:hover:bg-yellow-300 text-white dark:text-slate-950 font-black text-2xl flex items-center justify-center gap-3 shadow-md cursor-pointer disabled:opacity-50 transition-transform active:scale-[0.99]"
            >
              {isBusy ? (
                <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-6 h-6 shrink-0" aria-hidden="true" />
              )}
              <span>
                {languageMode === 'kn'
                  ? 'ಈಗಲೇ ಕಳುಹಿಸಿ'
                  : languageMode === 'en'
                    ? 'Run Command Now'
                    : 'Run Command · ಈಗಲೇ ಕಳುಹಿಸಿ'}
              </span>
            </button>
          </form>
        </div>
      ) : (
        <div className="flex flex-col items-center text-center gap-5 py-2">
          <div className="space-y-1 max-w-lg">
            {languageMode !== 'en' && (
              <h1 className="font-kannada text-2xl sm:text-3xl font-black text-stone-950 dark:text-white leading-tight [text-wrap:balance]">
                ಯಾರಿಗೆ ಕರೆ ಮಾಡಬೇಕು?
              </h1>
            )}
            {languageMode !== 'kn' && (
              <p
                className={`${
                  languageMode === 'en'
                    ? 'text-3xl sm:text-4xl font-black text-stone-950 dark:text-white'
                    : 'text-xl sm:text-2xl font-bold text-stone-700 dark:text-slate-300'
                } leading-tight [text-wrap:balance]`}
              >
                Who would you like to call?
              </p>
            )}
          </div>

          <div className="relative flex items-center justify-center my-1">
            {isListening && (
              <span
                aria-hidden="true"
                className="absolute inset-0 -m-4 rounded-full border-4 border-red-500/70 dark:border-red-400/80 animate-ping"
              />
            )}

            <button
              type="button"
              onClick={onToggleSpeak}
              disabled={isBusy}
              aria-label={
                isListening
                  ? 'Stop listening and send command'
                  : 'Tap to speak in Kannada or English'
              }
              className={`relative z-10 w-52 h-52 sm:w-56 sm:h-56 rounded-full flex flex-col items-center justify-center gap-2.5 px-5 text-center border-8 transition-transform duration-150 active:scale-[0.97] cursor-pointer shadow-xl disabled:opacity-80 disabled:cursor-wait ${
                isListening
                  ? 'bg-red-700 hover:bg-red-800 border-red-200 dark:border-red-900 text-white'
                  : isBusy
                    ? 'bg-stone-800 dark:bg-slate-700 border-stone-300 dark:border-slate-600 text-white'
                    : 'bg-[#0F5E59] hover:bg-[#0B4A46] dark:bg-yellow-400 dark:hover:bg-yellow-300 border-teal-200/80 dark:border-yellow-200/40 text-white dark:text-slate-950'
              } ${
                practiceHighlight === 'mic'
                  ? 'ring-8 ring-amber-400 ring-offset-4 dark:ring-offset-slate-900 shadow-2xl'
                  : ''
              }`}
            >
              {isBusy ? (
                <Loader2 className="w-14 h-14 animate-spin" strokeWidth={2.5} aria-hidden="true" />
              ) : isListening ? (
                <MicOff className="w-14 h-14" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Mic className="w-14 h-14" strokeWidth={2.5} aria-hidden="true" />
              )}

              <div className="space-y-0.5 leading-tight">
                {languageMode !== 'en' && (
                  <div className="font-kannada text-xl font-extrabold">
                    {isBusy
                      ? 'ಪರಿಶೀಲಿಸುತ್ತಿದೆ...'
                      : isListening
                        ? isVoiceDetected
                          ? 'ಧ್ವನಿ ಕೇಳಿಸುತ್ತಿದೆ...'
                          : 'ಕೇಳುತ್ತಿದೆ... ಒತ್ತಿ'
                        : 'ಮಾತನಾಡಲು ಒತ್ತಿ'}
                  </div>
                )}
                {languageMode !== 'kn' && (
                  <div
                    className={`${
                      languageMode === 'en'
                        ? 'text-2xl font-extrabold'
                        : 'text-base font-bold opacity-95'
                    }`}
                  >
                    {isBusy
                      ? 'Understanding...'
                      : isListening
                        ? isVoiceDetected
                          ? 'Hearing you · Tap Done'
                          : 'Listening · Tap Done'
                        : 'Tap to Speak'}
                  </div>
                )}
              </div>
            </button>
          </div>

          {/* Live Acoustic Meter */}
          <div className="h-9 flex items-center justify-center gap-2" aria-hidden="true">
            {audioLevels.map((level, index) => (
              <span
                key={index}
                className={`w-2.5 rounded-full transition-transform duration-75 ${
                  isListening
                    ? isVoiceDetected
                      ? 'bg-emerald-600 dark:bg-emerald-400'
                      : 'bg-red-600 dark:bg-red-400'
                    : 'bg-stone-300 dark:bg-slate-700'
                }`}
                style={{
                  height: '32px',
                  transform: `scaleY(${isListening ? Math.max(0.25, level / 100) : 0.25})`,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Real-Time Transcription Readout */}
      <div
        role="status"
        aria-live="polite"
        className={`rounded-2xl border-2 p-4 sm:p-5 min-h-[108px] flex flex-col justify-center gap-2 transition-colors ${
          errorMessage
            ? 'bg-red-50 dark:bg-red-950/50 border-red-400 dark:border-red-700'
            : isListening
              ? isVoiceDetected
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 dark:border-emerald-400'
                : 'bg-teal-50 dark:bg-teal-950/40 border-[#0F5E59] dark:border-yellow-400'
              : 'bg-[#FAF8F4] dark:bg-slate-950 border-stone-200 dark:border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-sm font-bold text-stone-600 dark:text-slate-400">
          <span>
            {languageMode === 'kn'
              ? 'ನೇರ ಬರಹ (Live Transcription)'
              : languageMode === 'en'
                ? 'Live Transcription'
                : 'Live Transcription · ನೇರ ಬರಹ'}
          </span>
          <span>
            {isListening
              ? isVoiceDetected
                ? languageMode === 'kn'
                  ? 'ಧ್ವನಿ ದಾಖಲಾಗುತ್ತಿದೆ'
                  : 'Voice detected'
                : languageMode === 'kn'
                  ? 'ಮೈಕ್ರೋಫೋನ್ ಚಾಲನೆಯಲ್ಲಿದೆ'
                  : 'Mic active'
              : isResolvingNlp
                ? languageMode === 'kn'
                  ? 'ಪರಿಶೀಲಿಸುತ್ತಿದೆ'
                  : 'Understanding'
                : isWisprMode
                  ? 'Wispr Flow Ready'
                  : voiceProvider === 'web_speech'
                    ? 'Web Speech · Live'
                    : languageMode === 'kn'
                      ? 'ಕನ್ನಡ / ಇಂಗ್ಲಿಷ್'
                      : 'Kannada · English'}
          </span>
        </div>

        {errorMessage ? (
          <div className="space-y-1">
            {languageMode !== 'en' && (
              <p className="font-kannada text-xl font-bold text-red-900 dark:text-red-200">
                {errorMessage.kn}
              </p>
            )}
            {languageMode !== 'kn' && (
              <p className="text-lg font-semibold text-red-800 dark:text-red-300">
                {errorMessage.en}
              </p>
            )}
          </div>
        ) : isListening ? (
          <div className="space-y-1">
            {interimTranscript ? (
              <p className="text-2xl font-extrabold text-[#0F5E59] dark:text-yellow-300 break-words">
                “{interimTranscript}”
              </p>
            ) : (
              <>
                {languageMode !== 'en' && (
                  <p className="font-kannada text-2xl font-extrabold text-[#0F5E59] dark:text-yellow-300">
                    {isVoiceDetected
                      ? 'ನಿಮ್ಮ ಧ್ವನಿ ಕೇಳಿಸುತ್ತಿದೆ... ಮುಗಿದಾಗ ನಿಲ್ಲಿಸಿ'
                      : 'ಈಗ ಮಾತನಾಡಿ... (ಉದಾ: “ಮಗನಿಗೆ ಕಾಲ್ ಮಾಡು”)'}
                  </p>
                )}
                {languageMode !== 'kn' && (
                  <p className="text-lg font-bold text-teal-900 dark:text-yellow-200">
                    {isVoiceDetected
                      ? 'Hearing your voice... Pause or tap the red button when done'
                      : 'Speak now... Pause when finished or tap the red button'}
                  </p>
                )}
              </>
            )}
          </div>
        ) : activeTranscript ? (
          <div className="space-y-1.5">
            <p className="text-2xl sm:text-[26px] font-extrabold text-stone-950 dark:text-white leading-snug break-words">
              “{activeTranscript}”
            </p>
            {nlpStatusText && (
              <p className="text-base sm:text-lg font-semibold text-[#0F5E59] dark:text-yellow-300">
                {languageMode === 'kn'
                  ? nlpStatusText.kn
                  : languageMode === 'en'
                    ? nlpStatusText.en
                    : `${nlpStatusText.kn} · ${nlpStatusText.en}`}
              </p>
            )}
          </div>
        ) : isResolvingNlp ? (
          <div className="space-y-1">
            {languageMode !== 'en' && (
              <p className="font-kannada text-xl font-bold text-[#0F5E59] dark:text-yellow-300">
                ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದೆ...
              </p>
            )}
            {languageMode !== 'kn' && (
              <p className="text-lg font-bold text-teal-900 dark:text-yellow-200">
                Understanding your voice command...
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {languageMode !== 'en' && (
              <p className="font-kannada text-xl font-semibold text-stone-700 dark:text-slate-300">
                ಉದಾಹರಣೆ: “ಮಗನಿಗೆ ಕಾಲ್ ಮಾಡು”, “ಈಗ ಸಮಯ ಎಷ್ಟು?”, ಅಥವಾ “ಇವತ್ತು ಯಾವ ಔಷಧಿ?”
              </p>
            )}
            {languageMode !== 'kn' && (
              <p className="text-lg font-medium text-stone-600 dark:text-slate-400">
                Say: “Call my son”, “What time is it?”, “How’s the weather?”, or “My medicines”
              </p>
            )}
          </div>
        )}
      </div>

      {/* Quick Phrase Chips + Optional Manual Typing Box (when not already in Wispr Flow mode) */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base font-bold text-stone-700 dark:text-slate-300">
            {languageMode === 'kn'
              ? 'ಮಾತಿನ ಉದಾಹರಣೆ ಒತ್ತಿ ಪರೀಕ್ಷಿಸಿ'
              : languageMode === 'en'
                ? 'Or tap a voice phrase to try'
                : 'Try a voice phrase · ಮಾತಿನ ಉದಾಹರಣೆ'}
          </span>
          {!isWisprMode && (
            <button
              type="button"
              onClick={() => setShowKeyboardInput((v) => !v)}
              className="min-h-[48px] px-3 rounded-xl text-sm sm:text-base font-bold text-[#0F5E59] dark:text-yellow-300 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Keyboard className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {showKeyboardInput
                  ? languageMode === 'kn'
                    ? 'ಮುಚ್ಚಿ'
                    : 'Hide Type'
                  : languageMode === 'kn'
                    ? 'ಟೈಪ್ ಮಾಡಿ'
                    : 'Type Command'}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5">
          {SAMPLE_VOICE_PHRASES.map((phrase) => {
            const isHighlighted =
              (practiceHighlight === 'phrase_son' && phrase.id === 'son') ||
              (practiceHighlight === 'time_question' && phrase.id === 'time');

            return (
              <button
                key={phrase.id}
                type="button"
                disabled={isBusy}
                onClick={() => onSubmitCommand(phrase.utterance)}
                className={`min-h-[52px] px-4 py-2.5 rounded-2xl border-2 text-base sm:text-lg font-bold transition-all cursor-pointer disabled:opacity-60 ${
                  isHighlighted
                    ? 'bg-amber-300 hover:bg-amber-200 border-amber-800 text-stone-950 ring-4 ring-amber-400 ring-offset-2 dark:ring-offset-slate-900 shadow-md'
                    : 'border-stone-300 dark:border-slate-700 bg-[#FAF8F4] hover:bg-teal-50 hover:border-[#0F5E59] dark:bg-slate-800 dark:hover:bg-slate-700 dark:hover:border-yellow-400 text-stone-900 dark:text-slate-100'
                }`}
              >
                {languageMode === 'en' ? phrase.labelEn : phrase.labelKn}
              </button>
            );
          })}
        </div>

        {!isWisprMode && showKeyboardInput && (
          <form onSubmit={handleManualSubmit} className="flex gap-2.5 pt-1">
            <input
              ref={inputRef}
              type="text"
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder={
                languageMode === 'kn'
                  ? 'ಉದಾ: ಮಗನಿಗೆ ಕಾಲ್ ಮಾಡು, ಈಗ ಸಮಯ ಎಷ್ಟು...'
                  : 'Type Kannada, Kanglish, or English (e.g. What time is it?)...'
              }
              className="flex-1 min-h-[60px] px-4 rounded-2xl border-2 border-[#0F5E59] dark:border-yellow-400 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-lg font-semibold placeholder:text-stone-500"
            />
            <button
              type="submit"
              disabled={!typedInput.trim() || isBusy}
              className="min-h-[60px] px-6 rounded-2xl bg-[#0F5E59] hover:bg-[#0B4A46] dark:bg-yellow-400 dark:hover:bg-yellow-300 text-white dark:text-slate-950 font-extrabold text-lg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{languageMode === 'kn' ? 'ಕಳುಹಿಸಿ' : 'Go'}</span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
