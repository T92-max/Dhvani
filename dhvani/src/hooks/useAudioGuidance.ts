import { useCallback, useEffect, useRef, useState } from 'react';
import { LanguageMode } from '../types';

export interface GuidanceMessage {
  kn: string;
  en: string;
}

export const DEFAULT_WELCOME: GuidanceMessage = {
  kn: 'ನಮಸ್ಕಾರ! ಧ್ವನಿಗೆ ಸ್ವಾಗತ. ಕರೆ ಮಾಡಲು ದೊಡ್ಡ ಬಟನ್ ಒತ್ತಿ ಮಾತನಾಡಿ, ಅಥವಾ ಕೆಳಗಿನ ಚಿತ್ರ ಒತ್ತಿ.',
  en: 'Welcome to Dhvani. Tap the big button to speak or use Wispr Flow, or tap a family photo.',
};

// Client-side cache of synthesized Kannada WAV data URLs so repeated medicine/guidance playback is instant
const clientTtsAudioCache = new Map<string, string>();
let clientTtsCooldownUntil = 0;

function pickVoice(voices: SpeechSynthesisVoice[], prefixes: string[]): SpeechSynthesisVoice | null {
  for (const prefix of prefixes) {
    const lower = prefix.toLowerCase();
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(lower));
    if (match) return match;
  }
  return null;
}

export function useAudioGuidance(languageMode: LanguageMode) {
  const [message, setMessage] = useState<GuidanceMessage>(DEFAULT_WELCOME);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState<'slow' | 'normal'>('normal');
  const [needsAutoplayUnlock, setNeedsAutoplayUnlock] = useState(false);

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const requestIdRef = useRef(0);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const languageModeRef = useRef(languageMode);
  const isMutedRef = useRef(isMuted);
  const speechRateRef = useRef(speechRate);
  const welcomePlayedRef = useRef(false);

  useEffect(() => {
    languageModeRef.current = languageMode;
  }, [languageMode]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    speechRateRef.current = speechRate;
  }, [speechRate]);

  // Load browser speech synthesis voices (handles Chrome async voiceschanged)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        voicesRef.current = list;
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const playCloudTts = useCallback(
    async (
      text: string,
      lang: 'kn' | 'en',
      myId: number
    ): Promise<'played' | 'blocked' | 'failed'> => {
      const clean = text.trim();
      if (!clean) return 'failed';

      const rate = speechRateRef.current;
      const cacheKey = `${lang}|${rate}|${clean}`;

      try {
        let dataUrl = clientTtsAudioCache.get(cacheKey);
        if (!dataUrl) {
          if (Date.now() < clientTtsCooldownUntil) {
            return 'failed';
          }
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: clean, rate, lang }),
          });
          if (requestIdRef.current !== myId) return 'failed';
          if (res.status === 429) {
            clientTtsCooldownUntil = Date.now() + 60_000;
            return 'failed';
          }
          if (!res.ok) return 'failed';
          const json = (await res.json()) as { audioBase64?: string; mimeType?: string };
          if (!json.audioBase64) return 'failed';
          dataUrl = `data:${json.mimeType || 'audio/wav'};base64,${json.audioBase64}`;
          if (clientTtsAudioCache.size > 40) {
            const first = clientTtsAudioCache.keys().next().value;
            if (first) clientTtsAudioCache.delete(first);
          }
          clientTtsAudioCache.set(cacheKey, dataUrl);
        }

        if (requestIdRef.current !== myId) return 'failed';

        return await new Promise<'played' | 'blocked' | 'failed'>((resolve) => {
          const audio = new Audio(dataUrl);
          activeAudioRef.current = audio;
          audio.onplay = () => {
            if (requestIdRef.current === myId) {
              setIsSpeaking(true);
              setNeedsAutoplayUnlock(false);
              welcomePlayedRef.current = true;
            }
          };
          audio.onended = () => {
            if (activeAudioRef.current === audio) {
              activeAudioRef.current = null;
            }
            resolve('played');
          };
          audio.onerror = () => {
            if (activeAudioRef.current === audio) {
              activeAudioRef.current = null;
            }
            resolve('failed');
          };

          const playPromise = audio.play();
          if (playPromise) {
            playPromise.catch((err: unknown) => {
              if (activeAudioRef.current === audio) {
                activeAudioRef.current = null;
              }
              const name = err instanceof DOMException ? err.name : '';
              if (name === 'NotAllowedError') {
                resolve('blocked');
              } else {
                resolve('failed');
              }
            });
          }
        });
      } catch {
        return 'failed';
      }
    },
    []
  );

  const speakBrowserQueue = useCallback(
    (
      queue: Array<{ text: string; lang: string; voice: SpeechSynthesisVoice | null }>,
      myId: number,
      onStarted?: () => void,
      onFinished?: () => void
    ) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || queue.length === 0) {
        onFinished?.();
        return;
      }

      const rateValue = speechRateRef.current === 'slow' ? 0.76 : 0.94;

      const speakIndex = (idx: number) => {
        if (requestIdRef.current !== myId) return;
        if (idx >= queue.length) {
          setIsSpeaking(false);
          onFinished?.();
          return;
        }

        const item = queue[idx];
        const utterance = new SpeechSynthesisUtterance(item.text);
        utterance.lang = item.lang;
        if (item.voice) {
          utterance.voice = item.voice;
        }
        utterance.rate = rateValue;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
          if (requestIdRef.current === myId) {
            setIsSpeaking(true);
            setNeedsAutoplayUnlock(false);
            welcomePlayedRef.current = true;
            onStarted?.();
          }
        };
        utterance.onend = () => {
          if (requestIdRef.current === myId) {
            speakIndex(idx + 1);
          }
        };
        utterance.onerror = () => {
          if (requestIdRef.current === myId) {
            speakIndex(idx + 1);
          }
        };

        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utterance);
      };

      speakIndex(0);
    },
    []
  );

  const playText = useCallback(
    (
      msg: GuidanceMessage,
      forcePlay = false,
      options?: { preferNativeKannadaTts?: boolean }
    ) => {
      setMessage(msg);
      if (isMutedRef.current && !forcePlay) {
        return;
      }

      stop();
      const myId = requestIdRef.current;
      const mode = languageModeRef.current;

      const voices =
        typeof window !== 'undefined' && 'speechSynthesis' in window
          ? voicesRef.current.length > 0
            ? voicesRef.current
            : window.speechSynthesis.getVoices()
          : [];
      if (voices.length > 0) {
        voicesRef.current = voices;
      }

      const kannadaVoice = pickVoice(voices, ['kn-in', 'kn']);
      const englishVoice = pickVoice(voices, ['en-in', 'en-gb', 'en-us', 'en']);

      // When native Kannada TTS is requested (e.g. Medicine reminders or Kannada-only mode) and device lacks a local kn-IN voice:
      if (
        (options?.preferNativeKannadaTts || mode === 'kn') &&
        !kannadaVoice &&
        msg.kn.trim()
      ) {
        setIsSpeaking(true);
        void (async () => {
          const cloudOutcome = await playCloudTts(msg.kn.trim(), 'kn', myId);
          if (requestIdRef.current !== myId) return;

          if (cloudOutcome === 'blocked') {
            setIsSpeaking(false);
            setNeedsAutoplayUnlock(true);
            return;
          }

          if (cloudOutcome === 'played') {
            if (mode === 'bilingual' && msg.en.trim()) {
              speakBrowserQueue(
                [{ text: msg.en.trim(), lang: 'en-IN', voice: englishVoice }],
                myId
              );
            } else {
              setIsSpeaking(false);
            }
            return;
          }

          // Fallback to browser synthesis if cloud TTS is in cooldown
          const fallbackQueue: Array<{
            text: string;
            lang: string;
            voice: SpeechSynthesisVoice | null;
          }> = [];
          if (msg.kn.trim()) {
            fallbackQueue.push({ text: msg.kn.trim(), lang: 'kn-IN', voice: null });
          }
          if (mode !== 'kn' && msg.en.trim()) {
            fallbackQueue.push({ text: msg.en.trim(), lang: 'en-IN', voice: englishVoice });
          }
          speakBrowserQueue(fallbackQueue, myId);
        })();
        return;
      }

      const queue: Array<{ text: string; lang: string; voice: SpeechSynthesisVoice | null }> = [];
      if (mode === 'kn') {
        if (msg.kn.trim()) {
          queue.push({ text: msg.kn.trim(), lang: 'kn-IN', voice: kannadaVoice });
        }
      } else if (mode === 'en') {
        if (msg.en.trim()) {
          queue.push({ text: msg.en.trim(), lang: 'en-IN', voice: englishVoice });
        }
      } else {
        if (kannadaVoice && msg.kn.trim()) {
          queue.push({ text: msg.kn.trim(), lang: 'kn-IN', voice: kannadaVoice });
        }
        if (msg.en.trim()) {
          queue.push({ text: msg.en.trim(), lang: 'en-IN', voice: englishVoice });
        }
      }

      if (queue.length === 0) return;

      setIsSpeaking(true);
      speakBrowserQueue(queue, myId);
    },
    [playCloudTts, speakBrowserQueue, stop]
  );

  // Dedicated native Kannada voice playback (used by Medicine cards & Medicine Reminders)
  const speakKannada = useCallback(
    (textKn: string, englishDisplay?: string) => {
      const cleanKn = textKn.trim();
      if (!cleanKn) return;
      setMessage({
        kn: cleanKn,
        en: englishDisplay || cleanKn,
      });

      stop();
      const myId = requestIdRef.current;

      const voices =
        typeof window !== 'undefined' && 'speechSynthesis' in window
          ? voicesRef.current.length > 0
            ? voicesRef.current
            : window.speechSynthesis.getVoices()
          : [];
      if (voices.length > 0) {
        voicesRef.current = voices;
      }

      const kannadaVoice = pickVoice(voices, ['kn-in', 'kn']);
      if (kannadaVoice) {
        setIsSpeaking(true);
        speakBrowserQueue([{ text: cleanKn, lang: 'kn-IN', voice: kannadaVoice }], myId);
        return;
      }

      // No local browser Kannada voice installed -> play crystal-clear native Kannada voice via cached /api/tts!
      setIsSpeaking(true);
      void (async () => {
        const result = await playCloudTts(cleanKn, 'kn', myId);
        if (requestIdRef.current !== myId) return;
        if (result === 'played') {
          setIsSpeaking(false);
          return;
        }
        // Graceful fallback if cloud TTS hits rate limit
        const englishVoice = pickVoice(voices, ['en-in', 'en-gb', 'en-us', 'en']);
        const fallbackQueue: Array<{
          text: string;
          lang: string;
          voice: SpeechSynthesisVoice | null;
        }> = [{ text: cleanKn, lang: 'kn-IN', voice: null }];
        if (englishDisplay) {
          fallbackQueue.push({ text: englishDisplay, lang: 'en-IN', voice: englishVoice });
        }
        speakBrowserQueue(fallbackQueue, myId);
      })();
    },
    [playCloudTts, speakBrowserQueue, stop]
  );

  // Auto-play welcome greeting as soon as Dhvani opens (with automatic first-tap unlock if browser blocks autoplay)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let started = false;
    let checkTimer: number | null = null;

    const attemptAutoWelcome = () => {
      if (welcomePlayedRef.current || isMutedRef.current) return;
      if (!('speechSynthesis' in window)) return;

      const voices =
        voicesRef.current.length > 0
          ? voicesRef.current
          : window.speechSynthesis.getVoices();
      const kannadaVoice = pickVoice(voices, ['kn-in', 'kn']);
      const englishVoice = pickVoice(voices, ['en-in', 'en-gb', 'en-us', 'en']);
      const mode = languageModeRef.current;

      const queue: Array<{ text: string; lang: string; voice: SpeechSynthesisVoice | null }> = [];
      if (mode === 'kn' && DEFAULT_WELCOME.kn) {
        queue.push({ text: DEFAULT_WELCOME.kn, lang: 'kn-IN', voice: kannadaVoice });
      } else if (mode === 'en' && DEFAULT_WELCOME.en) {
        queue.push({ text: DEFAULT_WELCOME.en, lang: 'en-IN', voice: englishVoice });
      } else {
        if (kannadaVoice) {
          queue.push({ text: DEFAULT_WELCOME.kn, lang: 'kn-IN', voice: kannadaVoice });
        }
        queue.push({ text: DEFAULT_WELCOME.en, lang: 'en-IN', voice: englishVoice });
      }

      const myId = requestIdRef.current;
      speakBrowserQueue(queue, myId, () => {
        started = true;
        welcomePlayedRef.current = true;
        setNeedsAutoplayUnlock(false);
      });

      checkTimer = window.setTimeout(() => {
        if (!started && !welcomePlayedRef.current) {
          setIsSpeaking(false);
          setNeedsAutoplayUnlock(true);
        }
      }, 700);
    };

    const launchTimer = window.setTimeout(attemptAutoWelcome, 250);

    // If browser autoplay policy blocked initial playback, play automatically on the very first user gesture
    const handleFirstGesture = () => {
      if (welcomePlayedRef.current || isMutedRef.current) return;
      welcomePlayedRef.current = true;
      setNeedsAutoplayUnlock(false);
      playText(DEFAULT_WELCOME, true);
    };

    window.addEventListener('pointerdown', handleFirstGesture, { once: true, capture: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true, capture: true });

    return () => {
      window.clearTimeout(launchTimer);
      if (checkTimer !== null) window.clearTimeout(checkTimer);
      window.removeEventListener('pointerdown', handleFirstGesture, { capture: true });
      window.removeEventListener('keydown', handleFirstGesture, { capture: true });
    };
  }, [playText, speakBrowserQueue]);

  const replay = useCallback(() => {
    setNeedsAutoplayUnlock(false);
    welcomePlayedRef.current = true;
    playText(message, true);
  }, [message, playText]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stop();
      }
      return next;
    });
  }, [stop]);

  const toggleRate = useCallback(() => {
    setSpeechRate((prev) => (prev === 'normal' ? 'slow' : 'normal'));
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    message,
    isMuted,
    isSpeaking,
    speechRate,
    needsAutoplayUnlock,
    speak: playText,
    speakKannada,
    replay,
    stop,
    toggleMute,
    toggleRate,
  };
}
