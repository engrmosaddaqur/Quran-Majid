import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AUTHENTIC_DUAS, type DuaItem } from '../../lib/duasData';

export const DuasCollectionCard: React.FC = () => {
  const { settings, showToast } = useApp();
  const lang = settings.uiLanguage;
  const [cat, setCat] = useState<'all' | DuaItem['category']>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const items = useMemo(
    () => (cat === 'all' ? AUTHENTIC_DUAS : AUTHENTIC_DUAS.filter((d) => d.category === cat)),
    [cat]
  );

  const copyDua = async (d: DuaItem) => {
    const text = `${d.arabic}\n\n${d.pronBn}\n${d.translationBn}\n${d.translationEn}\n(${d.reference})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(d.id);
      showToast(lang === 'bn' ? 'দোয়া কপি করা হয়েছে' : 'Dua copied');
      window.setTimeout(() => setCopiedId((prev) => (prev === d.id ? null : prev)), 1800);
    } catch {
      showToast(lang === 'bn' ? 'কপি করা যায়নি' : 'Copy unavailable');
    }
  };

  const tabs: Array<['all' | DuaItem['category'], string]> = [
    ['all', lang === 'bn' ? 'সকল দোয়া' : lang === 'ar' ? 'الكل' : 'All'],
    ['ramadan', lang === 'bn' ? 'রমজান' : lang === 'ar' ? 'رمضان' : 'Ramadan'],
    ['daily', lang === 'bn' ? 'দৈনন্দিন' : lang === 'ar' ? 'يومية' : 'Daily'],
    ['morning', lang === 'bn' ? 'সকাল-সন্ধ্যা' : lang === 'ar' ? 'الأذكار' : 'Adhkar'],
    ['rabbana', lang === 'bn' ? 'কুরআনের দোয়া' : lang === 'ar' ? 'أدعية قرآنية' : 'Quranic'],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[var(--qm-surface-alt)] rounded-lg w-fit">
        {tabs.map(([id, lbl]) => (
          <button
            key={id}
            onClick={() => setCat(id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              cat === id
                ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((d) => (
          <article key={d.id} className="rounded-2xl qm-card p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--qm-border)]">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--qm-ink)]">
                    {lang === 'bn' ? d.titleBn : lang === 'ar' ? d.titleAr : d.titleEn}
                  </h3>
                  <p className="text-[11px] text-[var(--qm-gold)] mt-0.5">{d.reference}</p>
                </div>
                <button
                  onClick={() => copyDua(d)}
                  className="p-1.5 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-primary)] cursor-pointer shrink-0"
                  aria-label="Copy Dua"
                >
                  {copiedId === d.id ? (
                    <Check className="w-4 h-4 text-[var(--qm-primary)]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p
                className="arabic-text font-quran-amiri text-2xl sm:text-[26px] text-right text-[var(--qm-ink)] leading-[2.15]"
                lang="ar"
              >
                {d.arabic}
              </p>
              <div className="qm-pronunciation-box px-3 py-2">
                <p className="font-bengali text-xs sm:text-sm text-[var(--qm-primary)] leading-relaxed">
                  {d.pronBn}
                </p>
              </div>
              <p className="font-bengali text-xs sm:text-sm text-[var(--qm-ink)] leading-relaxed">
                {lang === 'en' ? d.translationEn : d.translationBn}
              </p>
              {lang === 'en' && (
                <p className="font-bengali text-xs text-[var(--qm-ink-muted)] leading-relaxed">
                  {d.translationBn}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
