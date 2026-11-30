import { Contact, NlpResolution, QuickRole } from '../types';

const CONFIRM_TERMS = [
  'yes',
  'yeah',
  'yep',
  'ok',
  'okay',
  'sure',
  'call',
  'call now',
  'dial',
  'confirm',
  'go ahead',
  'proceed',
  'do it',
  'ಹೌದು',
  'ಹೂಂ',
  'ಸರಿ',
  'ಕರೆ ಮಾಡಿ',
  'ಕಾಲ್ ಮಾಡು',
  'ಕಾಲ್ ಮಾಡಿ',
  'ಫೋನ್ ಮಾಡು',
  'ಮಾಡು',
  'ಮಾಡಿ',
  'haudu',
  'howdu',
  'sari',
  'maadu',
  'maadi',
  'haku',
];

const CANCEL_TERMS = [
  'no',
  'nope',
  'cancel',
  'stop',
  'abort',
  'wrong',
  'back',
  "don't",
  'dont',
  'not now',
  'ಬೇಡ',
  'ಇಲ್ಲ',
  'ರದ್ದು',
  'ರದ್ದುಮಾಡಿ',
  'ನಿಲ್ಲಿಸು',
  'ನಿಲ್ಲಿಸಿ',
  'ತಪ್ಪು',
  'beda',
  'illa',
  'raddu',
];

const ROLE_KEYWORDS: Record<Exclude<QuickRole, 'other'>, string[]> = {
  son: [
    'son',
    'my son',
    'beta',
    'maga',
    'maganige',
    'magana',
    'magan',
    'ಮಗ',
    'ಮಗನಿಗೆ',
    'ಮಗನ',
    'ಮಗಂಗೆ',
  ],
  daughter: [
    'daughter',
    'my daughter',
    'beti',
    'magalu',
    'magalige',
    'magala',
    'magal',
    'ಮಗಳು',
    'ಮಗಳಿಗೆ',
    'ಮಗಳ',
    'ಮಗಳ್ಗೆ',
  ],
  doctor: [
    'doctor',
    'doc',
    'physician',
    'clinic',
    'hospital',
    'medicine',
    'tablet',
    'vaidyaru',
    'vaidya',
    'daaktar',
    'daktar',
    'ವೈದ್ಯರು',
    'ವೈದ್ಯರಿಗೆ',
    'ಡಾಕ್ಟರ್',
    'ಡಾಕ್ಟರಿಗೆ',
    'ಡಾಕ್ಟರ್‌ಗೆ',
    'ಆಸ್ಪತ್ರೆ',
  ],
  emergency: [
    'emergency',
    'ambulance',
    '108',
    '112',
    'police',
    'urgent',
    'sos',
    'help me',
    'thurtu',
    'turtu',
    'sahaya',
    'ತುರ್ತು',
    'ತುರ್ತು ಸಹಾಯ',
    'ಆಂಬ್ಯುಲೆನ್ಸ್',
    'ಸಹಾಯ',
    'ಅಪಾಯ',
  ],
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?"'’‘“”\-_/\\()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasKannadaScript(text: string): boolean {
  return /[\u0C80-\u0CFF]/.test(text);
}

function hasLatinScript(text: string): boolean {
  return /[a-zA-Z]/.test(text);
}

function detectLanguage(text: string): 'kn' | 'en' | 'mixed' {
  const kn = hasKannadaScript(text);
  const en = hasLatinScript(text);
  if (kn && en) return 'mixed';
  if (kn) return 'kn';
  return 'en';
}

function containsTerm(normalizedUtterance: string, rawUtterance: string, term: string): boolean {
  const normTerm = normalize(term);
  if (!normTerm) return false;
  if (hasKannadaScript(normTerm)) {
    return rawUtterance.includes(term) || normalizedUtterance.includes(normTerm);
  }
  const escaped = normTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordRegex = new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i');
  return wordRegex.test(normalizedUtterance);
}

function buildContactGuidance(contact: Contact): { kn: string; en: string } {
  if (contact.quickRole === 'emergency') {
    return {
      kn: 'ತುರ್ತು ಸಹಾಯ 108 ಕ್ಕೆ ಕರೆ ಮಾಡಬೇಕೇ? ಖಚಿತಪಡಿಸಲು ಕೆಂಪು ಬಟನ್ ಒತ್ತಿ.',
      en: 'Do you want to call Emergency 108? Tap Call 108 to confirm, or tap Cancel.',
    };
  }
  return {
    kn: `ನಿಮ್ಮ ${contact.relationshipKn} ${contact.nameKn} ಅವರಿಗೆ ಕರೆ ಮಾಡಬೇಕೇ? ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.`,
    en: `Do you want to call your ${contact.relationshipEn}, ${contact.nameEn}? Tap the green button to confirm.`,
  };
}

/**
 * Instant (<2ms) local bilingual Kannada/Kanglish/English matcher.
 * Returns a full NlpResolution if there is a clear, unambiguous match;
 * returns null for complex or ambiguous sentences so the server Gemini NLP resolves them.
 */
export function resolveCommandFast(
  transcript: string,
  contacts: Contact[],
  context: 'home' | 'confirm'
): NlpResolution | null {
  const raw = transcript.trim();
  const norm = normalize(raw);
  if (!norm) return null;

  const detectedLanguage = detectLanguage(raw);

  // Fast confirmation / cancellation while Confirmation Card is open
  if (context === 'confirm') {
    const isCancel = CANCEL_TERMS.some((t) => containsTerm(norm, raw, t));
    const isConfirm = CONFIRM_TERMS.some((t) => containsTerm(norm, raw, t));

    if (isCancel && !isConfirm) {
      return {
        intent: 'cancel_call',
        matchedContactId: '',
        confidence: 0.98,
        detectedTerm: detectedLanguage === 'kn' ? 'ಬೇಡ · Cancel' : 'Cancel',
        detectedLanguage,
        guidanceKn: 'ಕರೆ ರದ್ದು ಮಾಡಲಾಗಿದೆ.',
        guidanceEn: 'Call cancelled.',
      };
    }

    if (isConfirm && !isCancel) {
      return {
        intent: 'confirm_call',
        matchedContactId: '',
        confidence: 0.98,
        detectedTerm: detectedLanguage === 'kn' ? 'ಹೌದು · Confirm' : 'Confirm',
        detectedLanguage,
        guidanceKn: 'ಕರೆ ಮಾಡಲಾಗುತ್ತಿದೆ.',
        guidanceEn: 'Calling now.',
      };
    }
  }

  // Score each contact against names, relationships, aliases, and role stems
  let bestContact: Contact | null = null;
  let bestScore = 0;
  let bestTerm = '';
  let secondBestScore = 0;

  for (const contact of contacts) {
    let score = 0;
    let matchedTerm = '';

    // 1. Exact full name match (EN or KN)
    if (containsTerm(norm, raw, contact.nameEn)) {
      score = Math.max(score, 100);
      matchedTerm = contact.nameEn;
    }
    if (contact.nameKn && containsTerm(norm, raw, contact.nameKn)) {
      score = Math.max(score, 100);
      matchedTerm = contact.nameKn;
    }

    // 2. First name match (skip short honorifics like "Dr.")
    const firstEn = contact.nameEn
      .replace(/^dr\.?\s+/i, '')
      .split(' ')
      .find((part) => part.length >= 3);
    if (firstEn && containsTerm(norm, raw, firstEn)) {
      score = Math.max(score, 92);
      matchedTerm = matchedTerm || firstEn;
    }

    const firstKn = contact.nameKn
      .replace(/^ಡಾ\.?\s*/, '')
      .split(' ')
      .find((part) => part.length >= 2);
    if (firstKn && containsTerm(norm, raw, firstKn)) {
      score = Math.max(score, 92);
      matchedTerm = matchedTerm || firstKn;
    }

    // 3. Explicit aliases
    for (const alias of contact.aliases) {
      if (containsTerm(norm, raw, alias)) {
        const aliasScore = alias.length >= 4 ? 88 : 82;
        if (aliasScore > score) {
          score = aliasScore;
          matchedTerm = alias;
        }
      }
    }

    // 4. Relationship label match
    if (containsTerm(norm, raw, contact.relationshipEn)) {
      score = Math.max(score, 86);
      matchedTerm = matchedTerm || contact.relationshipEn;
    }
    if (contact.relationshipKn && containsTerm(norm, raw, contact.relationshipKn)) {
      score = Math.max(score, 86);
      matchedTerm = matchedTerm || contact.relationshipKn;
    }

    // 5. Built-in bilingual relationship stems for primary quick roles
    if (contact.quickRole !== 'other') {
      const stems = ROLE_KEYWORDS[contact.quickRole];
      for (const stem of stems) {
        if (containsTerm(norm, raw, stem)) {
          if (90 > score) {
            score = 90;
            matchedTerm = `${contact.relationshipKn} · ${contact.relationshipEn}`;
          }
        }
      }
    }

    if (score > bestScore) {
      secondBestScore = bestScore;
      bestScore = score;
      bestContact = contact;
      bestTerm = matchedTerm;
    } else if (score > secondBestScore) {
      secondBestScore = score;
    }
  }

  // Only return instant match if confident and clearly distinct from runner-up
  if (bestContact && bestScore >= 82 && bestScore - secondBestScore >= 10) {
    const guidance = buildContactGuidance(bestContact);
    return {
      intent: 'call_contact',
      matchedContactId: bestContact.id,
      confidence: Math.min(0.99, bestScore / 100),
      detectedTerm: bestTerm || `${bestContact.relationshipKn} · ${bestContact.relationshipEn}`,
      detectedLanguage,
      guidanceKn: guidance.kn,
      guidanceEn: guidance.en,
    };
  }

  return null;
}
