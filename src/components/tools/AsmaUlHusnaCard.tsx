import React, { useMemo, useState } from 'react';
import { Copy, Search, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ASMA_UL_HUSNA } from '../../lib/asmaAndAdhkar';
import { formatNumber } from '../../lib/catalog';

export const AsmaUlHusnaCard: React.FC = () => {
  const { settings, showToast } = useApp();
  const lang = settings.uiLanguage;
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ASMA_UL_HUSNA;
    return ASMA_UL_HUSNA.filter(
      (n) =>
        String(n.order) === q ||
        n.arabic.includes(query.trim()) ||
        n.translitEn.toLowerCase().includes(q) ||
        n.pronBn.includes(query.trim()) ||
        n.meaningEn.toLowerCase().includes(q) ||
        n.meaningBn.includes(query.trim())
    );
  }, [query]);

  const copyName = async (arabic: string, name: string, meaning: string) => {
    try {
      await navigator.clipboard.writeText(`${arabic} — ${name} (${meaning})`);
      showToast(lang === 'bn' ? 'কপি হয়েছে' : lang === 'ar' ? 'تم النسخ' : 'Copied');
    } catch {
      showToast(lang === 'bn' ? 'কপি করা যায়নি' : 'Copy unavailable');
    }
  };

  return (
    <section className="rounded-2xl qm-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--qm-gold)]" />
            {lang === 'bn'
              ? 'আল্লাহর ৯৯টি গুণবাচক নাম (আসমাউল হুসনা)'
              : lang === 'ar'
              ? 'أسماء الله الحسنى (٩٩)'
              : '99 Names of Allah (Asma ul Husna)'}
          </h2>
          <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
            {lang === 'bn'
              ? 'তিরমিযী শরীফের ক্রমানুসারে অর্থ ও উচ্চারণসহ।'
              : lang === 'ar'
              ? 'وفق الترتيب المأثور في سنن الترمذي.'
              : 'Canonical Al-Tirmidhi ordering with Arabic, pronunciation, and meanings.'}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--qm-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'bn' ? 'নাম, অর্থ বা নম্বর খুঁজুন…' : lang === 'ar' ? 'ابحث بالاسم أو المعنى…' : 'Search name, meaning, #…'
            }
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] text-xs text-[var(--qm-ink)] outline-none focus:border-[var(--qm-primary)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((item) => {
          const title = lang === 'bn' ? item.pronBn : item.translitEn;
          const meaning = lang === 'bn' ? item.meaningBn : item.meaningEn;
          return (
            <article
              key={item.order}
              className="rounded-xl border border-[var(--qm-border)] bg-[var(--qm-bg)]/60 p-4 flex flex-col justify-between gap-2.5 hover:border-[var(--qm-primary)]/40 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]">
                  {formatNumber(item.order, lang)}
                </span>
                <button
                  type="button"
                  onClick={() => copyName(item.arabic, title, meaning)}
                  className="p-1.5 rounded-md text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                  aria-label={`Copy ${item.translitEn}`}
                  title={lang === 'bn' ? 'কপি করুন' : 'Copy'}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="arabic-text font-quran-uthmani text-2xl sm:text-3xl text-center text-[var(--qm-ink)] leading-snug" lang="ar">
                {item.arabic}
              </p>
              <div className="text-center space-y-0.5">
                <p className="text-sm font-semibold text-[var(--qm-primary)]">
                  {lang === 'bn' ? item.pronBn : item.translitEn}
                </p>
                <p className="text-xs text-[var(--qm-ink-muted)]">
                  {lang === 'bn' ? `${item.meaningBn} · ${item.translitEn}` : `${item.meaningEn} · ${item.meaningBn}`}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="text-xs text-center text-[var(--qm-ink-muted)] py-8">
          {lang === 'bn' ? 'কোনো নাম পাওয়া যায়নি।' : 'No matching names found.'}
        </p>
      )}
    </section>
  );
};
