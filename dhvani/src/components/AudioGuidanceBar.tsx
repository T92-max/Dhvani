import { Gauge, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GuidanceMessage } from '../hooks/useAudioGuidance';
import { LanguageMode } from '../types';

interface AudioGuidanceBarProps {
  message: GuidanceMessage;
  languageMode: LanguageMode;
  isSpeaking: boolean;
  isMuted: boolean;
  speechRate: 'slow' | 'normal';
  needsAutoplayUnlock?: boolean;
  onReplay: () => void;
  onToggleMute: () => void;
  onToggleRate: () => void;
}

export function AudioGuidanceBar({
  message,
  languageMode,
  isSpeaking,
  isMuted,
  speechRate,
  needsAutoplayUnlock = false,
  onReplay,
  onToggleMute,
  onToggleRate,
}: AudioGuidanceBarProps) {
  return (
    <section
      aria-label="Audio Guidance"
      className="bg-[#0E3A3A] dark:bg-[#131A22] border-2 border-[#0B2D2D] dark:border-yellow-400/50 text-white rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-md"
    >
      <div className="flex items-start gap-4 min-w-0">
        <div
          className={`w-13 h-13 rounded-2xl shrink-0 flex items-center justify-center transition-colors ${
            isMuted
              ? 'bg-white/10 text-stone-300'
              : isSpeaking
                ? 'bg-amber-300 text-stone-950'
                : 'bg-teal-700 text-white'
          }`}
          aria-hidden="true"
        >
          {isMuted ? (
            <VolumeX className="w-6 h-6" strokeWidth={2.4} />
          ) : isSpeaking ? (
            <div className="flex items-center gap-1 h-6">
              <span className="w-1 h-4 rounded-full bg-stone-950 animate-dhvani-wave" />
              <span
                className="w-1 h-6 rounded-full bg-stone-950 animate-dhvani-wave"
                style={{ animationDelay: '0.18s' }}
              />
              <span
                className="w-1 h-4 rounded-full bg-stone-950 animate-dhvani-wave"
                style={{ animationDelay: '0.35s' }}
              />
            </div>
          ) : (
            <Volume2 className="w-6 h-6" strokeWidth={2.4} />
          )}
        </div>

        <div className="space-y-1 min-w-0">
          <div className="text-xs sm:text-sm font-bold text-teal-100/90 dark:text-stone-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>
              {languageMode === 'kn'
                ? 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನ'
                : languageMode === 'en'
                  ? 'Audio Guidance'
                  : 'Audio Guidance · ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನ'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={isSpeaking ? 'text-amber-300 font-extrabold' : 'text-teal-200/80'}>
              {isMuted
                ? languageMode === 'kn'
                  ? 'ಮ್ಯೂಟ್ ಆಗಿದೆ'
                  : 'Muted'
                : isSpeaking
                  ? languageMode === 'kn'
                    ? 'ಮಾತನಾಡುತ್ತಿದೆ'
                    : 'Speaking aloud'
                  : needsAutoplayUnlock
                    ? languageMode === 'kn'
                      ? 'ಧ್ವನಿ ಕೇಳಲು ಒತ್ತಿ'
                      : 'Tap to start voice'
                    : languageMode === 'kn'
                      ? 'ಸಿದ್ಧವಾಗಿದೆ'
                      : 'Ready'}
            </span>
          </div>

          {languageMode !== 'en' && (
            <p className="font-kannada text-lg sm:text-xl font-bold text-white leading-snug">
              {message.kn}
            </p>
          )}
          {languageMode !== 'kn' && (
            <p
              className={`${
                languageMode === 'en'
                  ? 'text-lg sm:text-xl font-bold text-white'
                  : 'text-sm sm:text-base font-medium text-teal-100/90 dark:text-stone-300'
              } leading-snug`}
            >
              {message.en}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onReplay}
          className="min-h-[48px] px-4 rounded-2xl bg-amber-300 hover:bg-amber-200 text-stone-950 font-extrabold text-sm sm:text-base flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          {needsAutoplayUnlock ? (
            <Play className="w-4 h-4 shrink-0 fill-current" aria-hidden="true" />
          ) : (
            <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
          )}
          <span>
            {needsAutoplayUnlock
              ? languageMode === 'kn'
                ? 'ಧ್ವನಿ ಪ್ರಾರಂಭಿಸಿ'
                : 'Start Audio'
              : languageMode === 'kn'
                ? 'ಮತ್ತೆ ಕೇಳಿ'
                : 'Replay'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleRate}
          aria-pressed={speechRate === 'slow'}
          className={`min-h-[48px] px-3.5 rounded-2xl border-2 font-bold text-sm sm:text-base flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            speechRate === 'slow'
              ? 'bg-teal-600 border-teal-400 text-white'
              : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
          }`}
        >
          <Gauge className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {speechRate === 'slow'
              ? languageMode === 'kn'
                ? 'ನಿಧಾನ'
                : 'Slow'
              : languageMode === 'kn'
                ? 'ಸಾಮಾನ್ಯ'
                : 'Normal'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={isMuted}
          className={`min-h-[48px] px-3.5 rounded-2xl border-2 font-bold text-sm sm:text-base flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            isMuted
              ? 'bg-red-700 border-red-400 text-white'
              : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
          }`}
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isMuted
              ? languageMode === 'kn'
                ? 'ಧ್ವನಿ ಆನ್'
                : 'Unmute'
              : languageMode === 'kn'
                ? 'ಮ್ಯೂಟ್'
                : 'Mute'}
          </span>
        </button>
      </div>
    </section>
  );
}
