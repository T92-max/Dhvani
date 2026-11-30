import { useEffect, useRef, useState } from 'react';
import { GraduationCap, Mic, MicOff, PhoneForwarded, PhoneOff, Volume2, VolumeX } from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { Contact, LanguageMode } from '../types';
import { ContactAvatar } from './ContactAvatar';

interface ActiveCallOverlayProps {
  contact: Contact;
  languageMode: LanguageMode;
  isPracticeMode?: boolean;
  onEndCall: (durationSeconds: number) => void;
}

function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ActiveCallOverlay({
  contact,
  languageMode,
  isPracticeMode = false,
  onEndCall,
}: ActiveCallOverlayProps) {
  const [phase, setPhase] = useState<'ringing' | 'connected'>(
    isPracticeMode ? 'connected' : 'ringing'
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isMicMuted, setIsMicMuted] = useState(false);

  const elapsedRef = useRef(0);

  // Subtle classic telephone ringtone chime while ringing (skipped in Practice Mode)
  useEffect(() => {
    if (isPracticeMode) {
      setPhase('connected');
      return;
    }

    let audioCtx: AudioContext | null = null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
        const now = audioCtx.currentTime;
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc1.frequency.value = 440;
        osc2.frequency.value = 480;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.04, now + 0.08);
        gain.gain.setValueAtTime(0.04, now + 0.75);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(audioCtx.destination);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.92);
        osc2.stop(now + 0.92);
      }
    } catch {
      // Ignore autoplay restrictions
    }

    const connectTimer = window.setTimeout(() => {
      setPhase('connected');
    }, 2400);

    return () => {
      window.clearTimeout(connectTimer);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    };
  }, [isPracticeMode]);

  useEffect(() => {
    if (phase !== 'connected') return;
    const interval = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSeconds(elapsedRef.current);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  const cleanTelHref = `tel:${contact.phone.replace(/[^+\d]/g, '')}`;
  const isEmergency = contact.quickRole === 'emergency';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        isPracticeMode
          ? `Practice call with ${contact.nameEn}`
          : `Active call with ${contact.nameEn}`
      }
      className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col items-center justify-between p-6 sm:p-10 overflow-y-auto"
    >
      {/* Practice Mode Persistent Banner */}
      {isPracticeMode && (
        <div className="w-full max-w-lg rounded-2xl bg-amber-400 text-slate-950 border-4 border-amber-200 px-5 py-3.5 text-center space-y-1 shadow-lg">
          <div className="flex items-center justify-center gap-2 font-black text-xl sm:text-2xl">
            <GraduationCap className="w-7 h-7 shrink-0" aria-hidden="true" />
            <span>
              {languageMode === 'kn'
                ? BILINGUAL_DICT.practice.bannerText.kn
                : languageMode === 'en'
                  ? BILINGUAL_DICT.practice.bannerText.en
                  : `${BILINGUAL_DICT.practice.bannerText.en} / ${BILINGUAL_DICT.practice.bannerText.kn}`}
            </span>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-amber-950">
            {languageMode === 'kn'
              ? BILINGUAL_DICT.practice.pretendConnectedSubtitle.kn
              : BILINGUAL_DICT.practice.pretendConnectedSubtitle.en}
          </p>
        </div>
      )}

      {/* Top Status */}
      <div className="w-full max-w-md text-center space-y-2 pt-2">
        <p className="text-xl sm:text-2xl font-extrabold text-emerald-300">
          {isPracticeMode
            ? languageMode === 'kn'
              ? BILINGUAL_DICT.practice.pretendConnectedTitle.kn
              : languageMode === 'en'
                ? BILINGUAL_DICT.practice.pretendConnectedTitle.en
                : `${BILINGUAL_DICT.practice.pretendConnectedTitle.en} · ${BILINGUAL_DICT.practice.pretendConnectedTitle.kn}`
            : phase === 'ringing'
              ? languageMode === 'kn'
                ? 'ರಿಂಗ್ ಆಗುತ್ತಿದೆ...'
                : languageMode === 'en'
                  ? 'Ringing...'
                  : 'ರಿಂಗ್ ಆಗುತ್ತಿದೆ... · Ringing...'
              : languageMode === 'kn'
                ? 'ಕರೆ ಸಂಪರ್ಕವಾಗಿದೆ'
                : languageMode === 'en'
                  ? 'Connected'
                  : 'ಸಂಪರ್ಕವಾಗಿದೆ · Connected'}
        </p>
        <p className="font-mono tabular-nums text-3xl font-extrabold text-yellow-300 tracking-wider">
          {phase === 'ringing' ? '00:00' : formatCallDuration(elapsedSeconds)}
        </p>
      </div>

      {/* Contact Identity */}
      <div className="flex flex-col items-center text-center gap-5 my-6">
        <div className="relative flex items-center justify-center">
          {phase === 'ringing' && !isPracticeMode && (
            <span
              aria-hidden="true"
              className="absolute inset-0 -m-4 rounded-full border-4 border-emerald-400/60 animate-ping"
            />
          )}
          <ContactAvatar
            nameEn={contact.nameEn}
            photoUrl={contact.photoUrl}
            quickRole={contact.quickRole}
            size="xl"
          />
        </div>

        <div className="space-y-1.5">
          <div
            className={`text-xl font-extrabold ${
              isEmergency ? 'text-red-400' : 'text-yellow-300'
            }`}
          >
            {languageMode === 'kn'
              ? contact.relationshipKn
              : languageMode === 'en'
                ? contact.relationshipEn
                : `${contact.relationshipKn} · ${contact.relationshipEn}`}
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            {languageMode === 'kn' ? contact.nameKn : contact.nameEn}
          </h2>
          {languageMode === 'bilingual' && (
            <p className="font-kannada text-2xl font-bold text-slate-300">
              {contact.nameKn}
            </p>
          )}
          <p className="font-mono tabular-nums text-xl text-slate-300 pt-1">
            {contact.phone}
          </p>
        </div>

        {/* Native Phone Dialer Handoff — NEVER rendered in Practice Mode */}
        {!isPracticeMode && (
          <a
            href={cleanTelHref}
            className="min-h-[52px] px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-base inline-flex items-center gap-2.5 transition-colors"
          >
            <PhoneForwarded className="w-5 h-5 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>
              {languageMode === 'kn'
                ? 'ಫೋನ್ ಡಯಲರ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ'
                : 'Open Device Phone Dialer'}
            </span>
          </a>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="w-full max-w-md space-y-4 pb-2">
        {!isPracticeMode && (
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setIsSpeakerOn((v) => !v)}
              aria-pressed={isSpeakerOn}
              className={`min-h-[68px] rounded-2xl border-2 font-bold text-lg flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isSpeakerOn
                  ? 'bg-yellow-400 text-slate-950 border-yellow-300'
                  : 'bg-slate-800 text-white border-slate-700 hover:bg-slate-700'
              }`}
            >
              {isSpeakerOn ? (
                <Volume2 className="w-6 h-6" aria-hidden="true" />
              ) : (
                <VolumeX className="w-6 h-6" aria-hidden="true" />
              )}
              <span>
                {languageMode === 'kn'
                  ? isSpeakerOn
                    ? 'ಸ್ಪೀಕರ್ ಆನ್'
                    : 'ಸ್ಪೀಕರ್ ಆಫ್'
                  : isSpeakerOn
                    ? 'Speaker On'
                    : 'Speaker Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsMicMuted((v) => !v)}
              aria-pressed={isMicMuted}
              className={`min-h-[68px] rounded-2xl border-2 font-bold text-lg flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isMicMuted
                  ? 'bg-red-700 text-white border-red-500'
                  : 'bg-slate-800 text-white border-slate-700 hover:bg-slate-700'
              }`}
            >
              {isMicMuted ? (
                <MicOff className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Mic className="w-6 h-6" aria-hidden="true" />
              )}
              <span>
                {languageMode === 'kn'
                  ? isMicMuted
                    ? 'ಮ್ಯೂಟ್ ಆಗಿದೆ'
                    : 'ಮ್ಯೂಟ್'
                  : isMicMuted
                    ? 'Muted'
                    : 'Mute'}
              </span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => onEndCall(elapsedRef.current)}
          className={`w-full min-h-[80px] rounded-3xl text-white font-black text-2xl sm:text-3xl flex items-center justify-center gap-3.5 shadow-lg transition-transform active:scale-[0.98] cursor-pointer ${
            isPracticeMode
              ? 'bg-emerald-700 hover:bg-emerald-600 ring-4 ring-amber-400 ring-offset-4 ring-offset-slate-950'
              : 'bg-red-600 hover:bg-red-700'
          }`}
        >
          <PhoneOff className="w-8 h-8 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>
            {isPracticeMode
              ? languageMode === 'kn'
                ? BILINGUAL_DICT.practice.endPretendBtn.kn
                : languageMode === 'en'
                  ? BILINGUAL_DICT.practice.endPretendBtn.en
                  : `${BILINGUAL_DICT.practice.endPretendBtn.en} / ${BILINGUAL_DICT.practice.endPretendBtn.kn}`
              : languageMode === 'kn'
                ? 'ಕರೆ ಮುಗಿಸಿ'
                : languageMode === 'en'
                  ? 'End Call'
                  : 'ಕರೆ ಮುಗಿಸಿ · End Call'}
          </span>
        </button>
      </div>
    </div>
  );
}
