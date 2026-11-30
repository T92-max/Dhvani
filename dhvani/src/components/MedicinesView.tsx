import { ChangeEvent, FormEvent, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Moon,
  Pill,
  Plus,
  Sun,
  Sunrise,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import {
  buildDoseKannadaVoiceLine,
  getTodayScheduledDoses,
  PRESET_MEDICINE_PHOTOS,
  ScheduledDoseStatus,
} from '../services/reminderScheduler';
import { LanguageMode, MedicineLogEntry, MedicineReminder, WeekdayIndex } from '../types';
import { formatHHmm12h } from '../utils/dateTimeKannada';

interface MedicinesViewProps {
  reminders: MedicineReminder[];
  logs: MedicineLogEntry[];
  languageMode: LanguageMode;
  onMarkTaken: (dose: ScheduledDoseStatus) => void;
  onSpeakDoseKannada: (dose: ScheduledDoseStatus) => void;
  onReadTodayKannadaAloud: () => void;
  onAddMedicineQuick: (reminder: MedicineReminder) => void;
  onBackHome: () => void;
}

const ALL_DAYS: WeekdayIndex[] = [0, 1, 2, 3, 4, 5, 6];

export function MedicinesView({
  reminders,
  logs,
  languageMode,
  onMarkTaken,
  onSpeakDoseKannada,
  onReadTodayKannadaAloud,
  onAddMedicineQuick,
  onBackHome,
}: MedicinesViewProps) {
  const doses = getTodayScheduledDoses(reminders, logs);
  const [showAddForm, setShowAddForm] = useState(false);
  const [nameEn, setNameEn] = useState('');
  const [nameKn, setNameKn] = useState('');
  const [doseEn, setDoseEn] = useState('1 tablet after food');
  const [doseKn, setDoseKn] = useState('ಊಟದ ನಂತರ 1 ಮಾತ್ರೆ');
  const [timeVal, setTimeVal] = useState('09:00');
  const [photoUrl, setPhotoUrl] = useState(PRESET_MEDICINE_PHOTOS[0].url);
  const [formErr, setFormErr] = useState('');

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

  const handleQuickAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() && !nameKn.trim()) {
      setFormErr('Please enter a medicine name in English or Kannada.');
      return;
    }
    const cleanEn = nameEn.trim() || nameKn.trim();
    const cleanKn = nameKn.trim() || nameEn.trim();
    onAddMedicineQuick({
      id: `med-custom-${Date.now()}`,
      nameEn: cleanEn,
      nameKn: cleanKn,
      doseEn: doseEn.trim() || '1 tablet',
      doseKn: doseKn.trim() || doseEn.trim() || '1 ಮಾತ್ರೆ',
      times: [timeVal || '09:00'],
      daysOfWeek: ALL_DAYS,
      photoUrl: photoUrl || undefined,
      active: true,
    });
    setNameEn('');
    setNameKn('');
    setDoseEn('1 tablet after food');
    setDoseKn('ಊಟದ ನಂತರ 1 ಮಾತ್ರೆ');
    setTimeVal('09:00');
    setFormErr('');
    setShowAddForm(false);
  };

  const getStatusText = (status: ScheduledDoseStatus['status']) => {
    switch (status) {
      case 'taken':
        return {
          en: BILINGUAL_DICT.medicine.statusTaken.en,
          kn: BILINGUAL_DICT.medicine.statusTaken.kn,
          tone: 'text-emerald-800 dark:text-emerald-300',
        };
      case 'due':
        return {
          en: BILINGUAL_DICT.medicine.statusDue.en,
          kn: BILINGUAL_DICT.medicine.statusDue.kn,
          tone: 'text-amber-900 dark:text-yellow-300',
        };
      case 'snoozed':
        return {
          en: BILINGUAL_DICT.medicine.statusSnoozed.en,
          kn: BILINGUAL_DICT.medicine.statusSnoozed.kn,
          tone: 'text-[#0F5E59] dark:text-teal-300',
        };
      case 'missed':
        return {
          en: BILINGUAL_DICT.medicine.statusMissed.en,
          kn: BILINGUAL_DICT.medicine.statusMissed.kn,
          tone: 'text-red-800 dark:text-red-300',
        };
      default:
        return {
          en: BILINGUAL_DICT.medicine.statusPending.en,
          kn: BILINGUAL_DICT.medicine.statusPending.kn,
          tone: 'text-stone-700 dark:text-slate-300',
        };
    }
  };

  const takenCount = doses.filter((d) => d.status === 'taken').length;

  const periodGroups: Array<{
    id: 'morning' | 'afternoon' | 'evening';
    labelEn: string;
    labelKn: string;
    icon: typeof Sunrise;
    items: ScheduledDoseStatus[];
  }> = [
    {
      id: 'morning' as const,
      labelEn: 'Morning',
      labelKn: 'ಬೆಳಗ್ಗೆ',
      icon: Sunrise,
      items: doses.filter((d) => d.period === 'morning'),
    },
    {
      id: 'afternoon' as const,
      labelEn: 'Afternoon',
      labelKn: 'ಮಧ್ಯಾಹ್ನ',
      icon: Sun,
      items: doses.filter((d) => d.period === 'afternoon'),
    },
    {
      id: 'evening' as const,
      labelEn: 'Evening & Night',
      labelKn: 'ಸಂಜೆ ಮತ್ತು ರಾತ್ರಿ',
      icon: Moon,
      items: doses.filter((d) => d.period === 'evening'),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <section aria-labelledby="medicines-view-heading" className="space-y-6">
      {/* Header + Kannada Read-All & Add Medicine Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-base sm:text-lg font-extrabold text-[#0F5E59] dark:text-yellow-300 tabular-nums">
            {languageMode === 'kn'
              ? `ಇಂದು ${takenCount} / ${doses.length} ತೆಗೆದುಕೊಂಡಾಗಿದೆ`
              : `${takenCount} of ${doses.length} taken today · ಇಂದು ${takenCount} / ${doses.length}`}
          </div>
          <h1
            id="medicines-view-heading"
            className="text-3xl sm:text-4xl font-black tracking-tight text-stone-950 dark:text-white"
          >
            {languageMode === 'kn'
              ? BILINGUAL_DICT.medicine.screenTitle.kn
              : `${BILINGUAL_DICT.medicine.screenTitle.en} / ${BILINGUAL_DICT.medicine.screenTitle.kn}`}
          </h1>
          <p className="text-xl sm:text-2xl font-semibold text-stone-700 dark:text-slate-300">
            {languageMode === 'kn'
              ? 'ಪ್ರತಿ ಔಷಧಿಯ ಪಕ್ಕದಲ್ಲಿರುವ ಕನ್ನಡ ಧ್ವನಿ ಬಟನ್ ಒತ್ತಿ ಕೇಳಬಹುದು.'
              : 'Tap ಕನ್ನಡ ಧ್ವನಿ on any medicine to hear it in Kannada, or tap green when taken.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onReadTodayKannadaAloud}
            className="min-h-[64px] px-5 py-3 rounded-2xl bg-[#0F5E59] hover:bg-[#0B4A46] dark:bg-yellow-400 dark:hover:bg-yellow-300 text-white dark:text-slate-950 text-lg sm:text-xl font-black flex items-center justify-center gap-3 shadow-sm cursor-pointer"
          >
            <Volume2 className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="font-kannada">
              {languageMode === 'en'
                ? 'Hear All in Kannada'
                : 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ · Hear All'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="min-h-[64px] px-5 py-3 rounded-2xl border-2 border-[#0F5E59] dark:border-yellow-400 bg-white hover:bg-teal-50 dark:bg-[#13181E] dark:hover:bg-slate-800 text-[#0F5E59] dark:text-yellow-300 text-lg sm:text-xl font-black flex items-center justify-center gap-2 cursor-pointer"
          >
            {showAddForm ? (
              <X className="w-6 h-6 shrink-0" aria-hidden="true" />
            ) : (
              <Plus className="w-6 h-6 shrink-0" aria-hidden="true" />
            )}
            <span>
              {showAddForm
                ? languageMode === 'kn'
                  ? 'ಮುಚ್ಚಿ'
                  : 'Close'
                : languageMode === 'kn'
                  ? 'ಔಷಧಿ ಸೇರಿಸಿ'
                  : 'Add Medicine / ಸೇರಿಸಿ'}
            </span>
          </button>
        </div>
      </div>

      {/* Inline Quick Add Medicine Form */}
      {showAddForm && (
        <form
          onSubmit={handleQuickAddSubmit}
          className="rounded-3xl bg-white dark:bg-[#13181E] border-3 border-[#0F5E59] dark:border-yellow-400 p-5 sm:p-7 space-y-5 shadow-md"
        >
          <h2 className="text-2xl font-black text-stone-950 dark:text-white">
            {languageMode === 'kn'
              ? 'ಹೊಸ ಔಷಧಿ ಸೇರಿಸಿ'
              : 'Add New Medicine · ಹೊಸ ಔಷಧಿ ಸೇರಿಸಿ'}
          </h2>

          {formErr && (
            <p className="text-lg font-extrabold text-red-700 dark:text-red-300">{formErr}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-base font-extrabold text-stone-800 dark:text-slate-200">
                Medicine Name (English) *
              </span>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Gastric Tablet (Pantoprazole)"
                className="w-full min-h-[54px] px-4 rounded-2xl border-2 border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-slate-950 text-stone-950 dark:text-white text-lg font-bold"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base font-extrabold text-stone-800 dark:text-slate-200">
                Medicine Name (Kannada · ಕನ್ನಡ)
              </span>
              <input
                type="text"
                value={nameKn}
                onChange={(e) => setNameKn(e.target.value)}
                placeholder="ಉದಾ: ಗ್ಯಾಸ್ಟ್ರಿಕ್ ಮಾತ್ರೆ"
                className="w-full min-h-[54px] px-4 rounded-2xl border-2 border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-slate-950 text-stone-950 dark:text-white font-kannada text-lg font-bold"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base font-extrabold text-stone-800 dark:text-slate-200">
                Dose Note (English)
              </span>
              <input
                type="text"
                value={doseEn}
                onChange={(e) => setDoseEn(e.target.value)}
                className="w-full min-h-[54px] px-4 rounded-2xl border-2 border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-slate-950 text-stone-950 dark:text-white text-lg font-bold"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base font-extrabold text-stone-800 dark:text-slate-200">
                Dose Note (Kannada · ಕನ್ನಡ)
              </span>
              <input
                type="text"
                value={doseKn}
                onChange={(e) => setDoseKn(e.target.value)}
                className="w-full min-h-[54px] px-4 rounded-2xl border-2 border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-slate-950 text-stone-950 dark:text-white font-kannada text-lg font-bold"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-base font-extrabold text-stone-800 dark:text-slate-200">
                Reminder Time · ಸಮಯ
              </span>
              <input
                type="time"
                value={timeVal}
                onChange={(e) => setTimeVal(e.target.value)}
                className="w-full min-h-[54px] px-4 rounded-2xl border-2 border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-slate-950 text-stone-950 dark:text-white font-mono text-xl font-bold"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-base font-extrabold text-stone-800 dark:text-slate-200 block">
                Photo · ಔಷಧಿ ಚಿತ್ರ
              </span>
              <label className="min-h-[54px] px-4 rounded-2xl border-2 border-stone-400 dark:border-slate-600 bg-[#FAF8F4] dark:bg-slate-900 text-stone-900 dark:text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer">
                <Upload className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Upload Pill Photo</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
              </label>
            </div>
          </div>

          {/* Preset Medicine Photo Picker */}
          <div className="flex flex-wrap gap-2.5">
            {PRESET_MEDICINE_PHOTOS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => setPhotoUrl(preset.url)}
                className={`p-1.5 rounded-xl border-2 flex items-center gap-2 cursor-pointer ${
                  photoUrl === preset.url
                    ? 'border-[#0F5E59] dark:border-yellow-400 bg-teal-50 dark:bg-slate-800'
                    : 'border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover"
                />
                <span className="text-sm font-bold pr-2 text-stone-900 dark:text-white leading-tight text-left">
                  <span className="block">{preset.label}</span>
                  <span className="block font-kannada text-xs font-extrabold text-[#0F5E59] dark:text-teal-300">
                    {preset.labelKn}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[56px] px-6 rounded-2xl border-2 border-stone-300 dark:border-slate-700 text-stone-900 dark:text-white text-lg font-extrabold cursor-pointer"
            >
              {BILINGUAL_DICT.common.cancel.en} / {BILINGUAL_DICT.common.cancel.kn}
            </button>
            <button
              type="submit"
              className="min-h-[56px] px-7 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-lg font-black cursor-pointer"
            >
              {BILINGUAL_DICT.common.save.en} / {BILINGUAL_DICT.common.save.kn}
            </button>
          </div>
        </form>
      )}

      {doses.length === 0 ? (
        <div className="rounded-3xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-[#13181E] p-8 sm:p-10 text-center space-y-4">
          <Pill className="w-14 h-14 mx-auto text-[#0F5E59] dark:text-yellow-400" aria-hidden="true" />
          <p className="text-2xl font-extrabold text-stone-950 dark:text-white">
            {languageMode === 'kn'
              ? BILINGUAL_DICT.medicine.noRemindersConfigured.kn
              : BILINGUAL_DICT.medicine.noRemindersConfigured.en}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[64px] px-6 rounded-2xl bg-[#0F5E59] hover:bg-[#0B4A46] dark:bg-yellow-400 dark:text-slate-950 text-white text-xl font-extrabold cursor-pointer"
            >
              {languageMode === 'kn'
                ? BILINGUAL_DICT.nav.home.kn
                : `${BILINGUAL_DICT.nav.home.en} / ${BILINGUAL_DICT.nav.home.kn}`}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {periodGroups.map((group) => {
            const PeriodIcon = group.icon;
            return (
              <div key={group.id} className="space-y-3.5">
                <div className="flex items-center gap-2.5 px-1">
                  <PeriodIcon
                    className="w-6 h-6 text-[#0F5E59] dark:text-yellow-400 shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="text-xl sm:text-2xl font-black text-[#0F5E59] dark:text-yellow-300">
                    {languageMode === 'kn'
                      ? group.labelKn
                      : `${group.labelEn} · ${group.labelKn}`}
                  </h2>
                </div>

                <div className="space-y-4">
                  {group.items.map((dose) => {
                    const timeLabel = formatHHmm12h(dose.scheduledTime);
                    const statusMeta = getStatusText(dose.status);
                    const isTaken = dose.status === 'taken';
                    const knPreview = buildDoseKannadaVoiceLine(dose).kn;

                    return (
                      <div
                        key={dose.doseKey}
                        className={`rounded-[26px] border-2 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xs ${
                          isTaken
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                            : dose.status === 'due'
                              ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-500 dark:border-yellow-400'
                              : 'bg-white dark:bg-[#13181E] border-stone-300 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                          {dose.reminder.photoUrl ? (
                            <div className="w-22 h-22 sm:w-26 sm:h-26 rounded-2xl overflow-hidden border-2 border-stone-300 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 shrink-0">
                              <img
                                src={dose.reminder.photoUrl}
                                alt={dose.reminder.nameEn}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-22 h-22 sm:w-26 sm:h-26 rounded-2xl bg-teal-100 dark:bg-teal-950 text-[#0F5E59] dark:text-yellow-300 flex items-center justify-center shrink-0">
                              <Pill className="w-10 h-10" aria-hidden="true" />
                            </div>
                          )}

                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg sm:text-xl font-extrabold">
                              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#0F5E59] dark:text-yellow-300">
                                <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                                {languageMode === 'kn'
                                  ? timeLabel.kn
                                  : `${timeLabel.en} · ${timeLabel.kn}`}
                              </span>
                              <span aria-hidden="true" className="text-stone-400">
                                ·
                              </span>
                              <span className={statusMeta.tone}>
                                {languageMode === 'kn'
                                  ? statusMeta.kn
                                  : `${statusMeta.en} · ${statusMeta.kn}`}
                              </span>
                            </div>

                            {languageMode === 'kn' ? (
                              <>
                                <h3 className="font-kannada text-2xl sm:text-3xl font-black text-stone-950 dark:text-white leading-tight">
                                  {dose.reminder.nameKn}
                                </h3>
                                <p className="text-base sm:text-lg font-bold text-stone-600 dark:text-slate-400">
                                  {dose.reminder.nameEn}
                                </p>
                              </>
                            ) : (
                              <>
                                <h3 className="text-2xl sm:text-3xl font-black text-stone-950 dark:text-white leading-tight">
                                  {dose.reminder.nameEn}
                                </h3>
                                <p className="font-kannada text-2xl font-extrabold text-[#0F5E59] dark:text-teal-300 leading-snug">
                                  {dose.reminder.nameKn}
                                </p>
                              </>
                            )}

                            <div className="space-y-0.5 pt-0.5">
                              <p className="font-kannada text-lg sm:text-xl font-bold text-stone-800 dark:text-slate-200 leading-snug">
                                {dose.reminder.doseKn}
                              </p>
                              {languageMode !== 'kn' && (
                                <p className="text-base sm:text-lg font-semibold text-stone-600 dark:text-slate-400 leading-snug">
                                  {dose.reminder.doseEn}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions: Native Kannada Voice + Huge Green Taken Button */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSpeakDoseKannada(dose)}
                            aria-label={`Hear ${dose.reminder.nameEn} in Kannada: ${knPreview}`}
                            className="min-h-[68px] px-5 py-3 rounded-2xl border-2 border-[#0F5E59] dark:border-yellow-400 bg-[#EEF6F5] hover:bg-teal-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0F5E59] dark:text-yellow-300 font-black text-lg flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer transition-transform active:scale-[0.98]"
                          >
                            <Volume2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                            <span className="font-kannada">ಕನ್ನಡ ಧ್ವನಿ</span>
                          </button>

                          {isTaken ? (
                            <div className="min-h-[68px] px-6 rounded-2xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-950 dark:text-emerald-200 font-black text-xl flex items-center justify-center gap-2.5 shrink-0">
                              <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />
                              <span>
                                {languageMode === 'kn'
                                  ? BILINGUAL_DICT.medicine.statusTaken.kn
                                  : `${BILINGUAL_DICT.medicine.statusTaken.en} / ${BILINGUAL_DICT.medicine.statusTaken.kn}`}
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onMarkTaken(dose)}
                              className="min-h-[72px] px-7 py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-black text-2xl flex items-center justify-center gap-3 shadow-md transition-transform active:scale-[0.98] cursor-pointer shrink-0"
                            >
                              <Check className="w-8 h-8 shrink-0" strokeWidth={3} aria-hidden="true" />
                              <span>
                                {languageMode === 'kn'
                                  ? BILINGUAL_DICT.medicine.takenBtn.kn
                                  : languageMode === 'en'
                                    ? BILINGUAL_DICT.medicine.takenBtn.en
                                    : `${BILINGUAL_DICT.medicine.takenBtn.en} / ${BILINGUAL_DICT.medicine.takenBtn.kn}`}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
