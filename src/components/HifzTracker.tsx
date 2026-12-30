import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Play, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatNumber } from '../lib/catalog';
import { CircularProgressRing } from './Ornaments';

export type HifzStatus = 'none' | 'learning' | 'memorized';

interface HifzEntry {
  status: HifzStatus;
  lastReviewedAt?: number;
}

const STORAGE_KEY = 'qm_hifz_tracker_v1';
const DUE_DAYS = 7;

function loadHifzMap(): Record<number, HifzEntry> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<number, HifzEntry>;
    }
  } catch {
    // ignore corrupt storage
  }
  return {};
}

export const HifzTracker: React.FC = () => {
  const { surahs, settings, openSurah, playSurah, showToast } = useApp();
  const lang = settings.uiLanguage;
  const [map, setMap] = useState<Record<number, HifzEntry>>(() => loadHifzMap());
  const [filter, setFilter] = useState<'all' | 'learning' | 'memorized' | 'due'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore quota errors
    }
  }, [map]);

  const setStatus = (surahId: number, status: HifzStatus) => {
    setMap((prev) => {
      if (status === 'none') {
        const next = { ...prev };
        delete next[surahId];
        return next;
      }
      return {
        ...prev,
        [surahId]: {
          status,
          lastReviewedAt: status === 'memorized' ? Date.now() : prev[surahId]?.lastReviewedAt,
        },
      };
    });
  };

  const markReviewed = (surahId: number) => {
    setMap((prev) => ({
      ...prev,
      [surahId]: {
        status: prev[surahId]?.status || 'memorized',
        lastReviewedAt: Date.now(),
      },
    }));
    showToast(lang === 'bn' ? 'মুরাজাআ (রিভিশন) সম্পন্ন হিসেবে চিহ্নিত হয়েছে' : 'Marked as revised today');
  };

  const isDue = (entry?: HifzEntry) => {
    if (!entry || entry.status !== 'memorized') return false;
    if (!entry.lastReviewedAt) return true;
    return Date.now() - entry.lastReviewedAt >= DUE_DAYS * 86_400_000;
  };

  const stats = useMemo(() => {
    let memorized = 0;
    let learning = 0;
    let due = 0;
    let memorizedAyahs = 0;
    let totalAyahs = 0;
    for (const s of surahs) {
      totalAyahs += s.versesCount;
      const e = map[s.id];
      if (e?.status === 'memorized') {
        memorized += 1;
        memorizedAyahs += s.versesCount;
        if (isDue(e)) due += 1;
      } else if (e?.status === 'learning') {
        learning += 1;
      }
    }
    const pct = totalAyahs > 0 ? Math.round((memorizedAyahs / totalAyahs) * 100) : 0;
    return { memorized, learning, due, pct };
  }, [surahs, map]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahs.filter((s) => {
      const e = map[s.id];
      const status = e?.status || 'none';
      if (filter === 'learning' && status !== 'learning') return false;
      if (filter === 'memorized' && status !== 'memorized') return false;
      if (filter === 'due' && !isDue(e)) return false;
      if (!q) return true;
      return (
        String(s.id) === q ||
        s.nameSimple.toLowerCase().includes(q) ||
        s.nameBengali.toLowerCase().includes(q) ||
        s.nameArabic.includes(query.trim())
      );
    });
  }, [surahs, map, filter, query]);

  const formatDaysAgo = (ts?: number) => {
    if (!ts) return lang === 'bn' ? 'রিভিশন বাকি' : 'Not reviewed yet';
    const d = Math.floor((Date.now() - ts) / 86_400_000);
    if (d <= 0) return lang === 'bn' ? 'আজ রিভিশন হয়েছে' : 'Revised today';
    return lang === 'bn'
      ? `${formatNumber(d, 'bn')} দিন আগে`
      : `${d}d ago`;
  };

  return (
    <div className="space-y-5">
      {/* Overview Summary */}
      <div className="rounded-2xl qm-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <CircularProgressRing
            percent={stats.pct}
            size={64}
            strokeWidth={5}
            label={`${formatNumber(stats.pct, lang)}%`}
          />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
              {lang === 'bn' ? 'হিফয ও মুরাজাআ ট্র্যাকার' : lang === 'ar' ? 'متابعة الحفظ والمراجعة' : 'Hifz & Revision Tracker'}
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5 tabular-nums">
              {lang === 'bn'
                ? `মুখস্থ: ${formatNumber(stats.memorized, 'bn')} · চলমান: ${formatNumber(stats.learning, 'bn')} · রিভিশন বাকি (≥৭ দিন): ${formatNumber(stats.due, 'bn')}`
                : `${stats.memorized} memorized · ${stats.learning} learning · ${stats.due} due for revision (≥7d)`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-[var(--qm-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'bn' ? 'সূরা খুঁজুন…' : 'Filter Surah…'}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] text-xs outline-none focus:border-[var(--qm-primary)]"
            />
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--qm-surface-alt)]">
            {(
              [
                ['all', lang === 'bn' ? 'সব' : 'All'],
                ['learning', lang === 'bn' ? 'চলমান' : 'Learning'],
                ['memorized', lang === 'bn' ? 'মুখস্থ' : 'Memorized'],
                ['due', lang === 'bn' ? `বাকি (${formatNumber(stats.due, 'bn')})` : `Due (${stats.due})`],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                  filter === id
                    ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                    : 'text-[var(--qm-ink-muted)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Surah List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl qm-card p-10 text-center text-xs text-[var(--qm-ink-muted)]">
          {lang === 'bn' ? 'এই ফিল্টারে কোনো সূরা পাওয়া যায়নি।' : 'No Surahs match the selected filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((s) => {
            const entry = map[s.id];
            const status: HifzStatus = entry?.status || 'none';
            const due = isDue(entry);
            return (
              <article
                key={s.id}
                className={`rounded-xl border p-4 flex flex-col gap-3 ${
                  status === 'memorized'
                    ? due
                      ? 'border-[var(--qm-gold)] bg-[var(--qm-gold-soft)]/30'
                      : 'border-[var(--qm-primary)]/40 bg-[var(--qm-primary-soft)]/30'
                    : status === 'learning'
                    ? 'border-[var(--qm-gold-line)] bg-[var(--qm-surface)]'
                    : 'border-[var(--qm-border)] bg-[var(--qm-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">
                      {formatNumber(s.id, lang)}. {lang === 'bn' ? s.nameBengali : s.nameSimple}
                    </p>
                    <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums">
                      {formatNumber(s.versesCount, lang)} {lang === 'bn' ? 'আয়াত' : 'ayahs'}
                      {status === 'memorized' && (
                        <>
                          {' · '}
                          <span className={due ? 'text-[var(--qm-gold)] font-medium' : 'text-[var(--qm-primary)]'}>
                            {formatDaysAgo(entry?.lastReviewedAt)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <span className="arabic-text font-quran-uthmani text-lg text-[var(--qm-ink)] shrink-0" lang="ar">
                    {s.nameArabic}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[var(--qm-surface-alt)] text-[11px]">
                    {(
                      [
                        ['none', lang === 'bn' ? 'শুরু হয়নি' : 'New'],
                        ['learning', lang === 'bn' ? 'চলমান' : 'Learning'],
                        ['memorized', lang === 'bn' ? 'মুখস্থ' : 'Memorized'],
                      ] as Array<[HifzStatus, string]>
                    ).map(([st, lbl]) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatus(s.id, st)}
                        className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                          status === st
                            ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                            : 'text-[var(--qm-ink-muted)]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {status === 'memorized' && (
                      <button
                        type="button"
                        onClick={() => markReviewed(s.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-[11px] font-medium cursor-pointer hover:opacity-90"
                        title={lang === 'bn' ? 'আজ রিভিশন হয়েছে' : 'Mark reviewed today'}
                      >
                        {due ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        {lang === 'bn' ? 'রিভিশন' : 'Revised'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openSurah(s.id, 1)}
                      className="p-1.5 rounded-lg border border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-primary)] cursor-pointer"
                      aria-label={`Read ${s.nameSimple}`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => playSurah(s.id)}
                      className="p-1.5 rounded-lg border border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-primary)] cursor-pointer"
                      aria-label={`Play ${s.nameSimple}`}
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
