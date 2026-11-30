import { useState } from 'react';
import { Pencil, PhoneCall, Plus, Trash2, X } from 'lucide-react';
import { Contact, LanguageMode } from '../types';
import { ContactAvatar } from './ContactAvatar';

interface ContactsViewProps {
  contacts: Contact[];
  languageMode: LanguageMode;
  onCallContact: (contact: Contact) => void;
  onEditContact: (contact: Contact) => void;
  onDeleteContact: (contactId: string) => void;
  onAddContact: () => void;
}

export function ContactsView({
  contacts,
  languageMode,
  onCallContact,
  onEditContact,
  onDeleteContact,
  onAddContact,
}: ContactsViewProps) {
  const [contactPendingDelete, setContactPendingDelete] = useState<Contact | null>(null);

  const handleConfirmDelete = () => {
    if (!contactPendingDelete) return;
    onDeleteContact(contactPendingDelete.id);
    setContactPendingDelete(null);
  };

  return (
    <section aria-labelledby="contacts-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1
            id="contacts-heading"
            className="text-3xl sm:text-4xl font-black tracking-tight text-stone-950 dark:text-white"
          >
            {languageMode === 'kn'
              ? 'ಕುಟುಂಬ ಮತ್ತು ಸಂಪರ್ಕಗಳು'
              : languageMode === 'en'
                ? 'Family & Care Contacts'
                : 'Contacts · ಸಂಪರ್ಕಗಳು'}
          </h1>
          <p className="text-base sm:text-lg font-medium text-stone-700 dark:text-slate-300">
            {languageMode === 'kn'
              ? 'ಕರೆ ಮಾಡಲು ಯಾರ ಹೆಸರನ್ನಾದರೂ ಒತ್ತಿ, ಅಥವಾ ಸಂಪರ್ಕಗಳನ್ನು ಬದಲಿಸಿ / ಅಳಿಸಿ.'
              : 'Tap Call on any person to verify and dial, or edit and delete contacts below.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddContact}
          className="min-h-[56px] px-5 rounded-2xl bg-[#0F5E59] hover:bg-[#0B4B47] dark:bg-yellow-400 dark:hover:bg-yellow-300 text-white dark:text-slate-950 font-extrabold text-base sm:text-lg flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-5 h-5 shrink-0" strokeWidth={2.6} aria-hidden="true" />
          <span>
            {languageMode === 'kn'
              ? 'ಹೊಸ ಸಂಪರ್ಕ ಸೇರಿಸಿ'
              : languageMode === 'en'
                ? 'Add Contact'
                : 'Add Contact · ಸೇರಿಸಿ'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {contacts.map((contact) => {
          const isEmergency = contact.quickRole === 'emergency';
          return (
            <article
              key={contact.id}
              className={`rounded-3xl p-5 border-2 bg-white dark:bg-[#13181E] flex flex-col justify-between gap-4 shadow-xs ${
                isEmergency
                  ? 'border-red-500 dark:border-red-600'
                  : 'border-stone-300 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start gap-4">
                <ContactAvatar
                  nameEn={contact.nameEn}
                  photoUrl={contact.photoUrl}
                  quickRole={contact.quickRole}
                  size="md"
                />

                <div className="min-w-0 flex-1 space-y-1">
                  <div
                    className={`text-base font-extrabold ${
                      isEmergency
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-[#0F5E59] dark:text-yellow-300'
                    }`}
                  >
                    {languageMode === 'kn'
                      ? contact.relationshipKn
                      : languageMode === 'en'
                        ? contact.relationshipEn
                        : `${contact.relationshipKn} · ${contact.relationshipEn}`}
                  </div>

                  <h2 className="text-xl font-extrabold text-stone-950 dark:text-white leading-snug">
                    {languageMode === 'kn' ? contact.nameKn : contact.nameEn}
                    {languageMode === 'bilingual' && (
                      <span className="block font-kannada text-lg font-bold text-stone-700 dark:text-slate-300">
                        {contact.nameKn}
                      </span>
                    )}
                  </h2>

                  <p className="font-mono tabular-nums text-base font-bold text-stone-800 dark:text-slate-200">
                    {contact.phone}
                  </p>

                  {(contact.notesEn || contact.notesKn) && (
                    <p className="text-sm font-medium text-stone-600 dark:text-slate-400">
                      {languageMode === 'kn'
                        ? contact.notesKn || contact.notesEn
                        : contact.notesEn || contact.notesKn}
                    </p>
                  )}

                  {contact.aliases.length > 0 && (
                    <p className="text-sm text-stone-600 dark:text-slate-400 pt-1">
                      <span className="font-bold text-stone-800 dark:text-slate-300">
                        {languageMode === 'kn' ? 'ಧ್ವನಿ ಪದಗಳು: ' : 'Voice words: '}
                      </span>
                      {contact.aliases.slice(0, 5).join(', ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-stone-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onCallContact(contact)}
                  className={`flex-1 min-w-[130px] min-h-[54px] px-4 rounded-2xl text-white font-extrabold text-base flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer ${
                    isEmergency
                      ? 'bg-red-700 hover:bg-red-800'
                      : 'bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>
                    {languageMode === 'kn'
                      ? 'ಕರೆ ಮಾಡಿ'
                      : languageMode === 'en'
                        ? 'Call'
                        : 'ಕರೆ · Call'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onEditContact(contact)}
                  aria-label={`Edit ${contact.nameEn}`}
                  className="min-h-[54px] px-4 rounded-2xl border-2 border-stone-300 dark:border-slate-700 bg-[#FAF8F4] hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-900 dark:text-white font-bold text-base flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{languageMode === 'kn' ? 'ಬದಲಿಸಿ' : 'Edit'}</span>
                </button>

                {!isEmergency && (
                  <button
                    type="button"
                    onClick={() => setContactPendingDelete(contact)}
                    aria-label={`Delete ${contact.nameEn}`}
                    className="min-h-[54px] px-4 rounded-2xl border-2 border-red-300 dark:border-red-800 bg-white hover:bg-red-50 dark:bg-slate-900 dark:hover:bg-red-950/60 text-red-700 dark:text-red-400 font-bold text-base flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{languageMode === 'kn' ? 'ಅಳಿಸಿ' : 'Delete'}</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Safe 2-Step Delete Confirmation Dialog */}
      {contactPendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-contact-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-stone-950/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#FAF8F4] dark:bg-[#13181E] border-4 border-red-700 dark:border-red-500 p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-stone-200 dark:border-slate-800">
              <h2
                id="delete-contact-title"
                className="text-2xl font-black text-red-800 dark:text-red-400"
              >
                {languageMode === 'kn'
                  ? 'ಸಂಪರ್ಕ ಅಳಿಸಬೇಕೇ?'
                  : languageMode === 'en'
                    ? 'Delete Contact?'
                    : 'Delete Contact? · ಅಳಿಸಬೇಕೇ?'}
              </h2>
              <button
                type="button"
                onClick={() => setContactPendingDelete(null)}
                aria-label="Cancel delete"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-900 dark:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center gap-3">
              <ContactAvatar
                nameEn={contactPendingDelete.nameEn}
                photoUrl={contactPendingDelete.photoUrl}
                quickRole={contactPendingDelete.quickRole}
                size="lg"
              />
              <div className="space-y-1">
                <p className="text-2xl font-black text-stone-950 dark:text-white">
                  {languageMode === 'kn'
                    ? contactPendingDelete.nameKn
                    : contactPendingDelete.nameEn}
                </p>
                {languageMode === 'bilingual' && (
                  <p className="font-kannada text-xl font-bold text-stone-700 dark:text-slate-300">
                    {contactPendingDelete.nameKn}
                  </p>
                )}
                <p className="font-mono text-lg font-bold text-stone-700 dark:text-slate-300">
                  {contactPendingDelete.phone}
                </p>
              </div>
              <p className="text-base sm:text-lg font-semibold text-stone-700 dark:text-slate-300 pt-1">
                {languageMode === 'kn'
                  ? 'ಈ ಸಂಪರ್ಕವನ್ನು ನಿಮ್ಮ ಪಟ್ಟಿಯಿಂದ ತೆಗೆದುಹಾಕಲಾಗುತ್ತದೆ.'
                  : languageMode === 'en'
                    ? 'This person will be removed from your contacts list.'
                    : 'This person will be removed. · ಈ ಸಂಪರ್ಕವನ್ನು ಪಟ್ಟಿಯಿಂದ ಅಳಿಸಲಾಗುತ್ತದೆ.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setContactPendingDelete(null)}
                className="min-h-[64px] px-4 py-3 rounded-2xl border-2 border-stone-400 dark:border-slate-600 bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-950 dark:text-white font-extrabold text-lg cursor-pointer"
              >
                {languageMode === 'kn'
                  ? 'ಬೇಡ, ಉಳಿಸಿ'
                  : languageMode === 'en'
                    ? 'No, Keep'
                    : 'Keep · ಬೇಡ'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[64px] px-4 py-3 rounded-2xl bg-red-700 hover:bg-red-800 text-white font-extrabold text-lg flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {languageMode === 'kn'
                    ? 'ಹೌದು, ಅಳಿಸಿ'
                    : languageMode === 'en'
                      ? 'Yes, Delete'
                      : 'Delete · ಅಳಿಸಿ'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
