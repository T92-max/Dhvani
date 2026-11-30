import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  GraduationCap,
  Lock,
  Phone,
  Pill,
  Users,
  Volume2,
} from 'lucide-react';
import { ActiveCallOverlay } from './components/ActiveCallOverlay';
import { AudioGuidanceBar } from './components/AudioGuidanceBar';
import { CaregiverGateModal } from './components/CaregiverGateModal';
import { CaregiverModeView } from './components/CaregiverModeView';
import { ConfirmationModal } from './components/ConfirmationModal';
import { ContactFormModal } from './components/ContactFormModal';
import { ContactsView } from './components/ContactsView';
import { InfoAnswerCard } from './components/InfoAnswerCard';
import { MedicineReminderOverlay } from './components/MedicineReminderOverlay';
import { MedicinesView } from './components/MedicinesView';
import { PracticeBanner } from './components/PracticeBanner';
import { PracticeCompletionModal } from './components/PracticeCompletionModal';
import { QuickAccessGrid } from './components/QuickAccessGrid';
import { RecentCallsView } from './components/RecentCallsView';
import { VoiceStage } from './components/VoiceStage';
import { BILINGUAL_DICT } from './data/bilingualDictionary';
import { DEFAULT_CONTACTS } from './data/defaultContacts';
import { useAudioGuidance } from './hooks/useAudioGuidance';
import { useVoiceCapture } from './hooks/useVoiceCapture';
import {
  appendCallLog,
  buildTodayCallsAnswer,
  clearAllCallLogs,
  loadCallLogs,
} from './services/callLogService';
import { IntentContext, routeIntentLocally } from './services/intentRouter';
import { getPracticeStep } from './services/practiceMode';
import {
  buildDoseKannadaVoiceLine,
  buildTodayMedicinesAnswer,
  evaluateDueReminders,
  getTodayScheduledDoses,
  loadMedicineLogs,
  loadMedicineReminders,
  logMedicineEvent,
  saveMedicineReminders,
  ScheduledDoseStatus,
  sendBrowserMedicineNotification,
  snoozeDose,
} from './services/reminderScheduler';
import { DEFAULT_CITY, fetchWeatherReport } from './services/weatherService';
import {
  ActiveMedicineAlert,
  AppTab,
  CallLogEntry,
  CaregiverSettings,
  Contact,
  InfoAnswerCardData,
  LanguageMode,
  MedicineLogEntry,
  MedicineReminder,
  NlpResolution,
  PendingConfirmation,
  PracticeState,
  PracticeStepNumber,
} from './types';
import {
  formatFullDateBilingual,
  formatTime12h,
  toLocalDateKey,
} from './utils/dateTimeKannada';
import { haptics } from './utils/haptics';
import { safeReadStorage, safeWriteStorage } from './utils/safeStorage';

const STORAGE_CONTACTS_KEY = 'dhvani_contacts_v1';
const STORAGE_LANG_KEY = 'dhvani_lang_mode_v1';
const STORAGE_THEME_KEY = 'dhvani_high_contrast_dark_v1';
const STORAGE_CAREGIVER_KEY = 'dhvani_caregiver_settings_v1';

function loadContacts(): Contact[] {
  return safeReadStorage<Contact[]>(
    STORAGE_CONTACTS_KEY,
    DEFAULT_CONTACTS,
    (v): v is Contact[] => Array.isArray(v) && v.length > 0
  );
}

function loadCaregiverSettings(): CaregiverSettings {
  const stored = safeReadStorage<Partial<CaregiverSettings>>(STORAGE_CAREGIVER_KEY, {});
  return {
    pin: typeof stored.pin === 'string' && /^\d{4}$/.test(stored.pin) ? stored.pin : '1234',
    defaultCity:
      stored.defaultCity && typeof stored.defaultCity.latitude === 'number'
        ? stored.defaultCity
        : DEFAULT_CITY,
    voiceProvider:
      stored.voiceProvider === 'web_speech' ||
      stored.voiceProvider === 'keyboard_dictation' ||
      stored.voiceProvider === 'gemini_pcm'
        ? stored.voiceProvider
        : 'gemini_pcm',
    practiceCompleted: Boolean(stored.practiceCompleted),
    notificationsEnabled: Boolean(stored.notificationsEnabled),
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [languageMode, setLanguageMode] = useState<LanguageMode>(() => {
    const saved = safeReadStorage<string>(STORAGE_LANG_KEY, 'bilingual');
    return saved === 'kn' || saved === 'en' || saved === 'bilingual' ? saved : 'bilingual';
  });
  const [highContrastDark, setHighContrastDark] = useState<boolean>(() => {
    return safeReadStorage<boolean>(STORAGE_THEME_KEY, false);
  });

  const [settings, setSettings] = useState<CaregiverSettings>(loadCaregiverSettings);
  const [contacts, setContacts] = useState<Contact[]>(loadContacts);
  const [callLogs, setCallLogs] = useState<CallLogEntry[]>(loadCallLogs);
  const [reminders, setReminders] = useState<MedicineReminder[]>(loadMedicineReminders);
  const [medicineLogs, setMedicineLogs] = useState<MedicineLogEntry[]>(loadMedicineLogs);

  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null);
  const [activeCall, setActiveCall] = useState<{
    contact: Contact;
    method: 'voice' | 'quick_button' | 'contacts';
    isPractice?: boolean;
  } | null>(null);

  const [activeMedicineAlert, setActiveMedicineAlert] = useState<ActiveMedicineAlert | null>(null);
  const [infoCard, setInfoCard] = useState<InfoAnswerCardData | null>(null);

  // Caregiver Mode Gate (3-second long press -> PIN -> Caregiver View)
  const [isCaregiverGateOpen, setIsCaregiverGateOpen] = useState(false);
  const [isCaregiverUnlocked, setIsCaregiverUnlocked] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0); // 0..100 over 3000ms
  const holdIntervalRef = useRef<number | null>(null);
  const holdStartRef = useRef<number | null>(null);

  // Practice Mode State
  const [practice, setPractice] = useState<PracticeState>({
    active: false,
    step: 1,
    completed: settings.practiceCompleted,
    justCelebratedStep: null,
    showCompletionModal: false,
  });
  const pendingPracticeFinishRef = useRef<boolean>(false);

  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [isContactFormOpen, setIsContactFormOpen] = useState(false);

  const [isResolvingNlp, setIsResolvingNlp] = useState(false);
  const [nlpStatusText, setNlpStatusText] = useState<{ kn: string; en: string } | null>(null);
  const [nlpError, setNlpError] = useState<{ kn: string; en: string } | null>(null);
  const [dictationFocusTick, setDictationFocusTick] = useState(0);

  // Sync High-Contrast Dark Mode with <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', highContrastDark);
    safeWriteStorage(STORAGE_THEME_KEY, highContrastDark);
  }, [highContrastDark]);

  useEffect(() => {
    safeWriteStorage(STORAGE_LANG_KEY, languageMode);
  }, [languageMode]);

  useEffect(() => {
    safeWriteStorage(STORAGE_CONTACTS_KEY, contacts);
  }, [contacts]);

  useEffect(() => {
    safeWriteStorage(STORAGE_CAREGIVER_KEY, settings);
  }, [settings]);

  const guidance = useAudioGuidance(languageMode);

  const updateSettings = useCallback((patch: Partial<CaregiverSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  // --- Medicine Reminder Scheduler (checks every 15s while app is open) ---
  const triggerMedicineAlert = useCallback(
    (alert: ActiveMedicineAlert) => {
      setActiveMedicineAlert(alert);
      haptics.alert();
      sendBrowserMedicineNotification(alert.reminder);

      const spokenEn = `It's time for your ${alert.reminder.nameEn}. ${alert.reminder.doseEn}. Tap green when you have taken it, or say Taken.`;
      const spokenKn = `ಈಗ ನಿಮ್ಮ ${alert.reminder.nameKn} ತೆಗೆದುಕೊಳ್ಳುವ ಸಮಯ. ${alert.reminder.doseKn}. ತೆಗೆದುಕೊಂಡ ನಂತರ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ, ಅಥವಾ ತೆಗೆದುಕೊಂಡೆ ಎಂದು ಹೇಳಿ.`;
      guidance.speak({ en: spokenEn, kn: spokenKn }, true, { preferNativeKannadaTts: true });
    },
    [guidance]
  );

  useEffect(() => {
    const checkDue = () => {
      // Do not interrupt an active phone call or practice mode walkthrough
      if (activeCall || practice.active || isCaregiverUnlocked) return;

      const { alertToShow, autoMissedDoses } = evaluateDueReminders(
        reminders,
        medicineLogs,
        activeMedicineAlert
      );

      if (autoMissedDoses.length > 0) {
        setMedicineLogs((prev) => {
          let next = prev;
          for (const item of autoMissedDoses) {
            next = logMedicineEvent(
              next,
              item.reminder,
              item.scheduledDate,
              item.scheduledTime,
              'missed'
            );
          }
          return next;
        });
      }

      if (alertToShow) {
        triggerMedicineAlert(alertToShow);
      }
    };

    const timer = window.setInterval(checkDue, 15_000);
    return () => window.clearInterval(timer);
  }, [
    activeCall,
    activeMedicineAlert,
    isCaregiverUnlocked,
    medicineLogs,
    practice.active,
    reminders,
    triggerMedicineAlert,
  ]);

  // --- Practice Mode Helpers ---
  const speakPracticeStep = useCallback(
    (stepNum: PracticeStepNumber, prefixWellDone = false) => {
      const def = getPracticeStep(stepNum);
      const en = prefixWellDone
        ? `${BILINGUAL_DICT.common.wellDone.en} ${def.coachEn}`
        : def.coachEn;
      const kn = prefixWellDone
        ? `${BILINGUAL_DICT.common.wellDone.kn} ${def.coachKn}`
        : def.coachKn;
      guidance.speak({ en, kn }, true);
    },
    [guidance]
  );

  const startPracticeMode = useCallback(() => {
    haptics.confirm();
    setIsCaregiverUnlocked(false);
    setPendingConfirmation(null);
    setActiveCall(null);
    setInfoCard(null);
    setActiveMedicineAlert(null);
    setActiveTab('home');
    pendingPracticeFinishRef.current = false;

    setPractice({
      active: true,
      step: 1,
      completed: settings.practiceCompleted,
      justCelebratedStep: null,
      showCompletionModal: false,
    });

    const step1 = getPracticeStep(1);
    guidance.speak(
      {
        en: `Practice mode started. No real calls will be made. ${step1.coachEn}`,
        kn: `ಅಭ್ಯಾಸ ಪ್ರಾರಂಭವಾಗಿದೆ. ನಿಜವಾದ ಕರೆ ಹೋಗುವುದಿಲ್ಲ. ${step1.coachKn}`,
      },
      true
    );
  }, [guidance, settings.practiceCompleted]);

  const finishPracticeWalkthrough = useCallback(() => {
    haptics.success();
    pendingPracticeFinishRef.current = false;
    updateSettings({ practiceCompleted: true });
    setPractice({
      active: false,
      step: 6,
      completed: true,
      justCelebratedStep: null,
      showCompletionModal: true,
    });
    guidance.speak(
      {
        en: BILINGUAL_DICT.practice.completionSpoken.en,
        kn: BILINGUAL_DICT.practice.completionSpoken.kn,
      },
      true
    );
  }, [guidance, updateSettings]);

  const advancePracticeStep = useCallback(
    (completedStep: PracticeStepNumber) => {
      haptics.success();
      if (completedStep >= 6) {
        finishPracticeWalkthrough();
        return;
      }
      const nextStep = (completedStep + 1) as PracticeStepNumber;
      setPractice((prev) => ({
        ...prev,
        step: nextStep,
        justCelebratedStep: completedStep,
      }));
      speakPracticeStep(nextStep, true);
    },
    [finishPracticeWalkthrough, speakPracticeStep]
  );

  const exitPracticeMode = useCallback(() => {
    haptics.cancel();
    pendingPracticeFinishRef.current = false;
    setPendingConfirmation(null);
    setActiveCall(null);
    setPractice((prev) => ({
      ...prev,
      active: false,
      justCelebratedStep: null,
      showCompletionModal: false,
    }));
    guidance.speak({
      en: 'Exited practice mode. You are back on the home screen.',
      kn: 'ಅಭ್ಯಾಸ ನಿಲ್ಲಿಸಲಾಗಿದೆ. ನೀವು ಮುಖಪುಟಕ್ಕೆ ಮರಳಿದ್ದೀರಿ.',
    });
  }, [guidance]);

  // --- Confirmation & Calling Flows ---
  const openConfirmationForContact = useCallback(
    (
      contact: Contact,
      source: 'voice' | 'quick_button' | 'contacts' | 'recent',
      extras?: {
        spokenTranscript?: string;
        detectedTerm?: string;
        guidanceKn?: string;
        guidanceEn?: string;
      }
    ) => {
      haptics.confirm();

      const isPracticeEmergency = practice.active && contact.quickRole === 'emergency';

      const defaultKn = isPracticeEmergency
        ? BILINGUAL_DICT.practice.emergencyPracticeNote.kn
        : contact.quickRole === 'emergency'
          ? 'ತುರ್ತು ಸಹಾಯ 108 ಕ್ಕೆ ಕರೆ ಮಾಡಬೇಕೇ? ಖಚಿತಪಡಿಸಲು ಕೆಂಪು ಬಟನ್ ಒತ್ತಿ.'
          : `ನಿಮ್ಮ ${contact.relationshipKn} ${contact.nameKn} ಅವರಿಗೆ ಕರೆ ಮಾಡಬೇಕೇ? ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.`;

      const defaultEn = isPracticeEmergency
        ? BILINGUAL_DICT.practice.emergencyPracticeNote.en
        : contact.quickRole === 'emergency'
          ? 'Do you want to call Emergency 108? Tap Call 108 to confirm, or tap Cancel.'
          : `Do you want to call your ${contact.relationshipEn}, ${contact.nameEn}? Tap the green button to confirm.`;

      const promptKn = extras?.guidanceKn || defaultKn;
      const promptEn = extras?.guidanceEn || defaultEn;

      setPendingConfirmation({
        contact,
        source,
        spokenTranscript: extras?.spokenTranscript,
        detectedTerm: extras?.detectedTerm,
        guidanceKn: promptKn,
        guidanceEn: promptEn,
      });

      // Advance Practice Step 2 → Step 3 when user says "Call my son" (or selects a contact)
      if (practice.active && (practice.step === 1 || practice.step === 2)) {
        const step3 = getPracticeStep(3);
        setPractice((prev) => ({
          ...prev,
          step: 3,
          justCelebratedStep: 2,
        }));
        guidance.speak(
          {
            en: `${BILINGUAL_DICT.common.wellDone.en} ${step3.coachEn}`,
            kn: `${BILINGUAL_DICT.common.wellDone.kn} ${step3.coachKn}`,
          },
          true
        );
        return;
      }

      guidance.speak({ kn: promptKn, en: promptEn });
    },
    [guidance, practice.active, practice.step]
  );

  const handleConfirmCall = useCallback(() => {
    if (!pendingConfirmation) return;
    const { contact, source } = pendingConfirmation;
    const normalizedMethod: 'voice' | 'quick_button' | 'contacts' =
      source === 'recent' ? 'quick_button' : source;

    setPendingConfirmation(null);
    haptics.success();

    // Practice Mode Step 5: Emergency button NEVER dials real 108/112!
    if (practice.active && contact.quickRole === 'emergency') {
      advancePracticeStep(5);
      return;
    }

    if (practice.active) {
      setActiveCall({ contact, method: normalizedMethod, isPractice: true });
      guidance.speak(
        {
          en: `Well done! Pretend call connected to ${contact.nameEn}. No real call was made. Tap End Practice Call to continue.`,
          kn: `ಚೆನ್ನಾಗಿದೆ! ${contact.nameKn} ಅವರೊಂದಿಗೆ ಅಭ್ಯಾಸ ಕರೆ ಸಂಪರ್ಕವಾಗಿದೆ. ನಿಜವಾದ ಕರೆ ಹೋಗಿಲ್ಲ. ಮುಂದುವರಿಯಲು ಅಭ್ಯಾಸ ಕರೆ ಮುಗಿಸಿ ಒತ್ತಿ.`,
        },
        true
      );
      return;
    }

    setActiveCall({ contact, method: normalizedMethod, isPractice: false });
    guidance.speak({
      kn: `${contact.nameKn} ಅವರಿಗೆ ಕರೆ ಮಾಡಲಾಗುತ್ತಿದೆ.`,
      en: `Calling ${contact.nameEn} now.`,
    });
  }, [advancePracticeStep, guidance, pendingConfirmation, practice.active]);

  const handleCancelConfirmation = useCallback(() => {
    const wasEmergency = pendingConfirmation?.contact.quickRole === 'emergency';
    setPendingConfirmation(null);
    haptics.cancel();

    if (practice.active) {
      if (practice.step === 4) {
        advancePracticeStep(4);
        return;
      }
      if (practice.step === 5 && wasEmergency) {
        advancePracticeStep(5);
        return;
      }
    }

    guidance.speak({
      kn: 'ಕರೆ ರದ್ದು ಮಾಡಲಾಗಿದೆ. ಮತ್ತೆ ಕರೆ ಮಾಡಲು ದೊಡ್ಡ ಮಾತನಾಡಿ ಬಟನ್ ಒತ್ತಿ.',
      en: 'Call cancelled. Tap the big Speak button whenever you want to call.',
    });
  }, [advancePracticeStep, guidance, pendingConfirmation, practice.active]);

  // --- Medicine Reminder Actions ---
  const handleMedicineAlertTaken = useCallback(() => {
    if (!activeMedicineAlert) return;
    const { reminder, scheduledDate, scheduledTime, isTest } = activeMedicineAlert;
    haptics.success();
    setActiveMedicineAlert(null);

    if (!isTest) {
      setMedicineLogs((prev) =>
        logMedicineEvent(prev, reminder, scheduledDate, scheduledTime, 'taken')
      );
    }

    guidance.speak(
      {
        en: BILINGUAL_DICT.medicine.takenSpoken.en,
        kn: BILINGUAL_DICT.medicine.takenSpoken.kn,
      },
      true
    );
  }, [activeMedicineAlert, guidance]);

  const handleMedicineAlertLater = useCallback(() => {
    if (!activeMedicineAlert) return;
    const { reminder, scheduledDate, scheduledTime, attempt, isTest } = activeMedicineAlert;
    haptics.tap();
    setActiveMedicineAlert(null);

    if (!isTest) {
      setMedicineLogs((prev) =>
        logMedicineEvent(prev, reminder, scheduledDate, scheduledTime, 'snoozed')
      );
      snoozeDose(reminder.id, scheduledDate, scheduledTime, attempt);
    }

    guidance.speak(
      {
        en: BILINGUAL_DICT.medicine.snoozedSpoken.en,
        kn: BILINGUAL_DICT.medicine.snoozedSpoken.kn,
      },
      true
    );
  }, [activeMedicineAlert, guidance]);

  const handleMarkScheduledDoseTaken = useCallback(
    (dose: ScheduledDoseStatus) => {
      haptics.success();
      setMedicineLogs((prev) =>
        logMedicineEvent(prev, dose.reminder, dose.scheduledDate, dose.scheduledTime, 'taken')
      );
      guidance.speak(
        {
          en: `${dose.reminder.nameEn} marked as taken. Well done!`,
          kn: `${dose.reminder.nameKn} ತೆಗೆದುಕೊಂಡಿದ್ದೀರಿ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ. ತುಂಬಾ ಒಳ್ಳೆಯದು!`,
        },
        true,
        { preferNativeKannadaTts: true }
      );
    },
    [guidance]
  );

  // --- Info Answer Card Builders (Time, Date, Weather, Medicines, Who Called Today) ---
  const showTimeAnswer = useCallback(() => {
    const now = new Date();
    const time = formatTime12h(now);
    const date = formatFullDateBilingual(now);

    const card: InfoAnswerCardData = {
      kind: 'time',
      titleEn: BILINGUAL_DICT.info.timeTitle.en,
      titleKn: BILINGUAL_DICT.info.timeTitle.kn,
      emoji: '🕒',
      bigValue: time.digitsEn,
      primaryEn: `${date.weekdayEn}, ${date.dateEn}`,
      primaryKn: `${time.kn} · ${date.weekdayKn}, ${date.dateKn}`,
      spokenEn: `${time.spokenEn} Today is ${date.weekdayEn}, ${date.dateEn}.`,
      spokenKn: `${time.spokenKn} ಇಂದು ${date.weekdayKn}, ${date.dateKn}.`,
    };

    haptics.success();
    setInfoCard(card);
    guidance.speak({ en: card.spokenEn, kn: card.spokenKn }, true);

    if (practice.active && practice.step === 6) {
      pendingPracticeFinishRef.current = true;
    }
  }, [guidance, practice.active, practice.step]);

  const showDateAnswer = useCallback(() => {
    const now = new Date();
    const date = formatFullDateBilingual(now);

    const card: InfoAnswerCardData = {
      kind: 'date',
      titleEn: BILINGUAL_DICT.info.dateTitle.en,
      titleKn: BILINGUAL_DICT.info.dateTitle.kn,
      emoji: '📅',
      bigValue: date.weekdayEn,
      primaryEn: date.dateEn,
      primaryKn: `${date.weekdayKn} · ${date.dateKn}`,
      spokenEn: date.spokenEn,
      spokenKn: date.spokenKn,
    };

    haptics.success();
    setInfoCard(card);
    guidance.speak({ en: card.spokenEn, kn: card.spokenKn }, true);

    if (practice.active && practice.step === 6) {
      pendingPracticeFinishRef.current = true;
    }
  }, [guidance, practice.active, practice.step]);

  const showWeatherAnswer = useCallback(async () => {
    haptics.tap();
    setIsResolvingNlp(true);
    setNlpStatusText({
      en: BILINGUAL_DICT.info.loadingWeather.en,
      kn: BILINGUAL_DICT.info.loadingWeather.kn,
    });

    try {
      const report = await fetchWeatherReport(settings.defaultCity);

      const fallbackNoteEn =
        report.fallbackReason === 'location_denied'
          ? `Showing ${report.cityEn}. ${report.summaryEn}`
          : report.summaryEn;
      const fallbackNoteKn =
        report.fallbackReason === 'location_denied'
          ? `${report.cityKn} ಹವಾಮಾನ. ${report.summaryKn}`
          : report.summaryKn;

      const card: InfoAnswerCardData = {
        kind: 'weather',
        titleEn: `${BILINGUAL_DICT.info.weatherTitle.en} · ${report.cityEn}`,
        titleKn: `${BILINGUAL_DICT.info.weatherTitle.kn} · ${report.cityKn}`,
        emoji: report.emoji,
        bigValue: report.isOffline ? undefined : `${report.temperatureC}°C`,
        primaryEn: report.isOffline ? report.conditionEn : `${report.conditionEn} in ${report.cityEn}`,
        primaryKn: report.isOffline ? report.conditionKn : `${report.cityKn}: ${report.conditionKn}`,
        secondaryEn: fallbackNoteEn,
        secondaryKn: fallbackNoteKn,
        spokenEn: report.isOffline
          ? report.summaryEn
          : `In ${report.cityEn}, it is ${report.temperatureC} degrees and ${report.conditionEn}. ${report.summaryEn}`,
        spokenKn: report.isOffline
          ? report.summaryKn
          : `${report.cityKn} ನಲ್ಲಿ ಈಗ ${report.temperatureC} ಡಿಗ್ರಿ ಇದೆ. ${report.summaryKn}`,
      };

      haptics.success();
      setInfoCard(card);
      setNlpStatusText(null);
      guidance.speak({ en: card.spokenEn, kn: card.spokenKn }, true);
    } finally {
      setIsResolvingNlp(false);
    }
  }, [guidance, settings.defaultCity]);

  const showTodayMedicinesAnswer = useCallback(() => {
    const card = buildTodayMedicinesAnswer(reminders, medicineLogs);
    haptics.success();
    setInfoCard(card);
    guidance.speak({ en: card.spokenEn, kn: card.spokenKn }, true, { preferNativeKannadaTts: true });
  }, [guidance, medicineLogs, reminders]);

  const showTodayCallsAnswer = useCallback(() => {
    const card = buildTodayCallsAnswer(callLogs);
    haptics.success();
    setInfoCard(card);
    guidance.speak({ en: card.spokenEn, kn: card.spokenKn }, true);
  }, [callLogs, guidance]);

  // --- Intent Dispatching (Strict priority: Calling → Time/Date/Weather → Medicines) ---
  const applyNlpResult = useCallback(
    (
      data: Partial<NlpResolution>,
      cleaned: string,
      context: IntentContext
    ): boolean => {
      if (context === 'medicine_alert' && activeMedicineAlert) {
        if (data.intent === 'medicine_taken') {
          setNlpStatusText(null);
          handleMedicineAlertTaken();
          return true;
        }
        if (data.intent === 'medicine_later') {
          setNlpStatusText(null);
          handleMedicineAlertLater();
          return true;
        }
      }

      if (context === 'confirm' && data.intent === 'confirm_call' && pendingConfirmation) {
        setNlpStatusText(null);
        handleConfirmCall();
        return true;
      }

      if (context === 'confirm' && data.intent === 'cancel_call') {
        setNlpStatusText(null);
        handleCancelConfirmation();
        return true;
      }

      // 1. Calling intents first
      if (data.intent === 'who_did_i_call') {
        setNlpStatusText(null);
        showTodayCallsAnswer();
        return true;
      }

      if (data.intent === 'call_contact' && data.matchedContactId) {
        const matched = contacts.find((c) => c.id === data.matchedContactId);
        if (matched) {
          setNlpStatusText({
            kn: `ಗುರುತಿಸಲಾಗಿದೆ: ${matched.relationshipKn} · ${matched.nameKn}`,
            en: `Matched: ${matched.relationshipEn} · ${matched.nameEn}`,
          });
          openConfirmationForContact(matched, 'voice', {
            spokenTranscript: cleaned,
            detectedTerm: data.detectedTerm || matched.relationshipEn,
            guidanceKn: data.guidanceKn,
            guidanceEn: data.guidanceEn,
          });
          return true;
        }
      }

      // 2. Time, Date, Weather intents second
      if (data.intent === 'ask_time') {
        setNlpStatusText(null);
        showTimeAnswer();
        return true;
      }

      if (data.intent === 'ask_date') {
        setNlpStatusText(null);
        showDateAnswer();
        return true;
      }

      if (data.intent === 'ask_weather') {
        setNlpStatusText(null);
        void showWeatherAnswer();
        return true;
      }

      // 3. Medicine intents third
      if (data.intent === 'ask_medicines') {
        setNlpStatusText(null);
        showTodayMedicinesAnswer();
        return true;
      }

      return false;
    },
    [
      activeMedicineAlert,
      contacts,
      handleCancelConfirmation,
      handleConfirmCall,
      handleMedicineAlertLater,
      handleMedicineAlertTaken,
      openConfirmationForContact,
      pendingConfirmation,
      showDateAnswer,
      showTimeAnswer,
      showTodayCallsAnswer,
      showTodayMedicinesAnswer,
      showWeatherAnswer,
    ]
  );

  const resolveSpokenCommand = useCallback(
    async (transcript: string, context: IntentContext) => {
      const cleaned = transcript.trim();
      if (!cleaned) return;

      setNlpError(null);

      // 1. Instant local bilingual intent router (<2ms, strict priority order)
      const localMatch = routeIntentLocally(cleaned, contacts, context);
      if (localMatch && applyNlpResult(localMatch, cleaned, context)) {
        return;
      }

      // 2. Complex or conversational Kannada/English utterance → Gemini server NLP
      setIsResolvingNlp(true);
      setNlpStatusText({
        kn: 'ನಿಮ್ಮ ಮಾತನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದೆ...',
        en: 'Understanding your request...',
      });

      try {
        const res = await fetch('/api/nlp/resolve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: cleaned,
            contacts: contacts.map((c) => ({
              id: c.id,
              nameEn: c.nameEn,
              nameKn: c.nameKn,
              relationshipEn: c.relationshipEn,
              relationshipKn: c.relationshipKn,
              quickRole: c.quickRole,
              phone: c.phone,
              aliases: c.aliases,
            })),
            context,
            pendingContactNameEn: pendingConfirmation?.contact.nameEn,
            pendingContactNameKn: pendingConfirmation?.contact.nameKn,
          }),
        });

        const data = (await res.json()) as Partial<NlpResolution> & {
          error?: string;
          guidanceKn?: string;
          guidanceEn?: string;
        };

        if (!res.ok) {
          haptics.error();
          const errKn = data.guidanceKn || BILINGUAL_DICT.common.didntCatch.kn;
          const errEn = data.guidanceEn || BILINGUAL_DICT.common.didntCatch.en;
          setNlpError({ kn: errKn, en: errEn });
          setNlpStatusText(null);
          guidance.speak({ kn: errKn, en: errEn });
          return;
        }

        if (applyNlpResult(data, cleaned, context)) {
          return;
        }

        haptics.error();
        const unknownKn = data.guidanceKn || BILINGUAL_DICT.common.didntCatch.kn;
        const unknownEn = data.guidanceEn || BILINGUAL_DICT.common.didntCatch.en;
        setNlpError({ kn: unknownKn, en: unknownEn });
        setNlpStatusText(null);
        guidance.speak({ kn: unknownKn, en: unknownEn });
      } catch {
        haptics.error();
        const netKn = 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ, ಅಥವಾ ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ.';
        const netEn = 'Connection issue while listening. You can still tap any big button below.';
        setNlpError({ kn: netKn, en: netEn });
        setNlpStatusText(null);
        guidance.speak({ kn: netKn, en: netEn });
      } finally {
        setIsResolvingNlp(false);
      }
    },
    [applyNlpResult, contacts, guidance, pendingConfirmation]
  );

  const resolveAudioCommand = useCallback(
    async (
      audioBase64: string,
      mimeType: string,
      context: IntentContext,
      onTranscriptUpdate: (t: string) => void
    ) => {
      setIsResolvingNlp(true);
      setNlpError(null);
      setNlpStatusText({
        kn: 'ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದೆ...',
        en: 'Understanding what you said...',
      });

      try {
        const res = await fetch('/api/voice/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64,
            mimeType,
            languageHint: languageMode,
            contacts: contacts.map((c) => ({
              id: c.id,
              nameEn: c.nameEn,
              nameKn: c.nameKn,
              relationshipEn: c.relationshipEn,
              relationshipKn: c.relationshipKn,
              quickRole: c.quickRole,
              phone: c.phone,
              aliases: c.aliases,
            })),
            context,
            pendingContactNameEn: pendingConfirmation?.contact.nameEn,
            pendingContactNameKn: pendingConfirmation?.contact.nameKn,
          }),
        });

        const data = (await res.json()) as Partial<NlpResolution> & {
          transcript?: string;
          error?: string;
          guidanceKn?: string;
          guidanceEn?: string;
        };

        if (!res.ok) {
          haptics.error();
          const errKn = data.guidanceKn || BILINGUAL_DICT.common.didntCatch.kn;
          const errEn = data.guidanceEn || BILINGUAL_DICT.common.didntCatch.en;
          setNlpError({ kn: errKn, en: errEn });
          setNlpStatusText(null);
          guidance.speak({ kn: errKn, en: errEn });
          return;
        }

        const spoken = (data.transcript || '').trim();
        if (spoken) {
          onTranscriptUpdate(spoken);
        }

        if (!spoken) {
          haptics.error();
          const silentKn =
            'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ದೊಡ್ಡ ಮಾತನಾಡಿ ಬಟನ್ ಒತ್ತಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.';
          const silentEn =
            'No speech was heard. Tap the big Speak button and speak clearly near the microphone.';
          setNlpError({ kn: silentKn, en: silentEn });
          setNlpStatusText(null);
          guidance.speak({ kn: silentKn, en: silentEn });
          return;
        }

        // Check local priority router first on the transcript so priority rules always win cleanly
        const localPriority = routeIntentLocally(spoken, contacts, context);
        if (localPriority && applyNlpResult(localPriority, spoken, context)) {
          return;
        }

        if (applyNlpResult(data, spoken, context)) {
          return;
        }

        haptics.error();
        const unknownKn = data.guidanceKn || BILINGUAL_DICT.common.didntCatch.kn;
        const unknownEn = data.guidanceEn || BILINGUAL_DICT.common.didntCatch.en;
        setNlpError({ kn: unknownKn, en: unknownEn });
        setNlpStatusText(null);
        guidance.speak({ kn: unknownKn, en: unknownEn });
      } catch {
        haptics.error();
        const netKn = 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ, ಅಥವಾ ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ.';
        const netEn = 'Connection issue while processing voice. You can tap any big button below.';
        setNlpError({ kn: netKn, en: netEn });
        setNlpStatusText(null);
        guidance.speak({ kn: netKn, en: netEn });
      } finally {
        setIsResolvingNlp(false);
      }
    },
    [applyNlpResult, contacts, guidance, languageMode, pendingConfirmation]
  );

  // Main voice capture for Home screen (uses swappable provider)
  const mainVoice = useVoiceCapture({
    provider: settings.voiceProvider,
    languageMode,
    onBeforeStart: () => {
      guidance.stop();
      setNlpError(null);
      setNlpStatusText(null);
    },
    onAudioCaptured: (wavBase64, mimeType) => {
      resolveAudioCommand(wavBase64, mimeType, 'home', (t) =>
        mainVoice.setManualTranscript(t)
      );
    },
    onTextTranscript: (text) => {
      void resolveSpokenCommand(text, 'home');
    },
    onDictationFocusRequest: () => {
      setDictationFocusTick((n) => n + 1);
    },
  });

  // Dedicated voice capture for hands-free Confirmation ("Yes / ಹೌದು" or "No / ಬೇಡ")
  const confirmVoice = useVoiceCapture({
    provider: settings.voiceProvider === 'keyboard_dictation' ? 'gemini_pcm' : settings.voiceProvider,
    languageMode,
    onBeforeStart: () => {
      guidance.stop();
    },
    onAudioCaptured: (wavBase64, mimeType) => {
      resolveAudioCommand(wavBase64, mimeType, 'confirm', (t) =>
        confirmVoice.setManualTranscript(t)
      );
    },
    onTextTranscript: (text) => {
      void resolveSpokenCommand(text, 'confirm');
    },
  });

  // Dedicated voice capture for hands-free Medicine Reminder reply ("Taken / ತೆಗೆದುಕೊಂಡೆ" or "Later / ನಂತರ")
  const medicineVoice = useVoiceCapture({
    provider: settings.voiceProvider === 'keyboard_dictation' ? 'gemini_pcm' : settings.voiceProvider,
    languageMode,
    onBeforeStart: () => {
      guidance.stop();
    },
    onAudioCaptured: (wavBase64, mimeType) => {
      resolveAudioCommand(wavBase64, mimeType, 'medicine_alert', (t) =>
        medicineVoice.setManualTranscript(t)
      );
    },
    onTextTranscript: (text) => {
      void resolveSpokenCommand(text, 'medicine_alert');
    },
  });

  const handleToggleMainSpeak = useCallback(() => {
    haptics.listenStart();
    if (practice.active && practice.step === 1) {
      advancePracticeStep(1);
    }
    if (mainVoice.isListening) {
      mainVoice.stopListening();
    } else {
      void mainVoice.startListening();
    }
  }, [advancePracticeStep, mainVoice, practice.active, practice.step]);

  const handleSubmitTypedOrSampleCommand = useCallback(
    (utterance: string) => {
      haptics.tap();
      mainVoice.setManualTranscript(utterance);
      void resolveSpokenCommand(utterance, 'home');
    },
    [mainVoice, resolveSpokenCommand]
  );

  const handleEndCall = useCallback(
    (durationSeconds: number) => {
      if (!activeCall) return;
      const { contact, method, isPractice } = activeCall;
      setActiveCall(null);
      haptics.tap();

      // Practice call NEVER logs to real callLogs!
      if (isPractice) {
        if (practice.active && practice.step === 3) {
          // Immediately open a practice confirmation card for Step 4 ("Practice Cancelling")
          const sampleContact =
            contacts.find((c) => c.quickRole === 'daughter') ||
            contacts.find((c) => c.quickRole === 'son') ||
            contact;
          const step4 = getPracticeStep(4);
          setPractice((prev) => ({
            ...prev,
            step: 4,
            justCelebratedStep: 3,
          }));
          setPendingConfirmation({
            contact: sampleContact,
            source: 'quick_button',
            guidanceEn: step4.coachEn,
            guidanceKn: step4.coachKn,
          });
          guidance.speak(
            {
              en: `${BILINGUAL_DICT.common.wellDone.en} ${step4.coachEn}`,
              kn: `${BILINGUAL_DICT.common.wellDone.kn} ${step4.coachKn}`,
            },
            true
          );
        }
        return;
      }

      setCallLogs((prev) => appendCallLog(prev, contact, durationSeconds, method));
      guidance.speak({
        kn: `${contact.nameKn} ಅವರೊಂದಿಗಿನ ಕರೆ ಮುಗಿದಿದೆ.`,
        en: `Call with ${contact.nameEn} ended.`,
      });
    },
    [activeCall, contacts, guidance, practice.active, practice.step]
  );

  // --- Caregiver 3-Second Long-Press Handlers ---
  const stopCaregiverHold = useCallback(() => {
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    holdStartRef.current = null;
    setHoldProgress(0);
  }, []);

  const startCaregiverHold = useCallback(() => {
    stopCaregiverHold();
    holdStartRef.current = Date.now();
    haptics.tap();

    holdIntervalRef.current = window.setInterval(() => {
      if (!holdStartRef.current) return;
      const elapsed = Date.now() - holdStartRef.current;
      const pct = Math.min(100, Math.round((elapsed / 3000) * 100));
      setHoldProgress(pct);
      if (elapsed >= 3000) {
        stopCaregiverHold();
        haptics.confirm();
        setIsCaregiverGateOpen(true);
      }
    }, 50);
  }, [stopCaregiverHold]);

  useEffect(() => {
    return () => stopCaregiverHold();
  }, [stopCaregiverHold]);

  // --- Contact CRUD Handlers ---
  const handleSaveContact = useCallback(
    (saved: Contact) => {
      haptics.success();
      setContacts((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        let updated = exists
          ? prev.map((c) => (c.id === saved.id ? saved : c))
          : [...prev, saved];

        if (saved.quickRole !== 'other') {
          updated = updated.map((c) =>
            c.id !== saved.id && c.quickRole === saved.quickRole
              ? { ...c, quickRole: 'other', isQuickAccess: false }
              : c
          );
        }
        return updated;
      });
      setIsContactFormOpen(false);
      setEditingContact(null);
      guidance.speak({
        kn: `${saved.nameKn} ಅವರ ಸಂಪರ್ಕ ಉಳಿಸಲಾಗಿದೆ.`,
        en: `Saved contact for ${saved.nameEn}.`,
      });
    },
    [guidance]
  );

  const handleDeleteContact = useCallback(
    (contactId: string) => {
      const target = contacts.find((c) => c.id === contactId);
      if (!target || target.quickRole === 'emergency') return;
      haptics.cancel();
      setContacts((prev) => prev.filter((c) => c.id !== contactId));
      setIsContactFormOpen(false);
      setEditingContact(null);
      guidance.speak({
        kn: `${target.nameKn} ಅವರ ಸಂಪರ್ಕ ಅಳಿಸಲಾಗಿದೆ.`,
        en: `Deleted contact for ${target.nameEn}.`,
      });
    },
    [contacts, guidance]
  );

  // --- Medicine CRUD Handlers (Caregiver Mode) ---
  const handleSaveReminder = useCallback((saved: MedicineReminder) => {
    haptics.success();
    setReminders((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      const next = exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [...prev, saved];
      saveMedicineReminders(next);
      return next;
    });
  }, []);

  const handleDeleteReminder = useCallback((reminderId: string) => {
    haptics.cancel();
    setReminders((prev) => {
      const next = prev.filter((r) => r.id !== reminderId);
      saveMedicineReminders(next);
      return next;
    });
  }, []);

  const handleTestReminderAlert = useCallback(
    (reminder: MedicineReminder) => {
      triggerMedicineAlert({
        reminder,
        scheduledDate: toLocalDateKey(new Date()),
        scheduledTime: reminder.times[0] || '08:30',
        attempt: 1,
        isTest: true,
      });
    },
    [triggerMedicineAlert]
  );

  const handleSpeakScreenHelp = useCallback(() => {
    haptics.tap();
    if (practice.active) {
      speakPracticeStep(practice.step, false);
      return;
    }
    if (activeTab === 'home') {
      guidance.speak(
        {
          kn: 'ನಮಸ್ಕಾರ. ಕರೆ ಮಾಡಲು ದೊಡ್ಡ ಮಾತನಾಡಿ ಬಟನ್ ಅಥವಾ Wispr Flow ಬಳಸಿ “ಮಗನಿಗೆ ಕಾಲ್ ಮಾಡು” ಅಥವಾ “ಈಗ ಸಮಯ ಎಷ್ಟು” ಎಂದು ಹೇಳಿ, ಅಥವಾ ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ.',
          en: 'Hello. Tap the big Speak button or switch to Wispr Flow to call family, ask the time, date, or weather, or tap Medicines, Recent Calls, or Practice below.',
        },
        true
      );
    } else if (activeTab === 'medicines') {
      showTodayMedicinesAnswer();
    } else if (activeTab === 'contacts') {
      guidance.speak(
        {
          kn: 'ಇದು ನಿಮ್ಮ ಸಂಪರ್ಕಗಳ ಪಟ್ಟಿ. ಕರೆ ಮಾಡಲು ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.',
          en: 'This is your family contacts list. Tap the green Call button next to anyone to confirm and dial.',
        },
        true
      );
    } else {
      guidance.speak(
        {
          kn: 'ಇದು ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಕರೆಗಳ ಪಟ್ಟಿ. ಮತ್ತೆ ಕರೆ ಮಾಡಲು ಯಾರ ಚಿತ್ರವನ್ನಾದರೂ ಒತ್ತಿ.',
          en: 'These are your recent calls. Tap any person to confirm and call again.',
        },
        true
      );
    }
  }, [activeTab, guidance, practice.active, practice.step, showTodayMedicinesAnswer, speakPracticeStep]);

  const combinedVoiceError = mainVoice.errorMessage || nlpError;

  // Remaining medicines count for quiet inline indicator on Medicines button
  const todayDoses = getTodayScheduledDoses(reminders, medicineLogs);
  const remainingMedsCount = todayDoses.filter((d) => d.status !== 'taken').length;

  // Practice highlight mapping
  const currentPracticeTarget = practice.active
    ? getPracticeStep(practice.step).targetHighlight
    : null;

  const voiceStageHighlight =
    currentPracticeTarget === 'mic' ||
    currentPracticeTarget === 'phrase_son' ||
    currentPracticeTarget === 'time_question'
      ? currentPracticeTarget
      : null;

  const confirmHighlight =
    currentPracticeTarget === 'confirm_green' || currentPracticeTarget === 'confirm_cancel'
      ? currentPracticeTarget
      : null;

  const quickGridHighlight = currentPracticeTarget === 'emergency' ? 'emergency' : null;

  const handleCloseInfoCard = useCallback(() => {
    haptics.tap();
    setInfoCard(null);
    if (pendingPracticeFinishRef.current && practice.active) {
      finishPracticeWalkthrough();
    }
  }, [finishPracticeWalkthrough, practice.active]);

  const handleTapCallFromInfoCard = useCallback(
    (entryId: string) => {
      const logEntry = callLogs.find((l) => l.id === entryId);
      if (!logEntry) return;
      const matched: Contact = contacts.find((c) => c.id === logEntry.contactId) ?? {
        id: logEntry.contactId,
        nameEn: logEntry.nameEn,
        nameKn: logEntry.nameKn,
        relationshipEn: logEntry.relationshipEn,
        relationshipKn: logEntry.relationshipKn,
        quickRole: logEntry.quickRole,
        phone: logEntry.phone,
        photoUrl: logEntry.photoUrl,
        aliases: [],
        isQuickAccess: false,
      };
      setInfoCard(null);
      openConfirmationForContact(matched, 'recent');
    },
    [callLogs, contacts, openConfirmationForContact]
  );

  return (
    <div className="min-h-dvh bg-[#F6F3EC] dark:bg-[#0A0D10] text-stone-950 dark:text-slate-100 flex flex-col transition-colors">
      {/* Persistent Unmistakable Practice Mode Banner */}
      {practice.active && (
        <PracticeBanner
          step={practice.step}
          justCelebratedStep={practice.justCelebratedStep}
          languageMode={languageMode}
          onReplayStep={() => {
            haptics.tap();
            speakPracticeStep(practice.step, false);
          }}
          onSkipStep={() => {
            if (practice.step >= 6) {
              finishPracticeWalkthrough();
            } else {
              const nextStep = (practice.step + 1) as PracticeStepNumber;
              haptics.tap();
              setPendingConfirmation(null);
              setActiveCall(null);
              setPractice((prev) => ({
                ...prev,
                step: nextStep,
                justCelebratedStep: null,
              }));
              speakPracticeStep(nextStep, false);
            }
          }}
          onExitPractice={exitPracticeMode}
        />
      )}

      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0A0D10]/95 backdrop-blur-md border-b-2 border-stone-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-[74px] flex items-center justify-between gap-6 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setIsCaregiverUnlocked(false);
              setActiveTab('home');
            }}
            className="text-2xl sm:text-[26px] font-black tracking-tight text-stone-950 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dhvani <span className="font-kannada text-[#0F5E59] dark:text-yellow-400">ಧ್ವನಿ</span>
          </button>

          {/* Zone 2: Primary Text Navigation Links (Desktop) */}
          {!isCaregiverUnlocked && (
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-base font-extrabold text-stone-700 dark:text-slate-300"
            >
              {(
                [
                  { id: 'home', en: 'Call', kn: 'ಕರೆ' },
                  { id: 'medicines', en: 'Medicines', kn: 'ಔಷಧಿ' },
                  { id: 'recent', en: 'Recent Calls', kn: 'ಇತ್ತೀಚಿನ ಕರೆ' },
                  { id: 'contacts', en: 'Contacts', kn: 'ಸಂಪರ್ಕಗಳು' },
                ] as const
              ).map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      haptics.tap();
                      setActiveTab(item.id);
                    }}
                    className={`py-2 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#0F5E59] dark:text-yellow-400 border-[#0F5E59] dark:border-yellow-400'
                        : 'border-transparent hover:text-stone-950 dark:hover:text-white'
                    }`}
                  >
                    {languageMode === 'kn'
                      ? item.kn
                      : languageMode === 'en'
                        ? item.en
                        : `${item.en} · ${item.kn}`}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleSpeakScreenHelp}
              className="min-h-[48px] px-4 rounded-xl bg-[#0F5E59] hover:bg-[#0B4B47] dark:bg-yellow-400 dark:hover:bg-yellow-300 text-white dark:text-slate-950 text-sm sm:text-base font-extrabold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{languageMode === 'kn' ? 'ಧ್ವನಿ ಸಹಾಯ' : 'Audio Help'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-10 space-y-6">
        {/* Persistent Audio Guidance Strip */}
        {!isCaregiverUnlocked && (
          <AudioGuidanceBar
            message={guidance.message}
            languageMode={languageMode}
            isSpeaking={guidance.isSpeaking}
            isMuted={guidance.isMuted}
            speechRate={guidance.speechRate}
            needsAutoplayUnlock={guidance.needsAutoplayUnlock}
            onReplay={guidance.replay}
            onToggleMute={guidance.toggleMute}
            onToggleRate={guidance.toggleRate}
          />
        )}

        {isCaregiverUnlocked ? (
          <CaregiverModeView
            languageMode={languageMode}
            settings={settings}
            reminders={reminders}
            medicineLogs={medicineLogs}
            callLogs={callLogs}
            onUpdateSettings={updateSettings}
            onSaveReminder={handleSaveReminder}
            onDeleteReminder={handleDeleteReminder}
            onTestReminderAlert={handleTestReminderAlert}
            onClearCallLogs={() => {
              haptics.cancel();
              setCallLogs(clearAllCallLogs());
            }}
            onStartPracticeFromCaregiver={startPracticeMode}
            onOpenContactsManager={() => {
              haptics.tap();
              setIsCaregiverUnlocked(false);
              setActiveTab('contacts');
            }}
            onExitCaregiver={() => {
              haptics.tap();
              setIsCaregiverUnlocked(false);
              setActiveTab('home');
            }}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  <div className="lg:col-span-7">
                    <VoiceStage
                      languageMode={languageMode}
                      onLanguageModeChange={(mode) => {
                        haptics.tap();
                        setLanguageMode(mode);
                      }}
                      highContrastDark={highContrastDark}
                      onToggleTheme={() => {
                        haptics.tap();
                        setHighContrastDark((v) => !v);
                      }}
                      voiceProvider={settings.voiceProvider}
                      onVoiceProviderChange={(provider) => {
                        haptics.tap();
                        updateSettings({ voiceProvider: provider });
                        if (provider === 'keyboard_dictation') {
                          setDictationFocusTick((n) => n + 1);
                        }
                      }}
                      isListening={mainVoice.isListening}
                      isVoiceDetected={mainVoice.isVoiceDetected}
                      isResolvingNlp={isResolvingNlp}
                      interimTranscript={mainVoice.interimTranscript}
                      finalTranscript={mainVoice.finalTranscript}
                      nlpStatusText={nlpStatusText}
                      errorMessage={combinedVoiceError}
                      audioLevels={mainVoice.audioLevels}
                      practiceHighlight={voiceStageHighlight}
                      dictationFocusTick={dictationFocusTick}
                      onToggleSpeak={handleToggleMainSpeak}
                      onSubmitCommand={handleSubmitTypedOrSampleCommand}
                    />
                  </div>

                  <div className="lg:col-span-5">
                    <QuickAccessGrid
                      contacts={contacts}
                      languageMode={languageMode}
                      isPracticeMode={practice.active}
                      practiceHighlight={quickGridHighlight}
                      onSelectContact={(contact) =>
                        openConfirmationForContact(contact, 'quick_button')
                      }
                    />
                  </div>
                </div>

                {/* Single Uncluttered Secondary Row: Medicines, Recent Calls, Practice */}
                <section aria-label="More Helpful Tools" className="pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setActiveTab('medicines');
                      }}
                      className="min-h-[92px] px-5 py-4 rounded-3xl border-2 border-[#0F5E59] dark:border-teal-400 bg-white hover:bg-teal-50/60 dark:bg-[#13181E] dark:hover:bg-slate-800 text-stone-950 dark:text-white flex items-center justify-center gap-4 shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/70 flex items-center justify-center shrink-0">
                        <Pill
                          className="w-8 h-8 text-[#0F5E59] dark:text-teal-300"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="text-left leading-tight">
                        {languageMode !== 'kn' && (
                          <div className="text-2xl font-black">
                            {BILINGUAL_DICT.nav.medicines.en}
                          </div>
                        )}
                        {languageMode !== 'en' && (
                          <div
                            className={`font-kannada ${
                              languageMode === 'kn'
                                ? 'text-2xl font-black'
                                : 'text-xl font-extrabold text-[#0F5E59] dark:text-teal-300'
                            }`}
                          >
                            {BILINGUAL_DICT.nav.medicines.kn}
                          </div>
                        )}
                        {remainingMedsCount > 0 && (
                          <div className="text-sm font-bold text-stone-600 dark:text-slate-400 mt-0.5">
                            {languageMode === 'kn'
                              ? `ಇಂದು ${remainingMedsCount} ಬಾಕಿ`
                              : `${remainingMedsCount} left today`}
                          </div>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        haptics.tap();
                        setActiveTab('recent');
                      }}
                      className="min-h-[92px] px-5 py-4 rounded-3xl border-2 border-stone-300 hover:border-[#0F5E59] dark:border-slate-700 dark:hover:border-yellow-400 bg-white hover:bg-stone-50 dark:bg-[#13181E] dark:hover:bg-slate-800 text-stone-950 dark:text-white flex items-center justify-center gap-4 shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-[#F4F0E8] dark:bg-slate-800 flex items-center justify-center shrink-0">
                        <Clock
                          className="w-8 h-8 text-[#0F5E59] dark:text-yellow-400"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="text-left leading-tight">
                        {languageMode !== 'kn' && (
                          <div className="text-2xl font-black">
                            {BILINGUAL_DICT.nav.recentCalls.en}
                          </div>
                        )}
                        {languageMode !== 'en' && (
                          <div
                            className={`font-kannada ${
                              languageMode === 'kn'
                                ? 'text-2xl font-black'
                                : 'text-xl font-extrabold text-stone-700 dark:text-yellow-300'
                            }`}
                          >
                            {BILINGUAL_DICT.nav.recentCalls.kn}
                          </div>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={startPracticeMode}
                      className="min-h-[92px] px-5 py-4 rounded-3xl border-2 border-amber-600 dark:border-amber-400 bg-amber-50/90 hover:bg-amber-100 dark:bg-[#13181E] dark:hover:bg-slate-800 text-stone-950 dark:text-white flex items-center justify-center gap-4 shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-amber-200/70 dark:bg-amber-950/70 flex items-center justify-center shrink-0">
                        <GraduationCap
                          className="w-8 h-8 text-amber-900 dark:text-amber-300"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="text-left leading-tight">
                        {languageMode !== 'kn' && (
                          <div className="text-2xl font-black">
                            {BILINGUAL_DICT.nav.practice.en}
                          </div>
                        )}
                        {languageMode !== 'en' && (
                          <div
                            className={`font-kannada ${
                              languageMode === 'kn'
                                ? 'text-2xl font-black'
                                : 'text-xl font-extrabold text-amber-900 dark:text-amber-300'
                            }`}
                          >
                            {BILINGUAL_DICT.nav.practice.kn}
                          </div>
                        )}
                      </div>
                    </button>
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'medicines' && (
              <MedicinesView
                reminders={reminders}
                logs={medicineLogs}
                languageMode={languageMode}
                onMarkTaken={handleMarkScheduledDoseTaken}
                onSpeakDoseKannada={(dose) => {
                  haptics.tap();
                  const line = buildDoseKannadaVoiceLine(dose);
                  guidance.speakKannada(line.kn, line.en);
                }}
                onReadTodayKannadaAloud={() => {
                  haptics.tap();
                  const card = buildTodayMedicinesAnswer(reminders, medicineLogs);
                  setInfoCard(card);
                  guidance.speakKannada(card.spokenKn, card.spokenEn);
                }}
                onAddMedicineQuick={(saved) => {
                  handleSaveReminder(saved);
                  guidance.speakKannada(
                    `${saved.nameKn} ಔಷಧಿಯನ್ನು ನಿಮ್ಮ ಪಟ್ಟಿಗೆ ಸೇರಿಸಲಾಗಿದೆ.`,
                    `Added ${saved.nameEn} to your daily medicines.`
                  );
                }}
                onBackHome={() => {
                  haptics.tap();
                  setActiveTab('home');
                }}
              />
            )}

            {activeTab === 'contacts' && (
              <ContactsView
                contacts={contacts}
                languageMode={languageMode}
                onCallContact={(contact) => openConfirmationForContact(contact, 'contacts')}
                onEditContact={(contact) => {
                  haptics.tap();
                  setEditingContact(contact);
                  setIsContactFormOpen(true);
                }}
                onDeleteContact={handleDeleteContact}
                onAddContact={() => {
                  haptics.tap();
                  setEditingContact(null);
                  setIsContactFormOpen(true);
                }}
              />
            )}

            {activeTab === 'recent' && (
              <RecentCallsView
                logs={callLogs}
                contacts={contacts}
                languageMode={languageMode}
                onCallAgain={(contact) => openConfirmationForContact(contact, 'recent')}
              />
            )}

            {/* Quiet 3-Second Long-Press Caregiver Gate Trigger */}
            <footer className="pt-4 border-t border-stone-300/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm font-semibold text-stone-600 dark:text-slate-400">
                Dhvani · ಧ್ವನಿ — Accessible Bilingual Voice Calling &amp; Senior Care
              </p>

              <button
                type="button"
                onPointerDown={startCaregiverHold}
                onPointerUp={stopCaregiverHold}
                onPointerLeave={stopCaregiverHold}
                onPointerCancel={stopCaregiverHold}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                    e.preventDefault();
                    startCaregiverHold();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    stopCaregiverHold();
                  }
                }}
                aria-label="Hold for 3 seconds to open Caregiver Settings"
                className="relative overflow-hidden select-none min-h-[48px] px-4 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-[#13181E] text-stone-700 dark:text-slate-300 text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[#0F5E59]/20 dark:bg-yellow-400/25 transition-all duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
                <Lock className="w-4 h-4 shrink-0 relative z-10" aria-hidden="true" />
                <span className="relative z-10 whitespace-nowrap">
                  {holdProgress > 0
                    ? `Keep holding... ${Math.ceil(((100 - holdProgress) / 100) * 3)}s`
                    : languageMode === 'kn'
                      ? BILINGUAL_DICT.nav.caregiverHold.kn
                      : BILINGUAL_DICT.nav.caregiverHold.en}
                </span>
              </button>
            </footer>
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Thumb Zone) */}
      {!isCaregiverUnlocked && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0A0D10]/95 backdrop-blur-md border-t-2 border-stone-200 dark:border-slate-800"
        >
          <div className="grid grid-cols-4 h-[68px]">
            {(
              [
                { id: 'home', en: 'Call', kn: 'ಕರೆ', icon: Phone },
                { id: 'medicines', en: 'Medicines', kn: 'ಔಷಧಿ', icon: Pill },
                { id: 'recent', en: 'Recent', kn: 'ಇತ್ತೀಚಿನ', icon: Clock },
                { id: 'contacts', en: 'Contacts', kn: 'ಸಂಪರ್ಕ', icon: Users },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    haptics.tap();
                    setActiveTab(item.id);
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 text-xs font-extrabold transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#0F5E59] dark:text-yellow-400'
                      : 'text-stone-600 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-6 h-6" strokeWidth={isActive ? 2.6 : 2} aria-hidden="true" />
                  <span className="whitespace-nowrap">
                    {languageMode === 'kn' ? item.kn : item.en}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Step 2: Verification Confirmation Card */}
      {pendingConfirmation && (
        <ConfirmationModal
          pending={pendingConfirmation}
          languageMode={languageMode}
          voiceProvider={settings.voiceProvider}
          isListeningForConfirm={confirmVoice.isListening}
          confirmTranscript={confirmVoice.interimTranscript || confirmVoice.finalTranscript}
          isPracticeMode={practice.active}
          practiceHighlight={confirmHighlight}
          onConfirmCall={handleConfirmCall}
          onCancel={() => {
            confirmVoice.cancelListening();
            handleCancelConfirmation();
          }}
          onReplayPrompt={() => {
            haptics.tap();
            guidance.speak(
              {
                kn: pendingConfirmation.guidanceKn || '',
                en: pendingConfirmation.guidanceEn || '',
              },
              true
            );
          }}
          onToggleVoiceConfirm={() => {
            haptics.listenStart();
            if (confirmVoice.isListening) {
              confirmVoice.stopListening();
            } else {
              void confirmVoice.startListening();
            }
          }}
          onWisprConfirmText={(text) => {
            void resolveSpokenCommand(text, 'confirm');
          }}
        />
      )}

      {/* Active Call Overlay (Real or Practice Pretend Call) */}
      {activeCall && (
        <ActiveCallOverlay
          contact={activeCall.contact}
          languageMode={languageMode}
          isPracticeMode={Boolean(activeCall.isPractice)}
          onEndCall={handleEndCall}
        />
      )}

      {/* Full-Screen Medicine Reminder Alert */}
      {activeMedicineAlert && (
        <MedicineReminderOverlay
          alert={activeMedicineAlert}
          languageMode={languageMode}
          voiceProvider={settings.voiceProvider}
          isListeningForReply={medicineVoice.isListening}
          replyTranscript={medicineVoice.interimTranscript || medicineVoice.finalTranscript}
          onTaken={() => {
            medicineVoice.cancelListening();
            handleMedicineAlertTaken();
          }}
          onLater={() => {
            medicineVoice.cancelListening();
            handleMedicineAlertLater();
          }}
          onReplayKannada={() => {
            haptics.tap();
            const r = activeMedicineAlert.reminder;
            guidance.speakKannada(
              `ಈಗ ನಿಮ್ಮ ${r.nameKn} ತೆಗೆದುಕೊಳ್ಳುವ ಸಮಯ. ${r.doseKn}. ತೆಗೆದುಕೊಂಡ ನಂತರ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ.`,
              `${r.nameEn}: ${r.doseEn}`
            );
          }}
          onToggleVoiceReply={() => {
            haptics.listenStart();
            if (medicineVoice.isListening) {
              medicineVoice.stopListening();
            } else {
              void medicineVoice.startListening();
            }
          }}
          onWisprReplyText={(text) => {
            void resolveSpokenCommand(text, 'medicine_alert');
          }}
        />
      )}

      {/* Time, Date, Weather, Today's Medicines & Today's Calls Answer Card */}
      {infoCard && (
        <InfoAnswerCard
          data={infoCard}
          languageMode={languageMode}
          onClose={handleCloseInfoCard}
          onReplay={() => {
            haptics.tap();
            guidance.speak({ en: infoCard.spokenEn, kn: infoCard.spokenKn }, true);
          }}
          onTapCallItem={infoCard.kind === 'today_calls' ? handleTapCallFromInfoCard : undefined}
        />
      )}

      {/* Practice Mode Completion Celebration */}
      {practice.showCompletionModal && (
        <PracticeCompletionModal
          languageMode={languageMode}
          onGoHome={() => {
            haptics.tap();
            setPractice((prev) => ({ ...prev, showCompletionModal: false }));
          }}
          onPracticeAgain={startPracticeMode}
        />
      )}

      {/* Caregiver PIN Gate Modal */}
      {isCaregiverGateOpen && (
        <CaregiverGateModal
          expectedPin={settings.pin}
          languageMode={languageMode}
          onUnlock={() => {
            setIsCaregiverGateOpen(false);
            setIsCaregiverUnlocked(true);
          }}
          onClose={() => {
            haptics.cancel();
            setIsCaregiverGateOpen(false);
          }}
        />
      )}

      {/* Caregiver Contact Add/Edit Modal */}
      {isContactFormOpen && (
        <ContactFormModal
          contact={editingContact}
          languageMode={languageMode}
          onSave={handleSaveContact}
          onDelete={handleDeleteContact}
          onClose={() => {
            haptics.cancel();
            setIsContactFormOpen(false);
            setEditingContact(null);
          }}
        />
      )}
    </div>
  );
}
