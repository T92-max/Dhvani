import {
  ActiveMedicineAlert,
  InfoAnswerCardData,
  MedicineEventStatus,
  MedicineLogEntry,
  MedicineReminder,
  WeekdayIndex,
} from '../types';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { formatHHmm12h, toLocalDateKey } from '../utils/dateTimeKannada';
import { safeReadStorage, safeWriteStorage } from '../utils/safeStorage';

const REMINDERS_STORAGE_KEY_V1 = 'dhvani_medicine_reminders_v1';
const REMINDERS_STORAGE_KEY = 'dhvani_medicine_reminders_v2';
const MED_LOGS_STORAGE_KEY = 'dhvani_medicine_logs_v2';
const SNOOZE_STATE_KEY = 'dhvani_medicine_snooze_v1';

export const REPEAT_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
export const MAX_REMINDER_ATTEMPTS = 3;

export const PRESET_MEDICINE_PHOTOS = [
  {
    label: 'Thyroid Strip',
    labelKn: 'ಥೈರಾಯ್ಡ್ ಮಾತ್ರೆ',
    url: '/src/assets/images/med_thyroid_tablet_1795700910718.jpg',
  },
  {
    label: 'BP Tablet Strip',
    labelKn: 'ಬಿಪಿ ಮಾತ್ರೆ',
    url: '/src/assets/images/med_bp_tablet_strip_1795617494948.jpg',
  },
  {
    label: 'Sugar Tablet Strip',
    labelKn: 'ಸಕ್ಕರೆ ಮಾತ್ರೆ',
    url: '/src/assets/images/med_sugar_tablet_strip_1795617585467.jpg',
  },
  {
    label: 'Heart & Cholesterol',
    labelKn: 'ಹೃದಯ ಮಾತ್ರೆ',
    url: '/src/assets/images/med_heart_cholesterol_1795700910367.jpg',
  },
  {
    label: 'Vitamin D3 & Calcium',
    labelKn: 'ವಿಟಮಿನ್ ಡಿ',
    url: '/src/assets/images/med_vitamin_calcium_1795700932993.jpg',
  },
  {
    label: 'Eye Drops Bottle',
    labelKn: 'ಕಣ್ಣಿನ ಹನಿ',
    url: '/src/assets/images/med_eye_drops_1795700910702.jpg',
  },
];

export const DEFAULT_MEDICINE_REMINDERS: MedicineReminder[] = [
  {
    id: 'med-thyroid-tablet',
    nameEn: 'Thyroid Tablet (Thyronorm 50mcg)',
    nameKn: 'ಥೈರಾಯ್ಡ್ ಮಾತ್ರೆ',
    doseEn: '1 tiny white tablet on empty stomach before tea',
    doseKn: 'ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ಚಹಾ ಮೊದಲು 1 ಚಿಕ್ಕ ಬಿಳಿ ಮಾತ್ರೆ',
    times: ['07:00'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    photoUrl: '/src/assets/images/med_thyroid_tablet_1795700910718.jpg',
    active: true,
  },
  {
    id: 'med-bp-tablet',
    nameEn: 'BP Tablet (Amlodipine 5mg)',
    nameKn: 'ಬಿಪಿ ಮಾತ್ರೆ',
    doseEn: '1 white tablet after breakfast & dinner',
    doseKn: 'ತಿಂಡಿ ಮತ್ತು ರಾತ್ರಿ ಊಟದ ನಂತರ 1 ಬಿಳಿ ಮಾತ್ರೆ',
    times: ['08:30', '20:30'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    photoUrl: '/src/assets/images/med_bp_tablet_strip_1795617494948.jpg',
    active: true,
  },
  {
    id: 'med-eye-drops',
    nameEn: 'Eye Drops (Lubricating Drops)',
    nameKn: 'ಕಣ್ಣಿನ ಹನಿ',
    doseEn: '1 drop in each eye, then rest eyes for 2 minutes',
    doseKn: 'ಎರಡೂ ಕಣ್ಣುಗಳಿಗೆ ತಲಾ 1 ಹನಿ ಹಾಕಿ, 2 ನಿಮಿಷ ಕಣ್ಣು ಮುಚ್ಚಿ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ',
    times: ['10:00', '21:30'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    photoUrl: '/src/assets/images/med_eye_drops_1795700910702.jpg',
    active: true,
  },
  {
    id: 'med-sugar-tablet',
    nameEn: 'Sugar Tablet (Metformin 500mg)',
    nameKn: 'ಸಕ್ಕರೆ ಮಾತ್ರೆ',
    doseEn: '1 oval tablet after lunch',
    doseKn: 'ಮಧ್ಯಾಹ್ನದ ಊಟದ ನಂತರ 1 ಮಾತ್ರೆ',
    times: ['13:30'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    photoUrl: '/src/assets/images/med_sugar_tablet_strip_1795617585467.jpg',
    active: true,
  },
  {
    id: 'med-vitamin-calcium',
    nameEn: 'Vitamin D3 & Calcium',
    nameKn: 'ವಿಟಮಿನ್ ಡಿ ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ ಮಾತ್ರೆ',
    doseEn: '1 tablet after lunch for bone strength',
    doseKn: 'ಮೂಳೆಗಳ ಬಲಕ್ಕೆ ಮಧ್ಯಾಹ್ನದ ಊಟದ ನಂತರ 1 ಮಾತ್ರೆ',
    times: ['13:30'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    photoUrl: '/src/assets/images/med_vitamin_calcium_1795700932993.jpg',
    active: true,
  },
  {
    id: 'med-heart-cholesterol',
    nameEn: 'Heart & Cholesterol Tablet (Atorvastatin)',
    nameKn: 'ಹೃದಯ ಮತ್ತು ಕೊಲೆಸ್ಟ್ರಾಲ್ ಮಾತ್ರೆ',
    doseEn: '1 tablet at bedtime after dinner',
    doseKn: 'ರಾತ್ರಿ ಊಟದ ನಂತರ ಮಲಗುವ ಮುನ್ನ 1 ಮಾತ್ರೆ',
    times: ['21:00'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    photoUrl: '/src/assets/images/med_heart_cholesterol_1795700910367.jpg',
    active: true,
  },
];

interface DoseAlertTracker {
  attempts: number;
  nextPromptAt: number; // epoch ms
  markedMissed?: boolean;
}

type SnoozeMap = Record<string, DoseAlertTracker>;

function makeDoseKey(reminderId: string, dateKey: string, time: string): string {
  return `${reminderId}__${dateKey}__${time}`;
}

export function createSeedMedicineLogs(): MedicineLogEntry[] {
  const logs: MedicineLogEntry[] = [];
  const now = new Date();

  for (let daysAgo = 1; daysAgo <= 6; daysAgo++) {
    const d = new Date(now);
    d.setDate(now.getDate() - daysAgo);
    const dateKey = toLocalDateKey(d);

    logs.push(
      {
        id: `seed-med-${dateKey}-thyroid`,
        reminderId: 'med-thyroid-tablet',
        medicineNameEn: 'Thyroid Tablet (Thyronorm 50mcg)',
        medicineNameKn: 'ಥೈರಾಯ್ಡ್ ಮಾತ್ರೆ',
        doseEn: '1 tiny white tablet on empty stomach before tea',
        doseKn: 'ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ ಚಹಾ ಮೊದಲು 1 ಚಿಕ್ಕ ಬಿಳಿ ಮಾತ್ರೆ',
        scheduledDate: dateKey,
        scheduledTime: '07:00',
        status: 'taken',
        timestamp: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 7, 5).toISOString(),
      },
      {
        id: `seed-med-${dateKey}-bp-am`,
        reminderId: 'med-bp-tablet',
        medicineNameEn: 'BP Tablet (Amlodipine 5mg)',
        medicineNameKn: 'ಬಿಪಿ ಮಾತ್ರೆ',
        doseEn: '1 white tablet after breakfast & dinner',
        doseKn: 'ತಿಂಡಿ ಮತ್ತು ರಾತ್ರಿ ಊಟದ ನಂತರ 1 ಬಿಳಿ ಮಾತ್ರೆ',
        scheduledDate: dateKey,
        scheduledTime: '08:30',
        status: 'taken',
        timestamp: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8, 36).toISOString(),
      },
      {
        id: `seed-med-${dateKey}-sugar`,
        reminderId: 'med-sugar-tablet',
        medicineNameEn: 'Sugar Tablet (Metformin 500mg)',
        medicineNameKn: 'ಸಕ್ಕರೆ ಮಾತ್ರೆ',
        doseEn: '1 oval tablet after lunch',
        doseKn: 'ಮಧ್ಯಾಹ್ನದ ಊಟದ ನಂತರ 1 ಮಾತ್ರೆ',
        scheduledDate: dateKey,
        scheduledTime: '13:30',
        status: daysAgo === 3 ? 'missed' : 'taken',
        timestamp: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 13, 42).toISOString(),
      },
      {
        id: `seed-med-${dateKey}-vit`,
        reminderId: 'med-vitamin-calcium',
        medicineNameEn: 'Vitamin D3 & Calcium',
        medicineNameKn: 'ವಿಟಮಿನ್ ಡಿ ಮತ್ತು ಕ್ಯಾಲ್ಸಿಯಂ ಮಾತ್ರೆ',
        doseEn: '1 tablet after lunch for bone strength',
        doseKn: 'ಮೂಳೆಗಳ ಬಲಕ್ಕೆ ಮಧ್ಯಾಹ್ನದ ಊಟದ ನಂತರ 1 ಮಾತ್ರೆ',
        scheduledDate: dateKey,
        scheduledTime: '13:30',
        status: 'taken',
        timestamp: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 13, 44).toISOString(),
      },
      {
        id: `seed-med-${dateKey}-bp-pm`,
        reminderId: 'med-bp-tablet',
        medicineNameEn: 'BP Tablet (Amlodipine 5mg)',
        medicineNameKn: 'ಬಿಪಿ ಮಾತ್ರೆ',
        doseEn: '1 white tablet after breakfast & dinner',
        doseKn: 'ತಿಂಡಿ ಮತ್ತು ರಾತ್ರಿ ಊಟದ ನಂತರ 1 ಬಿಳಿ ಮಾತ್ರೆ',
        scheduledDate: dateKey,
        scheduledTime: '20:30',
        status: 'taken',
        timestamp: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 20, 35).toISOString(),
      },
      {
        id: `seed-med-${dateKey}-heart`,
        reminderId: 'med-heart-cholesterol',
        medicineNameEn: 'Heart & Cholesterol Tablet (Atorvastatin)',
        medicineNameKn: 'ಹೃದಯ ಮತ್ತು ಕೊಲೆಸ್ಟ್ರಾಲ್ ಮಾತ್ರೆ',
        doseEn: '1 tablet at bedtime after dinner',
        doseKn: 'ರಾತ್ರಿ ಊಟದ ನಂತರ ಮಲಗುವ ಮುನ್ನ 1 ಮಾತ್ರೆ',
        scheduledDate: dateKey,
        scheduledTime: '21:00',
        status: daysAgo === 5 ? 'missed' : 'taken',
        timestamp: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 21, 10).toISOString(),
      }
    );
  }

  return logs;
}

function isValidReminders(val: unknown): val is MedicineReminder[] {
  return (
    Array.isArray(val) &&
    val.every(
      (r) =>
        typeof r === 'object' &&
        r !== null &&
        typeof (r as MedicineReminder).id === 'string' &&
        typeof (r as MedicineReminder).nameEn === 'string' &&
        Array.isArray((r as MedicineReminder).times)
    )
  );
}

function isValidMedLogs(val: unknown): val is MedicineLogEntry[] {
  return (
    Array.isArray(val) &&
    val.every(
      (l) =>
        typeof l === 'object' &&
        l !== null &&
        typeof (l as MedicineLogEntry).id === 'string' &&
        typeof (l as MedicineLogEntry).status === 'string'
    )
  );
}

export function loadMedicineReminders(): MedicineReminder[] {
  const stored = safeReadStorage<MedicineReminder[] | null>(
    REMINDERS_STORAGE_KEY,
    null,
    (v): v is MedicineReminder[] | null => v === null || isValidReminders(v)
  );
  if (stored !== null) {
    return stored.map((rem) => {
      const fallback = DEFAULT_MEDICINE_REMINDERS.find((d) => d.id === rem.id);
      return {
        ...rem,
        nameKn: rem.nameKn?.trim() || fallback?.nameKn || rem.nameEn,
        doseKn: rem.doseKn?.trim() || fallback?.doseKn || rem.doseEn,
      };
    });
  }

  // Smooth migration: preserve any custom medicines created in v1 alongside our expanded 6 daily medicines
  const prevV1 = safeReadStorage<MedicineReminder[] | null>(
    REMINDERS_STORAGE_KEY_V1,
    null,
    (v): v is MedicineReminder[] | null => v === null || isValidReminders(v)
  );
  const customFromV1 = (prevV1 || []).filter(
    (r) => !DEFAULT_MEDICINE_REMINDERS.some((d) => d.id === r.id)
  );
  const merged = [...DEFAULT_MEDICINE_REMINDERS, ...customFromV1];
  safeWriteStorage(REMINDERS_STORAGE_KEY, merged);
  return merged;
}

export function saveMedicineReminders(reminders: MedicineReminder[]): void {
  safeWriteStorage(REMINDERS_STORAGE_KEY, reminders);
}

export function loadMedicineLogs(): MedicineLogEntry[] {
  const stored = safeReadStorage<MedicineLogEntry[] | null>(
    MED_LOGS_STORAGE_KEY,
    null,
    (v): v is MedicineLogEntry[] | null => v === null || isValidMedLogs(v)
  );
  if (stored === null) {
    const seeds = createSeedMedicineLogs();
    safeWriteStorage(MED_LOGS_STORAGE_KEY, seeds);
    return seeds;
  }
  return stored.slice(0, 300);
}

export function saveMedicineLogs(logs: MedicineLogEntry[]): void {
  safeWriteStorage(MED_LOGS_STORAGE_KEY, logs.slice(0, 300));
}

function loadSnoozeMap(): SnoozeMap {
  return safeReadStorage<SnoozeMap>(SNOOZE_STATE_KEY, {});
}

function saveSnoozeMap(map: SnoozeMap): void {
  safeWriteStorage(SNOOZE_STATE_KEY, map);
}

export function logMedicineEvent(
  existingLogs: MedicineLogEntry[],
  reminder: MedicineReminder,
  scheduledDate: string,
  scheduledTime: string,
  status: MedicineEventStatus
): MedicineLogEntry[] {
  const entry: MedicineLogEntry = {
    id: `medlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    reminderId: reminder.id,
    medicineNameEn: reminder.nameEn,
    medicineNameKn: reminder.nameKn,
    doseEn: reminder.doseEn,
    doseKn: reminder.doseKn,
    scheduledDate,
    scheduledTime,
    status,
    timestamp: new Date().toISOString(),
  };
  const updated = [entry, ...existingLogs].slice(0, 300);
  saveMedicineLogs(updated);

  if (status === 'taken' || status === 'missed') {
    const map = loadSnoozeMap();
    const key = makeDoseKey(reminder.id, scheduledDate, scheduledTime);
    delete map[key];
    saveSnoozeMap(map);
  }
  return updated;
}

export function snoozeDose(
  reminderId: string,
  scheduledDate: string,
  scheduledTime: string,
  currentAttempt: number
): void {
  const map = loadSnoozeMap();
  const key = makeDoseKey(reminderId, scheduledDate, scheduledTime);
  map[key] = {
    attempts: currentAttempt,
    nextPromptAt: Date.now() + REPEAT_INTERVAL_MS,
  };
  saveSnoozeMap(map);
}

export interface ScheduledDoseStatus {
  doseKey: string;
  reminder: MedicineReminder;
  scheduledDate: string;
  scheduledTime: string;
  period: 'morning' | 'afternoon' | 'evening';
  status: 'taken' | 'due' | 'snoozed' | 'missed' | 'upcoming';
  lastEventTime?: string;
}

function parseMinutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

function getDosePeriod(hhmm: string): 'morning' | 'afternoon' | 'evening' {
  const mins = parseMinutesOfDay(hhmm);
  if (mins < 12 * 60) return 'morning';
  if (mins < 17 * 60) return 'afternoon';
  return 'evening';
}

export function buildDoseKannadaVoiceLine(dose: ScheduledDoseStatus): {
  kn: string;
  en: string;
} {
  const time = formatHHmm12h(dose.scheduledTime);
  const statusKn =
    dose.status === 'taken'
      ? 'ಈ ಔಷಧಿಯನ್ನು ಈಗಾಗಲೇ ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ.'
      : 'ತೆಗೆದುಕೊಂಡ ನಂತರ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.';
  const kn = `${time.kn} ಕ್ಕೆ ${dose.reminder.nameKn}. ${dose.reminder.doseKn}. ${statusKn}`;
  const en = `${dose.reminder.nameEn} at ${time.en}. ${dose.reminder.doseEn}.`;
  return { kn, en };
}

export function getTodayScheduledDoses(
  reminders: MedicineReminder[],
  logs: MedicineLogEntry[],
  now = new Date()
): ScheduledDoseStatus[] {
  const todayKey = toLocalDateKey(now);
  const dow = now.getDay() as WeekdayIndex;
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const snoozeMap = loadSnoozeMap();

  const items: ScheduledDoseStatus[] = [];

  for (const reminder of reminders) {
    if (!reminder.active) continue;
    if (!reminder.daysOfWeek.includes(dow)) continue;

    for (const time of reminder.times) {
      const doseKey = makeDoseKey(reminder.id, todayKey, time);
      const matchingLogs = logs.filter(
        (l) =>
          l.reminderId === reminder.id &&
          l.scheduledDate === todayKey &&
          l.scheduledTime === time
      );

      const takenLog = matchingLogs.find((l) => l.status === 'taken');
      const missedLog = matchingLogs.find((l) => l.status === 'missed');
      const snoozeTracker = snoozeMap[doseKey];
      const scheduledMins = parseMinutesOfDay(time);

      let status: ScheduledDoseStatus['status'] = 'upcoming';
      let lastEventTime: string | undefined;

      if (takenLog) {
        status = 'taken';
        lastEventTime = takenLog.timestamp;
      } else if (missedLog) {
        status = 'missed';
        lastEventTime = missedLog.timestamp;
      } else if (snoozeTracker && snoozeTracker.nextPromptAt > now.getTime()) {
        status = 'snoozed';
      } else if (currentMins >= scheduledMins) {
        status = 'due';
      } else {
        status = 'upcoming';
      }

      items.push({
        doseKey,
        reminder,
        scheduledDate: todayKey,
        scheduledTime: time,
        period: getDosePeriod(time),
        status,
        lastEventTime,
      });
    }
  }

  return items.sort(
    (a, b) => parseMinutesOfDay(a.scheduledTime) - parseMinutesOfDay(b.scheduledTime)
  );
}

export function evaluateDueReminders(
  reminders: MedicineReminder[],
  logs: MedicineLogEntry[],
  activeAlert: ActiveMedicineAlert | null,
  now = new Date()
): {
  alertToShow: ActiveMedicineAlert | null;
  autoMissedDoses: Array<{ reminder: MedicineReminder; scheduledDate: string; scheduledTime: string }>;
} {
  const todayKey = toLocalDateKey(now);
  const dow = now.getDay() as WeekdayIndex;
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const nowMs = now.getTime();
  const snoozeMap = loadSnoozeMap();
  const autoMissedDoses: Array<{
    reminder: MedicineReminder;
    scheduledDate: string;
    scheduledTime: string;
  }> = [];

  if (activeAlert) {
    return { alertToShow: null, autoMissedDoses };
  }

  let alertToShow: ActiveMedicineAlert | null = null;
  let snoozeChanged = false;

  for (const reminder of reminders) {
    if (!reminder.active || !reminder.daysOfWeek.includes(dow)) continue;

    for (const time of reminder.times) {
      const doseKey = makeDoseKey(reminder.id, todayKey, time);
      const alreadyFinalized = logs.some(
        (l) =>
          l.reminderId === reminder.id &&
          l.scheduledDate === todayKey &&
          l.scheduledTime === time &&
          (l.status === 'taken' || l.status === 'missed')
      );
      if (alreadyFinalized) continue;

      const scheduledMins = parseMinutesOfDay(time);
      const tracker = snoozeMap[doseKey];

      if (!tracker) {
        if (currentMins >= scheduledMins && currentMins <= scheduledMins + 2) {
          snoozeMap[doseKey] = {
            attempts: 1,
            nextPromptAt: nowMs + REPEAT_INTERVAL_MS,
          };
          snoozeChanged = true;
          if (!alertToShow) {
            alertToShow = {
              reminder,
              scheduledDate: todayKey,
              scheduledTime: time,
              attempt: 1,
            };
          }
        }
      } else if (nowMs >= tracker.nextPromptAt) {
        if (tracker.attempts >= MAX_REMINDER_ATTEMPTS) {
          autoMissedDoses.push({ reminder, scheduledDate: todayKey, scheduledTime: time });
          delete snoozeMap[doseKey];
          snoozeChanged = true;
        } else {
          const nextAttempt = tracker.attempts + 1;
          snoozeMap[doseKey] = {
            attempts: nextAttempt,
            nextPromptAt: nowMs + REPEAT_INTERVAL_MS,
          };
          snoozeChanged = true;
          if (!alertToShow) {
            alertToShow = {
              reminder,
              scheduledDate: todayKey,
              scheduledTime: time,
              attempt: nextAttempt,
            };
          }
        }
      }
    }
  }

  if (snoozeChanged) {
    saveSnoozeMap(snoozeMap);
  }

  return { alertToShow, autoMissedDoses };
}

export function sendBrowserMedicineNotification(reminder: MedicineReminder): void {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      new Notification(`Dhvani · ${reminder.nameEn}`, {
        body: `${reminder.doseEn} — ${reminder.nameKn}`,
        tag: `dhvani-med-${reminder.id}`,
      });
    }
  } catch {
    // Notification API unavailable in restricted iframe
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  } catch {
    return false;
  }
}

export function getLast7DaysAdherence(logs: MedicineLogEntry[], now = new Date()): Array<{
  dateKey: string;
  labelEn: string;
  taken: number;
  missed: number;
  snoozed: number;
}> {
  const result: Array<{
    dateKey: string;
    labelEn: string;
    taken: number;
    missed: number;
    snoozed: number;
  }> = [];

  for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
    const d = new Date(now);
    d.setDate(now.getDate() - daysAgo);
    const dateKey = toLocalDateKey(d);
    const dayLogs = logs.filter((l) => l.scheduledDate === dateKey);

    const takenKeys = new Set(
      dayLogs.filter((l) => l.status === 'taken').map((l) => `${l.reminderId}__${l.scheduledTime}`)
    );
    const missedKeys = new Set(
      dayLogs
        .filter((l) => l.status === 'missed')
        .map((l) => `${l.reminderId}__${l.scheduledTime}`)
    );
    const snoozedCount = dayLogs.filter((l) => l.status === 'snoozed').length;

    const labelEn =
      daysAgo === 0
        ? 'Today'
        : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });

    result.push({
      dateKey,
      labelEn,
      taken: takenKeys.size,
      missed: missedKeys.size,
      snoozed: snoozedCount,
    });
  }

  return result;
}

export function buildTodayMedicinesAnswer(
  reminders: MedicineReminder[],
  logs: MedicineLogEntry[]
): InfoAnswerCardData {
  const doses = getTodayScheduledDoses(reminders, logs);
  const remaining = doses.filter((d) => d.status !== 'taken');

  if (doses.length === 0) {
    return {
      kind: 'medicines',
      titleEn: BILINGUAL_DICT.medicine.screenTitle.en,
      titleKn: BILINGUAL_DICT.medicine.screenTitle.kn,
      emoji: '💊',
      primaryEn: BILINGUAL_DICT.medicine.noRemindersConfigured.en,
      primaryKn: BILINGUAL_DICT.medicine.noRemindersConfigured.kn,
      items: [],
      spokenEn: BILINGUAL_DICT.medicine.noRemindersConfigured.en,
      spokenKn: BILINGUAL_DICT.medicine.noRemindersConfigured.kn,
    };
  }

  if (remaining.length === 0) {
    return {
      kind: 'medicines',
      titleEn: BILINGUAL_DICT.medicine.screenTitle.en,
      titleKn: BILINGUAL_DICT.medicine.screenTitle.kn,
      emoji: '✅',
      primaryEn: BILINGUAL_DICT.medicine.allDoneToday.en,
      primaryKn: BILINGUAL_DICT.medicine.allDoneToday.kn,
      items: doses.map((d) => {
        const t = formatHHmm12h(d.scheduledTime);
        return {
          id: d.doseKey,
          titleEn: d.reminder.nameEn,
          titleKn: d.reminder.nameKn,
          subtitleEn: `${t.en} · ${d.reminder.doseEn}`,
          subtitleKn: `${t.kn} · ${d.reminder.doseKn}`,
          photoUrl: d.reminder.photoUrl,
          statusLabelEn: BILINGUAL_DICT.medicine.statusTaken.en,
          statusLabelKn: BILINGUAL_DICT.medicine.statusTaken.kn,
        };
      }),
      spokenEn: BILINGUAL_DICT.medicine.allDoneToday.en,
      spokenKn: BILINGUAL_DICT.medicine.allDoneToday.kn,
    };
  }

  const spokenItemsEn = remaining.map((d) => {
    const t = formatHHmm12h(d.scheduledTime);
    return `${d.reminder.nameEn} at ${t.en}, ${d.reminder.doseEn}`;
  });

  const spokenItemsKn = remaining.map((d) => {
    const t = formatHHmm12h(d.scheduledTime);
    return `${t.kn} ಕ್ಕೆ ${d.reminder.nameKn}, ${d.reminder.doseKn}`;
  });

  return {
    kind: 'medicines',
    titleEn: BILINGUAL_DICT.medicine.screenTitle.en,
    titleKn: BILINGUAL_DICT.medicine.screenTitle.kn,
    emoji: '💊',
    primaryEn:
      remaining.length === 1
        ? '1 medicine remaining today'
        : `${remaining.length} medicines remaining today`,
    primaryKn: `ಇಂದು ಇನ್ನೂ ${remaining.length} ಔಷಧಿ ಬಾಕಿ ಇದೆ`,
    items: remaining.map((d) => {
      const t = formatHHmm12h(d.scheduledTime);
      return {
        id: d.doseKey,
        titleEn: d.reminder.nameEn,
        titleKn: d.reminder.nameKn,
        subtitleEn: `${t.en} · ${d.reminder.doseEn}`,
        subtitleKn: `${t.kn} · ${d.reminder.doseKn}`,
        photoUrl: d.reminder.photoUrl,
        statusLabelEn:
          d.status === 'snoozed'
            ? BILINGUAL_DICT.medicine.statusSnoozed.en
            : d.status === 'missed'
              ? BILINGUAL_DICT.medicine.statusMissed.en
              : BILINGUAL_DICT.medicine.statusPending.en,
        statusLabelKn:
          d.status === 'snoozed'
            ? BILINGUAL_DICT.medicine.statusSnoozed.kn
            : d.status === 'missed'
              ? BILINGUAL_DICT.medicine.statusMissed.kn
              : BILINGUAL_DICT.medicine.statusPending.kn,
      };
    }),
    spokenEn: `You have ${remaining.length} remaining today: ${spokenItemsEn.join('. ')}.`,
    spokenKn: `ಇಂದು ಇನ್ನೂ ${remaining.length} ಔಷಧಿ ಬಾಕಿ ಇದೆ: ${spokenItemsKn.join('. ')}.`,
  };
}
