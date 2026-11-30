import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '12mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Simple in-memory LRU cache for TTS WAV base64 strings so repeated guidance plays immediately
const ttsCache = new Map<string, string>();
const TTS_CACHE_MAX = 80;

function setTtsCache(key: string, value: string) {
  if (ttsCache.size >= TTS_CACHE_MAX) {
    const firstKey = ttsCache.keys().next().value;
    if (firstKey) ttsCache.delete(firstKey);
  }
  ttsCache.set(key, value);
}

interface IncomingContact {
  id: string;
  nameEn: string;
  nameKn: string;
  relationshipEn: string;
  relationshipKn: string;
  quickRole: string;
  phone: string;
  aliases: string[];
}

app.post('/api/nlp/resolve', async (req, res) => {
  try {
    const { transcript, contacts, context = 'home', pendingContactNameEn, pendingContactNameKn } = req.body as {
      transcript?: string;
      contacts?: IncomingContact[];
      context?: 'home' | 'confirm';
      pendingContactNameEn?: string;
      pendingContactNameKn?: string;
    };

    if (!transcript || typeof transcript !== 'string' || !transcript.trim()) {
      res.status(400).json({ error: 'Please speak or enter a command.' });
      return;
    }

    const safeContacts = Array.isArray(contacts) ? contacts : [];
    const ai = getGeminiClient();

    const contactSummary = safeContacts
      .map(
        (c) =>
          `- id: "${c.id}" | Name: ${c.nameEn} (${c.nameKn}) | Relationship: ${c.relationshipEn} (${c.relationshipKn}) | Role: ${c.quickRole} | Aliases: ${c.aliases.join(', ')}`
      )
      .join('\n');

    const systemInstruction = `You are the bilingual Kannada + English voice intent engine for "Dhvani", a senior-friendly voice assistant app.
Your job is to understand natural spoken Kannada (Kannada script), Romanized Kannada / Kanglish, English, and mixed speech.

STRICT INTENT ROUTING PRIORITY:
1. ACTIVE MODAL REPLIES (if applicable):
   - When context is "confirm" (confirming a call to ${pendingContactNameEn || 'a contact'}): affirmations ("yes/ಹೌದು/ಸರಿ/call") => "confirm_call"; declines ("no/ಬೇಡ/cancel/ರದ್ದು") => "cancel_call".
   - When context is "medicine_alert": affirmations ("taken/ಆಯ್ತು/ತೆಗೆದುಕೊಂಡೆ/yes") => "medicine_taken"; snooze ("later/ನಂತರ/snooze") => "medicine_later".
2. CALLING INTENTS FIRST:
   - Asking who they called today ("Who did I call today?", "ಇವತ್ತು ಯಾರಿಗೆ ಕರೆ ಮಾಡಿದೆ?", "recent calls") => intent = "who_did_i_call".
   - Calling any person/relationship from the contact list (Son/ಮಗ, Daughter/ಮಗಳು, Doctor/ವೈದ್ಯರು, Emergency/ತುರ್ತು/108/112, Granddaughter/ಮೊಮ್ಮಗಳು, Neighbor/ಪಕ್ಕದ ಮನೆ, or any name/alias) => intent = "call_contact" + matchedContactId.
3. TIME, DATE, AND WEATHER INTENTS SECOND:
   - Asking time ("What time is it?", "ಈಗ ಸಮಯ ಎಷ್ಟು?", "gante eshtu") => intent = "ask_time".
   - Asking day/date ("What day is today?", "ಇವತ್ತು ಯಾವ ವಾರ?", "What's the date?", "ದಿನಾಂಕ ಎಷ್ಟು") => intent = "ask_date".
   - Asking weather ("How's the weather?", "ಇವತ್ತು ಮಳೆ ಬರುತ್ತಾ?", "rain", "temperature") => intent = "ask_weather".
4. MEDICINE INTENTS THIRD:
   - Asking what medicines/tablets to take today ("What medicines do I take today?", "ಇವತ್ತು ಯಾವ ಔಷಧಿ?") => intent = "ask_medicines".
5. Otherwise set intent = "unknown" with a warm, reassuring bilingual retry message.

Always provide warm, short, polite guidance in BOTH Kannada (guidanceKn) and English (guidanceEn).`;

    const userPrompt = `Current screen context: ${context}
${context === 'confirm' ? `Pending confirmation contact: ${pendingContactNameEn} (${pendingContactNameKn})` : ''}
Available contacts:
${contactSummary}

User utterance: "${transcript.trim()}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: userPrompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intent: {
              type: Type.STRING,
              description:
                'One of: call_contact, confirm_call, cancel_call, who_did_i_call, ask_time, ask_date, ask_weather, ask_medicines, medicine_taken, medicine_later, unknown',
            },
            matchedContactId: {
              type: Type.STRING,
              description: 'The exact id of the matched contact from the list, or empty string if none.',
            },
            confidence: {
              type: Type.NUMBER,
              description: 'Confidence score from 0.0 to 1.0',
            },
            detectedTerm: {
              type: Type.STRING,
              description: 'The relationship or name phrase recognized from the utterance, e.g. "ಮಗ · Son" or "Dr. Ramesh".',
            },
            detectedLanguage: {
              type: Type.STRING,
              description: 'One of: kn, en, mixed',
            },
            guidanceKn: {
              type: Type.STRING,
              description: 'Clear, polite Kannada spoken prompt for the senior user.',
            },
            guidanceEn: {
              type: Type.STRING,
              description: 'Clear, polite English spoken prompt for the senior user.',
            },
          },
          required: [
            'intent',
            'matchedContactId',
            'confidence',
            'detectedTerm',
            'detectedLanguage',
            'guidanceKn',
            'guidanceEn',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err: unknown) {
    console.error('NLP resolve error:', err);
    const message = err instanceof Error ? err.message : 'Unable to process voice command.';
    res.status(500).json({
      error: message,
      guidanceKn: 'ಕ್ಷಮಿಸಿ, ನಿಮ್ಮ ಧ್ವನಿ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ.',
      guidanceEn: 'Sorry, I could not understand that right now. Please try again or tap a contact button.',
    });
  }
});

app.post('/api/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType = 'audio/webm', languageHint = 'bilingual' } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      languageHint?: string;
    };

    if (!audioBase64) {
      res.status(400).json({ error: 'No audio data provided.' });
      return;
    }

    const ai = getGeminiClient();
    const hintInstruction =
      languageHint === 'kn'
        ? 'Transcribe this spoken voice command accurately in Kannada (or English if spoken in English). Return ONLY the spoken transcript text with no extra commentary. If there is only silence or noise, return an empty string.'
        : languageHint === 'en'
          ? 'Transcribe this spoken voice command accurately in English (or Kannada if spoken in Kannada). Return ONLY the spoken transcript text with no extra commentary. If there is only silence or noise, return an empty string.'
          : 'Transcribe this spoken voice command accurately. The speaker may speak Kannada, English, or a mix of both. Preserve Kannada words in Kannada script when spoken in Kannada, and English words in English. Return ONLY the spoken transcript text. If there is only silence or noise, return an empty string.';

    const audioContents = {
      parts: [
        {
          inlineData: {
            mimeType,
            data: audioBase64,
          },
        },
        { text: hintInstruction },
      ],
    };

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: audioContents,
      });
    } catch (primaryErr: unknown) {
      const msg = primaryErr instanceof Error ? primaryErr.message : '';
      if (msg.includes('404') || msg.includes('NOT_FOUND')) {
        response = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: audioContents,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          },
        });
      } else {
        throw primaryErr;
      }
    }

    const transcript = (response.text ?? '').trim();
    res.json({ transcript });
  } catch (err: unknown) {
    console.error('Transcription error:', err);
    const message = err instanceof Error ? err.message : 'Audio transcription failed.';
    res.status(500).json({ error: message });
  }
});

// Single-hop multimodal voice command: transcribes Kannada/English audio AND resolves contact intent in ONE fast call
app.post('/api/voice/command', async (req, res) => {
  try {
    const {
      audioBase64,
      mimeType = 'audio/wav',
      contacts,
      context = 'home',
      languageHint = 'bilingual',
      pendingContactNameEn,
      pendingContactNameKn,
    } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      contacts?: IncomingContact[];
      context?: 'home' | 'confirm';
      languageHint?: string;
      pendingContactNameEn?: string;
      pendingContactNameKn?: string;
    };

    if (!audioBase64) {
      res.status(400).json({ error: 'No audio data provided.' });
      return;
    }

    const safeContacts = Array.isArray(contacts) ? contacts : [];
    const ai = getGeminiClient();

    const contactSummary = safeContacts
      .map(
        (c) =>
          `- id: "${c.id}" | Name: ${c.nameEn} (${c.nameKn}) | Relationship: ${c.relationshipEn} (${c.relationshipKn}) | Role: ${c.quickRole} | Aliases: ${c.aliases.join(', ')}`
      )
      .join('\n');

    const systemInstruction = `You are the bilingual Kannada + English voice engine for "Dhvani", a senior-friendly calling and care app.
Listen carefully to the user's audio recording. They may speak Kannada, English, or a mix of both (Kanglish).
CRITICAL RULE: NEVER guess, invent, or hallucinate words if the audio is silent, contains only background noise, or has no clear human voice. If you do not clearly hear a human speaking, you MUST return transcript: "", intent: "unknown", matchedContactId: "", confidence: 0.
1. Transcribe ONLY the actual spoken human words you clearly hear in "transcript" (use Kannada script for Kannada speech, English for English speech).
2. Classify intent in STRICT PRIORITY ORDER:
   - If context is "confirm" (confirming call to ${pendingContactNameEn || 'a contact'}): affirmations ("yes/ಹೌದು/ಸರಿ/call") => "confirm_call"; declines ("no/ಬೇಡ/cancel/ರದ್ದು") => "cancel_call".
   - If context is "medicine_alert": affirmations ("taken/ಆಯ್ತು/ತೆಗೆದುಕೊಂಡೆ/yes") => "medicine_taken"; snooze ("later/ನಂತರ/snooze") => "medicine_later".
   - CALLING INTENTS FIRST:
     * "Who did I call today?" / "ಇವತ್ತು ಯಾರಿಗೆ ಕರೆ ಮಾಡಿದೆ?" => intent = "who_did_i_call".
     * Calling Son/ಮಗ, Daughter/ಮಗಳು, Doctor/ವೈದ್ಯರು, Emergency/ತುರ್ತು/108/112, Granddaughter/ಮೊಮ್ಮಗಳು, Neighbor/ಪಕ್ಕದ ಮನೆ, or any contact name/alias => intent = "call_contact" + matchedContactId.
   - TIME, DATE, WEATHER INTENTS SECOND:
     * Asking time ("What time is it?", "ಈಗ ಸಮಯ ಎಷ್ಟು?") => intent = "ask_time".
     * Asking day/date ("What day is today?", "ಇವತ್ತು ಯಾವ ವಾರ?", "What's the date?") => intent = "ask_date".
     * Asking weather ("How's the weather?", "ಇವತ್ತು ಮಳೆ ಬರುತ್ತಾ?") => intent = "ask_weather".
   - MEDICINE INTENTS THIRD:
     * Asking today's medicines ("What medicines do I take today?", "ಇವತ್ತು ಯಾವ ಔಷಧಿ?") => intent = "ask_medicines".
3. Provide warm, short, polite guidance in BOTH Kannada (guidanceKn) and English (guidanceEn).`;

    const promptText = `Screen context: ${context}
Language preference: ${languageHint}
${context === 'confirm' ? `Pending confirmation contact: ${pendingContactNameEn} (${pendingContactNameKn})` : ''}
Available contacts:
${contactSummary}

Listen to the attached audio and return the JSON result.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          { text: promptText },
        ],
      },
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcript: {
              type: Type.STRING,
              description: 'Exact spoken words heard in the audio, or empty string if only silence.',
            },
            intent: {
              type: Type.STRING,
              description:
                'One of: call_contact, confirm_call, cancel_call, who_did_i_call, ask_time, ask_date, ask_weather, ask_medicines, medicine_taken, medicine_later, unknown',
            },
            matchedContactId: {
              type: Type.STRING,
              description: 'Matched contact id from the list, or empty string if none.',
            },
            confidence: {
              type: Type.NUMBER,
              description: 'Confidence score from 0.0 to 1.0',
            },
            detectedTerm: {
              type: Type.STRING,
              description: 'Recognized relationship or name phrase.',
            },
            detectedLanguage: {
              type: Type.STRING,
              description: 'One of: kn, en, mixed',
            },
            guidanceKn: {
              type: Type.STRING,
              description: 'Short, warm Kannada prompt for the senior user.',
            },
            guidanceEn: {
              type: Type.STRING,
              description: 'Short, warm English prompt for the senior user.',
            },
          },
          required: [
            'transcript',
            'intent',
            'matchedContactId',
            'confidence',
            'detectedTerm',
            'detectedLanguage',
            'guidanceKn',
            'guidanceEn',
          ],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err: unknown) {
    console.error('Voice command error:', err);
    const message = err instanceof Error ? err.message : 'Unable to process voice audio.';
    res.status(500).json({
      error: message,
      guidanceKn: 'ಕ್ಷಮಿಸಿ, ನಿಮ್ಮ ಧ್ವನಿ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ಚಿತ್ರ ಒತ್ತಿ.',
      guidanceEn: 'Sorry, I could not hear that clearly. Please try again or tap a family button.',
    });
  }
});

let ttsQuotaCooldownUntil = 0;

app.post('/api/tts', async (req, res) => {
  try {
    const {
      text,
      rate = 'normal',
      lang = 'bilingual',
    } = req.body as {
      text?: string;
      rate?: 'slow' | 'normal';
      lang?: 'kn' | 'en' | 'bilingual';
    };
    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Text is required for audio guidance.' });
      return;
    }

    const cleanText = text.trim().slice(0, 480);
    const cacheKey = `${lang}|${rate}|${cleanText}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
      return;
    }

    if (Date.now() < ttsQuotaCooldownUntil) {
      res.status(429).json({
        error: 'Cloud voice quota temporarily reached; using local browser voice guidance.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const paceLabel = rate === 'slow' ? 'slowly, warmly, gently, and very clearly' : 'warmly, calmly, and clearly';
    const promptText =
      lang === 'kn'
        ? `Speak ${paceLabel} in natural, authentic Karnataka Kannada for an elderly listener. Read only this exact Kannada text aloud: ${cleanText}`
        : `Speak ${paceLabel} for an elderly Indian listener. Read only this exact text aloud: ${cleanText}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: promptText,
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      res.status(502).json({ error: 'Audio synthesis returned empty data.' });
      return;
    }

    setTtsCache(cacheKey, base64Audio);
    res.json({ audioBase64: base64Audio, mimeType: 'audio/wav', cached: false });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to generate audio guidance.';
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      ttsQuotaCooldownUntil = Date.now() + 60_000;
      res.status(429).json({
        error: 'Voice synthesis rate limit reached. Falling back to device speech.',
      });
      return;
    }
    console.error('TTS error:', message);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Dhvani server running on http://0.0.0.0:${port}`);
  });
}

startServer();
