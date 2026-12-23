import React from 'react';
import { toArabicDigits } from '../lib/catalog';

export const BrandStarMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <rect
      x="9"
      y="9"
      width="22"
      height="22"
      rx="2"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    />
    <rect
      x="9"
      y="9"
      width="22"
      height="22"
      rx="2"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      transform="rotate(45 20 20)"
    />
    <circle cx="20" cy="20" r="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

export const AyahMedallion: React.FC<{ number: number; size?: 'sm' | 'md' }> = ({
  number,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-8 h-8 text-[11px]' : 'w-10 h-10 text-xs';
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${dim} select-none`}
      aria-label={`Ayah ${number}`}
    >
      <svg viewBox="0 0 44 44" className="absolute inset-0 w-full h-full text-[var(--qm-gold)]" aria-hidden="true">
        <rect
          x="10"
          y="10"
          width="24"
          height="24"
          rx="2"
          fill="var(--qm-gold-soft)"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <rect
          x="10"
          y="10"
          width="24"
          height="24"
          rx="2"
          fill="var(--qm-gold-soft)"
          stroke="currentColor"
          strokeWidth="1.4"
          transform="rotate(45 22 22)"
        />
      </svg>
      <span className="relative z-10 font-semibold tabular-nums text-[var(--qm-ink)] leading-none">
        {toArabicDigits(number)}
      </span>
    </span>
  );
};

export const IslamicDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
    <span className="h-px flex-1 bg-[var(--qm-border)]" />
    <svg viewBox="0 0 24 24" className="w-4 h-4 text-[var(--qm-gold)] shrink-0">
      <rect x="6" y="6" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <rect
        x="6"
        y="6"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        transform="rotate(45 12 12)"
      />
    </svg>
    <span className="h-px flex-1 bg-[var(--qm-border)]" />
  </div>
);

export const BismillahBanner: React.FC = () => (
  <div className="py-6 text-center select-none">
    <p
      className="arabic-text font-quran-uthmani text-3xl sm:text-4xl text-[var(--qm-ink)] leading-relaxed"
      lang="ar"
    >
      بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
    </p>
    <IslamicDivider className="max-w-xs mx-auto mt-4" />
  </div>
);
