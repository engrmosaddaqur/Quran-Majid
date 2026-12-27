import React from 'react';

const TAJWEED_COLOR_MAP: Record<string, string> = {
  ham_wasl: 'text-[var(--qm-ink-muted)] opacity-60',
  slnt: 'text-[var(--qm-ink-muted)] opacity-55',
  laam_shamsiyah: 'text-[var(--qm-ink-muted)] opacity-65',
  madda_normal: 'text-[#b45309] dark:text-[#fbbf24]',
  madda_permissible: 'text-[#c2410c] dark:text-[#fb923c]',
  madda_necessary: 'text-[#b91c1c] dark:text-[#f87171]',
  madda_obligatory: 'text-[#991b1b] dark:text-[#ef4444]',
  qalaqah: 'text-[#0284c7] dark:text-[#38bdf8]',
  ikhafa_shafawi: 'text-[#059669] dark:text-[#34d399]',
  ikhafa: 'text-[#059669] dark:text-[#34d399]',
  idgham_shafawi: 'text-[#15803d] dark:text-[#4ade80]',
  idgham_ghunnah: 'text-[#15803d] dark:text-[#4ade80]',
  idgham_wo_ghunnah: 'text-[var(--qm-ink-muted)] opacity-75',
  idgham_mutajanisayn: 'text-[#15803d] dark:text-[#4ade80]',
  idgham_mutaqaribayn: 'text-[#15803d] dark:text-[#4ade80]',
  iqlab: 'text-[#0d9488] dark:text-[#2dd4bf]',
  ghunnah: 'text-[#16a34a] dark:text-[#4ade80]',
};

const TAJWEED_LABEL_LEGEND: Array<{ cls: string; en: string; bn: string; ar: string }> = [
  { cls: 'bg-[#16a34a]', en: 'Ghunnah / Idgham', bn: 'গুন্নাহ / ইদগাম', ar: 'غنة / إدغام' },
  { cls: 'bg-[#059669]', en: 'Ikhfa', bn: 'ইখফা', ar: 'إخفاء' },
  { cls: 'bg-[#0d9488]', en: 'Iqlab', bn: 'ইকলাব', ar: 'إقلاب' },
  { cls: 'bg-[#0284c7]', en: 'Qalqalah', bn: 'কলকলাহ', ar: 'قلقلة' },
  { cls: 'bg-[#b91c1c]', en: 'Madd (Elongation)', bn: 'মাদ (টান)', ar: 'مد' },
];

export const TajweedLegend: React.FC<{ lang: 'en' | 'bn' | 'ar' }> = ({ lang }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--qm-ink-muted)]">
    {TAJWEED_LABEL_LEGEND.map((item) => (
      <span key={item.en} className="inline-flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full ${item.cls}`} aria-hidden="true" />
        <span>{lang === 'bn' ? item.bn : lang === 'ar' ? item.ar : item.en}</span>
      </span>
    ))}
  </div>
);

/**
 * Safely parses Quran.com API v4 `text_uthmani_tajweed` markup into React elements
 * without using dangerouslySetInnerHTML.
 */
export const TajweedText: React.FC<{ markup: string }> = ({ markup }) => {
  if (!markup) return null;
  const nodes: React.ReactNode[] = [];
  const regex = /<tajweed\s+class=([a-z_]+)>([\s\S]*?)<\/tajweed>|<span\s+class=end>[\s\S]*?<\/span>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(markup)) !== null) {
    if (match.index > lastIndex) {
      const plain = markup.slice(lastIndex, match.index).replace(/<[^>]+>/g, '');
      if (plain) nodes.push(<React.Fragment key={key++}>{plain}</React.Fragment>);
    }
    if (match[1] && match[2] !== undefined) {
      const cls = TAJWEED_COLOR_MAP[match[1]] || '';
      const text = match[2].replace(/<[^>]+>/g, '');
      nodes.push(
        <span key={key++} className={cls}>
          {text}
        </span>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < markup.length) {
    const tail = markup.slice(lastIndex).replace(/<[^>]+>/g, '');
    if (tail) nodes.push(<React.Fragment key={key++}>{tail}</React.Fragment>);
  }

  return <>{nodes}</>;
};
