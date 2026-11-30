import { FormEvent, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Contact, LanguageMode, QuickRole } from '../types';

interface ContactFormModalProps {
  contact: Contact | null;
  languageMode: LanguageMode;
  onSave: (contact: Contact) => void;
  onDelete?: (contactId: string) => void;
  onClose: () => void;
}

export function ContactFormModal({
  contact,
  languageMode,
  onSave,
  onDelete,
  onClose,
}: ContactFormModalProps) {
  const [nameEn, setNameEn] = useState(contact?.nameEn ?? '');
  const [nameKn, setNameKn] = useState(contact?.nameKn ?? '');
  const [relationshipEn, setRelationshipEn] = useState(contact?.relationshipEn ?? '');
  const [relationshipKn, setRelationshipKn] = useState(contact?.relationshipKn ?? '');
  const [phone, setPhone] = useState(contact?.phone ?? '');
  const [quickRole, setQuickRole] = useState<QuickRole>(contact?.quickRole ?? 'other');
  const [aliasesText, setAliasesText] = useState(contact?.aliases.join(', ') ?? '');
  const [notesEn, setNotesEn] = useState(contact?.notesEn ?? '');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !phone.trim()) return;

    const parsedAliases = aliasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const saved: Contact = {
      id: contact?.id ?? `contact-${Date.now()}`,
      nameEn: nameEn.trim(),
      nameKn: nameKn.trim() || nameEn.trim(),
      relationshipEn: relationshipEn.trim() || 'Family',
      relationshipKn: relationshipKn.trim() || relationshipEn.trim() || 'ಕುಟುಂಬ',
      quickRole,
      phone: phone.trim(),
      photoUrl: contact?.photoUrl,
      aliases: parsedAliases,
      isQuickAccess: quickRole !== 'other',
      notesEn: notesEn.trim() || undefined,
      notesKn: contact?.notesKn,
    };

    onSave(saved);
  };

  const canDelete = Boolean(contact && contact.quickRole !== 'emergency' && onDelete);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#FAF8F4] dark:bg-[#13181E] border-2 border-stone-300 dark:border-slate-700 p-6 sm:p-7 shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-slate-800">
          <h2
            id="contact-form-title"
            className="text-2xl font-extrabold text-stone-950 dark:text-white"
          >
            {contact
              ? languageMode === 'kn'
                ? 'ಸಂಪರ್ಕ ಬದಲಿಸಿ'
                : 'Edit Contact'
              : languageMode === 'kn'
                ? 'ಹೊಸ ಸಂಪರ್ಕ ಸೇರಿಸಿ'
                : 'Add New Contact'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white hover:bg-stone-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-900 dark:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-stone-800 dark:text-slate-200">
                Name (English) *
              </span>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Karthik Rao"
                className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-base font-semibold"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-stone-800 dark:text-slate-200">
                ಹೆಸರು (Kannada)
              </span>
              <input
                type="text"
                value={nameKn}
                onChange={(e) => setNameKn(e.target.value)}
                placeholder="ಉದಾ: ಕಾರ್ತಿಕ್ ರಾವ್"
                className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-base font-semibold font-kannada"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-stone-800 dark:text-slate-200">
                Relationship (English)
              </span>
              <input
                type="text"
                value={relationshipEn}
                onChange={(e) => setRelationshipEn(e.target.value)}
                placeholder="e.g. Son, Sister, Pharmacy"
                className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-base font-semibold"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-stone-800 dark:text-slate-200">
                ಸಂಬಂಧ (Kannada)
              </span>
              <input
                type="text"
                value={relationshipKn}
                onChange={(e) => setRelationshipKn(e.target.value)}
                placeholder="ಉದಾ: ಮಗ, ತಂಗಿ, ಸೊಸೆ"
                className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-base font-semibold font-kannada"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-stone-800 dark:text-slate-200">
                Phone Number *
              </span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 00000"
                className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-base font-mono font-bold"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-bold text-stone-800 dark:text-slate-200">
                Quick-Access Slot
              </span>
              <select
                value={quickRole}
                onChange={(e) => setQuickRole(e.target.value as QuickRole)}
                className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-base font-semibold"
              >
                <option value="other">Directory Contact</option>
                <option value="son">Quick Button: Son (ಮಗ)</option>
                <option value="daughter">Quick Button: Daughter (ಮಗಳು)</option>
                <option value="doctor">Quick Button: Doctor (ವೈದ್ಯರು)</option>
                <option value="emergency">Quick Button: Emergency (ತುರ್ತು)</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold text-stone-800 dark:text-slate-200">
              Spoken Voice Aliases (Kannada, Kanglish, English — comma separated)
            </span>
            <input
              type="text"
              value={aliasesText}
              onChange={(e) => setAliasesText(e.target.value)}
              placeholder="e.g. sose, ಸೊಸೆ, daughter in law, priya"
              className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-base font-semibold"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-bold text-stone-800 dark:text-slate-200">
              Helpful Note (Optional)
            </span>
            <input
              type="text"
              value={notesEn}
              onChange={(e) => setNotesEn(e.target.value)}
              placeholder="e.g. Lives in Malleshwaram"
              className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-950 dark:text-white text-base font-semibold"
            />
          </label>

          {confirmingDelete && contact ? (
            <div className="rounded-2xl border-2 border-red-400 dark:border-red-700 bg-red-50 dark:bg-red-950/50 p-4 space-y-3">
              <p className="text-base font-extrabold text-red-900 dark:text-red-200">
                {languageMode === 'kn'
                  ? `${contact.nameKn} ಅವರ ಸಂಪರ್ಕವನ್ನು ಅಳಿಸಬೇಕೇ?`
                  : `Delete ${contact.nameEn} from your contacts?`}
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[48px] px-4 rounded-xl border-2 border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-stone-900 dark:text-white font-bold text-base cursor-pointer"
                >
                  {languageMode === 'kn' ? 'ಬೇಡ' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(contact.id)}
                  className="min-h-[48px] px-5 rounded-xl bg-red-700 hover:bg-red-800 text-white font-extrabold text-base flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>{languageMode === 'kn' ? 'ಹೌದು, ಅಳಿಸಿ' : 'Yes, Delete'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-200 dark:border-slate-800">
              {canDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="min-h-[48px] px-4 rounded-xl border-2 border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 font-bold text-base flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>{languageMode === 'kn' ? 'ಅಳಿಸಿ' : 'Delete'}</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-5 rounded-xl border-2 border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white font-bold text-base cursor-pointer"
                >
                  {languageMode === 'kn' ? 'ರದ್ದು' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] px-6 rounded-xl bg-[#0F5E59] hover:bg-[#0B4B47] dark:bg-yellow-400 dark:hover:bg-yellow-300 text-white dark:text-slate-950 font-extrabold text-base cursor-pointer"
                >
                  {languageMode === 'kn' ? 'ಸಂಪರ್ಕ ಉಳಿಸಿ' : 'Save Contact'}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
