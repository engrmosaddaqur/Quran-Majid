import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Moon, RotateCcw, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ADHKAR_ITEMS } from '../../lib/asmaAndAdhkar';
import { formatNumber } from '../../lib/catalog';

const STORAGE_KEY = 'qm_adhkar_state_v1';

interface AdhkarStorage {
  dateKey: string;
  counts: Record<string, number>;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadTodayCounts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AdhkarStorage;
    if (parsed && parsed.dateKey === getTodayKey() && parsed.counts) {
      return parsed.counts;
    }
  } catch {
    // ignore corrupt storage
  }
  return {};
}

export const AdhkarCard: React.FC = () => {
  const { settings, openSurah, showToast } = useApp();
  const lang = settings.uiLanguage;
  const [period, setPeriod] = useState<'morning' | 'evening'>(() =>
    new Date().getHours() >= 15 ? 'evening' : 'morning'
  );
  const [counts, setCounts] = useState<Record<string, number>>(() => loadTodayCounts());

  useEffect(() => {
    try {
      const payload: AdhkarStorage = { dateKey: getTodayKey(), counts };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [counts]);

  const items = useMemo(
    () => ADHKAR_ITEMS.filter((it) => it.period === 'both' || it.period === period),
    [period]
  );

  const countKey = (id: string) => `${period}:${id}`;

  const completedCount = useMemo(
    () => items.filter((it) => (counts[countKey(it.id)] || 0) >= it.targetCount).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, counts, period]
  );

  const increment = (id: string, target: number) => {
    const k = countKey(id);
    setCounts((prev) => {
      const cur = prev[k] || 0;
      if (cur >= target) return prev;
      return { ...prev, [k]: cur + 1 };
    });
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore
      }
    }
  };

  const resetItem = (id: string) => {
    const k = countKey(id);
    setCounts((prev) => {
      const next = { ...prev };
      delete next[k];
      return next;
    });
  };

  const resetPeriod = () => {
    setCounts((prev) => {
      const next = { ...prev };
      for (const it of items) delete next[countKey(it.id)];
      return next;
    });
    showToast(
      lang === 'bn'
        ? `${period === 'morning' ? 'সকালের' : 'সন্ধ্যার'} জিকির রিসেট হয়েছে`
        : `${period === 'morning' ? 'Morning' : 'Evening'} adhkar counters reset`
    );
  };

  const overallPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <section className="rounded-2xl qm-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
            {lang === 'bn'
              ? 'সকাল ও সন্ধ্যার মাসনূন আযকার'
              : lang === 'ar'
              ? 'أذكار الصباح والمساء'
              : 'Morning & Evening Adhkar'}
          </h2>
          <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5 tabular-nums">
            {lang === 'bn'
              ? `আজ সম্পন্ন: ${formatNumber(completedCount, 'bn')} / ${formatNumber(items.length, 'bn')} (${formatNumber(overallPct, 'bn')}%) · প্রতিদিন স্বয়ংক্রিয়ভাবে রিসেট হয়`
              : `${completedCount} / ${items.length} completed today (${overallPct}%) · Resets automatically each day`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--qm-surface-alt)]">
            <button
              type="button"
              onClick={() => setPeriod('morning')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                period === 'morning'
                  ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                  : 'text-[var(--qm-ink-muted)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'সকাল' : lang === 'ar' ? 'الصباح' : 'Morning'}
            </button>
            <button
              type="button"
              onClick={() => setPeriod('evening')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                period === 'evening'
                  ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                  : 'text-[var(--qm-ink-muted)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'সন্ধ্যা' : lang === 'ar' ? 'المساء' : 'Evening'}
            </button>
          </div>
          <button
            type="button"
            onClick={resetPeriod}
            className="p-2 rounded-lg border border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
            title={lang === 'bn' ? 'সব রিসেট করুন' : 'Reset all'}
            aria-label="Reset period counters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 rounded-full bg-[var(--qm-surface-alt)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${overallPct}%`,
            background: 'linear-gradient(90deg, var(--qm-primary), var(--qm-gold))',
          }}
        />
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const cur = counts[countKey(item.id)] || 0;
          const done = cur >= item.targetCount;
          const pct = Math.min(100, Math.round((cur / item.targetCount) * 100));
          return (
            <article
              key={item.id}
              className={`rounded-xl border p-4 sm:p-5 space-y-3 transition-colors ${
                done
                  ? 'border-[var(--qm-primary)]/40 bg-[var(--qm-primary-soft)]/35'
                  : 'border-[var(--qm-border)] bg-[var(--qm-bg)]/50'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--qm-ink)] inline-flex items-center gap-1.5">
                    {done && <CheckCircle2 className="w-4 h-4 text-[var(--qm-primary)] shrink-0" />}
                    {lang === 'bn' ? item.titleBn : item.titleEn}
                  </h3>
                  <p className="text-[11px] text-[var(--qm-ink-muted)] mt-0.5">
                    {lang === 'bn' ? item.sourceBn : item.sourceEn}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {cur > 0 && (
                    <button
                      type="button"
                      onClick={() => resetItem(item.id)}
                      className="p-1.5 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                      aria-label={`Reset ${item.titleEn}`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => increment(item.id, item.targetCount)}
                    disabled={done}
                    className={`min-w-[84px] px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                      done
                        ? 'bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] cursor-default'
                        : 'bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] hover:opacity-90 cursor-pointer'
                    }`}
                  >
                    {done
                      ? lang === 'bn'
                        ? 'সম্পন্ন'
                        : 'Done'
                      : `${formatNumber(cur, lang)} / ${formatNumber(item.targetCount, lang)}`}
                  </button>
                </div>
              </div>

              {item.arabic && (
                <p
                  className="arabic-text font-quran-uthmani text-2xl sm:text-3xl text-right text-[var(--qm-ink)] leading-[2]"
                  lang="ar"
                >
                  {item.arabic}
                </p>
              )}

              {item.quranRef && (
                <button
                  type="button"
                  onClick={() => openSurah(item.quranRef!.surahId, item.quranRef!.ayahNumber)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-primary)]/40 bg-[var(--qm-surface)] text-xs font-medium text-[var(--qm-primary)] hover:bg-[var(--qm-primary-soft)] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {lang === 'bn' ? item.quranRef.labelBn : item.quranRef.labelEn}
                </button>
              )}

              <div className="space-y-1 text-xs leading-relaxed">
                {lang === 'bn' && item.arabic && (
                  <p className="font-bengali text-[var(--qm-ink)]">
                    <span className="font-semibold text-[var(--qm-primary)]">উচ্চারণ:</span> {item.pronBn}
                  </p>
                )}
                <p className="text-[var(--qm-ink-muted)]">
                  {lang === 'bn' ? item.meaningBn : item.meaningEn}
                </p>
              </div>

              {!done && cur > 0 && (
                <div className="h-1 rounded-full bg-[var(--qm-surface-alt)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--qm-primary)] transition-all duration-200"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
