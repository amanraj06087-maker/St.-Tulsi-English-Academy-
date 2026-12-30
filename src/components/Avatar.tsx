import { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  initials: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

const TONE_PALETTE = [
  'bg-emerald-900/10 text-emerald-900',
  'bg-slate-800/10 text-slate-800',
  'bg-sky-900/10 text-sky-900',
  'bg-amber-900/10 text-amber-900',
  'bg-stone-700/10 text-stone-800',
];

function toneForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % TONE_PALETTE.length;
  }
  return TONE_PALETTE[Math.abs(hash) % TONE_PALETTE.length];
}

export function Avatar({ src, name, initials, size = 'md', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover object-top border border-slate-200 shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${SIZE_CLASSES[size]} ${toneForName(name)} rounded-full inline-flex items-center justify-center font-semibold tracking-tight border border-slate-200/80 shrink-0 select-none ${className}`}
    >
      {initials}
    </span>
  );
}
