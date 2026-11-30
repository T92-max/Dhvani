export const KANNADA_WEEKDAYS = [
  'ಭಾನುವಾರ', // Sunday
  'ಸೋಮವಾರ', // Monday
  'ಮಂಗಳವಾರ', // Tuesday
  'ಬುಧವಾರ', // Wednesday
  'ಗುರುವಾರ', // Thursday
  'ಶುಕ್ರವಾರ', // Friday
  'ಶನಿವಾರ', // Saturday
] as const;

export const ENGLISH_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const SHORT_WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const SHORT_WEEKDAYS_KN = ['ಭಾನು', 'ಸೋಮ', 'ಮಂಗಳ', 'ಬುಧ', 'ಗುರು', 'ಶುಕ್ರ', 'ಶನಿ'] as const;

export const KANNADA_MONTHS = [
  'ಜನವರಿ',
  'ಫೆಬ್ರವರಿ',
  'ಮಾರ್ಚ್',
  'ಏಪ್ರಿಲ್',
  'ಮೇ',
  'ಜೂನ್',
  'ಜುಲೈ',
  'ಆಗಸ್ಟ್',
  'ಸೆಪ್ಟೆಂಬರ್',
  'ಅಕ್ಟೋಬರ್',
  'ನವೆಂಬರ್',
  'ಡಿಸೆಂಬರ್',
] as const;

export const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function getKannadaTimePeriod(hour24: number): string {
  if (hour24 < 5) return 'ರಾತ್ರಿ';
  if (hour24 < 12) return 'ಬೆಳಗ್ಗೆ';
  if (hour24 < 16) return 'ಮಧ್ಯಾಹ್ನ';
  if (hour24 < 20) return 'ಸಂಜೆ';
  return 'ರಾತ್ರಿ';
}

export function formatTime12h(date: Date): {
  digitsEn: string;
  kn: string;
  spokenEn: string;
  spokenKn: string;
} {
  const hour24 = date.getHours();
  const minutes = date.getMinutes();
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  const minPadded = String(minutes).padStart(2, '0');
  const periodKn = getKannadaTimePeriod(hour24);

  const digitsEn = `${hour12}:${minPadded} ${ampm}`;
  const kn = `${periodKn} ${hour12}:${minPadded}`;

  const spokenEn =
    minutes === 0
      ? `It is ${hour12} ${ampm}.`
      : `It is ${hour12} ${minPadded} ${ampm}.`;
  const spokenKn =
    minutes === 0
      ? `ಈಗ ${periodKn} ${hour12} ಗಂಟೆ ಆಗಿದೆ.`
      : `ಈಗ ${periodKn} ${hour12} ಗಂಟೆ ${minutes} ನಿಮಿಷ ಆಗಿದೆ.`;

  return { digitsEn, kn, spokenEn, spokenKn };
}

export function formatHHmm12h(hhmm: string): { en: string; kn: string } {
  const [hStr, mStr] = hhmm.split(':');
  const hour24 = Number(hStr);
  const minutes = Number(mStr);
  if (Number.isNaN(hour24) || Number.isNaN(minutes)) {
    return { en: hhmm, kn: hhmm };
  }
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  const minPadded = String(minutes).padStart(2, '0');
  const periodKn = getKannadaTimePeriod(hour24);
  return {
    en: `${hour12}:${minPadded} ${ampm}`,
    kn: `${periodKn} ${hour12}:${minPadded}`,
  };
}

export function formatFullDateBilingual(date: Date): {
  weekdayEn: string;
  weekdayKn: string;
  dateEn: string;
  dateKn: string;
  spokenEn: string;
  spokenKn: string;
} {
  const dow = date.getDay();
  const dayNum = date.getDate();
  const monthIdx = date.getMonth();
  const year = date.getFullYear();

  const weekdayEn = ENGLISH_WEEKDAYS[dow];
  const weekdayKn = KANNADA_WEEKDAYS[dow];
  const dateEn = `${ENGLISH_MONTHS[monthIdx]} ${dayNum}, ${year}`;
  const dateKn = `${KANNADA_MONTHS[monthIdx]} ${dayNum}, ${year}`;

  const spokenEn = `Today is ${weekdayEn}, ${ENGLISH_MONTHS[monthIdx]} ${dayNum}, ${year}.`;
  const spokenKn = `ಇಂದು ${weekdayKn}, ${KANNADA_MONTHS[monthIdx]} ${dayNum}, ${year}.`;

  return { weekdayEn, weekdayKn, dateEn, dateKn, spokenEn, spokenKn };
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDayBucket(isoTimestamp: string, now = new Date()): 'today' | 'yesterday' | 'earlier' {
  const target = new Date(isoTimestamp);
  if (Number.isNaN(target.getTime())) return 'earlier';

  const todayKey = toLocalDateKey(now);
  const targetKey = toLocalDateKey(target);
  if (targetKey === todayKey) return 'today';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (targetKey === toLocalDateKey(yesterday)) return 'yesterday';

  return 'earlier';
}

export function formatFriendlyCallTime(isoTimestamp: string, now = new Date()): {
  en: string;
  kn: string;
} {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return { en: '', kn: '' };
  }
  const bucket = getDayBucket(isoTimestamp, now);
  const time = formatTime12h(date);

  if (bucket === 'today') {
    return {
      en: `Today, ${time.digitsEn}`,
      kn: `ಇಂದು ${time.kn}`,
    };
  }
  if (bucket === 'yesterday') {
    return {
      en: `Yesterday, ${time.digitsEn}`,
      kn: `ನಿನ್ನೆ ${time.kn}`,
    };
  }

  const monthEn = ENGLISH_MONTHS[date.getMonth()].slice(0, 3);
  const monthKn = KANNADA_MONTHS[date.getMonth()];
  const dayNum = date.getDate();
  return {
    en: `${monthEn} ${dayNum}, ${time.digitsEn}`,
    kn: `${monthKn} ${dayNum}, ${time.kn}`,
  };
}
