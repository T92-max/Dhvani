import { HeartHandshake, PhoneCall, ShieldAlert, Stethoscope, UserRound } from 'lucide-react';
import { Contact, LanguageMode, QuickRole } from '../types';
import { ContactAvatar } from './ContactAvatar';

interface QuickAccessGridProps {
  contacts: Contact[];
  languageMode: LanguageMode;
  isPracticeMode?: boolean;
  practiceHighlight?: 'emergency' | null;
  onSelectContact: (contact: Contact) => void;
}

const ROLE_ORDER: QuickRole[] = ['son', 'daughter', 'doctor', 'emergency'];

function getRoleIcon(role: QuickRole) {
  switch (role) {
    case 'son':
      return <UserRound className="w-6 h-6 shrink-0" strokeWidth={2.4} aria-hidden="true" />;
    case 'daughter':
      return <HeartHandshake className="w-6 h-6 shrink-0" strokeWidth={2.4} aria-hidden="true" />;
    case 'doctor':
      return <Stethoscope className="w-6 h-6 shrink-0" strokeWidth={2.4} aria-hidden="true" />;
    case 'emergency':
      return <ShieldAlert className="w-6 h-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />;
    default:
      return <PhoneCall className="w-6 h-6 shrink-0" strokeWidth={2.4} aria-hidden="true" />;
  }
}

export function QuickAccessGrid({
  contacts,
  languageMode,
  isPracticeMode = false,
  practiceHighlight = null,
  onSelectContact,
}: QuickAccessGridProps) {
  const quickContacts = ROLE_ORDER.map((role) =>
    contacts.find((c) => c.quickRole === role)
  ).filter((c): c is Contact => Boolean(c));

  const headingPrimary =
    languageMode === 'kn'
      ? 'ತ್ವರಿತ ಕರೆ ಬಟನ್‌ಗಳು'
      : languageMode === 'en'
        ? 'Quick Call Family'
        : 'Quick Call · ತ್ವರಿತ ಕರೆ';

  const subtext =
    languageMode === 'kn'
      ? 'ಯಾರನ್ನಾದರೂ ಒತ್ತಿ — ಕರೆ ಹೋಗುವ ಮೊದಲು ದೃಢೀಕರಣ ಕೇಳುತ್ತದೆ'
      : languageMode === 'en'
        ? 'Tap any person — you will confirm before dialing'
        : 'Tap any person · ಕರೆ ಮೊದಲು ದೃಢೀಕರಣ ಕೇಳುತ್ತದೆ';

  return (
    <section aria-labelledby="quick-access-heading" className="flex flex-col gap-4">
      <div className="space-y-1 px-1">
        <h2
          id="quick-access-heading"
          className="text-2xl sm:text-[26px] font-black tracking-tight text-stone-950 dark:text-white"
        >
          {headingPrimary}
        </h2>
        <p className="text-base sm:text-lg font-medium text-stone-700 dark:text-slate-300">
          {subtext}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {quickContacts.map((contact) => {
          const isEmergency = contact.quickRole === 'emergency';
          const isHighlightedEmergency = isEmergency && practiceHighlight === 'emergency';

          const cardBase = isEmergency
            ? 'bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-950/90 border-2 border-red-700 dark:border-red-500 text-red-950 dark:text-red-50'
            : 'bg-white hover:bg-[#F1F7F6] dark:bg-[#13181E] dark:hover:bg-slate-800 border-2 border-stone-300 hover:border-[#0F5E59] dark:border-slate-700 dark:hover:border-yellow-400 text-stone-950 dark:text-white';

          const roleAccent = isEmergency
            ? 'text-red-800 dark:text-red-200'
            : contact.quickRole === 'doctor'
              ? 'text-emerald-800 dark:text-emerald-300'
              : 'text-[#0F5E59] dark:text-yellow-300';

          return (
            <button
              key={contact.id}
              type="button"
              onClick={() => onSelectContact(contact)}
              aria-label={
                isPracticeMode && isEmergency
                  ? 'Practice Emergency button — no real call will be made'
                  : `Call ${contact.relationshipEn}, ${contact.nameEn}`
              }
              className={`group relative flex flex-col items-center text-center justify-between gap-3 rounded-[28px] p-5 min-h-[196px] shadow-sm transition-transform duration-150 active:scale-[0.98] cursor-pointer ${cardBase} ${
                isHighlightedEmergency
                  ? 'ring-8 ring-amber-400 ring-offset-4 dark:ring-offset-slate-950 shadow-2xl'
                  : ''
              }`}
            >
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="relative">
                  <ContactAvatar
                    nameEn={contact.nameEn}
                    photoUrl={contact.photoUrl}
                    quickRole={contact.quickRole}
                    size="md"
                  />
                  {!isEmergency && (
                    <span
                      className={`absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center bg-white dark:bg-slate-950 border-2 border-stone-200 dark:border-slate-700 shadow-xs ${roleAccent}`}
                    >
                      {getRoleIcon(contact.quickRole)}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 w-full">
                  {languageMode !== 'en' && (
                    <div
                      className={`font-kannada text-xl font-extrabold leading-snug ${roleAccent}`}
                    >
                      {contact.relationshipKn}
                    </div>
                  )}
                  {languageMode !== 'kn' && (
                    <div
                      className={`${
                        languageMode === 'en'
                          ? `text-xl font-extrabold ${roleAccent}`
                          : 'text-base font-bold text-stone-800 dark:text-slate-200'
                      } leading-snug`}
                    >
                      {contact.relationshipEn}
                    </div>
                  )}
                </div>
              </div>

              <div className="w-full pt-2.5 border-t border-stone-200/90 dark:border-slate-700/80">
                <div className="text-base font-extrabold text-stone-950 dark:text-white truncate">
                  {languageMode === 'kn' ? contact.nameKn : contact.nameEn}
                </div>
                {languageMode === 'bilingual' && (
                  <div className="font-kannada text-sm font-semibold text-stone-700 dark:text-slate-300 truncate">
                    {contact.nameKn}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
