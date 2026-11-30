export type LanguageMode = 'bilingual' | 'kn' | 'en';

export type QuickRole = 'son' | 'daughter' | 'doctor' | 'emergency' | 'other';

export type AppTab = 'home' | 'medicines' | 'recent' | 'contacts';

export type VoiceProvider = 'gemini_pcm' | 'web_speech' | 'keyboard_dictation';

export interface Contact {
  id: string;
  nameEn: string;
  nameKn: string;
  relationshipEn: string;
  relationshipKn: string;
  quickRole: QuickRole;
  phone: string;
  photoUrl?: string;
  aliases: string[];
  isQuickAccess: boolean;
  notesEn?: string;
  notesKn?: string;
}

export interface CallLogEntry {
  id: string;
  contactId: string;
  nameEn: string;
  nameKn: string;
  relationshipEn: string;
  relationshipKn: string;
  phone: string;
  photoUrl?: string;
  quickRole: QuickRole;
  timestamp: string;
  durationSeconds: number;
  direction: 'outgoing';
  method: 'voice' | 'quick_button' | 'contacts';
}

export type ExtendedIntent =
  | 'call_contact'
  | 'confirm_call'
  | 'cancel_call'
  | 'who_did_i_call'
  | 'ask_time'
  | 'ask_date'
  | 'ask_weather'
  | 'ask_medicines'
  | 'medicine_taken'
  | 'medicine_later'
  | 'unknown';

export interface NlpResolution {
  intent: ExtendedIntent;
  matchedContactId: string;
  confidence: number;
  detectedTerm: string;
  detectedLanguage: 'kn' | 'en' | 'mixed';
  guidanceKn: string;
  guidanceEn: string;
  transcript?: string;
}

export interface PendingConfirmation {
  contact: Contact;
  source: 'voice' | 'quick_button' | 'contacts' | 'recent';
  spokenTranscript?: string;
  detectedTerm?: string;
  guidanceKn?: string;
  guidanceEn?: string;
}

// --- Medicine Reminders ---
export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Sun ... 6=Sat

export interface MedicineReminder {
  id: string;
  nameEn: string;
  nameKn: string;
  doseEn: string;
  doseKn: string;
  times: string[]; // "HH:mm" 24h format, e.g. ["08:30", "20:30"]
  daysOfWeek: WeekdayIndex[];
  photoUrl?: string;
  active: boolean;
}

export type MedicineEventStatus = 'taken' | 'snoozed' | 'missed';

export interface MedicineLogEntry {
  id: string;
  reminderId: string;
  medicineNameEn: string;
  medicineNameKn: string;
  doseEn: string;
  doseKn: string;
  scheduledDate: string; // "YYYY-MM-DD"
  scheduledTime: string; // "HH:mm"
  status: MedicineEventStatus;
  timestamp: string; // ISO string
}

export interface ActiveMedicineAlert {
  reminder: MedicineReminder;
  scheduledDate: string;
  scheduledTime: string;
  attempt: number; // 1, 2, or 3
  isTest?: boolean;
}

// --- Time, Date & Weather ---
export interface WeatherCity {
  nameEn: string;
  nameKn: string;
  latitude: number;
  longitude: number;
}

export interface WeatherReport {
  cityEn: string;
  cityKn: string;
  temperatureC: number;
  weatherCode: number;
  emoji: string;
  conditionEn: string;
  conditionKn: string;
  summaryEn: string;
  summaryKn: string;
  usedFallbackCity: boolean;
  fallbackReason?: 'offline' | 'location_denied' | 'default_city';
  isOffline?: boolean;
}

export type InfoAnswerCardKind = 'time' | 'date' | 'weather' | 'medicines' | 'today_calls';

export interface InfoAnswerCardData {
  kind: InfoAnswerCardKind;
  titleEn: string;
  titleKn: string;
  bigValue?: string;
  emoji?: string;
  primaryEn: string;
  primaryKn: string;
  secondaryEn?: string;
  secondaryKn?: string;
  items?: Array<{
    id: string;
    titleEn: string;
    titleKn: string;
    subtitleEn: string;
    subtitleKn: string;
    photoUrl?: string;
    quickRole?: QuickRole;
    statusLabelEn?: string;
    statusLabelKn?: string;
  }>;
  spokenEn: string;
  spokenKn: string;
}

// --- Practice Mode ---
export type PracticeStepNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface PracticeState {
  active: boolean;
  step: PracticeStepNumber;
  completed: boolean;
  justCelebratedStep?: PracticeStepNumber | null;
  showCompletionModal: boolean;
}

// --- Caregiver Settings ---
export interface CaregiverSettings {
  pin: string;
  defaultCity: WeatherCity;
  voiceProvider: VoiceProvider;
  practiceCompleted: boolean;
  notificationsEnabled: boolean;
}
