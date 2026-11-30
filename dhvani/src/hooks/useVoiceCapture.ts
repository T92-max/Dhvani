import { useCallback, useEffect, useRef, useState } from 'react';
import { LanguageMode, VoiceProvider } from '../types';
import { encodePcmToWavBase64 } from '../utils/wavEncoder';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export interface VoiceCaptureOptions {
  provider: VoiceProvider;
  languageMode: LanguageMode;
  onAudioCaptured: (wavBase64: string, mimeType: string) => void;
  onTextTranscript: (transcript: string) => void;
  onDictationFocusRequest?: () => void;
  onBeforeStart?: () => void;
}

const IDLE_BARS = [18, 26, 36, 26, 18];

export function useVoiceCapture({
  provider,
  languageMode,
  onAudioCaptured,
  onTextTranscript,
  onDictationFocusRequest,
  onBeforeStart,
}: VoiceCaptureOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isVoiceDetected, setIsVoiceDetected] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<{ kn: string; en: string } | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>(IDLE_BARS);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const silentGainRef = useRef<GainNode | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const waveAnimRef = useRef<number | null>(null);

  const pcmChunksRef = useRef<Float32Array[]>([]);
  const sampleRateRef = useRef<number>(48000);
  const isRecordingRef = useRef<boolean>(false);
  const maxTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const hasSpokenRef = useRef<boolean>(false);
  const maxPeakRef = useRef<number>(0);
  const lastVoiceTimeRef = useRef<number>(0);
  const lastUiUpdateRef = useRef<number>(0);
  const abortedRef = useRef<boolean>(false);
  const latestWebSpeechRef = useRef<string>('');
  const webSpeechDeliveredRef = useRef<boolean>(false);

  const providerRef = useRef(provider);
  const languageModeRef = useRef(languageMode);
  const onAudioCapturedRef = useRef(onAudioCaptured);
  const onTextTranscriptRef = useRef(onTextTranscript);
  const onDictationFocusRef = useRef(onDictationFocusRequest);
  const onBeforeStartRef = useRef(onBeforeStart);

  useEffect(() => {
    providerRef.current = provider;
  }, [provider]);

  useEffect(() => {
    languageModeRef.current = languageMode;
  }, [languageMode]);

  useEffect(() => {
    onAudioCapturedRef.current = onAudioCaptured;
  }, [onAudioCaptured]);

  useEffect(() => {
    onTextTranscriptRef.current = onTextTranscript;
  }, [onTextTranscript]);

  useEffect(() => {
    onDictationFocusRef.current = onDictationFocusRequest;
  }, [onDictationFocusRequest]);

  useEffect(() => {
    onBeforeStartRef.current = onBeforeStart;
  }, [onBeforeStart]);

  const teardownAudio = useCallback(() => {
    if (maxTimerRef.current !== null) {
      window.clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    if (waveAnimRef.current !== null) {
      window.clearInterval(waveAnimRef.current);
      waveAnimRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceRef.current = null;
    }
    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect();
      } catch {
        // ignore
      }
      silentGainRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setAudioLevels(IDLE_BARS);
  }, []);

  const finishPcmRecording = useCallback(
    (discard = false) => {
      if (!isRecordingRef.current) return;
      isRecordingRef.current = false;

      const chunks = pcmChunksRef.current;
      const sampleRate = sampleRateRef.current;
      const durationMs = Date.now() - startTimeRef.current;
      const recordedPeak = maxPeakRef.current;
      pcmChunksRef.current = [];
      maxPeakRef.current = 0;

      teardownAudio();
      setIsListening(false);
      setIsVoiceDetected(false);

      if (discard || chunks.length === 0 || durationMs < 250) {
        if (!discard) {
          setErrorMessage({
            kn: 'ಧ್ವನಿ ತುಂಬಾ ಚಿಕ್ಕದಾಗಿತ್ತು. ದಯವಿಟ್ಟು ನೀಲಿ ಬಟನ್ ಒತ್ತಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.',
            en: 'Recording was too short. Tap the blue button, speak clearly, then pause or tap Stop.',
          });
        }
        return;
      }

      if (recordedPeak < 0.015) {
        setErrorMessage({
          kn: 'ಮೈಕ್ರೋಫೋನ್‌ನಿಂದ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮೈಕ್ ಆನ್ ಇದೆಯೇ ಪರಿಶೀಲಿಸಿ, ಮತ್ತೆ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.',
          en: 'No sound came through your microphone. Check that your mic is unmuted and speak clearly, or tap a quick phrase.',
        });
        return;
      }

      const wavBase64 = encodePcmToWavBase64(chunks, sampleRate, 16000);
      if (!wavBase64) {
        setErrorMessage({
          kn: 'ಧ್ವನಿ ದಾಖಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
          en: 'Could not capture audio. Please try again.',
        });
        return;
      }

      onAudioCapturedRef.current(wavBase64, 'audio/wav');
    },
    [teardownAudio]
  );

  const stopListening = useCallback(() => {
    abortedRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }
    if (isRecordingRef.current) {
      finishPcmRecording(false);
    } else {
      teardownAudio();
      setIsListening(false);
      setIsVoiceDetected(false);
    }
  }, [finishPcmRecording, teardownAudio]);

  const cancelListening = useCallback(() => {
    abortedRef.current = true;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (isRecordingRef.current) {
      finishPcmRecording(true);
    } else {
      teardownAudio();
      setIsListening(false);
      setIsVoiceDetected(false);
    }
  }, [finishPcmRecording, teardownAudio]);

  const startPcmCapture = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorMessage({
        kn: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮೈಕ್ರೋಫೋನ್ ಬೆಂಬಲವಿಲ್ಲ. ಕೆಳಗಿನ ಉದಾಹರಣೆ ಒತ್ತಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
        en: 'Microphone is not supported in this browser. Tap a quick phrase or family photo below.',
      });
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      setErrorMessage({
        kn: 'ಆಡಿಯೋ ವ್ಯವಸ್ಥೆ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗಿನ ಕುಟುಂಬದ ಚಿತ್ರ ಒತ್ತಿ ಕರೆ ಮಾಡಿ.',
        en: 'Audio capture is unavailable here. Please tap a family button below.',
      });
      return;
    }

    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      setIsListening(true);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });

      if (abortedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        ctx.close().catch(() => {});
        audioCtxRef.current = null;
        return;
      }

      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      streamRef.current = stream;
      sampleRateRef.current = ctx.sampleRate || 48000;
      pcmChunksRef.current = [];
      startTimeRef.current = Date.now();
      hasSpokenRef.current = false;
      maxPeakRef.current = 0;
      lastVoiceTimeRef.current = Date.now();
      isRecordingRef.current = true;

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;

      sourceRef.current = source;
      processorRef.current = processor;
      silentGainRef.current = silentGain;

      processor.onaudioprocess = (event: AudioProcessingEvent) => {
        if (!isRecordingRef.current) return;

        const input = event.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        pcmChunksRef.current.push(copy);

        let sumSq = 0;
        let peak = 0;
        for (let i = 0; i < input.length; i++) {
          const v = Math.abs(input[i]);
          if (v > peak) peak = v;
          sumSq += input[i] * input[i];
        }
        if (peak > maxPeakRef.current) {
          maxPeakRef.current = peak;
        }
        const rms = Math.sqrt(sumSq / input.length);
        const now = Date.now();

        const speakingNow = rms > 0.011 || peak > 0.038;
        if (speakingNow) {
          if (!hasSpokenRef.current) {
            hasSpokenRef.current = true;
            setIsVoiceDetected(true);
          }
          lastVoiceTimeRef.current = now;
        }

        if (
          hasSpokenRef.current &&
          now - startTimeRef.current > 1100 &&
          now - lastVoiceTimeRef.current > 1150
        ) {
          finishPcmRecording(false);
          return;
        }

        if (now - lastUiUpdateRef.current > 65) {
          lastUiUpdateRef.current = now;
          const base = Math.min(100, Math.max(16, Math.round(rms * 580) + 16));
          setAudioLevels([
            Math.max(16, Math.round(base * 0.68)),
            Math.max(18, Math.round(base * 0.9)),
            Math.min(100, Math.round(base * 1.1)),
            Math.max(18, Math.round(base * 0.88)),
            Math.max(16, Math.round(base * 0.65)),
          ]);
        }
      };

      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(ctx.destination);

      maxTimerRef.current = window.setTimeout(() => {
        if (isRecordingRef.current) {
          finishPcmRecording(false);
        }
      }, 7500);
    } catch (err: unknown) {
      teardownAudio();
      isRecordingRef.current = false;
      setIsListening(false);
      setIsVoiceDetected(false);

      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setErrorMessage({
          kn: 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಮೇಲ್ಭಾಗದ ಲಾಕ್/ಮೈಕ್ ಐಕಾನ್ ಒತ್ತಿ ಅನುಮತಿ ನೀಡಿ, ಅಥವಾ ಕೆಳಗಿನ ಉದಾಹರಣೆ ಒತ್ತಿ.',
          en: 'Microphone permission is blocked. Allow mic access in your browser address bar, or tap a quick phrase below.',
        });
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setErrorMessage({
          kn: 'ಈ ಸಾಧನದಲ್ಲಿ ಮೈಕ್ರೋಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ. ಕೆಳಗಿನ ಕುಟುಂಬದ ಚಿತ್ರ ಒತ್ತಿ ಕರೆ ಮಾಡಿ.',
          en: 'No microphone was detected on this device. Tap a quick phrase or family photo below.',
        });
      } else {
        setErrorMessage({
          kn: 'ಮೈಕ್ರೋಫೋನ್ ತೆರೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ಚಿತ್ರ ಒತ್ತಿ.',
          en: 'Could not open the microphone. Please try again or tap a family photo below.',
        });
      }
    }
  }, [finishPcmRecording, teardownAudio]);

  const startWebSpeechCapture = useCallback(async () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      await startPcmCapture();
      return;
    }

    try {
      latestWebSpeechRef.current = '';
      webSpeechDeliveredRef.current = false;
      setIsListening(true);

      waveAnimRef.current = window.setInterval(() => {
        setAudioLevels([
          24 + Math.round(Math.random() * 50),
          35 + Math.round(Math.random() * 55),
          45 + Math.round(Math.random() * 50),
          35 + Math.round(Math.random() * 55),
          24 + Math.round(Math.random() * 50),
        ]);
      }, 130);

      const rec = new Ctor();
      recognitionRef.current = rec;
      rec.lang = languageModeRef.current === 'en' ? 'en-IN' : 'kn-IN';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) finalText += text;
          else interim += text;
        }
        const combined = (finalText || interim).trim();
        if (combined) {
          latestWebSpeechRef.current = combined;
          setIsVoiceDetected(true);
        }
        setInterimTranscript(interim.trim());
        if (finalText.trim() && !webSpeechDeliveredRef.current) {
          webSpeechDeliveredRef.current = true;
          const cleaned = finalText.trim();
          setFinalTranscript(cleaned);
          setInterimTranscript('');
          try {
            rec.stop();
          } catch {
            // ignore
          }
          onTextTranscriptRef.current(cleaned);
        }
      };

      rec.onerror = (ev: SpeechRecognitionErrorEventLike) => {
        teardownAudio();
        setIsListening(false);
        setIsVoiceDetected(false);
        if (ev.error === 'not-allowed') {
          setErrorMessage({
            kn: 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ಬೇಕಾಗಿದೆ. ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ಕೆಳಗಿನ ಉದಾಹರಣೆ ಒತ್ತಿ.',
            en: 'Microphone permission is needed. Please allow access or tap a quick phrase.',
          });
        } else {
          // Gracefully fall back to PCM WAV capture if Web Speech API fails in iframe
          void startPcmCapture();
        }
      };

      rec.onend = () => {
        teardownAudio();
        setIsListening(false);
        setIsVoiceDetected(false);
        if (!webSpeechDeliveredRef.current && latestWebSpeechRef.current.trim()) {
          webSpeechDeliveredRef.current = true;
          const captured = latestWebSpeechRef.current.trim();
          setFinalTranscript(captured);
          setInterimTranscript('');
          onTextTranscriptRef.current(captured);
        }
      };

      rec.start();
    } catch {
      teardownAudio();
      await startPcmCapture();
    }
  }, [startPcmCapture, teardownAudio]);

  const startListening = useCallback(async () => {
    if (isRecordingRef.current || recognitionRef.current) {
      stopListening();
      return;
    }

    abortedRef.current = false;
    setErrorMessage(null);
    setInterimTranscript('');
    setFinalTranscript('');
    setIsVoiceDetected(false);
    onBeforeStartRef.current?.();

    const activeProvider = providerRef.current;

    if (activeProvider === 'keyboard_dictation') {
      // Wispr Flow / OS Keyboard Dictation mode: focus the large dictation box cleanly
      onDictationFocusRef.current?.();
      return;
    }

    if (activeProvider === 'web_speech') {
      await startWebSpeechCapture();
      return;
    }

    await startPcmCapture();
  }, [startPcmCapture, startWebSpeechCapture, stopListening]);

  const setManualTranscript = useCallback((text: string) => {
    setErrorMessage(null);
    setInterimTranscript('');
    setFinalTranscript(text);
  }, []);

  const clearTranscript = useCallback(() => {
    setInterimTranscript('');
    setFinalTranscript('');
    setErrorMessage(null);
  }, []);

  useEffect(() => {
    return () => {
      abortedRef.current = true;
      isRecordingRef.current = false;
      teardownAudio();
    };
  }, [teardownAudio]);

  return {
    isListening,
    isVoiceDetected,
    interimTranscript,
    finalTranscript,
    errorMessage,
    audioLevels,
    startListening,
    stopListening,
    cancelListening,
    setManualTranscript,
    clearTranscript,
  };
}
