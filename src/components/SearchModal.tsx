import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Clock,
  Loader2,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatNumber, getArabicFontClass, getDisplayAyahInfo } from '../lib/catalog';
import { t } from '../lib/i18n';
import { searchQuranVerses, type SearchMatch } from '../lib/quranApi';

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
};

function normalizeDigits(input: string): string {
  return input.replace(/[০-৯٠-٩]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch);
}

export const SearchModal: React.FC = () => {
  const {
    searchOpen,
    setSearchOpen,
    surahs,
    juzs,
    openSurah,
    openPage,
    searchHistory,
    addSearchHistory,
    clearSearchHistory,
    savedSearch,
    toggleSavedSearch,
    settings,
  } = useApp();

  const lang = settings.uiLanguage;
  const tr = t(lang);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'bn' | 'en' | 'ar'>('all');
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const referenceJump = useMemo(() => {
    const trimmed = normalizeDigits(query.trim());
    const verseRef = trimmed.match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/);
    if (verseRef) {
      const s = Number(verseRef[1]);
      const a = Number(verseRef[2]);
      const meta = surahs.find((x) => x.id === s);
      if (meta && a >= 1 && a <= meta.versesCount) {
        return { type: 'ayah' as const, surah: meta, ayah: a };
      }
    }
    const pageRef = trimmed.match(/^(?:page|pg|p|পৃষ্ঠা|পৃ\.?|صفحة)\s*(\d{1,3})$/i);
    if (pageRef) {
      const num = Number(pageRef[1]);
      if (num >= 1 && num <= 604) {
        return { type: 'page' as const, pageNumber: num };
      }
    }
    const juzRef = trimmed.match(/^(?:juz|para|পারা|جزء)\s*(\d{1,2})$/i);
    if (juzRef) {
      const num = Number(juzRef[1]);
      const j = juzs.find((x) => x.juzNumber === num);
      if (j) {
        const firstKey = Object.keys(j.verseMapping)[0];
        const firstVerse = Number((j.verseMapping[firstKey] || '1').split('-')[0]) || 1;
        return { type: 'juz' as const, juz: j, surahId: Number(firstKey), ayah: firstVerse };
      }
    }
    return null;
  }, [query, surahs, juzs]);

  const matchedSurahs = useMemo(() => {
    const raw = query.trim();
    const q = normalizeDigits(raw).toLowerCase();
    if (!q) return [];
    return surahs
      .filter(
        (s) =>
          s.nameSimple.toLowerCase().includes(q) ||
          s.nameEnglishMeaning.toLowerCase().includes(q) ||
          s.nameBengali.toLowerCase().includes(raw.toLowerCase()) ||
          s.nameArabic.includes(raw) ||
          String(s.id) === q
      )
      .slice(0, 6);
  }, [query, surahs]);

  const runSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) return;
    if (overrideQuery !== undefined) setQuery(q);
    setLoading(true);
    setSearched(true);
    addSearchHistory(q, scope);
    try {
      const res = await searchQuranVerses(q, scope);
      setMatches(res);
    } finally {
      setLoading(false);
    }
  };

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-6 pt-8 sm:pt-16 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl qm-card overflow-hidden">
        {/* Search Input Header */}
        <div className="p-4 border-b border-[var(--qm-border)]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
            className="flex items-center gap-3"
          >
            <Search className="w-5 h-5 text-[var(--qm-primary)] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearched(false);
              }}
              placeholder={
                lang === 'bn'
                  ? 'সূরা, আয়াত (যেমন ২:২৫৫), পারা ৩০, আরবি, বাংলা বা ইংরেজিতে খুঁজুন…'
                  : lang === 'ar'
                  ? 'ابحث عن سورة أو آية (مثال ٢:٢٥٥) أو جزء…'
                  : 'Search Surah, Ayah (e.g. 2:255), Juz 30, Arabic, বাংলা, or English…'
              }
              className="flex-1 bg-transparent text-sm sm:text-base text-[var(--qm-ink)] placeholder:text-[var(--qm-ink-muted)] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setMatches([]);
                  setSearched(false);
                }}
                className="p-1.5 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] hover:bg-[var(--qm-primary-hover)] whitespace-nowrap cursor-pointer"
            >
              {tr.search}
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-2 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </form>

          {/* Scope selector */}
          <div className="flex items-center gap-1 mt-3 p-1 bg-[var(--qm-surface-alt)] rounded-lg w-fit">
            {(
              [
                ['all', tr.allLabel],
                ['bn', 'বাংলা'],
                ['en', 'English'],
                ['ar', 'العربية'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setScope(val)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  scope === val
                    ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                    : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Results Body */}
        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          {/* Quick Reference Jump */}
          {referenceJump && (
            <button
              onClick={() => {
                if (referenceJump.type === 'ayah') {
                  openSurah(referenceJump.surah.id, referenceJump.ayah);
                } else if (referenceJump.type === 'page') {
                  openPage(referenceJump.pageNumber);
                } else {
                  openSurah(referenceJump.surahId, referenceJump.ayah);
                }
                setSearchOpen(false);
              }}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-[var(--qm-primary-soft)] hover:opacity-90 transition-opacity text-left cursor-pointer"
            >
              <div>
                <p className="text-xs font-medium text-[var(--qm-primary)]">
                  {lang === 'bn' ? 'সরাসরি যান' : lang === 'ar' ? 'انتقال مباشر' : 'Direct Jump'}
                </p>
                <p className="text-sm font-semibold text-[var(--qm-ink)] mt-0.5">
                  {referenceJump.type === 'ayah'
                    ? `${lang === 'bn' ? referenceJump.surah.nameBengali : referenceJump.surah.nameSimple} (${formatNumber(`${referenceJump.surah.id}:${referenceJump.ayah}`, lang)}) — ${lang === 'bn' ? referenceJump.surah.nameSimple : referenceJump.surah.nameBengali}`
                    : referenceJump.type === 'page'
                    ? `${lang === 'bn' ? 'মুসহাফ পৃষ্ঠা' : lang === 'ar' ? 'صفحة المصحف' : 'Mushaf Page'} ${formatNumber(referenceJump.pageNumber, lang)}`
                    : `${tr.juz} ${formatNumber(referenceJump.juz.juzNumber, lang)} — ${formatNumber(`${referenceJump.surahId}:${referenceJump.ayah}`, lang)}`}
                </p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[var(--qm-primary)]" />
            </button>
          )}

          {/* Matching Surahs */}
          {matchedSurahs.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">{tr.surahs}</h4>
              <div className="divide-y divide-[var(--qm-border)] border border-[var(--qm-border)] rounded-xl overflow-hidden">
                {matchedSurahs.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      openSurah(s.id, 1);
                      setSearchOpen(false);
                    }}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--qm-surface-alt)] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-semibold tabular-nums text-[var(--qm-primary)] w-7">
                        {formatNumber(s.id, lang)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">
                          {lang === 'bn' ? s.nameBengali : s.nameSimple}{' '}
                          <span className="font-normal text-[var(--qm-ink-muted)]">
                            · {lang === 'bn' ? s.nameSimple : s.nameBengali}
                          </span>
                        </p>
                        <p className="text-xs text-[var(--qm-ink-muted)]">
                          {s.nameEnglishMeaning} · {formatNumber(s.versesCount, lang)} {lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'آية' : 'Ayahs'} ·{' '}
                          {s.revelationPlace === 'makkah' ? tr.makki : tr.madani}
                        </p>
                      </div>
                    </div>
                    <span className="arabic-text font-quran-uthmani text-lg text-[var(--qm-ink)] shrink-0">
                      {s.nameArabic}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Verse Search Results */}
          {loading && (
            <div className="py-10 flex flex-col items-center gap-2 text-sm text-[var(--qm-ink-muted)]">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--qm-primary)]" />
              {lang === 'bn'
                ? 'যাচাইকৃত কুরআনের পাঠ খোঁজা হচ্ছে…'
                : lang === 'ar'
                ? 'جارٍ البحث في النصوص المعتمدة…'
                : 'Searching verified Quran texts…'}
            </div>
          )}

          {!loading && searched && matches.length === 0 && (
            <div className="py-8 text-center text-sm text-[var(--qm-ink-muted)]">
              {lang === 'bn' ? (
                <>
                  “{query}” এর জন্য কোনো আয়াত পাওয়া যায়নি। অন্য কোনো শব্দ, সূরার নাম বা{' '}
                  <span className="font-medium text-[var(--qm-ink)]">2:255</span> লিখে চেষ্টা করুন।
                </>
              ) : lang === 'ar' ? (
                <>
                  لم يتم العثور على آيات مطابقة لـ “{query}”. جرب كلمة أخرى أو مرجعًا مثل{' '}
                  <span className="font-medium text-[var(--qm-ink)]">2:255</span>.
                </>
              ) : (
                <>
                  No verses matched “{query}”. Try a simpler word, Surah name, or reference like{' '}
                  <span className="font-medium text-[var(--qm-ink)]">2:255</span>.
                </>
              )}
            </div>
          )}

          {!loading && matches.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">
                {lang === 'bn'
                  ? `প্রাপ্ত আয়াতসমূহ (${formatNumber(matches.length, lang)})`
                  : lang === 'ar'
                  ? `الآيات المطابقة (${formatNumber(matches.length, lang)})`
                  : `Verse Matches (${matches.length})`}
              </h4>
              <div className="space-y-2.5">
                {matches.map((m) => {
                  const sMeta = surahs.find((s) => s.id === m.surahId);
                  const saved = savedSearch.some((x) => x.verseKey === m.verseKey);
                  return (
                    <div
                      key={`${m.verseKey}:${m.edition}`}
                      className="p-3.5 rounded-xl border border-[var(--qm-border)] hover:bg-[var(--qm-surface-alt)]/60 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <button
                          onClick={() => {
                            openSurah(m.surahId, m.ayahNumber);
                            setSearchOpen(false);
                          }}
                          className="text-xs font-semibold text-[var(--qm-primary)] hover:underline cursor-pointer tabular-nums"
                        >
                          {sMeta?.nameSimple || `Surah ${m.surahId}`} · {getDisplayAyahInfo(m.surahId, m.ayahNumber).verseKeyLabel}
                        </button>
                        <div className="flex items-center gap-2 text-[11px] text-[var(--qm-ink-muted)]">
                          <span>{m.source === 'offline' ? 'Cached' : m.edition}</span>
                          <button
                            onClick={() =>
                              toggleSavedSearch({
                                verseKey: m.verseKey,
                                surahId: m.surahId,
                                ayahNumber: m.ayahNumber,
                                text: m.text,
                                edition: m.edition,
                              })
                            }
                            className={`p-1 rounded hover:bg-[var(--qm-surface-alt)] cursor-pointer ${
                              saved ? 'text-[var(--qm-gold)]' : 'text-[var(--qm-ink-muted)]'
                            }`}
                            aria-label="Save search result"
                          >
                            <Bookmark className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          openSurah(m.surahId, m.ayahNumber);
                          setSearchOpen(false);
                        }}
                        className={`w-full text-sm leading-relaxed text-[var(--qm-ink)] cursor-pointer ${
                          m.edition.startsWith('quran-')
                            ? `arabic-text ${getArabicFontClass(settings.arabicFont)} text-xl text-right`
                            : m.edition.startsWith('bn')
                            ? 'text-left font-bengali'
                            : 'text-left'
                        }`}
                      >
                        {m.text}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* History & Saved Results when query empty */}
          {!query && !loading && (
            <div className="space-y-5">
              {searchHistory.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-medium text-[var(--qm-ink-muted)]">
                      {lang === 'bn' ? 'সাম্প্রতিক অনুসন্ধান' : lang === 'ar' ? 'عمليات البحث الأخيرة' : 'Recent Searches'}
                    </h4>
                    <button
                      onClick={clearSearchHistory}
                      className="inline-flex items-center gap-1 text-xs text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> {lang === 'bn' ? 'মুছুন' : lang === 'ar' ? 'مسح' : 'Clear'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {searchHistory.map((h) => (
                      <button
                        key={`${h.query}-${h.timestamp}`}
                        onClick={() => runSearch(h.query)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                      >
                        <Clock className="w-3 h-3 text-[var(--qm-ink-muted)]" />
                        {h.query}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {savedSearch.length > 0 && (
                <div>
                  <h4 className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">
                    {lang === 'bn'
                      ? `সংরক্ষিত অনুসন্ধান ফলাফল (${formatNumber(savedSearch.length, lang)})`
                      : lang === 'ar'
                      ? `نتائج البحث المحفوظة (${formatNumber(savedSearch.length, lang)})`
                      : `Favorite Search Results (${savedSearch.length})`}
                  </h4>
                  <div className="space-y-2">
                    {savedSearch.map((s) => (
                      <button
                        key={s.verseKey}
                        onClick={() => {
                          openSurah(s.surahId, s.ayahNumber);
                          setSearchOpen(false);
                        }}
                        className="w-full p-3 rounded-xl border border-[var(--qm-border)] hover:bg-[var(--qm-surface-alt)] text-left cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-[var(--qm-primary)] tabular-nums">
                          {formatNumber(getDisplayAyahInfo(s.surahId, s.ayahNumber).verseKeyLabel, lang)}
                        </p>
                        <p className="text-xs text-[var(--qm-ink-muted)] line-clamp-2 mt-0.5">
                          {s.text}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-2 border-t border-[var(--qm-border)]">
                <p className="text-xs font-medium text-[var(--qm-ink-muted)]">
                  {lang === 'bn' ? 'দ্রুত শর্টকাট' : lang === 'ar' ? 'اختصارات سريعة' : 'Quick Shortcuts'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: lang === 'bn' ? 'আয়াতুল কুরসি (২:২৫৫)' : 'Ayat al-Kursi (2:255)', val: '2:255' },
                    { label: lang === 'bn' ? 'আল-কাহফ (১৮:১)' : 'Al-Kahf (18:1)', val: '18:1' },
                    { label: lang === 'bn' ? 'ইয়াসীন (৩৬:১)' : 'Ya-Sin (36:1)', val: '36:1' },
                    { label: lang === 'bn' ? 'আর-রহমান (৫৫:১)' : 'Ar-Rahman (55:1)', val: '55:1' },
                    { label: lang === 'bn' ? 'আল-মুলক (৬৭:১)' : 'Al-Mulk (67:1)', val: '67:1' },
                    { label: lang === 'bn' ? 'পারা ৩০' : 'Juz 30', val: lang === 'bn' ? 'পারা ৩০' : 'Juz 30' },
                    { label: lang === 'bn' ? 'পৃষ্ঠা ৬০৪' : 'Page 604', val: lang === 'bn' ? 'পৃষ্ঠা ৬০৪' : 'Page 604' },
                  ].map((chip) => (
                    <button
                      key={chip.val}
                      type="button"
                      onClick={() => setQuery(chip.val)}
                      className="px-2.5 py-1 rounded-lg border border-[var(--qm-border)] bg-[var(--qm-bg)]/60 text-xs text-[var(--qm-ink)] hover:border-[var(--qm-primary)] hover:text-[var(--qm-primary)] cursor-pointer tabular-nums"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[var(--qm-ink-muted)]">
                  {lang === 'bn' ? 'শব্দ দিয়ে খুঁজুন: ' : lang === 'ar' ? 'ابحث بكلمة: ' : 'Or search keyword: '}
                  <button onClick={() => runSearch('mercy')} className="text-[var(--qm-primary)] hover:underline cursor-pointer">mercy</button>
                  {lang === 'bn' ? ' বা ' : lang === 'ar' ? ' أو ' : ', '}
                  <button onClick={() => runSearch('রহমত')} className="text-[var(--qm-primary)] hover:underline cursor-pointer font-bengali">রহমত</button>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
