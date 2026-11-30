import { Clock, Mic, PhoneCall } from 'lucide-react';
import { BILINGUAL_DICT } from '../data/bilingualDictionary';
import { groupCallLogsByDay } from '../services/callLogService';
import { CallLogEntry, Contact, LanguageMode } from '../types';
import { formatFriendlyCallTime } from '../utils/dateTimeKannada';
import { ContactAvatar } from './ContactAvatar';

interface RecentCallsViewProps {
  logs: CallLogEntry[];
  contacts: Contact[];
  languageMode: LanguageMode;
  onCallAgain: (contact: Contact) => void;
}

function formatDuration(seconds: number): string {
  if (seconds <= 0) return '';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export function RecentCallsView({
  logs,
  contacts,
  languageMode,
  onCallAgain,
}: RecentCallsViewProps) {
  const grouped = groupCallLogsByDay(logs);

  const sections: Array<{
    key: 'today' | 'yesterday' | 'earlier';
    labelEn: string;
    labelKn: string;
    entries: CallLogEntry[];
  }> = (
    [
      {
        key: 'today' as const,
        labelEn: BILINGUAL_DICT.callLog.today.en,
        labelKn: BILINGUAL_DICT.callLog.today.kn,
        entries: grouped.today,
      },
      {
        key: 'yesterday' as const,
        labelEn: BILINGUAL_DICT.callLog.yesterday.en,
        labelKn: BILINGUAL_DICT.callLog.yesterday.kn,
        entries: grouped.yesterday,
      },
      {
        key: 'earlier' as const,
        labelEn: BILINGUAL_DICT.callLog.earlier.en,
        labelKn: BILINGUAL_DICT.callLog.earlier.kn,
        entries: grouped.earlier,
      },
    ]
  ).filter((sec) => sec.entries.length > 0);

  return (
    <section aria-labelledby="recent-calls-heading" className="space-y-6">
      <div className="space-y-1">
        <h1
          id="recent-calls-heading"
          className="text-3xl sm:text-4xl font-black tracking-tight text-stone-950 dark:text-white"
        >
          {languageMode === 'kn'
            ? BILINGUAL_DICT.callLog.title.kn
            : languageMode === 'en'
              ? BILINGUAL_DICT.callLog.title.en
              : `${BILINGUAL_DICT.callLog.title.en} / ${BILINGUAL_DICT.callLog.title.kn}`}
        </h1>
        <p className="text-xl sm:text-2xl font-semibold text-stone-700 dark:text-slate-300">
          {languageMode === 'kn'
            ? BILINGUAL_DICT.callLog.subtitle.kn
            : languageMode === 'en'
              ? BILINGUAL_DICT.callLog.subtitle.en
              : `${BILINGUAL_DICT.callLog.subtitle.en} · ${BILINGUAL_DICT.callLog.subtitle.kn}`}
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-3xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-[#13181E] p-10 text-center space-y-3">
          <Clock className="w-14 h-14 mx-auto text-[#0F5E59] dark:text-yellow-400" aria-hidden="true" />
          <p className="text-2xl sm:text-3xl font-black text-stone-950 dark:text-white">
            {languageMode === 'kn'
              ? BILINGUAL_DICT.callLog.emptyTitle.kn
              : BILINGUAL_DICT.callLog.emptyTitle.en}
          </p>
          {languageMode === 'bilingual' && (
            <p className="font-kannada text-2xl font-bold text-stone-700 dark:text-slate-300">
              {BILINGUAL_DICT.callLog.emptyTitle.kn}
            </p>
          )}
          <p className="text-xl font-semibold text-stone-600 dark:text-slate-400 pt-1">
            {languageMode === 'kn'
              ? BILINGUAL_DICT.callLog.emptySubtitle.kn
              : BILINGUAL_DICT.callLog.emptySubtitle.en}
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {sections.map((section) => (
            <div key={section.key} className="space-y-3">
              <h2 className="text-xl sm:text-2xl font-black text-[#0F5E59] dark:text-yellow-300 px-1">
                {languageMode === 'kn'
                  ? section.labelKn
                  : languageMode === 'en'
                    ? section.labelEn
                    : `${section.labelEn} / ${section.labelKn}`}
              </h2>

              <div className="space-y-3">
                {section.entries.map((entry) => {
                  const matchedContact: Contact = contacts.find((c) => c.id === entry.contactId) ?? {
                    id: entry.contactId,
                    nameEn: entry.nameEn,
                    nameKn: entry.nameKn,
                    relationshipEn: entry.relationshipEn,
                    relationshipKn: entry.relationshipKn,
                    quickRole: entry.quickRole,
                    phone: entry.phone,
                    photoUrl: entry.photoUrl,
                    aliases: [],
                    isQuickAccess: false,
                  };

                  const friendlyTime = formatFriendlyCallTime(entry.timestamp);
                  const dur = formatDuration(entry.durationSeconds);

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onCallAgain(matchedContact)}
                      aria-label={`Confirm and call ${entry.nameEn}, ${entry.relationshipEn}`}
                      className="w-full min-h-[104px] p-5 rounded-3xl border-2 border-stone-300 hover:border-[#0F5E59] dark:border-slate-700 dark:hover:border-yellow-400 bg-white hover:bg-teal-50/40 dark:bg-[#13181E] dark:hover:bg-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left shadow-xs transition-all active:scale-[0.99] cursor-pointer"
                    >
                      <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                        <ContactAvatar
                          nameEn={entry.nameEn}
                          photoUrl={entry.photoUrl}
                          quickRole={entry.quickRole}
                          size="md"
                        />

                        <div className="min-w-0 space-y-1">
                          <div className="text-base sm:text-lg font-extrabold text-[#0F5E59] dark:text-yellow-300">
                            {languageMode === 'kn'
                              ? entry.relationshipKn
                              : languageMode === 'en'
                                ? entry.relationshipEn
                                : `${entry.relationshipEn} · ${entry.relationshipKn}`}
                          </div>
                          <div className="text-2xl sm:text-3xl font-black text-stone-950 dark:text-white leading-tight truncate">
                            {languageMode === 'kn' ? entry.nameKn : entry.nameEn}
                          </div>
                          {languageMode === 'bilingual' && (
                            <div className="font-kannada text-xl font-bold text-stone-700 dark:text-slate-300 truncate">
                              {entry.nameKn}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-base sm:text-lg font-bold text-stone-700 dark:text-slate-300 tabular-nums pt-0.5">
                            <span>
                              {languageMode === 'kn'
                                ? friendlyTime.kn
                                : languageMode === 'en'
                                  ? friendlyTime.en
                                  : `${friendlyTime.en} / ${friendlyTime.kn}`}
                            </span>
                            {dur && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{dur}</span>
                              </>
                            )}
                            {entry.method === 'voice' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Mic className="w-4 h-4" aria-hidden="true" />
                                  {languageMode === 'kn' ? 'ಧ್ವನಿ' : 'Voice'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="min-h-[64px] px-6 rounded-2xl bg-emerald-700 text-white font-black text-xl flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0">
                        <PhoneCall className="w-6 h-6 shrink-0" aria-hidden="true" />
                        <span>
                          {languageMode === 'kn'
                            ? 'ಮತ್ತೆ ಕರೆ'
                            : languageMode === 'en'
                              ? 'Call Again'
                              : 'Call · ಕರೆ'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
