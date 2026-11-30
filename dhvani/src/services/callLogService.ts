import { CallLogEntry, Contact, InfoAnswerCardData } from '../types';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { formatFriendlyCallTime, getDayBucket } from '../utils/dateTimeKannada';
import { safeReadStorage, safeWriteStorage } from '../utils/safeStorage';

const CALL_LOG_STORAGE_KEY = 'dhvani_call_logs_v2';
export const MAX_CALL_LOG_ENTRIES = 100;

export function createSeedCallLogs(): CallLogEntry[] {
  const now = Date.now();
  return [
    {
      id: 'seed-log-today-1',
      contactId: 'contact-son',
      nameEn: 'Karthik Rao',
      nameKn: 'ಕಾರ್ತಿಕ್ ರಾವ್',
      relationshipEn: 'Son',
      relationshipKn: 'ಮಗ',
      phone: '+91 98450 21409',
      photoUrl: '/src/assets/images/contact_son_karthik_1795092948218.jpg',
      quickRole: 'son',
      timestamp: new Date(now - 1000 * 60 * 75).toISOString(),
      durationSeconds: 264,
      direction: 'outgoing',
      method: 'voice',
    },
    {
      id: 'seed-log-yesterday-1',
      contactId: 'contact-daughter',
      nameEn: 'Ananya Sharma',
      nameKn: 'ಅನನ್ಯ ಶರ್ಮಾ',
      relationshipEn: 'Daughter',
      relationshipKn: 'ಮಗಳು',
      phone: '+91 98452 77318',
      photoUrl: '/src/assets/images/contact_daughter_ananya_1795092906949.jpg',
      quickRole: 'daughter',
      timestamp: new Date(now - 1000 * 60 * 60 * 22).toISOString(),
      durationSeconds: 418,
      direction: 'outgoing',
      method: 'quick_button',
    },
    {
      id: 'seed-log-earlier-1',
      contactId: 'contact-doctor',
      nameEn: 'Dr. Ramesh Kumar',
      nameKn: 'ಡಾ. ರಮೇಶ್ ಕುಮಾರ್',
      relationshipEn: 'Family Doctor',
      relationshipKn: 'ಕುಟುಂಬ ವೈದ್ಯರು',
      phone: '+91 80 2663 4910',
      photoUrl: '/src/assets/images/contact_doctor_suresh_1795092967971.jpg',
      quickRole: 'doctor',
      timestamp: new Date(now - 1000 * 60 * 60 * 72).toISOString(),
      durationSeconds: 185,
      direction: 'outgoing',
      method: 'voice',
    },
  ];
}

function isValidCallLogArray(val: unknown): val is CallLogEntry[] {
  if (!Array.isArray(val)) return false;
  return val.every(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as CallLogEntry).id === 'string' &&
      typeof (item as CallLogEntry).nameEn === 'string' &&
      typeof (item as CallLogEntry).timestamp === 'string'
  );
}

export function loadCallLogs(): CallLogEntry[] {
  const stored = safeReadStorage<CallLogEntry[] | null>(
    CALL_LOG_STORAGE_KEY,
    null,
    (v): v is CallLogEntry[] | null => v === null || isValidCallLogArray(v)
  );
  if (stored === null) {
    const seeds = createSeedCallLogs();
    safeWriteStorage(CALL_LOG_STORAGE_KEY, seeds);
    return seeds;
  }
  return stored.slice(0, MAX_CALL_LOG_ENTRIES);
}

export function saveCallLogs(logs: CallLogEntry[]): void {
  safeWriteStorage(CALL_LOG_STORAGE_KEY, logs.slice(0, MAX_CALL_LOG_ENTRIES));
}

export function appendCallLog(
  existing: CallLogEntry[],
  contact: Contact,
  durationSeconds: number,
  method: 'voice' | 'quick_button' | 'contacts'
): CallLogEntry[] {
  const entry: CallLogEntry = {
    id: `call-${Date.now()}`,
    contactId: contact.id,
    nameEn: contact.nameEn,
    nameKn: contact.nameKn,
    relationshipEn: contact.relationshipEn,
    relationshipKn: contact.relationshipKn,
    phone: contact.phone,
    photoUrl: contact.photoUrl,
    quickRole: contact.quickRole,
    timestamp: new Date().toISOString(),
    durationSeconds,
    direction: 'outgoing',
    method,
  };
  const updated = [entry, ...existing].slice(0, MAX_CALL_LOG_ENTRIES);
  saveCallLogs(updated);
  return updated;
}

export function clearAllCallLogs(): CallLogEntry[] {
  saveCallLogs([]);
  return [];
}

export function groupCallLogsByDay(logs: CallLogEntry[]): {
  today: CallLogEntry[];
  yesterday: CallLogEntry[];
  earlier: CallLogEntry[];
} {
  const now = new Date();
  const today: CallLogEntry[] = [];
  const yesterday: CallLogEntry[] = [];
  const earlier: CallLogEntry[] = [];

  for (const log of logs) {
    const bucket = getDayBucket(log.timestamp, now);
    if (bucket === 'today') today.push(log);
    else if (bucket === 'yesterday') yesterday.push(log);
    else earlier.push(log);
  }

  return { today, yesterday, earlier };
}

export function buildTodayCallsAnswer(logs: CallLogEntry[]): InfoAnswerCardData {
  const { today } = groupCallLogsByDay(logs);

  if (today.length === 0) {
    return {
      kind: 'today_calls',
      titleEn: BILINGUAL_DICT.callLog.whoCalledTodayTitle.en,
      titleKn: BILINGUAL_DICT.callLog.whoCalledTodayTitle.kn,
      emoji: '📞',
      primaryEn: BILINGUAL_DICT.callLog.emptyTitle.en,
      primaryKn: BILINGUAL_DICT.callLog.emptyTitle.kn,
      secondaryEn: BILINGUAL_DICT.callLog.emptySubtitle.en,
      secondaryKn: BILINGUAL_DICT.callLog.emptySubtitle.kn,
      items: [],
      spokenEn: BILINGUAL_DICT.callLog.emptyTitle.en,
      spokenKn: BILINGUAL_DICT.callLog.emptyTitle.kn,
    };
  }

  const namesEn = Array.from(new Set(today.map((e) => `${e.nameEn} (${e.relationshipEn})`)));
  const namesKn = Array.from(new Set(today.map((e) => `${e.relationshipKn} ${e.nameKn}`)));

  const spokenEn =
    today.length === 1
      ? `Today you called ${namesEn[0]}.`
      : `Today you called ${namesEn.join(', and ')}.`;

  const spokenKn =
    today.length === 1
      ? `ಇಂದು ನೀವು ${namesKn[0]} ಅವರಿಗೆ ಕರೆ ಮಾಡಿದ್ದೀರಿ.`
      : `ಇಂದು ನೀವು ${namesKn.join(' ಮತ್ತು ')} ಅವರಿಗೆ ಕರೆ ಮಾಡಿದ್ದೀರಿ.`;

  return {
    kind: 'today_calls',
    titleEn: BILINGUAL_DICT.callLog.whoCalledTodayTitle.en,
    titleKn: BILINGUAL_DICT.callLog.whoCalledTodayTitle.kn,
    emoji: '📞',
    primaryEn:
      today.length === 1
        ? 'You made 1 call today'
        : `You made ${today.length} calls today`,
    primaryKn: `ಇಂದು ನೀವು ${today.length} ಕರೆ ಮಾಡಿದ್ದೀರಿ`,
    items: today.map((entry) => {
      const friendly = formatFriendlyCallTime(entry.timestamp);
      return {
        id: entry.id,
        titleEn: `${entry.nameEn} (${entry.relationshipEn})`,
        titleKn: `${entry.nameKn} (${entry.relationshipKn})`,
        subtitleEn: friendly.en,
        subtitleKn: friendly.kn,
        photoUrl: entry.photoUrl,
        quickRole: entry.quickRole,
      };
    }),
    spokenEn,
    spokenKn,
  };
}
