import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  GraduationCap,
  Mic,
  MicOff,
  PhoneCall,
  Send,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { LanguageMode, PendingConfirmation, VoiceProvider } from '../types';
import { ContactAvatar } from './ContactAvatar';

interface ConfirmationModalProps {
  pending: PendingConfirmation;
  languageMode: LanguageMode;
  voiceProvider?: VoiceProvider;
  isListeningForConfirm: boolean;
  confirmTranscript: string;
  isPracticeMode?: boolean;
  practiceHighlight?: 'confirm_green' | 'confirm_cancel' | null;
  onConfirmCall: () => void;
  onCancel: () => void;
  onReplayPrompt: () => void;
  onToggleVoiceConfirm: () => void;
  onWisprConfirmText?: (text: string) => void;
}

export function ConfirmationModal({
  pending,
  languageMode,
  voiceProvider = 'gemini_pcm',
  isListeningForConfirm,
  confirmTranscript,
  isPracticeMode = false,
  practiceHighlight = null,
  onConfirmCall,
  onCancel,
  onReplayPrompt,
  onToggleVoiceConfirm,
  onWisprConfirmText,
}: ConfirmationModalProps) {
  const { contact, spokenTranscript, detectedTerm } = pending;
  const isEmergency = contact.quickRole === 'emergency';
  const isWisprMode = voiceProvider === 'keyboard_dictation';
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const wisprInputRef = useRef<HTMLInputElement | null>(null);
  const [wisprText, setWisprText] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    if (isWisprMode) {
      window.setTimeout(() => wisprInputRef.current?.focus(), 80);
    } else {
      cancelBtnRef.current?.focus();
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWisprMode, onCancel]);

  // Auto-submit Wispr Flow dictation after 1.1s pause
  useEffect(() => {
    if (!isWisprMode || !onWisprConfirmText) return;
    const trimmed = wisprText.trim();
    if (trimmed.length < 2) return;
    const timer = window.setTimeout(() => {
      onWisprConfirmText(trimmed);
      setWisprText('');
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [isWisprMode, onWisprConfirmText, wisprText]);

  const handleWisprSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = wisprText.trim();
    if (!trimmed || !onWisprConfirmText) return;
    onWisprConfirmText(trimmed);
    setWisprText('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-call-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/75 backdrop-blur-sm overflow-y-auto"
    >
      <div
        className={`w-full max-w-lg rounded-3xl bg-[#FAF8F4] dark:bg-[#13181E] border-4 p-6 sm:p-8 shadow-2xl flex flex-col gap-5 my-auto ${
          isPracticeMode
            ? 'border-amber-500 dark:border-amber-400'
            : isEmergency
              ? 'border-red-700 dark:border-red-500'
              : 'border-[#0F5E59] dark:border-yellow-400'
        }`}
      >
        {/* Practice Mode Warning Strip inside Modal */}
        {isPracticeMode && (
          <div className="rounded-2xl bg-amber-400 text-stone-950 px-4 py-2.5 flex items-center justify-center gap-2 font-black text-base sm:text-lg">
            <GraduationCap className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>
              {languageMode === 'kn'
                ? BILINGUAL_DICT.practice.bannerText.kn
                : `${BILINGUAL_DICT.practice.bannerText.en} / ${BILINGUAL_DICT.practice.bannerText.kn}`}
            </span>
          </div>
        )}

        {/* Step indicator & Replay guidance */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-stone-200 dark:border-slate-800">
          <div className="text-base sm:text-lg font-extrabold text-stone-700 dark:text-slate-300">
            {languageMode === 'kn'
              ? 'ಹಂತ 2 · ಕರೆ ದೃಢೀಕರಿಸಿ'
              : languageMode === 'en'
                ? 'Step 2 of 2 · Confirm Call'
                : 'Step 2 · ಕರೆ ದೃಢೀಕರಿಸಿ'}
          </div>
          <button
            type="button"
            onClick={onReplayPrompt}
            className="min-h-[48px] px-3.5 rounded-xl bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-stone-300 dark:border-slate-700 text-[#0F5E59] dark:text-yellow-300 text-sm sm:text-base font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{languageMode === 'kn' ? 'ಮತ್ತೆ ಕೇಳಿ' : 'Hear Again'}</span>
          </button>
        </div>

        {/* Contact Photo, Relationship & Name */}
        <div className="flex flex-col items-center text-center gap-4">
          <ContactAvatar
            nameEn={contact.nameEn}
            photoUrl={contact.photoUrl}
            quickRole={contact.quickRole}
            size="xl"
          />

          <div className="space-y-1.5">
            <div
              className={`text-xl sm:text-2xl font-extrabold ${
                isEmergency
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-[#0F5E59] dark:text-yellow-300'
              }`}
            >
              {languageMode === 'kn'
                ? contact.relationshipKn
                : languageMode === 'en'
                  ? contact.relationshipEn
                  : `${contact.relationshipKn} · ${contact.relationshipEn}`}
            </div>

            <h2
              id="confirm-call-title"
              className="text-3xl sm:text-4xl font-extrabold text-stone-950 dark:text-white leading-tight [text-wrap:balance]"
            >
              {languageMode === 'kn' ? contact.nameKn : contact.nameEn}
            </h2>

            {languageMode === 'bilingual' && (
              <p className="font-kannada text-2xl font-bold text-stone-700 dark:text-slate-300">
                {contact.nameKn}
              </p>
            )}

            <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-stone-800 dark:text-slate-200 pt-1 tracking-wide">
              {contact.phone}
            </p>
          </div>
        </div>

        {/* Practice Emergency Reassurance Note */}
        {isPracticeMode && isEmergency && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-500 p-4 text-center space-y-1">
            {languageMode !== 'kn' && (
              <p className="text-lg font-extrabold text-stone-950 dark:text-amber-100">
                {BILINGUAL_DICT.practice.emergencyPracticeNote.en}
              </p>
            )}
            {languageMode !== 'en' && (
              <p className="font-kannada text-lg font-bold text-stone-800 dark:text-amber-200">
                {BILINGUAL_DICT.practice.emergencyPracticeNote.kn}
              </p>
            )}
          </div>
        )}

        {/* Voice Match Context (when triggered by speech) */}
        {spokenTranscript && (
          <div className="rounded-2xl bg-white dark:bg-slate-800/90 border border-stone-200 dark:border-slate-700 px-4 py-3 text-center space-y-0.5">
            <p className="text-sm font-bold text-stone-600 dark:text-slate-400">
              {languageMode === 'kn'
                ? 'ನೀವು ಹೇಳಿದ್ದು'
                : languageMode === 'en'
                  ? 'You said'
                  : 'You said · ನೀವು ಹೇಳಿದ್ದು'}
              {detectedTerm ? ` · ${detectedTerm}` : ''}
            </p>
            <p className="text-lg font-extrabold text-stone-950 dark:text-white">
              “{spokenTranscript}”
            </p>
          </div>
        )}

        {/* Hands-Free Wispr Flow Dictation OR Voice Mic Confirmation */}
        {isWisprMode && onWisprConfirmText ? (
          <form
            onSubmit={handleWisprSubmit}
            className="rounded-2xl bg-teal-50/70 dark:bg-[#0D1A1C] border-2 border-[#0F5E59] dark:border-yellow-400 p-3.5 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-[#0F5E59] dark:text-yellow-300">
              <AudioLines className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {languageMode === 'kn'
                  ? 'Wispr Flow: “ಹೌದು” ಅಥವಾ “ಬೇಡ” ಎಂದು ಹೇಳಿ'
                  : 'Wispr Flow: Dictate “Yes / ಹೌದು” or “No / ಬೇಡ”'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={wisprInputRef}
                type="text"
                value={wisprText}
                onChange={(e) => setWisprText(e.target.value)}
                placeholder={
                  languageMode === 'kn' ? '“ಹೌದು” ಅಥವಾ “ಬೇಡ”...' : 'Yes / ಹೌದು / No / ಬೇಡ...'
                }
                aria-label="Wispr Flow call confirmation input"
                className="flex-1 min-h-[54px] px-4 rounded-xl bg-white dark:bg-[#13181E] border-2 border-stone-300 dark:border-slate-600 text-lg font-bold text-stone-950 dark:text-white placeholder:text-stone-400"
              />
              <button
                type="submit"
                disabled={!wisprText.trim()}
                className="min-h-[54px] px-4 rounded-xl bg-[#0F5E59] hover:bg-[#0B4B47] disabled:opacity-50 dark:bg-yellow-400 dark:text-slate-950 text-white font-extrabold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Send className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={onToggleVoiceConfirm}
            className={`w-full min-h-[56px] px-4 py-3 rounded-2xl border-2 font-bold text-base sm:text-lg flex items-center justify-center gap-3 transition-colors cursor-pointer ${
              isListeningForConfirm
                ? 'bg-[#0F5E59] text-white border-[#0B4B47] dark:bg-yellow-400 dark:text-slate-950 dark:border-yellow-300'
                : 'bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-900 dark:text-slate-100 border-stone-300 dark:border-slate-700'
            }`}
          >
            {isListeningForConfirm ? (
              <MicOff className="w-6 h-6 shrink-0" aria-hidden="true" />
            ) : (
              <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isListeningForConfirm
                ? confirmTranscript
                  ? `“${confirmTranscript}”`
                  : languageMode === 'kn'
                    ? '“ಹೌದು” ಅಥವಾ “ಬೇಡ” ಎಂದು ಹೇಳಿ...'
                    : 'Say “Yes” to call or “No” to cancel...'
                : languageMode === 'kn'
                  ? 'ಧ್ವನಿಯಿಂದ ದೃಢೀಕರಿಸಿ (“ಹೌದು” / “ಬೇಡ”)'
                  : languageMode === 'en'
                    ? 'Confirm by Voice (Say “Yes” or “No”)'
                    : 'Speak “ಹೌದು” (Yes) or “ಬೇಡ” (No)'}
            </span>
          </button>
        )}

        {/* Step 2 Explicit Confirm & Cancel Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className={`min-h-[76px] px-5 py-3.5 rounded-2xl border-2 border-stone-400 dark:border-slate-600 bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-950 dark:text-white flex items-center justify-center gap-3 transition-transform active:scale-[0.98] cursor-pointer ${
              practiceHighlight === 'confirm_cancel'
                ? 'ring-4 ring-amber-400 ring-offset-4 dark:ring-offset-slate-900 border-amber-600 shadow-lg'
                : ''
            }`}
          >
            <X className="w-7 h-7 shrink-0 text-red-700 dark:text-red-400" strokeWidth={2.8} aria-hidden="true" />
            <div className="text-left leading-tight">
              {languageMode !== 'en' && (
                <div className="font-kannada text-xl font-extrabold">ಬೇಡ, ರದ್ದು</div>
              )}
              {languageMode !== 'kn' && (
                <div className={languageMode === 'en' ? 'text-2xl font-extrabold' : 'text-base font-bold text-stone-700 dark:text-slate-300'}>
                  No, Cancel
                </div>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={onConfirmCall}
            className={`min-h-[76px] px-5 py-3.5 rounded-2xl text-white flex items-center justify-center gap-3 shadow-md transition-transform active:scale-[0.98] cursor-pointer ${
              isEmergency
                ? 'bg-red-700 hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500'
                : 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
            } ${
              practiceHighlight === 'confirm_green'
                ? 'ring-4 ring-amber-400 ring-offset-4 dark:ring-offset-slate-900 shadow-xl'
                : ''
            }`}
          >
            {isEmergency ? (
              <ShieldAlert className="w-7 h-7 shrink-0" strokeWidth={2.6} aria-hidden="true" />
            ) : (
              <PhoneCall className="w-7 h-7 shrink-0" strokeWidth={2.6} aria-hidden="true" />
            )}
            <div className="text-left leading-tight">
              {languageMode !== 'en' && (
                <div className="font-kannada text-xl font-extrabold">
                  {isPracticeMode && isEmergency
                    ? 'ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ'
                    : isEmergency
                      ? 'ತುರ್ತು ಕರೆ ಮಾಡಿ'
                      : 'ಹೌದು, ಕರೆ ಮಾಡಿ'}
                </div>
              )}
              {languageMode !== 'kn' && (
                <div className={languageMode === 'en' ? 'text-2xl font-extrabold' : 'text-base font-bold text-white/95'}>
                  {isPracticeMode && isEmergency
                    ? 'Got It (Practice)'
                    : isEmergency
                      ? 'Call 108 Now'
                      : 'Yes, Call Now'}
                </div>
              )}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
