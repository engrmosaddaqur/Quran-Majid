import React from 'react';
import { toArabicDigits } from '../lib/catalog';

export const BrandStarMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
    <rect
      x="9"
      y="9"
      width="26"
      height="26"
      rx="2.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
    />
    <rect
      x="9"
      y="9"
      width="26"
      height="26"
      rx="2.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      transform="rotate(45 22 22)"
    />
    <circle cx="22" cy="22" r="7" fill="none" stroke="var(--qm-gold)" strokeWidth="1.5" />
    <circle cx="22" cy="22" r="2.2" fill="var(--qm-gold)" />
  </svg>
);

export const AyahMedallion: React.FC<{
  number: number;
  label?: string;
  size?: 'sm' | 'md';
}> = ({ number, label, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-9 h-9 text-[11px]' : 'w-11 h-11 text-xs';
  const text = label ?? toArabicDigits(number);
  const compact = text.length >= 3;
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${dim} select-none`}
      aria-label={`Ayah ${label ?? number}`}
    >
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 w-full h-full text-[var(--qm-gold)]"
        aria-hidden="true"
      >
        <path
          d="M24 3 L29 9 L37 8 L38 16 L45 21 L41 28 L43 36 L35 38 L31 45 L24 41 L17 45 L13 38 L5 36 L7 28 L3 21 L10 16 L11 8 L19 9 Z"
          fill="var(--qm-gold-soft)"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24" r="13.5" fill="var(--qm-surface)" stroke="currentColor" strokeWidth="1" />
      </svg>
      <span
        className={`relative z-10 font-semibold tabular-nums text-[var(--qm-ink)] leading-none ${
          compact ? 'text-[9px] tracking-tighter' : ''
        }`}
      >
        {text}
      </span>
    </span>
  );
};

export const SurahNumberEmblem: React.FC<{ number: number; className?: string }> = ({
  number,
  className = 'w-10 h-10',
}) => (
  <span
    className={`relative inline-flex items-center justify-center shrink-0 ${className} select-none`}
  >
    <svg
      viewBox="0 0 44 44"
      className="absolute inset-0 w-full h-full text-[var(--qm-primary)]"
      aria-hidden="true"
    >
      <rect
        x="8"
        y="8"
        width="28"
        height="28"
        rx="2"
        fill="var(--qm-primary-soft)"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="1.2"
      />
      <rect
        x="8"
        y="8"
        width="28"
        height="28"
        rx="2"
        fill="var(--qm-primary-soft)"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="1.2"
        transform="rotate(45 22 22)"
      />
    </svg>
    <span className="relative z-10 text-xs font-semibold tabular-nums text-[var(--qm-primary)] leading-none">
      {number}
    </span>
  </span>
);

export const IslamicDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--qm-gold-line)] to-[var(--qm-gold)]/70" />
    <svg viewBox="0 0 68 22" className="w-17 h-5.5 text-[var(--qm-gold)] shrink-0">
      <line x1="2" y1="11" x2="11" y2="11" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.65" />
      <circle cx="14" cy="11" r="1.6" fill="currentColor" opacity="0.7" />
      <path
        d="M20 11 L26 6 L34 3 L42 6 L48 11 L42 16 L34 19 L26 16 Z"
        fill="var(--qm-gold-soft)"
        stroke="currentColor"
        strokeWidth="1"
      />
      <rect x="30.5" y="7.5" width="7" height="7" fill="none" stroke="currentColor" strokeWidth="1" />
      <rect
        x="30.5"
        y="7.5"
        width="7"
        height="7"
        fill="currentColor"
        fillOpacity="0.85"
        transform="rotate(45 34 11)"
      />
      <circle cx="54" cy="11" r="1.6" fill="currentColor" opacity="0.7" />
      <line x1="57" y1="11" x2="66" y2="11" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.65" />
    </svg>
    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--qm-gold-line)] to-[var(--qm-gold)]/70" />
  </div>
);

export const CornerArabesque: React.FC<{ position: 'tl' | 'tr' | 'bl' | 'br' }> = ({
  position,
}) => {
  const rotate =
    position === 'tr'
      ? 'rotate(90)'
      : position === 'br'
      ? 'rotate(180)'
      : position === 'bl'
      ? 'rotate(270)'
      : undefined;
  const posClass =
    position === 'tl'
      ? 'top-2.5 left-2.5'
      : position === 'tr'
      ? 'top-2.5 right-2.5'
      : position === 'br'
      ? 'bottom-2.5 right-2.5'
      : 'bottom-2.5 left-2.5';
  return (
    <svg
      viewBox="0 0 40 40"
      className={`absolute ${posClass} w-8 h-8 text-[var(--qm-gold)] opacity-70 pointer-events-none`}
      style={rotate ? { transform: rotate } : undefined}
      aria-hidden="true"
    >
      <path
        d="M2 34 L2 5 Q2 2 5 2 L34 2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M6.5 23 L6.5 8.5 Q6.5 6.5 8.5 6.5 L23 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.72"
      />
      <path
        d="M11 11 C15 11 17 7.5 20 6.5 M11 11 C11 15 7.5 17 6.5 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeOpacity="0.55"
      />
      <rect
        x="4.5"
        y="4.5"
        width="5"
        height="5"
        fill="currentColor"
        transform="rotate(45 7 7)"
      />
      <circle cx="34" cy="2" r="1.4" fill="currentColor" opacity="0.7" />
      <circle cx="2" cy="34" r="1.4" fill="currentColor" opacity="0.7" />
    </svg>
  );
};

export const IlluminatedArchBackdrop: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 360 280"
    className={`pointer-events-none select-none ${className}`}
    fill="none"
    aria-hidden="true"
  >
    {/* Subtle Mihrab pointed arch silhouette */}
    <path
      d="M50 280 L50 140 Q50 56 180 12 Q310 56 310 140 L310 280"
      stroke="currentColor"
      strokeOpacity="0.22"
      strokeWidth="1.2"
    />
    <path
      d="M72 280 L72 146 Q72 72 180 34 Q288 72 288 146 L288 280"
      stroke="currentColor"
      strokeOpacity="0.14"
      strokeWidth="1"
    />
    {/* Hanging Shamsa rosette motif inside apex */}
    <g transform="translate(180 112)">
      <circle r="48" stroke="currentColor" strokeOpacity="0.15" strokeWidth="1" />
      <rect
        x="-30"
        y="-30"
        width="60"
        height="60"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="1"
      />
      <rect
        x="-30"
        y="-30"
        width="60"
        height="60"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="1"
        transform="rotate(45)"
      />
      <circle r="14" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
    </g>
    <line x1="180" y1="12" x2="180" y2="64" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
  </svg>
);

export const SurahHeaderCartouche: React.FC<{
  surahNumber: number;
  nameArabic: string;
  nameSimple: string;
  nameMeaning: string;
  nameBengali: string;
  metaLine: string;
  attribution?: string;
  arabicFontClass: string;
}> = ({
  surahNumber,
  nameArabic,
  nameSimple,
  nameMeaning,
  nameBengali,
  metaLine,
  attribution,
  arabicFontClass,
}) => (
  <div className="relative rounded-2xl qm-folio-frame qm-pattern-subtle px-6 py-7 sm:px-10 sm:py-9 text-center overflow-hidden">
    <CornerArabesque position="tl" />
    <CornerArabesque position="tr" />
    <CornerArabesque position="bl" />
    <CornerArabesque position="br" />
    {/* Soft gilded apex halo */}
    <div
      className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-80 h-32 opacity-30"
      style={{ background: 'radial-gradient(ellipse at center, var(--qm-gold) 0%, transparent 72%)' }}
      aria-hidden="true"
    />

    <div className="relative z-10 space-y-2">
      {/* Unwan ribbon: emerald emblem + quiet metadata */}
      <div className="flex items-center justify-center gap-3">
        <span className="h-px w-8 sm:w-14 bg-gradient-to-r from-transparent to-[var(--qm-gold-line)]" aria-hidden="true" />
        <SurahNumberEmblem number={surahNumber} className="w-8 h-8" />
        <span className="text-[11px] font-medium tracking-[0.08em] uppercase text-[var(--qm-gold)] tabular-nums">
          {metaLine}
        </span>
        <span className="h-px w-8 sm:w-14 bg-gradient-to-l from-transparent to-[var(--qm-gold-line)]" aria-hidden="true" />
      </div>

      {/* Symmetrical gilded title band */}
      <div className="flex items-center justify-center gap-4 pt-1">
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-[var(--qm-gold)] hidden sm:block opacity-75 shrink-0" aria-hidden="true">
          <path d="M14 2 L17.5 10.5 L26 14 L17.5 17.5 L14 26 L10.5 17.5 L2 14 L10.5 10.5 Z" fill="var(--qm-gold-soft)" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="14" cy="14" r="2.2" fill="currentColor" />
        </svg>
        <h1
          className={`arabic-text ${arabicFontClass} text-4xl sm:text-[3.1rem] text-[var(--qm-ink)] leading-tight`}
          lang="ar"
        >
          سورة {nameArabic}
        </h1>
        <svg viewBox="0 0 28 28" className="w-5 h-5 text-[var(--qm-gold)] hidden sm:block opacity-75 shrink-0" aria-hidden="true">
          <path d="M14 2 L17.5 10.5 L26 14 L17.5 17.5 L14 26 L10.5 17.5 L2 14 L10.5 10.5 Z" fill="var(--qm-gold-soft)" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="14" cy="14" r="2.2" fill="currentColor" />
        </svg>
      </div>

      <IslamicDivider className="max-w-xs mx-auto pt-1 pb-1" />

      <p className="font-display text-xl sm:text-2xl font-semibold text-[var(--qm-ink)]">
        {nameSimple} — {nameMeaning}
      </p>
      <p className="font-bengali text-sm text-[var(--qm-ink-muted)]">
        {nameBengali}
      </p>

      {attribution && (
        <p className="text-[11px] text-[var(--qm-ink-muted)] pt-2">
          {attribution}
        </p>
      )}
    </div>
  </div>
);

export const BismillahBanner: React.FC<{ font?: 'indopak' | 'uthmani' | 'amiri' | 'scheherazade' }> = ({
  font = 'indopak',
}) => {
  const isIndopak = font === 'indopak';
  const fontCls =
    font === 'indopak'
      ? 'font-quran-indopak'
      : font === 'amiri'
      ? 'font-quran-amiri'
      : font === 'scheherazade'
      ? 'font-quran-scheherazade'
      : 'font-quran-uthmani';
  return (
    <div className="relative py-5 px-4 text-center select-none">
      <div
        className="pointer-events-none absolute inset-x-12 inset-y-1 rounded-full opacity-30"
        style={{ background: 'radial-gradient(ellipse at center, var(--qm-gold-soft) 0%, transparent 72%)' }}
        aria-hidden="true"
      />
      <div className="relative inline-flex items-center gap-4 sm:gap-5">
        <svg viewBox="0 0 36 28" className="w-7 h-5.5 text-[var(--qm-gold)] hidden sm:block opacity-80 shrink-0" aria-hidden="true">
          <line x1="0" y1="14" x2="10" y2="14" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
          <path d="M22 3 L25.5 10.5 L33 14 L25.5 17.5 L22 25 L18.5 17.5 L11 14 L18.5 10.5 Z" fill="var(--qm-gold-soft)" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="22" cy="14" r="2" fill="currentColor" />
        </svg>
        <p
          className={`arabic-text ${fontCls} text-3xl sm:text-[2.7rem] text-[var(--qm-ink)] leading-relaxed`}
          lang="ar"
        >
          {isIndopak ? 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ' : 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'}
        </p>
        <svg viewBox="0 0 36 28" className="w-7 h-5.5 text-[var(--qm-gold)] hidden sm:block opacity-80 shrink-0" aria-hidden="true">
          <path d="M14 3 L17.5 10.5 L25 14 L17.5 17.5 L14 25 L10.5 17.5 L3 14 L10.5 10.5 Z" fill="var(--qm-gold-soft)" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="14" cy="14" r="2" fill="currentColor" />
          <line x1="26" y1="14" x2="36" y2="14" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
        </svg>
      </div>
      <IslamicDivider className="max-w-sm mx-auto mt-3" />
    </div>
  );
};

export const IndopakAyahCircle: React.FC<{ number: number; label?: string }> = ({
  number,
  label,
}) => {
  const text = label ?? toArabicDigits(number);
  const fSize = text.length >= 3 ? '11' : text.length === 2 ? '14.5' : '16.5';
  return (
    <span
      className="inline-flex items-center justify-center mx-1.5 relative w-[1.28em] h-[1.28em] select-none shrink-0"
      style={{ verticalAlign: 'middle', lineHeight: 1 }}
      dir="ltr"
      aria-label={`Ayah ${label ?? number}`}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
        <circle
          cx="20"
          cy="20"
          r="18.2"
          fill="none"
          stroke="var(--qm-gold)"
          strokeWidth="1.35"
          strokeDasharray="3.2 2"
        />
        <circle
          cx="20"
          cy="20"
          r="14.5"
          fill="var(--qm-surface)"
          stroke="var(--qm-gold)"
          strokeWidth="1.2"
        />
        <circle
          cx="20"
          cy="20"
          r="12.2"
          fill="none"
          stroke="var(--qm-gold)"
          strokeWidth="0.6"
          strokeOpacity="0.65"
        />
        <text
          x="20"
          y="21"
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--qm-ink)"
          fontSize={fSize}
          fontWeight="600"
          fontFamily="Cambria, Caladea, Amiri, Georgia, serif"
        >
          {text}
        </text>
      </svg>
    </span>
  );
};

export const CircularProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}> = ({ percent, size = 56, strokeWidth = 5, label }) => {
  const safe = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (safe / 100) * c;
  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--qm-surface-alt)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--qm-primary)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      {label !== undefined && (
        <span className="absolute text-[11px] font-semibold tabular-nums text-[var(--qm-ink)]">
          {label}
        </span>
      )}
    </div>
  );
};

export const WaveformBars: React.FC<{ active: boolean; className?: string }> = ({
  active,
  className = '',
}) => (
  <span className={`inline-flex items-end gap-[3px] h-5 ${className}`} aria-hidden="true">
    {[0, 0.2, 0.4, 0.15, 0.35].map((delay, i) => (
      <span
        key={i}
        className={`w-[3px] rounded-full bg-current ${active ? 'qm-wave-bar' : 'opacity-40'}`}
        style={{
          height: active ? '100%' : `${35 + (i % 3) * 20}%`,
          animationDelay: `${delay}s`,
        }}
      />
    ))}
  </span>
);
