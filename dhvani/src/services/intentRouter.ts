import { Contact, NlpResolution } from '../types';
import { resolveCommandFast } from '../utils/fastNlp';

export type IntentContext = 'home' | 'confirm' | 'medicine_alert';

const MEDICINE_TAKEN_TERMS = [
  'taken',
  'took it',
  'i took it',
  'done',
  'yes taken',
  'yes',
  'ತೆಗೆದುಕೊಂಡೆ',
  'ಆಯ್ತು',
  'ತಗೊಂಡೆ',
  'ತಗೊಂಡಿದ್ದೇನೆ',
  'ಹೌದು',
  'aytu',
  'aaytu',
  'tagonde',
  'tegedukonde',
];

const MEDICINE_LATER_TERMS = [
  'later',
  'remind me later',
  'snooze',
  'not now',
  'wait',
  'no',
  'ನಂತರ',
  'ಆಮೇಲೆ',
  'ಸ್ವಲ್ಪ ಹೊತ್ತು ಬಿಟ್ಟು',
  'ಬೇಡ',
  'nantara',
  'aamele',
  'amele',
];

const WHO_CALLED_TODAY_TERMS = [
  'who did i call',
  'who have i called',
  'my calls today',
  'recent calls',
  'call history',
  'call log',
  'ಯಾರಿಗೆ ಕರೆ ಮಾಡಿದೆ',
  'ಇವತ್ತು ಯಾರಿಗೆ ಕರೆ',
  'ಇಂದು ಯಾರಿಗೆ ಕರೆ',
  'ಇತ್ತೀಚಿನ ಕರೆ',
  'yarige call madide',
  'ivattu yarige call',
  'yarige kare madide',
];

const TIME_TERMS = [
  'what time',
  'current time',
  'tell me the time',
  'time is it',
  'time now',
  'time please',
  'ಸಮಯ ಎಷ್ಟು',
  'ಈಗ ಸಮಯ',
  'ಗಂಟೆ ಎಷ್ಟು',
  'ಟೈಮ್ ಎಷ್ಟು',
  'samaya eshtu',
  'iga samaya',
  'gante eshtu',
  'time eshtu',
];

const DATE_TERMS = [
  'what day',
  'what is the date',
  "what's the date",
  'todays date',
  "today's date",
  'which day',
  'day is today',
  'date today',
  'ಯಾವ ವಾರ',
  'ಇವತ್ತು ಯಾವ ವಾರ',
  'ದಿನಾಂಕ ಎಷ್ಟು',
  'ತಾರೀಖು ಎಷ್ಟು',
  'ಇವತ್ತು ದಿನಾಂಕ',
  'ivattu yava vaara',
  'yava vaara',
  'dinanka',
  'tariku',
  'date eshtu',
];

const WEATHER_TERMS = [
  'weather',
  'rain',
  'umbrella',
  'temperature',
  'forecast',
  'hot outside',
  'cold outside',
  'how is it outside',
  'ಮಳೆ ಬರುತ್ತಾ',
  'ಮಳೆ',
  'ಹವಾಮಾನ',
  'ಬಿಸಿಲು',
  'ಚಳಿ',
  'havamana',
  'male barutta',
  'male barutha',
  'bisilu',
];

const MEDICINES_TODAY_TERMS = [
  'what medicines',
  'which medicines',
  'my medicines',
  'my tablets',
  'what pills',
  'medicine reminder',
  'medicines today',
  'medicine today',
  'tablets today',
  'ಔಷಧಿ',
  'ಮಾತ್ರೆ',
  'ಯಾವ ಔಷಧಿ',
  'ಯಾವ ಮಾತ್ರೆ',
  'aushadhi',
  'oushadhi',
  'maatre',
  'matre',
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?"'’‘“”\-_/\\()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasKannada(text: string): boolean {
  return /[\u0C80-\u0CFF]/.test(text);
}

function detectLanguage(text: string): 'kn' | 'en' | 'mixed' {
  const kn = hasKannada(text);
  const en = /[a-zA-Z]/.test(text);
  if (kn && en) return 'mixed';
  if (kn) return 'kn';
  return 'en';
}

function matchesAny(norm: string, raw: string, phrases: string[]): boolean {
  return phrases.some((p) => {
    const np = normalize(p);
    if (!np) return false;
    if (hasKannada(np)) {
      return raw.includes(p) || norm.includes(np);
    }
    if (np.includes(' ')) {
      return norm.includes(np);
    }
    const escaped = np.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i').test(norm);
  });
}

/**
 * Extensible bilingual intent router.
 * Enforces strict priority order:
 *   0. Active alert/confirmation modal contextual replies
 *   1. Calling intents first (contact calls & "Who did I call today?")
 *   2. Time, Date, and Weather intents second
 *   3. Medicine intents third
 * Returns null if ambiguous so the server Gemini NLP can resolve conversational speech.
 */
export function routeIntentLocally(
  transcript: string,
  contacts: Contact[],
  context: IntentContext
): NlpResolution | null {
  const raw = transcript.trim();
  const norm = normalize(raw);
  if (!norm) return null;

  const detectedLanguage = detectLanguage(raw);

  // 0A. Active Medicine Reminder voice replies ("taken / ಆಯ್ತು / ತೆಗೆದುಕೊಂಡೆ" or "later / ನಂತರ")
  if (context === 'medicine_alert') {
    const isLater = matchesAny(norm, raw, MEDICINE_LATER_TERMS);
    const isTaken = matchesAny(norm, raw, MEDICINE_TAKEN_TERMS);

    if (isLater && !isTaken) {
      return {
        intent: 'medicine_later',
        matchedContactId: '',
        confidence: 0.98,
        detectedTerm: 'Later · ನಂತರ',
        detectedLanguage,
        guidanceKn: 'ಸರಿ, 10 ನಿಮಿಷಗಳ ನಂತರ ಮತ್ತೆ ನೆನಪಿಸುತ್ತೇನೆ.',
        guidanceEn: 'Okay, I will remind you again in 10 minutes.',
      };
    }

    if (isTaken && !isLater) {
      return {
        intent: 'medicine_taken',
        matchedContactId: '',
        confidence: 0.98,
        detectedTerm: 'Taken · ತೆಗೆದುಕೊಂಡೆ',
        detectedLanguage,
        guidanceKn: 'ತುಂಬಾ ಒಳ್ಳೆಯದು! ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ.',
        guidanceEn: 'Great job! Marked as taken.',
      };
    }
  }

  // 0B & 1A. Calling intents FIRST (confirm/cancel on confirmation card, or "Who did I call today?", or calling a contact)
  if (matchesAny(norm, raw, WHO_CALLED_TODAY_TERMS)) {
    return {
      intent: 'who_did_i_call',
      matchedContactId: '',
      confidence: 0.96,
      detectedTerm: 'Recent Calls · ಇತ್ತೀಚಿನ ಕರೆ',
      detectedLanguage,
      guidanceKn: 'ಇಂದು ನೀವು ಮಾಡಿದ ಕರೆಗಳನ್ನು ತೋರಿಸುತ್ತಿದ್ದೇನೆ.',
      guidanceEn: 'Showing who you called today.',
    };
  }

  const callMatch = resolveCommandFast(
    raw,
    contacts,
    context === 'confirm' ? 'confirm' : 'home'
  );
  if (callMatch) {
    return callMatch;
  }

  // 2. Time, Date, and Weather intents SECOND
  if (matchesAny(norm, raw, TIME_TERMS) || norm === 'time' || norm === 'ಸಮಯ') {
    return {
      intent: 'ask_time',
      matchedContactId: '',
      confidence: 0.96,
      detectedTerm: 'Time · ಸಮಯ',
      detectedLanguage,
      guidanceKn: 'ಈಗಿನ ಸಮಯ ತೋರಿಸುತ್ತಿದ್ದೇನೆ.',
      guidanceEn: 'Showing the current time.',
    };
  }

  if (matchesAny(norm, raw, DATE_TERMS) || norm === 'date' || norm === 'day' || norm === 'ದಿನಾಂಕ') {
    return {
      intent: 'ask_date',
      matchedContactId: '',
      confidence: 0.96,
      detectedTerm: 'Day & Date · ದಿನಾಂಕ',
      detectedLanguage,
      guidanceKn: 'ಇಂದಿನ ವಾರ ಮತ್ತು ದಿನಾಂಕ ತೋರಿಸುತ್ತಿದ್ದೇನೆ.',
      guidanceEn: 'Showing today’s day and date.',
    };
  }

  if (matchesAny(norm, raw, WEATHER_TERMS)) {
    return {
      intent: 'ask_weather',
      matchedContactId: '',
      confidence: 0.95,
      detectedTerm: 'Weather · ಹವಾಮಾನ',
      detectedLanguage,
      guidanceKn: 'ಇಂದಿನ ಹವಾಮಾನ ನೋಡುತ್ತಿದ್ದೇನೆ.',
      guidanceEn: 'Checking today’s weather.',
    };
  }

  // 3. Medicine intents THIRD
  if (matchesAny(norm, raw, MEDICINES_TODAY_TERMS)) {
    return {
      intent: 'ask_medicines',
      matchedContactId: '',
      confidence: 0.95,
      detectedTerm: 'Medicines · ಔಷಧಿ',
      detectedLanguage,
      guidanceKn: 'ಇಂದಿನ ಔಷಧಿಗಳ ಪಟ್ಟಿ ತೋರಿಸುತ್ತಿದ್ದೇನೆ.',
      guidanceEn: 'Checking your medicines for today.',
    };
  }

  return null;
}
