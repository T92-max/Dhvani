import { useState } from 'react';
import { ShieldAlert, Stethoscope, User } from 'lucide-react';
import { QuickRole } from '../types';

interface ContactAvatarProps {
  nameEn: string;
  photoUrl?: string;
  quickRole: QuickRole;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ContactAvatarProps['size']>, string> = {
  sm: 'w-12 h-12 text-lg',
  md: 'w-16 h-16 text-xl',
  lg: 'w-24 h-24 text-3xl',
  xl: 'w-36 h-36 sm:w-40 sm:h-40 text-5xl',
};

const ICON_SIZES: Record<NonNullable<ContactAvatarProps['size']>, number> = {
  sm: 24,
  md: 30,
  lg: 42,
  xl: 60,
};

export function ContactAvatar({
  nameEn,
  photoUrl,
  quickRole,
  size = 'md',
  className = '',
}: ContactAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (quickRole === 'emergency') {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full bg-red-700 dark:bg-red-600 text-white flex items-center justify-center border-4 border-red-200 dark:border-red-900 shadow-sm ${className}`}
        aria-hidden="true"
      >
        <ShieldAlert size={ICON_SIZES[size]} strokeWidth={2.25} />
      </div>
    );
  }

  if (photoUrl && !imgFailed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full overflow-hidden border-4 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shadow-sm ${className}`}
      >
        <img
          src={photoUrl}
          alt={nameEn}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  const initials = nameEn
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`${SIZE_CLASSES[size]} shrink-0 rounded-full bg-blue-800 dark:bg-blue-700 text-white font-bold flex items-center justify-center border-4 border-blue-200 dark:border-blue-900 shadow-sm ${className}`}
      aria-hidden="true"
    >
      {quickRole === 'doctor' ? (
        <Stethoscope size={ICON_SIZES[size] * 0.78} strokeWidth={2.2} />
      ) : initials ? (
        <span>{initials}</span>
      ) : (
        <User size={ICON_SIZES[size] * 0.78} strokeWidth={2.2} />
      )}
    </div>
  );
}
