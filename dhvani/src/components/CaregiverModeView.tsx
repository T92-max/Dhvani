import { ChangeEvent, FormEvent, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  CheckCircle2,
  CloudSun,
  GraduationCap,
  KeyRound,
  Mic,
  Pencil,
  Pill,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import {
  getLast7DaysAdherence,
  getTodayScheduledDoses,
  PRESET_MEDICINE_PHOTOS,
  requestNotificationPermission,
} from '../services/reminderScheduler';
import { PRESET_CITIES } from '../services/weatherService';
import {
  CallLogEntry,
  CaregiverSettings,
  LanguageMode,
  MedicineLogEntry,
  MedicineReminder,
  VoiceProvider,
  WeekdayIndex,
} from '../types';
import { formatHHmm12h, SHORT_WEEKDAYS_EN } from '../utils/dateTimeKannada';

interface CaregiverModeViewProps {
  languageMode: LanguageMode;
  settings: CaregiverSettings;
  reminders: MedicineReminder[];
  medicineLogs: MedicineLogEntry[];
  callLogs: CallLogEntry[];
  onUpdateSettings: (patch: Partial<CaregiverSettings>) => void;
  onSaveReminder: (reminder: MedicineReminder) => void;
  onDeleteReminder: (reminderId: string) => void;
  onTestReminderAlert: (reminder: MedicineReminder) => void;
  onClearCallLogs: () => void;
  onStartPracticeFromCaregiver: () => void;
  onOpenContactsManager: () => void;
  onExitCaregiver: () => void;
}

const ALL_DAYS: WeekdayIndex[] = [0, 1, 2, 3, 4, 5, 6];

export function CaregiverModeView({
  languageMode,
  settings,
  reminders,
  medicineLogs,
  callLogs,
  onUpdateSettings,
  onSaveReminder,
  onDeleteReminder,
  onTestReminderAlert,
  onClearCallLogs,
  onStartPracticeFromCaregiver,
  onOpenContactsManager,
  onExitCaregiver,
}: CaregiverModeViewProps) {
  const [section, setSection] = useState<'medicines' | 'settings' | 'logs'>('medicines');

  // Reminder Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameEn, setNameEn] = useState('');
  const [nameKn, setNameKn] = useState('');
  const [doseEn, setDoseEn] = useState('');
  const [doseKn, setDoseKn] = useState('');
  const [times, setTimes] = useState<string[]>(['08:30']);
  const [newTimeInput, setNewTimeInput] = useState('20:30');
  const [daysOfWeek, setDaysOfWeek] = useState<WeekdayIndex[]>(ALL_DAYS);
  const [photoUrl, setPhotoUrl] = useState<string>(PRESET_MEDICINE_PHOTOS[0].url);
  const [formError, setFormError] = useState('');

  // Call log clear confirmation
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);

  // PIN update state
  const [newPin, setNewPin] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState(false);

  // Notification permission status
  const [notifFeedback, setNotifFeedback] = useState('');

  const todayDoses = getTodayScheduledDoses(reminders, medicineLogs);
  const adherence7d = getLast7DaysAdherence(medicineLogs);

  const openAddForm = () => {
    setEditingId(null);
    setNameEn('');
    setNameKn('');
    setDoseEn('1 tablet after food');
    setDoseKn('ಊಟದ ನಂತರ 1 ಮಾತ್ರೆ');
    setTimes(['08:30']);
    setNewTimeInput('20:30');
    setDaysOfWeek(ALL_DAYS);
    setPhotoUrl(PRESET_MEDICINE_PHOTOS[0].url);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (r: MedicineReminder) => {
    setEditingId(r.id);
    setNameEn(r.nameEn);
    setNameKn(r.nameKn);
    setDoseEn(r.doseEn);
    setDoseKn(r.doseKn);
    setTimes([...r.times]);
    setNewTimeInput('14:00');
    setDaysOfWeek([...r.daysOfWeek]);
    setPhotoUrl(r.photoUrl || '');
    setFormError('');
    setIsFormOpen(true);
  };

  const handleAddTime = () => {
    if (!newTimeInput) return;
    if (!times.includes(newTimeInput)) {
      setTimes((prev) => [...prev, newTimeInput].sort());
    }
  };

  const handleRemoveTime = (t: string) => {
    if (times.length <= 1) return;
    setTimes((prev) => prev.filter((item) => item !== t));
  };

  const toggleDay = (day: WeekdayIndex) => {
    setDaysOfWeek((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev;
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b) as WeekdayIndex[];
    });
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitReminder = (e: FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) {
      setFormError('Please enter the medicine name in English.');
      return;
    }
    if (times.length === 0) {
      setFormError('Please add at least one reminder time.');
      return;
    }

    const saved: MedicineReminder = {
      id: editingId || `med-${Date.now()}`,
      nameEn: nameEn.trim(),
      nameKn: nameKn.trim() || nameEn.trim(),
      doseEn: doseEn.trim() || '1 tablet',
      doseKn: doseKn.trim() || doseEn.trim() || '1 ಮಾತ್ರೆ',
      times,
      daysOfWeek,
      photoUrl: photoUrl || undefined,
      active: true,
    };

    onSaveReminder(saved);
    setIsFormOpen(false);
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission();
    onUpdateSettings({ notificationsEnabled: granted });
    setNotifFeedback(
      granted
        ? 'Browser notifications enabled for medicine alerts.'
        : 'Browser notifications were not permitted; in-app full-screen alerts will still work whenever Dhvani is open.'
    );
  };

  const handleSaveNewPin = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) return;
    onUpdateSettings({ pin: newPin });
    setNewPin('');
    setPinSavedMsg(true);
    window.setTimeout(() => setPinSavedMsg(false), 3000);
  };

  return (
    <section aria-labelledby="caregiver-dashboard-title" className="space-y-6">
      {/* Caregiver Header Bar */}
      <div className="rounded-3xl bg-slate-900 dark:bg-slate-900 text-white border-2 border-slate-700 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-extrabold uppercase tracking-wider text-yellow-400">
            PIN-Protected Area · ಪಾಲಕರ ವಿಭಾಗ
          </div>
          <h1 id="caregiver-dashboard-title" className="text-2xl sm:text-3xl font-black">
            {languageMode === 'kn'
              ? BILINGUAL_DICT.caregiver.dashboardTitle.kn
              : `${BILINGUAL_DICT.caregiver.dashboardTitle.en} · ${BILINGUAL_DICT.caregiver.dashboardTitle.kn}`}
          </h1>
        </div>

        <button
          type="button"
          onClick={onExitCaregiver}
          className="min-h-[56px] px-5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-lg flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{BILINGUAL_DICT.caregiver.exitCaregiver.en}</span>
        </button>
      </div>

      {/* Section Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(
          [
            { id: 'medicines', label: 'Medicines & Adherence', icon: Pill },
            { id: 'settings', label: 'Weather, Voice & PIN', icon: CloudSun },
            { id: 'logs', label: 'Call Log, Practice & Contacts', icon: GraduationCap },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`min-h-[60px] px-4 py-3 rounded-2xl border-2 font-extrabold text-base sm:text-lg flex items-center justify-center gap-2.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-700 dark:bg-yellow-400 text-white dark:text-slate-950 border-blue-800 dark:border-yellow-300'
                  : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MEDICINES & 7-DAY ADHERENCE */}
      {section === 'medicines' && (
        <div className="space-y-6">
          {/* Today's Adherence + 7-Day Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-black text-slate-950 dark:text-white">
                  Today’s Doses ({todayDoses.filter((d) => d.status === 'taken').length}/{todayDoses.length} Taken)
                </h2>
              </div>

              {todayDoses.length === 0 ? (
                <p className="text-base font-semibold text-slate-600 dark:text-slate-400">
                  No doses scheduled for today.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {todayDoses.map((dose) => {
                    const t = formatHHmm12h(dose.scheduledTime);
                    return (
                      <div
                        key={dose.doseKey}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-lg font-extrabold text-slate-950 dark:text-white truncate">
                            {dose.reminder.nameEn}{' '}
                            <span className="font-kannada text-base font-bold text-teal-800 dark:text-teal-300">
                              · {dose.reminder.nameKn}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                            {t.en} · {dose.reminder.doseEn}
                          </div>
                          <div className="font-kannada text-sm font-bold text-slate-700 dark:text-slate-300">
                            {t.kn} · {dose.reminder.doseKn}
                          </div>
                        </div>
                        <span
                          className={`text-sm font-black uppercase tracking-wide shrink-0 ${
                            dose.status === 'taken'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : dose.status === 'missed'
                                ? 'text-red-700 dark:text-red-400'
                                : dose.status === 'snoozed'
                                  ? 'text-blue-700 dark:text-blue-300'
                                  : 'text-amber-800 dark:text-yellow-300'
                          }`}
                        >
                          {dose.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <h2 className="text-xl font-black text-slate-950 dark:text-white">
                Last 7 Days Adherence Summary
              </h2>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {adherence7d.map((day) => (
                  <div
                    key={day.dateKey}
                    className="py-2.5 flex items-center justify-between gap-3 text-base font-bold"
                  >
                    <span className="text-slate-900 dark:text-white w-24 shrink-0">
                      {day.labelEn}
                    </span>
                    <div className="flex items-center gap-4 text-sm sm:text-base font-extrabold tabular-nums">
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Taken: {day.taken}
                      </span>
                      <span className="text-red-700 dark:text-red-400">
                        Missed: {day.missed}
                      </span>
                      {day.snoozed > 0 && (
                        <span className="text-blue-700 dark:text-blue-300">
                          Snoozed: {day.snoozed}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Medicine Reminders List + Add / Edit Form */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-950 dark:text-white">
                  Scheduled Medicines
                </h2>
                <p className="text-base font-semibold text-slate-600 dark:text-slate-400">
                  Add, edit, delete, or test full-screen medicine reminders.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="min-h-[52px] px-4 rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-base flex items-center gap-2 cursor-pointer"
                >
                  <Bell className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {settings.notificationsEnabled ? 'Alerts Enabled' : 'Enable Browser Alerts'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={openAddForm}
                  className="min-h-[52px] px-5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-base flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Add Medicine</span>
                </button>
              </div>
            </div>

            {notifFeedback && (
              <p className="text-base font-bold text-blue-800 dark:text-yellow-300">
                {notifFeedback}
              </p>
            )}

            {isFormOpen && (
              <form
                onSubmit={handleSubmitReminder}
                className="rounded-2xl border-2 border-blue-700 dark:border-yellow-400 bg-slate-50 dark:bg-slate-950 p-5 space-y-4"
              >
                <h3 className="text-xl font-black text-slate-950 dark:text-white">
                  {editingId ? 'Edit Medicine Reminder' : 'New Medicine Reminder'}
                </h3>

                {formError && (
                  <p className="text-base font-bold text-red-700 dark:text-red-300">{formError}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                      Medicine Name (English) *
                    </span>
                    <input
                      type="text"
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                      placeholder="e.g. BP Tablet (Amlodipine)"
                      className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-semibold"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                      Medicine Name (Kannada · ಕನ್ನಡ)
                    </span>
                    <input
                      type="text"
                      value={nameKn}
                      onChange={(e) => setNameKn(e.target.value)}
                      placeholder="ಉದಾ: ಬಿಪಿ ಮಾತ್ರೆ"
                      className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-kannada font-semibold"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                      Dose Note (English)
                    </span>
                    <input
                      type="text"
                      value={doseEn}
                      onChange={(e) => setDoseEn(e.target.value)}
                      placeholder="e.g. 1 tablet after food"
                      className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-semibold"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                      Dose Note (Kannada · ಕನ್ನಡ)
                    </span>
                    <input
                      type="text"
                      value={doseKn}
                      onChange={(e) => setDoseKn(e.target.value)}
                      placeholder="ಉದಾ: ಊಟದ ನಂತರ 1 ಮಾತ್ರೆ"
                      className="w-full min-h-[48px] px-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-kannada font-semibold"
                    />
                  </label>
                </div>

                {/* Multiple Times of Day */}
                <div className="space-y-2">
                  <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 block">
                    Times of Day
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {times.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleRemoveTime(t)}
                        title={times.length > 1 ? 'Tap to remove time' : 'At least one time required'}
                        className="min-h-[44px] px-3.5 rounded-xl bg-blue-700 text-white font-mono font-bold text-base flex items-center gap-2 cursor-pointer"
                      >
                        <span>{formatHHmm12h(t).en}</span>
                        {times.length > 1 && <span aria-hidden="true">×</span>}
                      </button>
                    ))}
                    <input
                      type="time"
                      value={newTimeInput}
                      onChange={(e) => setNewTimeInput(e.target.value)}
                      className="min-h-[44px] px-3 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-950 dark:text-white font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleAddTime}
                      className="min-h-[44px] px-4 rounded-xl border-2 border-blue-700 dark:border-yellow-400 text-blue-800 dark:text-yellow-300 font-extrabold cursor-pointer"
                    >
                      + Add Time
                    </button>
                  </div>
                </div>

                {/* Days of Week */}
                <div className="space-y-2">
                  <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 block">
                    Days of Week
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ALL_DAYS.map((day) => {
                      const active = daysOfWeek.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`min-h-[44px] min-w-[56px] px-3 rounded-xl border-2 font-extrabold text-sm cursor-pointer ${
                            active
                              ? 'bg-blue-700 dark:bg-yellow-400 text-white dark:text-slate-950 border-blue-800 dark:border-yellow-300'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {SHORT_WEEKDAYS_EN[day]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Photo of Pill / Strip */}
                <div className="space-y-2">
                  <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 block">
                    Photo of Pill / Strip (Optional)
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {PRESET_MEDICINE_PHOTOS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setPhotoUrl(preset.url)}
                        className={`p-1.5 rounded-xl border-2 flex items-center gap-2 cursor-pointer ${
                          photoUrl === preset.url
                            ? 'border-blue-700 dark:border-yellow-400 bg-blue-50 dark:bg-slate-800'
                            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                        <span className="text-sm font-bold pr-2 text-slate-900 dark:text-white">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                    <label className="min-h-[48px] px-4 rounded-xl border-2 border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold text-sm flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="min-h-[52px] px-5 rounded-xl border-2 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-extrabold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[52px] px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold cursor-pointer"
                  >
                    Save Medicine
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {rem.photoUrl ? (
                      <img
                        src={rem.photoUrl}
                        alt={rem.nameEn}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-yellow-300 flex items-center justify-center shrink-0">
                        <Pill className="w-8 h-8" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xl font-black text-slate-950 dark:text-white">
                        {rem.nameEn}{' '}
                        <span className="font-kannada text-lg font-extrabold text-teal-800 dark:text-teal-300">
                          · {rem.nameKn}
                        </span>
                      </div>
                      <div className="font-kannada text-base font-bold text-slate-800 dark:text-slate-200">
                        {rem.doseKn} · {rem.times.map((t) => formatHHmm12h(t).kn).join(', ')}
                      </div>
                      <div className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                        {rem.doseEn} · {rem.times.map((t) => formatHHmm12h(t).en).join(', ')}
                      </div>
                      <div className="text-sm font-bold text-slate-500 dark:text-slate-400">
                        {rem.daysOfWeek.length === 7
                          ? 'Every day · ಪ್ರತಿದಿನ'
                          : rem.daysOfWeek.map((d) => SHORT_WEEKDAYS_EN[d]).join(', ')}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTestReminderAlert(rem)}
                      className="min-h-[48px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Test Alert Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(rem)}
                      className="min-h-[48px] px-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(rem.id)}
                      className="min-h-[48px] px-4 rounded-xl border-2 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WEATHER CITY, VOICE PROVIDER & CAREGIVER PIN */}
      {section === 'settings' && (
        <div className="space-y-6">
          {/* Default Weather City */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <CloudSun className="w-6 h-6 text-blue-700 dark:text-yellow-400" aria-hidden="true" />
              <h2 className="text-2xl font-black text-slate-950 dark:text-white">
                Default Weather City (Fallback)
              </h2>
            </div>
            <p className="text-base font-semibold text-slate-600 dark:text-slate-400">
              Used when location permission is denied or unavailable. Powered by Open-Meteo (no API key).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PRESET_CITIES.map((city) => {
                const selected = settings.defaultCity.nameEn === city.nameEn;
                return (
                  <button
                    key={city.nameEn}
                    type="button"
                    onClick={() => onUpdateSettings({ defaultCity: city })}
                    className={`min-h-[56px] px-4 py-2.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-700 dark:bg-yellow-400 text-white dark:text-slate-950 border-blue-800 dark:border-yellow-300'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <div className="text-base font-black">{city.nameEn}</div>
                    <div className="font-kannada text-sm font-bold opacity-90">{city.nameKn}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Swappable Voice Input Provider */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Mic className="w-6 h-6 text-blue-700 dark:text-yellow-400" aria-hidden="true" />
              <h2 className="text-2xl font-black text-slate-950 dark:text-white">
                Voice Input Provider
              </h2>
            </div>
            <p className="text-base font-semibold text-slate-600 dark:text-slate-400">
              Switch between Dhvani’s built-in microphone capture, browser Web Speech API, or keyboard dictation (for Wispr Flow).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: 'gemini_pcm',
                    title: 'Dhvani Mic (Recommended)',
                    desc: 'Direct audio capture + Kannada/English recognition.',
                  },
                  {
                    id: 'web_speech',
                    title: 'Web Speech API',
                    desc: 'Live browser speech recognition with automatic fallback.',
                  },
                  {
                    id: 'keyboard_dictation',
                    title: 'Keyboard Dictation (Wispr Flow)',
                    desc: 'Auto-focuses a huge dictation box when Mic is tapped.',
                  },
                ] as Array<{ id: VoiceProvider; title: string; desc: string }>
              ).map((opt) => {
                const selected = settings.voiceProvider === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ voiceProvider: opt.id })}
                    className={`min-h-[84px] p-4 rounded-2xl border-2 text-left space-y-1 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-700 dark:bg-yellow-400 text-white dark:text-slate-950 border-blue-800 dark:border-yellow-300'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-950 dark:text-white border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <div className="text-lg font-black">{opt.title}</div>
                    <div className="text-sm font-semibold opacity-90">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Caregiver PIN Change */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-6 h-6 text-blue-700 dark:text-yellow-400" aria-hidden="true" />
              <h2 className="text-2xl font-black text-slate-950 dark:text-white">
                Change Caregiver PIN
              </h2>
            </div>
            <form onSubmit={handleSaveNewPin} className="flex flex-wrap items-center gap-3">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="New 4-digit PIN"
                className="min-h-[52px] w-48 px-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-950 dark:text-white font-mono text-xl font-bold tracking-widest"
              />
              <button
                type="submit"
                disabled={newPin.length !== 4}
                className="min-h-[52px] px-6 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-yellow-400 dark:text-slate-950 text-white font-extrabold cursor-pointer disabled:opacity-50"
              >
                Update PIN
              </button>
              {pinSavedMsg && (
                <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                  PIN updated!
                </span>
              )}
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: CALL LOG, PRACTICE MODE & CONTACTS */}
      {section === 'logs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Practice Mode Status & Re-run */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-6 h-6 text-amber-600 dark:text-yellow-400" aria-hidden="true" />
              <h2 className="text-2xl font-black text-slate-950 dark:text-white">
                Practice Mode Status
              </h2>
            </div>

            <div className="flex items-center gap-2.5 text-lg font-extrabold">
              <CheckCircle2
                className={`w-6 h-6 ${
                  settings.practiceCompleted
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span className="text-slate-900 dark:text-white">
                {settings.practiceCompleted
                  ? 'Practice walkthrough completed'
                  : 'Not completed yet'}
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={onStartPracticeFromCaregiver}
                className="min-h-[56px] px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Re-run Practice Mode</span>
              </button>

              {settings.practiceCompleted && (
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ practiceCompleted: false })}
                  className="min-h-[56px] px-4 rounded-2xl border-2 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-base cursor-pointer"
                >
                  Reset Flag
                </button>
              )}
            </div>
          </div>

          {/* Call Log Maintenance */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <h2 className="text-2xl font-black text-slate-950 dark:text-white">
              Recent Call Log
            </h2>
            <p className="text-base font-semibold text-slate-700 dark:text-slate-300">
              Currently storing <span className="font-mono font-black">{callLogs.length}</span> of 100 maximum outgoing call records on this device.
            </p>

            {!confirmClearLogs ? (
              <button
                type="button"
                disabled={callLogs.length === 0}
                onClick={() => setConfirmClearLogs(true)}
                className="min-h-[56px] px-5 rounded-2xl border-2 border-red-400 dark:border-red-700 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 font-extrabold text-base flex items-center gap-2 cursor-pointer disabled:opacity-40"
              >
                <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Clear Call Log · ಕರೆ ಪಟ್ಟಿ ಅಳಿಸಿ</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClearCallLogs();
                    setConfirmClearLogs(false);
                  }}
                  className="min-h-[52px] px-5 rounded-xl bg-red-700 hover:bg-red-800 text-white font-extrabold cursor-pointer"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearLogs(false)}
                  className="min-h-[52px] px-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Quick Jump to Contacts Manager */}
          <div className="md:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <Users className="w-6 h-6 text-blue-700 dark:text-yellow-400" aria-hidden="true" />
                <h2 className="text-2xl font-black text-slate-950 dark:text-white">
                  Family Contacts & Quick Buttons
                </h2>
              </div>
              <p className="text-base font-semibold text-slate-600 dark:text-slate-400">
                Add or edit family names, Kannada aliases, phone numbers, and photos.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenContactsManager}
              className="min-h-[56px] px-6 rounded-2xl bg-blue-700 hover:bg-blue-800 dark:bg-yellow-400 dark:text-slate-950 text-white font-extrabold text-base whitespace-nowrap cursor-pointer shrink-0"
            >
              Manage Family Contacts
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
