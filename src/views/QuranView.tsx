import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  Highlighter,
  Image as ImageIcon,
  List,
  Loader2,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
  Printer,
  Repeat,
  ScrollText,
  Share2,
  SlidersHorizontal,
  StickyNote,
  Sun,
  Moon,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BN_TRANSLATIONS,
  EN_TRANSLATIONS,
  TOTAL_MUSHAF_PAGES,
  formatNumber,
  getArabicFontClass,
  getDisplayArabicText,
  getDisplayAyahInfo,
  splitFatihahLastAyahForMushaf,
  toArabicDigits,
} from '../lib/catalog';
import { getBengaliPronunciation } from '../lib/bnTranslit';
import { t } from '../lib/i18n';
import {
  fetchMushafPage,
  fetchSurahAyahs,
  fetchSurahWords,
} from '../lib/quranApi';
import type {
  ArabicFont,
  AyahData,
  AyahWord,
  HighlightColor,
  LanguageDisplayMode,
  ReaderLayoutMode,
  ReadingTheme,
} from '../types/quran';
import {
  AyahMedallion,
  BismillahBanner,
  CornerArabesque,
  IndopakAyahCircle,
  IslamicDivider,
  SurahHeaderCartouche,
  SurahNumberEmblem,
} from '../components/Ornaments';
import { TajweedLegend, TajweedText } from '../components/TajweedText';
import { AyahShareModal } from '../components/AyahShareModal';
import { SAJDAH_VERSES } from '../lib/sajdahData';
import { QURAN_TOPICS } from '../lib/topicsData';

export const QuranView: React.FC = () => {
  const {
    surahs,
    juzs,
    indexLoading,
    readerTarget,
    settings,
    updateSettings,
    bnTranslitMap,
    folders,
    bookmarks,
    toggleBookmark,
    moveBookmarkFolder,
    notes,
    saveNote,
    highlights,
    setHighlight,
    recordReading,
    openLearn,
    audio,
    playAyah,
    playSurah,
    togglePlayPause,
    setRepeatAyah,
    playWordAudio,
    showToast,
  } = useApp();

  const lang = settings.uiLanguage;
  const tr = t(lang);
  const ayahWord = lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'آية' : 'ayahs';
  const surahWord = lang === 'bn' ? 'সূরা' : lang === 'ar' ? 'سورة' : 'Surah';
  const pageShort = lang === 'bn' ? 'পৃ.' : lang === 'ar' ? 'ص.' : 'p.';
  const rukuWord = lang === 'bn' ? 'রুকু' : lang === 'ar' ? 'ركوع' : 'Ruku';

  const [mode, setMode] = useState<'index' | 'reader'>(readerTarget.ts > 0 ? 'reader' : 'index');
  const [indexTab, setIndexTab] = useState<'surah' | 'juz' | 'page' | 'sajdah' | 'topics'>('surah');
  const [indexQuery, setIndexQuery] = useState('');
  const [revFilter, setRevFilter] = useState<'all' | 'makkah' | 'madinah'>('all');

  const [activeSurahId, setActiveSurahId] = useState<number>(readerTarget.surahId || 1);
  const [activePage, setActivePage] = useState<number>(readerTarget.pageNumber || 1);
  const [highlightAyah, setHighlightAyah] = useState<number>(readerTarget.ayahNumber || 1);

  const [ayahs, setAyahs] = useState<AyahData[]>([]);
  const [wordsMap, setWordsMap] = useState<Record<string, AyahWord[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [controlsOpen, setControlsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [openMenuVerseKey, setOpenMenuVerseKey] = useState<string | null>(null);
  const [noteModalAyah, setNoteModalAyah] = useState<AyahData | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [mushafSelectedAyah, setMushafSelectedAyah] = useState<AyahData | null>(null);
  const [shareCardAyah, setShareCardAyah] = useState<AyahData | null>(null);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});

  const [scrollProgress, setScrollProgress] = useState(0);
  const [autoScrollActive, setAutoScrollActive] = useState(false);
  const [autoScrollSpeed, setAutoScrollSpeed] = useState(1); // 0.5 - 3

  // Hands-free auto-scroll for reading without audio
  useEffect(() => {
    if (!autoScrollActive || mode !== 'reader') return;
    const id = window.setInterval(() => {
      const px = Math.max(1, Math.round(autoScrollSpeed));
      if (isFullscreen && readerContainerRef.current) {
        readerContainerRef.current.scrollTop += px;
      } else {
        window.scrollBy(0, px);
      }
    }, 35);
    return () => window.clearInterval(id);
  }, [autoScrollActive, autoScrollSpeed, mode, isFullscreen]);

  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const readerContainerRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // Track vertical reading progress along the active Surah / Mushaf page
  useEffect(() => {
    if (mode !== 'reader') {
      setScrollProgress(0);
      return;
    }
    const update = () => {
      if (isFullscreen && readerContainerRef.current) {
        const el = readerContainerRef.current;
        const max = Math.max(1, el.scrollHeight - el.clientHeight);
        setScrollProgress(Math.max(0, Math.min(100, (el.scrollTop / max) * 100)));
      } else {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        setScrollProgress(Math.max(0, Math.min(100, (window.scrollY / max) * 100)));
      }
    };
    update();
    const target = isFullscreen && readerContainerRef.current ? readerContainerRef.current : window;
    target.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      target.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [mode, isFullscreen, ayahs.length, settings.readerLayout]);

  // Sync external navigation targets (e.g. from Home, Search, Bookmarks)
  useEffect(() => {
    if (readerTarget.ts > 0) {
      if (readerTarget.pageNumber) {
        setActivePage(readerTarget.pageNumber);
        updateSettings({ readerLayout: 'page' });
      } else {
        setActiveSurahId(readerTarget.surahId);
        setHighlightAyah(readerTarget.ayahNumber || 1);
        if (settings.readerLayout === 'page') {
          updateSettings({ readerLayout: 'verse' });
        }
      }
      setMode('reader');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readerTarget.ts]);

  const activeSurah = useMemo(
    () => surahs.find((s) => s.id === activeSurahId),
    [surahs, activeSurahId]
  );

  // Load verses whenever Surah, Page, Layout, or Editions change
  useEffect(() => {
    if (mode !== 'reader') return;
    let alive = true;
    setLoading(true);
    setError(null);
    setOpenMenuVerseKey(null);
    setMushafSelectedAyah(null);

    const load = async () => {
      try {
        if (settings.readerLayout === 'page') {
          const list = await fetchMushafPage(
            activePage,
            settings.bnEditionId,
            settings.enEditionId
          );
          if (!alive) return;
          setAyahs(list);
          if (list[0]) {
            recordReading(list[0].surahId, list[0].ayahNumber);
          }
        } else {
          const list = await fetchSurahAyahs(
            activeSurahId,
            settings.bnEditionId,
            settings.enEditionId
          );
          if (!alive) return;
          setAyahs(list);
          if (list[0]) {
            setActivePage(list[0].pageNumber);
            recordReading(activeSurahId, highlightAyah || 1);
          }
          if (settings.showInlineWordByWord) {
            setWordsMap({});
            fetchSurahWords(activeSurahId)
              .then((wm) => {
                if (alive) setWordsMap(wm);
              })
              .catch(() => undefined);
          }
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'Unable to load verses.');
      } finally {
        if (alive) setLoading(false);
      }
    };

    load();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    mode,
    settings.readerLayout === 'page' ? activePage : activeSurahId,
    settings.readerLayout,
    settings.bnEditionId,
    settings.enEditionId,
    settings.showInlineWordByWord,
  ]);

  // Scroll to target Ayah when loaded
  useEffect(() => {
    if (mode === 'reader' && !loading && highlightAyah > 1 && settings.readerLayout === 'verse') {
      const el = document.getElementById(`ayah-${activeSurahId}-${highlightAyah}`);
      if (el) {
        window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
      }
    }
  }, [mode, loading, activeSurahId, highlightAyah, settings.readerLayout]);

  // Auto-follow live playing ayah during audio recitation
  useEffect(() => {
    if (
      mode !== 'reader' ||
      loading ||
      !settings.autoFollowAudio ||
      !(audio.isPlaying || audio.isLoading) ||
      audio.isBismillah ||
      audio.ayahNumber <= 0 ||
      audio.surahId !== activeSurahId ||
      settings.readerLayout !== 'verse'
    ) {
      return;
    }
    const el = document.getElementById(`ayah-${audio.surahId}-${audio.ayahNumber}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [
    mode,
    loading,
    settings.autoFollowAudio,
    audio.isPlaying,
    audio.isLoading,
    audio.isBismillah,
    audio.surahId,
    audio.ayahNumber,
    activeSurahId,
    settings.readerLayout,
  ]);

  // Screen Wake Lock while reading (optional)
  useEffect(() => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (mode === 'reader' && settings.wakeLockEnabled && nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLockRef.current = sentinel;
        })
        .catch(() => undefined);
    }
    return () => {
      wakeLockRef.current?.release().catch(() => undefined);
      wakeLockRef.current = null;
    };
  }, [mode, settings.wakeLockEnabled]);

  // Sync fullscreen state when user presses Escape natively
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Dismiss verse action menu when clicking outside
  useEffect(() => {
    if (!openMenuVerseKey) return;
    const onDocClick = () => setOpenMenuVerseKey(null);
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [openMenuVerseKey]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        await readerContainerRef.current?.requestFullscreen();
        setIsFullscreen(true);
      } catch {
        setIsFullscreen(true); // CSS fallback focus mode
      }
    } else {
      await document.exitFullscreen().catch(() => undefined);
      setIsFullscreen(false);
    }
  };

  const filteredSurahs = useMemo(() => {
    const q = indexQuery.trim().toLowerCase();
    return surahs.filter((s) => {
      if (revFilter !== 'all' && s.revelationPlace !== revFilter) return false;
      if (!q) return true;
      return (
        s.nameSimple.toLowerCase().includes(q) ||
        s.nameEnglishMeaning.toLowerCase().includes(q) ||
        s.nameBengali.toLowerCase().includes(q) ||
        s.nameArabic.includes(indexQuery.trim()) ||
        String(s.id) === q
      );
    });
  }, [surahs, indexQuery, revFilter]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${label}`);
    } catch {
      showToast('Copy unavailable in this browser');
    }
  };

  const shareAyah = async (ayah: AyahData) => {
    const sName = surahs.find((s) => s.id === ayah.surahId)?.nameSimple || `Surah ${ayah.surahId}`;
    const displayAr = getDisplayArabicText(ayah, settings.arabicFont);
    const info = getDisplayAyahInfo(ayah.surahId, ayah.ayahNumber);
    const keyText = info.isOpeningBismillah ? `${sName} · Bismillah` : `${sName} (${info.verseKeyLabel})`;
    const bnPron = getBengaliPronunciation(ayah.verseKey, displayAr, bnTranslitMap).text;
    const body = `${displayAr}\n\n${bnPron ? `উচ্চারণ: ${bnPron}\n\n` : ''}${ayah.translationBn ? ayah.translationBn + '\n\n' : ''}${ayah.translationEn}\n— ${keyText} · QURAN MAJID`;
    if (navigator.share) {
      try {
        await navigator.share({ title: keyText, text: body });
        return;
      } catch {
        // cancelled or unsupported
      }
    }
    copyText(body, info.isOpeningBismillah ? 'Bismillah' : info.verseKeyLabel);
  };

  const bnEdition = BN_TRANSLATIONS.find((e) => e.id === settings.bnEditionId);
  const enEdition = EN_TRANSLATIONS.find((e) => e.id === settings.enEditionId);
  const arabicFontClass = getArabicFontClass(settings.arabicFont);

  const showBn = settings.languageMode === 'ar-bn' || settings.languageMode === 'ar-bn-en';
  const showEn = settings.languageMode === 'ar-en' || settings.languageMode === 'ar-bn-en';

  const getHighlightBg = (color?: HighlightColor) => {
    if (color === 'emerald') return 'var(--qm-hl-emerald)';
    if (color === 'gold') return 'var(--qm-hl-gold)';
    if (color === 'teal') return 'var(--qm-hl-teal)';
    return undefined;
  };

  // --- INDEX VIEW (All 114 Surahs / 30 Juz / 604 Pages) ---
  if (mode === 'index') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--qm-primary)]">
              {lang === 'bn' ? 'আল-কুরআনুল কারীম' : lang === 'ar' ? 'القرآن الكريم' : 'Al-Quran al-Kareem'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
              {lang === 'bn'
                ? 'সূরা, পারা ও মুসহাফ সূচিপত্র'
                : lang === 'ar'
                ? 'فهرس السور والأجزاء والمصحف'
                : 'Surah, Juz & Mushaf Index'}
            </h1>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-1 tabular-nums">
              {lang === 'bn'
                ? `${formatNumber(114, lang)}টি সূরা · ${formatNumber(30, lang)} পারা · ${formatNumber('6,236', lang)} আয়াত · ${formatNumber(604, lang)} মুসহাফ পৃষ্ঠা`
                : lang === 'ar'
                ? `${formatNumber(114, lang)} سورة · ${formatNumber(30, lang)} جزءًا · ${formatNumber('6,236', lang)} آية · ${formatNumber(604, lang)} صفحة`
                : '114 Surahs · 30 Juz · 6,236 Ayahs · 604 Mushaf Pages'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg w-fit">
            {(
              [
                ['surah', tr.surahs],
                ['juz', tr.juz],
                ['page', tr.pages],
                ['sajdah', lang === 'bn' ? 'সিজদাহ (১৫)' : lang === 'ar' ? 'السجدات (١٥)' : 'Sajdah (15)'],
                ['topics', lang === 'bn' ? 'বিষয়সমূহ' : lang === 'ar' ? 'المواضيع' : 'Topics'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setIndexTab(k)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  indexTab === k
                    ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                    : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {indexLoading && (
          <div className="py-16 flex flex-col items-center gap-2 text-sm text-[var(--qm-ink-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--qm-primary)]" />
            {lang === 'bn'
              ? '১১৪টি সূরা ও ৩০ পারা লোড হচ্ছে…'
              : lang === 'ar'
              ? 'جارٍ تحميل ١١٤ سورة و٣٠ جزءًا…'
              : 'Loading 114 Surahs & 30 Juz…'}
          </div>
        )}

        {!indexLoading && indexTab === 'surah' && (
          <>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <input
                type="text"
                value={indexQuery}
                onChange={(e) => setIndexQuery(e.target.value)}
                placeholder={
                  lang === 'bn'
                    ? 'সূরা নম্বর, বাংলা, ইংরেজি বা আরবি নাম দিয়ে খুঁজুন…'
                    : lang === 'ar'
                    ? 'ابحث برقم السورة أو اسمها العربي أو الإنجليزي…'
                    : 'Filter by Surah number, English, বাংলা, or Arabic name…'
                }
                className="flex-1 rounded-xl border border-[var(--qm-border-strong)] bg-[var(--qm-surface)] px-4 py-2.5 text-sm text-[var(--qm-ink)] placeholder:text-[var(--qm-ink-muted)] outline-none focus:border-[var(--qm-primary)]"
              />
              <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg w-fit">
                {(
                  [
                    ['all', tr.allLabel],
                    ['makkah', tr.makki],
                    ['madinah', tr.madani],
                  ] as const
                ).map(([v, lbl]) => (
                  <button
                    key={v}
                    onClick={() => setRevFilter(v)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      revFilter === v
                        ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                        : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSurahs.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setActiveSurahId(s.id);
                    setHighlightAyah(1);
                    if (settings.readerLayout === 'page') updateSettings({ readerLayout: 'verse' });
                    setMode('reader');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-xl qm-card qm-card-interactive p-4 flex items-center justify-between gap-3 text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <SurahNumberEmblem number={s.id} className="w-10 h-10" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--qm-ink)] truncate group-hover:text-[var(--qm-primary)] transition-colors">
                        {lang === 'bn' ? s.nameBengali : s.nameSimple}
                      </p>
                      <p className="text-xs text-[var(--qm-ink-muted)] truncate font-bengali">
                        {lang === 'bn'
                          ? `${s.nameSimple} · ${s.nameEnglishMeaning}`
                          : `${s.nameBengali} · ${s.nameEnglishMeaning}`}
                      </p>
                      <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums mt-0.5">
                        {s.revelationPlace === 'makkah' ? tr.makki : tr.madani} · {formatNumber(s.versesCount, lang)} {ayahWord} · {pageShort}{formatNumber(s.pages[0], lang)}
                      </p>
                    </div>
                  </div>
                  <span className="arabic-text font-quran-uthmani text-xl text-[var(--qm-ink)] shrink-0" lang="ar">
                    {s.nameArabic}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {!indexLoading && indexTab === 'juz' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {juzs.map((j) => {
              const entries = Object.entries(j.verseMapping);
              const firstSurahId = Number(entries[0]?.[0] || 1);
              const firstAyah = Number((entries[0]?.[1] || '1').split('-')[0]) || 1;
              const firstMeta = surahs.find((s) => s.id === firstSurahId);
              return (
                <button
                  key={j.juzNumber}
                  onClick={() => {
                    setActiveSurahId(firstSurahId);
                    setHighlightAyah(firstAyah);
                    if (settings.readerLayout === 'page') updateSettings({ readerLayout: 'verse' });
                    setMode('reader');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-xl qm-card qm-card-interactive p-5 text-left cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[var(--qm-border)]">
                    <span className="font-display text-xl font-semibold text-[var(--qm-primary)] group-hover:text-[var(--qm-gold)] transition-colors">
                      {tr.juz} {formatNumber(j.juzNumber, lang)}
                    </span>
                    <span className="text-xs text-[var(--qm-ink-muted)] tabular-nums">
                      {formatNumber(j.versesCount, lang)} {ayahWord}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--qm-ink)]">
                    {lang === 'bn'
                      ? `শুরু: ${firstMeta?.nameBengali || `${surahWord} ${formatNumber(firstSurahId, lang)}`} (${formatNumber(`${firstSurahId}:${firstAyah}`, lang)})`
                      : lang === 'ar'
                      ? `يبدأ من ${firstMeta?.nameArabic || `${surahWord} ${formatNumber(firstSurahId, lang)}`} (${formatNumber(`${firstSurahId}:${firstAyah}`, lang)})`
                      : `Starts at ${firstMeta?.nameSimple || `Surah ${firstSurahId}`} (${firstSurahId}:${firstAyah})`}
                  </p>
                  <p className="text-xs text-[var(--qm-ink-muted)] mt-1 truncate">
                    {tr.surahs}:{' '}
                    {entries
                      .map(([sid, range]) => formatNumber(`${sid}:${range}`, lang))
                      .join(' · ')}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {!indexLoading && indexTab === 'page' && (
          <div className="rounded-2xl qm-card p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                {lang === 'bn'
                  ? `মদিনা মুসহাফ পৃষ্ঠায় যান (${formatNumber(1, lang)}–${formatNumber(604, lang)})`
                  : lang === 'ar'
                  ? `الانتقال إلى صفحة مصحف المدينة (${formatNumber(1, lang)}–${formatNumber(604, lang)})`
                  : 'Jump to Madinah Mushaf Page (1–604)'}
              </h2>
              <p className="text-xs text-[var(--qm-ink-muted)] mt-1">
                {lang === 'bn'
                  ? 'Quran.com API v4 থেকে যাচাইকৃত ৬০৪-পৃষ্ঠার বিন্যাস।'
                  : lang === 'ar'
                  ? 'ترتيب معتمد من ٦٠٤ صفحات عبر Quran.com API v4.'
                  : 'Verified 604-page mapping via Quran.com API v4.'}
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateSettings({ readerLayout: 'page' });
                setMode('reader');
              }}
              className="flex items-center gap-3 max-w-sm"
            >
              <input
                type="number"
                min={1}
                max={TOTAL_MUSHAF_PAGES}
                value={activePage}
                onChange={(e) => setActivePage(Math.max(1, Math.min(604, Number(e.target.value) || 1)))}
                className="w-32 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-sm tabular-nums text-[var(--qm-ink)]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-sm font-medium hover:bg-[var(--qm-primary-hover)] cursor-pointer"
              >
                {lang === 'bn' ? 'পৃষ্ঠা খুলুন' : lang === 'ar' ? 'فتح الصفحة' : 'Open Page'}
              </button>
            </form>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--qm-border)]">
              {[1, 2, 50, 106, 187, 293, 440, 531, 562, 582, 604].map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setActivePage(p);
                    updateSettings({ readerLayout: 'page' });
                    setMode('reader');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs tabular-nums text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                >
                  {tr.pageLabel} {formatNumber(p, lang)}
                </button>
              ))}
            </div>
          </div>
        )}

        {!indexLoading && indexTab === 'sajdah' && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--qm-ink-muted)]">
              {lang === 'bn'
                ? 'কুরআনুল কারীমের ১৫টি সিজদাহ তিলাওয়াতের স্থান (হানাফী মাযহাবে ১৪টি ওয়াজিব; সূরা হজ্জের ২য় সিজদাহ শাফেয়ী/হাম্বলী মত)। যেকোনোটিতে ট্যাপ করে সরাসরি আয়াতটি খুলুন।'
                : lang === 'ar'
                ? 'مواضع سجدات التلاوة الـ ١٥ في القرآن الكريم. انقر على أي موضع لفتح الآية مباشرة.'
                : 'Quick index of all 15 Sajdah Tilawah locations in the Quran (14 agreed/Hanafi; 22:77 Shafi\'i/Hanbali). Tap any entry to jump directly.'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {SAJDAH_VERSES.map((entry) => {
                const sMeta = surahs.find((s) => s.id === entry.surahId);
                return (
                  <button
                    key={`${entry.surahId}:${entry.ayahNumber}`}
                    onClick={() => {
                      setActiveSurahId(entry.surahId);
                      setHighlightAyah(entry.ayahNumber);
                      if (settings.readerLayout === 'page') updateSettings({ readerLayout: 'verse' });
                      setMode('reader');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="rounded-xl qm-card qm-card-interactive p-4 flex items-center justify-between gap-3 text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SurahNumberEmblem number={entry.order} className="w-10 h-10 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--qm-ink)] truncate group-hover:text-[var(--qm-primary)]">
                          {sMeta
                            ? lang === 'bn'
                              ? sMeta.nameBengali
                              : lang === 'ar'
                              ? sMeta.nameArabic
                              : sMeta.nameSimple
                            : `${surahWord} ${formatNumber(entry.surahId, lang)}`}{' '}
                          <span className="text-[var(--qm-gold)] tabular-nums">
                            ({formatNumber(`${entry.surahId}:${entry.ayahNumber}`, lang)})
                          </span>
                        </p>
                        <p className="text-[11px] text-[var(--qm-ink-muted)] truncate mt-0.5">
                          {lang === 'bn' ? entry.noteBn : lang === 'ar' ? entry.noteAr : entry.noteEn}
                        </p>
                        <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums mt-0.5">
                          {tr.juz} {formatNumber(entry.juz, lang)}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!indexLoading && indexTab === 'topics' && (
          <div className="space-y-4">
            <p className="text-xs text-[var(--qm-ink-muted)]">
              {lang === 'bn'
                ? 'বিষয়ভিত্তিক নির্বাচিত আয়াতের সূচি। যেকোনো রেফারেন্সে ট্যাপ করলে যাচাইকৃত মূল আরবি ও অনুবাদ সরাসরি রিডারে খুলে যাবে।'
                : lang === 'ar'
                ? 'فهرس موضوعي يرتبط مباشرةً بالآيات المعتمدة داخل المصحف.'
                : 'Curated themes linking strictly to canonical Surah:Ayah references. Tap any verse to open its verified Arabic and translation in the reader.'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {QURAN_TOPICS.map((topic) => (
                <article key={topic.id} className="rounded-2xl qm-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--qm-border)] pb-2.5">
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-[var(--qm-ink)]">
                        {lang === 'bn' ? topic.titleBn : lang === 'ar' ? topic.titleAr : topic.titleEn}
                      </h2>
                      <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5 leading-relaxed">
                        {lang === 'bn' ? topic.descBn : topic.descEn}
                      </p>
                    </div>
                    <span className="arabic-text font-quran-uthmani text-lg text-[var(--qm-gold)] shrink-0" lang="ar">
                      {topic.titleAr}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {topic.refs.map((ref) => {
                      const sMeta = surahs.find((s) => s.id === ref.surahId);
                      const info = getDisplayAyahInfo(ref.surahId, ref.ayahNumber);
                      return (
                        <button
                          key={`${topic.id}-${ref.surahId}-${ref.ayahNumber}`}
                          onClick={() => {
                            setActiveSurahId(ref.surahId);
                            setHighlightAyah(ref.ayahNumber);
                            if (settings.readerLayout === 'page') updateSettings({ readerLayout: 'verse' });
                            setMode('reader');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-[var(--qm-border)] bg-[var(--qm-bg)]/50 hover:bg-[var(--qm-surface-alt)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[var(--qm-ink)] truncate">
                              {lang === 'bn' ? ref.labelBn : ref.labelEn}
                            </p>
                            <p className="text-[11px] text-[var(--qm-ink-muted)] truncate">
                              {sMeta
                                ? lang === 'bn'
                                  ? sMeta.nameBengali
                                  : lang === 'ar'
                                  ? sMeta.nameArabic
                                  : sMeta.nameSimple
                                : `${surahWord} ${formatNumber(ref.surahId, lang)}`}
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold text-[var(--qm-primary)] bg-[var(--qm-primary-soft)] px-2 py-0.5 rounded-md tabular-nums shrink-0">
                            {formatNumber(info.verseKeyLabel, lang)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- READER VIEW ---
  const toolbarSurahId =
    settings.readerLayout === 'page' && ayahs[0] ? ayahs[0].surahId : activeSurahId;
  const isPlayingThisSurah =
    audio.isPlaying && audio.surahId === toolbarSurahId && audio.ayahNumber === 0;

  return (
    <div
      ref={readerContainerRef}
      className={`${isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto bg-[var(--qm-bg)] px-4 sm:px-8 py-4' : ''}`}
    >
      <div className="max-w-4xl mx-auto space-y-5 qm-study-print-area">
        {/* Compact Reader Toolbar */}
        <div
          className={`sticky ${
            isFullscreen ? 'top-0' : 'top-[58px]'
          } z-20 rounded-xl qm-card overflow-hidden print:hidden`}
        >
          {/* Thin Reading Progress Hairline */}
          <div className="h-[2px] w-full bg-[var(--qm-border)]/60">
            <div
              className="h-full transition-[width] duration-150 ease-out"
              style={{
                width: `${scrollProgress}%`,
                background:
                  'linear-gradient(90deg, var(--qm-primary), var(--qm-gold), var(--qm-primary))',
              }}
            />
          </div>
          <div className="px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => {
                if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
                setIsFullscreen(false);
                setMode('index');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] whitespace-nowrap cursor-pointer"
            >
              <List className="w-4 h-4 text-[var(--qm-primary)]" />
              <span className="hidden sm:inline">{tr.indexLabel}</span>
            </button>
            <span className="h-4 w-px bg-[var(--qm-border)]" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">
                {settings.readerLayout === 'page'
                  ? `${lang === 'bn' ? 'মুসহাফ পৃষ্ঠা' : lang === 'ar' ? 'صفحة المصحف' : 'Mushaf Page'} ${formatNumber(activePage, lang)}`
                  : activeSurah
                  ? `${formatNumber(activeSurah.id, lang)}. ${lang === 'bn' ? activeSurah.nameBengali : lang === 'ar' ? activeSurah.nameArabic : activeSurah.nameSimple}`
                  : `${surahWord} ${formatNumber(activeSurahId, lang)}`}
              </p>
              <p className="text-[11px] text-[var(--qm-ink-muted)] truncate tabular-nums">
                {ayahs[0]
                  ? `${tr.juz} ${formatNumber(ayahs[0].juzNumber, lang)} · ${tr.pageLabel} ${formatNumber(ayahs[0].pageNumber, lang)}`
                  : ''}
                {activeSurah && settings.readerLayout !== 'page'
                  ? ` · ${formatNumber(activeSurah.versesCount, lang)} ${ayahWord}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {settings.readerLayout !== 'page' && activeSurah && (
              <select
                value={highlightAyah || 1}
                onChange={(e) => {
                  const num = Number(e.target.value) || 1;
                  setHighlightAyah(num);
                  const el = document.getElementById(`ayah-${activeSurahId}-${num}`);
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                aria-label={lang === 'bn' ? 'আয়াতে যান' : lang === 'ar' ? 'الانتقال إلى آية' : 'Jump to Ayah'}
                title={lang === 'bn' ? 'সরাসরি আয়াতে যান' : lang === 'ar' ? 'الانتقال السريع إلى آية' : 'Quick jump to Ayah'}
                className="rounded-lg border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2 py-1.5 text-[11px] font-medium text-[var(--qm-ink)] tabular-nums max-w-[92px] cursor-pointer"
              >
                {Array.from({ length: activeSurah.versesCount }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {lang === 'bn' ? 'আ.' : lang === 'ar' ? 'آ.' : 'A.'} {formatNumber(n, lang)}
                  </option>
                ))}
              </select>
            )}

            <div className="inline-flex items-center rounded-lg border border-[var(--qm-border)] overflow-hidden" role="group" aria-label="Arabic font size">
              <button
                onClick={() =>
                  updateSettings({ arabicFontSize: Math.max(22, settings.arabicFontSize - 2) })
                }
                className="px-2 py-1.5 text-[11px] font-semibold text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                title={lang === 'bn' ? 'ফন্ট ছোট করুন' : 'Decrease Arabic size'}
                aria-label="Decrease Arabic font size"
              >
                A−
              </button>
              <span className="h-4 w-px bg-[var(--qm-border)]" aria-hidden="true" />
              <button
                onClick={() =>
                  updateSettings({ arabicFontSize: Math.min(52, settings.arabicFontSize + 2) })
                }
                className="px-2 py-1.5 text-[11px] font-semibold text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                title={lang === 'bn' ? 'ফন্ট বড় করুন' : 'Increase Arabic size'}
                aria-label="Increase Arabic font size"
              >
                A+
              </button>
            </div>

            <button
              onClick={() =>
                isPlayingThisSurah ? togglePlayPause() : playSurah(toolbarSurahId)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-medium hover:opacity-90 cursor-pointer"
              title={tr.fullSurahRecitation}
            >
              {isPlayingThisSurah ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isPlayingThisSurah ? tr.pauseLabel : tr.playLabel}</span>
            </button>

            <button
              onClick={() => setControlsOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                controlsOpen
                  ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'border-[var(--qm-border-strong)] text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tr.displayLabel}</span>
            </button>

            <button
              onClick={() => setAutoScrollActive((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
                autoScrollActive
                  ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]'
              }`}
              title={lang === 'bn' ? 'স্বয়ংক্রিয় স্ক্রোল' : 'Auto-scroll reading'}
              aria-label="Toggle auto-scroll"
            >
              {autoScrollActive ? <Pause className="w-3.5 h-3.5" /> : <ScrollText className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{lang === 'bn' ? 'স্ক্রোল' : 'Scroll'}</span>
            </button>

            <button
              onClick={() => window.print()}
              className="hidden sm:inline-flex p-2 rounded-lg border border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
              aria-label="Print Surah study sheet"
              title={lang === 'bn' ? 'প্রিন্ট / PDF স্টাডি শিট' : 'Print / Save A4 PDF'}
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg border border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
              aria-label="Toggle fullscreen reading"
              title={lang === 'bn' ? 'পূর্ণ স্ক্রিনে পড়ুন' : lang === 'ar' ? 'قراءة بملء الشاشة' : 'Full-screen reading'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
          </div>
        </div>

        {/* Display & Typography Controls Drawer */}
        {controlsOpen && (
          <div className="rounded-2xl qm-card p-5 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Layout Mode */}
              <div>
                <p className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">
                  {lang === 'bn' ? 'পড়ার ধরন' : lang === 'ar' ? 'نمط القراءة' : 'Reading Mode'}
                </p>
                <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg">
                  {(
                    [
                      ['verse', lang === 'bn' ? 'আয়াত-ভিত্তিক' : lang === 'ar' ? 'آية بآية' : 'Verse-by-Verse'],
                      ['mushaf', lang === 'bn' ? 'ধারাবাহিক' : lang === 'ar' ? 'متصل' : 'Continuous'],
                      ['page', lang === 'bn' ? 'পৃষ্ঠা (১–৬০৪)' : lang === 'ar' ? 'صفحة (١–٦٠٤)' : 'Page (1–604)'],
                    ] as Array<[ReaderLayoutMode, string]>
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      onClick={() => updateSettings({ readerLayout: val })}
                      className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                        settings.readerLayout === val
                          ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                          : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Language Display */}
              <div>
                <p className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">
                  {lang === 'bn' ? 'অনুবাদ ভাষা' : lang === 'ar' ? 'اللغات المعروضة' : 'Languages'}
                </p>
                <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg">
                  {(
                    [
                      ['ar', lang === 'bn' ? 'আরবি' : lang === 'ar' ? 'عربي' : 'AR'],
                      ['ar-bn', lang === 'bn' ? 'আরবি+বাংলা' : lang === 'ar' ? 'عربي+بنغالي' : 'AR+BN'],
                      ['ar-en', lang === 'bn' ? 'আরবি+ইংরেজি' : lang === 'ar' ? 'عربي+إنجليزي' : 'AR+EN'],
                      ['ar-bn-en', lang === 'bn' ? 'সব ৩টি' : lang === 'ar' ? 'الكل' : 'All 3'],
                    ] as Array<[LanguageDisplayMode, string]>
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      onClick={() => updateSettings({ languageMode: val })}
                      className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                        settings.languageMode === val
                          ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                          : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Theme & Font Family */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <p className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">
                  {lang === 'bn' ? 'পড়ার থিম' : lang === 'ar' ? 'مظهر القراءة' : 'Reading Theme'}
                </p>
                <div className="flex items-center gap-2">
                  {(
                    [
                      ['light', lang === 'bn' ? 'আলো' : lang === 'ar' ? 'فاتح' : 'Light', Sun],
                      ['sepia', lang === 'bn' ? 'সেপিয়া' : lang === 'ar' ? 'دافئ' : 'Sepia', BookOpen],
                      ['dark', lang === 'bn' ? 'অন্ধকার' : lang === 'ar' ? 'داكن' : 'Dark', Moon],
                    ] as Array<[ReadingTheme, string, React.ComponentType<{ className?: string }>]>
                  ).map(([val, lbl, Icon]) => (
                    <button
                      key={val}
                      onClick={() => updateSettings({ theme: val })}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                        settings.theme === val
                          ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                          : 'border-[var(--qm-border)] text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">
                  {lang === 'bn' ? 'আরবি স্ক্রিপ্ট ফন্ট' : lang === 'ar' ? 'الخط العربي' : 'Arabic Script Font'}
                </p>
                <select
                  value={settings.arabicFont}
                  onChange={(e) => updateSettings({ arabicFont: e.target.value as ArabicFont })}
                  className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
                >
                  <option value="indopak">Indo-Pak / Hafezi (হাতে লেখা নাস্তালিক-নাসখ)</option>
                  <option value="uthmani">Amiri Quran (Uthmani Mushaf)</option>
                  <option value="amiri">Amiri Classical Naskh</option>
                  <option value="scheherazade">Scheherazade New</option>
                </select>
              </div>
            </div>

            {/* Font Size Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[var(--qm-ink-muted)]">
                    {lang === 'bn' ? 'আরবি ফন্টের আকার' : lang === 'ar' ? 'حجم الخط العربي' : 'Arabic Size'}
                  </span>
                  <span className="tabular-nums font-medium">{formatNumber(settings.arabicFontSize, lang)}px</span>
                </div>
                <input
                  type="range"
                  min={22}
                  max={52}
                  value={settings.arabicFontSize}
                  onChange={(e) => updateSettings({ arabicFontSize: Number(e.target.value) })}
                  className="qm-range w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[var(--qm-ink-muted)]">
                    {lang === 'bn' ? 'বাংলা ফন্টের আকার' : lang === 'ar' ? 'حجم الخط البنغالي' : 'Bengali Size'}
                  </span>
                  <span className="tabular-nums font-medium">{formatNumber(settings.bengaliFontSize, lang)}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={26}
                  value={settings.bengaliFontSize}
                  onChange={(e) => updateSettings({ bengaliFontSize: Number(e.target.value) })}
                  className="qm-range w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[var(--qm-ink-muted)]">
                    {lang === 'bn' ? 'ইংরেজি ফন্টের আকার' : lang === 'ar' ? 'حجم الخط الإنجليزي' : 'English Size'}
                  </span>
                  <span className="tabular-nums font-medium">{formatNumber(settings.englishFontSize, lang)}px</span>
                </div>
                <input
                  type="range"
                  min={13}
                  max={24}
                  value={settings.englishFontSize}
                  onChange={(e) => updateSettings({ englishFontSize: Number(e.target.value) })}
                  className="qm-range w-full"
                />
              </div>
            </div>

            {/* Translation Sources & Toggles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--qm-border)]">
              <div>
                <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">
                  {lang === 'bn' ? 'বাংলা অনুবাদ' : lang === 'ar' ? 'الترجمة البنغالية' : 'Bengali Translation'}
                </label>
                <select
                  value={settings.bnEditionId}
                  onChange={(e) => updateSettings({ bnEditionId: e.target.value })}
                  className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
                >
                  {BN_TRANSLATIONS.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.nameBn} — {ed.author}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">
                  {lang === 'bn' ? 'ইংরেজি অনুবাদ' : lang === 'ar' ? 'الترجمة الإنجليزية' : 'English Translation'}
                </label>
                <select
                  value={settings.enEditionId}
                  onChange={(e) => updateSettings({ enEditionId: e.target.value })}
                  className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
                >
                  {EN_TRANSLATIONS.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.name} — {ed.author}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs pt-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showTransliteration}
                  onChange={(e) => updateSettings({ showTransliteration: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>{lang === 'bn' ? 'বাংলা উচ্চারণ দেখান' : lang === 'ar' ? 'إظهار النطق' : 'Show Pronunciation Guide'}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showInlineWordByWord}
                  onChange={(e) => updateSettings({ showInlineWordByWord: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>{lang === 'bn' ? 'শব্দে শব্দে অর্থ' : lang === 'ar' ? 'معاني كلمة بكلمة' : 'Inline Word-by-Word'}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showTajweed}
                  onChange={(e) => updateSettings({ showTajweed: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>
                  {lang === 'bn'
                    ? 'তাজভীদ রঙিন আরবি (উসমানী)'
                    : lang === 'ar'
                    ? 'ألوان التجويد (عثماني)'
                    : 'Tajweed Color Script (Uthmani)'}
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.hifzTestMode}
                  onChange={(e) => {
                    setRevealedKeys({});
                    updateSettings({ hifzTestMode: e.target.checked });
                  }}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>
                  {lang === 'bn'
                    ? 'হিফজ সেলফ-টেস্ট (লুকান/দেখুন)'
                    : lang === 'ar'
                    ? 'اختبار الحفظ (إخفاء/إظهار)'
                    : 'Hifz Self-Test (Hide/Reveal)'}
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoFollowAudio}
                  onChange={(e) => updateSettings({ autoFollowAudio: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>
                  {lang === 'bn'
                    ? 'অডিওর সাথে স্বয়ংক্রিয় স্ক্রোল'
                    : lang === 'ar'
                    ? 'تمرير تلقائي مع التلاوة'
                    : 'Auto-follow playing Ayah'}
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.wakeLockEnabled}
                  onChange={(e) => updateSettings({ wakeLockEnabled: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>{lang === 'bn' ? 'স্ক্রিন চালু রাখুন' : lang === 'ar' ? 'إبقاء الشاشة مضاءة' : 'Keep Screen Awake'}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.highContrast)}
                  onChange={(e) => updateSettings({ highContrast: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>{lang === 'bn' ? 'উচ্চ কনট্রাস্ট মোড' : 'High-Contrast Mode'}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--qm-border)] text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[var(--qm-ink-muted)]">
                    {lang === 'bn' ? 'লাইন ফাঁকা (Line Spacing)' : 'Line Spacing'}
                  </span>
                  <span className="tabular-nums font-medium">{formatNumber((settings.lineSpacingScale || 1).toFixed(1), lang)}×</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={1.5}
                  step={0.1}
                  value={settings.lineSpacingScale || 1}
                  onChange={(e) => updateSettings({ lineSpacingScale: Number(e.target.value) })}
                  className="qm-range w-full"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[var(--qm-ink-muted)]">
                    {lang === 'bn' ? 'অটো-স্ক্রোল গতি' : 'Auto-Scroll Speed'}
                  </span>
                  <span className="tabular-nums font-medium">{formatNumber(autoScrollSpeed.toFixed(1), lang)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.5}
                  value={autoScrollSpeed}
                  onChange={(e) => setAutoScrollSpeed(Number(e.target.value))}
                  className="qm-range w-full"
                />
              </div>
            </div>

            <p className="text-[11px] text-[var(--qm-ink-muted)] pt-2 border-t border-[var(--qm-border)]">
              {lang === 'bn'
                ? 'টিপস: মুসহাফ পৃষ্ঠা মোডে বাম/ডান সোয়াইপ করে পৃষ্ঠা পাল্টান। যেকোনো আয়াতে ট্যাপ করে বুকমার্ক, নোট ও শেয়ার কার্ড খুলুন।'
                : 'Tip: Swipe left/right in Mushaf Page mode to turn pages. Tap any verse to bookmark, add notes, or generate a share card.'}
            </p>
          </div>
        )}

        {/* Surah Header Banner (Illuminated Folio Cartouche) */}
        {activeSurah && settings.readerLayout !== 'page' && (
          <SurahHeaderCartouche
            surahNumber={activeSurah.id}
            nameArabic={activeSurah.nameArabic}
            nameSimple={activeSurah.nameSimple}
            nameMeaning={activeSurah.nameEnglishMeaning}
            nameBengali={activeSurah.nameBengali}
            metaLine={`${activeSurah.revelationPlace === 'makkah' ? tr.makki : tr.madani} · ${formatNumber(activeSurah.versesCount, lang)} ${ayahWord} · ${tr.pages} ${formatNumber(activeSurah.pages[0], lang)}–${formatNumber(activeSurah.pages[1], lang)}`}
            attribution={
              showBn || showEn
                ? `${showBn ? `${lang === 'bn' ? 'বাংলা' : 'BN'}: ${lang === 'bn' ? bnEdition?.nameBn : bnEdition?.name}` : ''}${showBn && showEn ? ' · ' : ''}${showEn ? `${lang === 'bn' ? 'ইংরেজি' : 'EN'}: ${enEdition?.name}` : ''}`
                : undefined
            }
            arabicFontClass={arabicFontClass}
          />
        )}

        {/* Loading / Error States */}
        {loading && (
          <div className="py-16 flex flex-col items-center gap-3 text-sm text-[var(--qm-ink-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--qm-primary)]" />
            {lang === 'bn'
              ? 'যাচাইকৃত আরবি পাঠ ও অনুবাদ লোড হচ্ছে…'
              : lang === 'ar'
              ? 'جارٍ تحميل النص القرآني والترجمات المعتمدة…'
              : 'Loading verified Arabic text & translations…'}
          </div>
        )}

        {error && !loading && (
          <div className="rounded-xl qm-card p-6 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--qm-ink)]">{error}</p>
            <p className="text-xs text-[var(--qm-ink-muted)]">
              {lang === 'bn'
                ? 'অফলাইনে পড়ার জন্য একবার ইন্টারনেটে যুক্ত হয়ে সূরাটি সংরক্ষণ করুন।'
                : lang === 'ar'
                ? 'اتصل بالإنترنت مرة واحدة لحفظ السورة للقراءة دون اتصال.'
                : 'Connect to the internet once to cache this Surah for offline reading.'}
            </p>
          </div>
        )}

        {/* Bismillah (strictly respecting authentic bismillah_pre convention) */}
        {!loading &&
          !error &&
          settings.readerLayout !== 'page' &&
          activeSurah?.bismillahPre && <BismillahBanner font={settings.arabicFont} />}

        {/* Tajweed Color Legend & Hifz Self-Test Bar */}
        {!loading &&
          !error &&
          settings.readerLayout === 'verse' &&
          (settings.showTajweed || settings.hifzTestMode) && (
            <div className="rounded-xl border border-[var(--qm-border)] bg-[var(--qm-surface-alt)]/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              {settings.showTajweed ? (
                <TajweedLegend lang={lang} />
              ) : (
                <span className="text-xs text-[var(--qm-ink-muted)]">
                  {lang === 'bn'
                    ? 'হিফজ সেলফ-টেস্ট চালু: প্রতিটি আয়াতে ট্যাপ করে দেখুন।'
                    : lang === 'ar'
                    ? 'وضع اختبار الحفظ مفعّل: انقر على كل آية لإظهارها.'
                    : 'Hifz Self-Test active: tap each verse to reveal Arabic & meaning.'}
                </span>
              )}
              {settings.hifzTestMode && (
                <button
                  onClick={() => setRevealedKeys({})}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--qm-primary)] hover:underline cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'সব লুকান' : lang === 'ar' ? 'إخفاء الكل' : 'Hide All'}
                </button>
              )}
            </div>
          )}

        {/* Pronunciation Disclaimer */}
        {!loading &&
          !error &&
          settings.showTransliteration &&
          settings.readerLayout === 'verse' && (
            <div className="rounded-xl border border-[var(--qm-border)] bg-[var(--qm-surface-alt)]/70 px-4 py-2.5 text-[11px] text-[var(--qm-ink-muted)] leading-relaxed">
              <strong className="text-[var(--qm-ink)]">বাংলা উচ্চারণ নোট:</strong>{' '}
              {tr.transliterationDisclaimerBn} {tr.transliterationDisclaimer}
              {!settings.hasCustomBnTranslit && (
                <span>
                  {' '}
                  সঠিক তাজভীদ ও মাখরাজের জন্য আরবি পাঠ ও কারী অডিও অনুসরণ করুন। চাইলে{' '}
                  <strong>Settings</strong> থেকে আলেম-পর্যালোচিত JSON ইমপোর্ট করা যাবে।
                </span>
              )}
            </div>
          )}

        {/* CONTINUOUS MUSHAF / PAGE-BY-PAGE MUSHAF MODE */}
        {!loading &&
          !error &&
          (settings.readerLayout === 'mushaf' || settings.readerLayout === 'page') && (
            <div
              className="rounded-2xl qm-folio-frame p-7 sm:p-12 space-y-6 touch-pan-y"
              onTouchStart={(e) => {
                if (settings.readerLayout !== 'page' || e.touches.length !== 1) return;
                swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }}
              onTouchEnd={(e) => {
                if (settings.readerLayout !== 'page' || !swipeStartRef.current) return;
                const dx = e.changedTouches[0].clientX - swipeStartRef.current.x;
                const dy = e.changedTouches[0].clientY - swipeStartRef.current.y;
                swipeStartRef.current = null;
                if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                  if (dx < 0 && activePage < TOTAL_MUSHAF_PAGES) {
                    setActivePage((p) => Math.min(TOTAL_MUSHAF_PAGES, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } else if (dx > 0 && activePage > 1) {
                    setActivePage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }
              }}
            >
              <CornerArabesque position="tl" />
              <CornerArabesque position="tr" />
              <CornerArabesque position="bl" />
              <CornerArabesque position="br" />
              <div className="relative z-10 space-y-6">
              {settings.readerLayout === 'page' && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--qm-ink-muted)] pb-3 border-b border-[var(--qm-gold-line)]/60 tabular-nums">
                  <span>{tr.juz} {formatNumber(ayahs[0]?.juzNumber || 1, lang)}</span>
                  <span className="font-semibold text-[var(--qm-ink)]">
                    {tr.pageLabel} {formatNumber(activePage, lang)} / {formatNumber(TOTAL_MUSHAF_PAGES, lang)}
                  </span>
                  <span>
                    {(() => {
                      const sm = surahs.find((s) => s.id === ayahs[0]?.surahId);
                      return sm ? (lang === 'bn' ? sm.nameBengali : lang === 'ar' ? sm.nameArabic : sm.nameSimple) : '';
                    })()}
                  </span>
                </div>
              )}

              <p
                className={`mushaf-prose ${arabicFontClass} text-[var(--qm-ink)] leading-[2.45]`}
                style={{ fontSize: `${settings.arabicFontSize}px` }}
                lang="ar"
              >
                {ayahs.map((ayah, idx) => {
                  const prev = ayahs[idx - 1];
                  const showInlineSurahStart =
                    settings.readerLayout === 'page' && (!prev || prev.surahId !== ayah.surahId) && ayah.ayahNumber === 1;
                  const sMeta = surahs.find((s) => s.id === ayah.surahId);
                  const isPlayingThis =
                    audio.isPlaying && audio.surahId === ayah.surahId && audio.ayahNumber === ayah.ayahNumber;

                  const dispInfo = getDisplayAyahInfo(ayah.surahId, ayah.ayahNumber);
                  const arText = getDisplayArabicText(ayah, settings.arabicFont);
                  const split67 = dispInfo.isCombined67 ? splitFatihahLastAyahForMushaf(arText) : null;

                  return (
                    <React.Fragment key={ayah.verseKey}>
                      {showInlineSurahStart && sMeta && (
                        <span className="block my-6 py-4 px-3 border border-[var(--qm-gold-line)] text-center bg-[var(--qm-gold-soft)]/50 rounded-xl shadow-[inset_0_0_0_3px_var(--qm-surface),inset_0_0_0_4px_var(--qm-gold-line)]">
                          <span className={`block ${arabicFontClass} text-2xl sm:text-3xl text-[var(--qm-ink)] leading-snug`}>
                            سورة {sMeta.nameArabic}
                          </span>
                          {sMeta.bismillahPre && (
                            <span className={`block ${arabicFontClass} text-xl sm:text-2xl mt-2 text-[var(--qm-ink)]`}>
                              {settings.arabicFont === 'indopak'
                                ? 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ'
                                : 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'}
                            </span>
                          )}
                        </span>
                      )}
                      <span
                        onClick={() => {
                          setMushafSelectedAyah(ayah);
                          recordReading(ayah.surahId, ayah.ayahNumber);
                        }}
                        className={`cursor-pointer rounded px-0.5 transition-colors hover:bg-[var(--qm-primary-soft)] ${
                          dispInfo.isOpeningBismillah ? 'block text-center mb-3' : ''
                        } ${isPlayingThis ? 'bg-[var(--qm-gold-soft)]' : ''}`}
                      >
                        {split67 ? (
                          <>
                            {split67[0]}
                            {settings.arabicFont === 'indopak' ? (
                              <IndopakAyahCircle number={6} />
                            ) : (
                              <>
                                {' '}
                                <span className="text-[var(--qm-gold)] text-[0.72em] mx-1">
                                  ﴿{toArabicDigits(6)}﴾
                                </span>{' '}
                              </>
                            )}
                            {split67[1]}
                            {settings.arabicFont === 'indopak' ? (
                              <IndopakAyahCircle number={7} />
                            ) : (
                              <>
                                {' '}
                                <span className="text-[var(--qm-gold)] text-[0.72em] mx-1">
                                  ﴿{toArabicDigits(7)}﴾
                                </span>{' '}
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            {arText}
                            {dispInfo.isOpeningBismillah ? null : settings.arabicFont === 'indopak' ? (
                              <IndopakAyahCircle
                                number={dispInfo.shortNum}
                                label={dispInfo.isCombined67 ? dispInfo.arabicLabel : undefined}
                              />
                            ) : (
                              <>
                                {' '}
                                <span className="text-[var(--qm-gold)] text-[0.72em] mx-1">
                                  ﴿{dispInfo.arabicLabel}﴾
                                </span>{' '}
                              </>
                            )}
                          </>
                        )}
                      </span>
                    </React.Fragment>
                  );
                })}
              </p>

              {/* Selected Verse Preview Sheet inside Mushaf */}
              {mushafSelectedAyah && (
                <div className="pt-5 border-t border-[var(--qm-border)] space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[var(--qm-primary)] tabular-nums">
                      {(() => {
                        const sel = getDisplayAyahInfo(
                          mushafSelectedAyah.surahId,
                          mushafSelectedAyah.ayahNumber
                        );
                        if (sel.isOpeningBismillah) {
                          return settings.uiLanguage === 'en'
                            ? 'Bismillah · Opening Invocation'
                            : settings.uiLanguage === 'ar'
                            ? 'البسملة · افتتاحية'
                            : 'বিসমিল্লাহ · আল্লাহর নামে শুরু';
                        }
                        return lang === 'bn'
                          ? `নির্বাচিত আয়াত ${formatNumber(sel.verseKeyLabel, lang)} · ${tr.juz} ${formatNumber(mushafSelectedAyah.juzNumber, lang)}`
                          : lang === 'ar'
                          ? `الآية المختارة ${formatNumber(sel.verseKeyLabel, lang)} · ${tr.juz} ${formatNumber(mushafSelectedAyah.juzNumber, lang)}`
                          : `Selected Ayah ${sel.verseKeyLabel} · Juz ${mushafSelectedAyah.juzNumber}`;
                      })()}
                    </p>
                    <button
                      onClick={() => setMushafSelectedAyah(null)}
                      className="p-1 text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {settings.showTransliteration && (() => {
                    const bnPron = getBengaliPronunciation(
                      mushafSelectedAyah.verseKey,
                      getDisplayArabicText(mushafSelectedAyah, settings.arabicFont),
                      bnTranslitMap
                    );
                    return bnPron.text ? (
                      <p className="font-bengali text-sm text-[var(--qm-primary)] leading-relaxed">
                        <span className="font-semibold mr-1">উচ্চারণ:</span>
                        {bnPron.text}
                      </p>
                    ) : null;
                  })()}
                  {showBn && mushafSelectedAyah.translationBn && (
                    <p className="font-bengali text-sm text-[var(--qm-ink)] leading-relaxed">
                      {mushafSelectedAyah.translationBn}
                    </p>
                  )}
                  {showEn && mushafSelectedAyah.translationEn && (
                    <p className="text-sm text-[var(--qm-ink-muted)] leading-relaxed">
                      {mushafSelectedAyah.translationEn}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => playAyah(mushafSelectedAyah.surahId, mushafSelectedAyah.ayahNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-medium cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> {tr.playLabel}
                    </button>
                    <button
                      onClick={() => toggleBookmark(mushafSelectedAyah)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" /> {tr.bookmarkLabel}
                    </button>
                    <button
                      onClick={() => openLearn('tafsir', mushafSelectedAyah.surahId, mushafSelectedAyah.ayahNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs cursor-pointer"
                    >
                      <ScrollText className="w-3.5 h-3.5" /> {tr.tafsir}
                    </button>
                    <button
                      onClick={() => setShareCardAyah(mushafSelectedAyah)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[var(--qm-gold)]" />{' '}
                      {lang === 'bn' ? 'আয়াত কার্ড' : lang === 'ar' ? 'بطاقة صورة' : 'Image Card'}
                    </button>
                  </div>
                </div>
              )}
              </div>
            </div>
          )}

        {/* VERSE-BY-VERSE READING MODE */}
        {!loading && !error && settings.readerLayout === 'verse' && (
          <div className="space-y-4">
            {ayahs.map((ayah) => {
              const bm = bookmarks.find((b) => b.verseKey === ayah.verseKey);
              const note = notes[ayah.verseKey];
              const hl = highlights[ayah.verseKey];
              const isPlayingThis =
                audio.isPlaying &&
                audio.surahId === ayah.surahId &&
                audio.ayahNumber === ayah.ayahNumber;
              const menuOpen = openMenuVerseKey === ayah.verseKey;
              const displayArabic = getDisplayArabicText(ayah, settings.arabicFont);
              const bnPron = getBengaliPronunciation(ayah.verseKey, displayArabic, bnTranslitMap);
              const words = wordsMap[ayah.verseKey] || [];

              const dispInfo = getDisplayAyahInfo(ayah.surahId, ayah.ayahNumber);
              const isOpeningBismillah = dispInfo.isOpeningBismillah;

              return (
                <article
                  key={ayah.verseKey}
                  id={`ayah-${ayah.surahId}-${ayah.ayahNumber}`}
                  onClick={() => recordReading(ayah.surahId, ayah.ayahNumber)}
                  className={`rounded-2xl qm-card p-5 sm:p-6 transition-all duration-200 ${
                    isPlayingThis
                      ? 'border-[var(--qm-gold-line)] shadow-md'
                      : 'hover:border-[var(--qm-border-strong)]'
                  }`}
                  style={hl ? { backgroundColor: getHighlightBg(hl.color) } : undefined}
                >
                  {/* Top Row: Ayah Medallion (or Opening Bismillah label) + Metadata + Quick Actions */}
                  <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-[var(--qm-border)]">
                    <div className="flex items-center gap-3 min-w-0">
                      {isOpeningBismillah ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--qm-gold-soft)] text-[var(--qm-gold)] shrink-0" aria-hidden="true">
                            <svg viewBox="0 0 28 28" className="w-4 h-4">
                              <path d="M14 2 L17 11 L26 14 L17 17 L14 26 L11 17 L2 14 L11 11 Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                            </svg>
                          </span>
                          <div className="text-[11px] text-[var(--qm-ink-muted)] truncate">
                            <span className="font-semibold text-[var(--qm-gold)] font-bengali">
                              {settings.uiLanguage === 'en'
                                ? 'Bismillah · Opening Invocation'
                                : settings.uiLanguage === 'ar'
                                ? 'البسملة · افتتاحية'
                                : 'বিসমিল্লাহ · সূচনা'}
                            </span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span className="font-bengali">
                              {settings.uiLanguage === 'en'
                                ? 'Starting in the name of Allah'
                                : settings.uiLanguage === 'ar'
                                ? 'ابتداءً باسم الله'
                                : 'আল্লাহর নামে শুরু'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <AyahMedallion
                            number={dispInfo.shortNum}
                            label={dispInfo.isCombined67 ? dispInfo.arabicLabel : undefined}
                            size="sm"
                          />
                          <div className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums truncate">
                            <span className="font-semibold text-[var(--qm-ink)]">
                              {formatNumber(dispInfo.verseKeyLabel, lang)}
                            </span>
                            {dispInfo.isCombined67 && (
                              <span className="ml-1.5 font-bengali text-[var(--qm-gold)]">
                                {lang === 'bn'
                                  ? '(আয়াত ৬ ও ৭ একত্রে)'
                                  : lang === 'ar'
                                  ? '(الآيتان ٦ و٧ معًا)'
                                  : '(Ayahs 6 & 7 combined)'}
                              </span>
                            )}
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{tr.juz} {formatNumber(ayah.juzNumber, lang)}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{rukuWord} {formatNumber(ayah.rukuNumber, lang)}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{pageShort}{formatNumber(ayah.pageNumber, lang)}</span>
                            {ayah.sajdahNumber && (
                              <span className="ml-2 font-semibold text-[var(--qm-gold)]">
                                · {lang === 'bn' ? 'সিজদাহ তিলাওয়াত' : lang === 'ar' ? 'سجدة تلاوة' : 'Sajdah Tilawah'}
                              </span>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isPlayingThis) togglePlayPause();
                          else playAyah(ayah.surahId, ayah.ayahNumber);
                        }}
                        className={`p-2 rounded-lg transition-colors cursor-pointer ${
                          isPlayingThis
                            ? 'bg-[var(--qm-primary)] text-[var(--qm-primary-ink)]'
                            : 'text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-primary)]'
                        }`}
                        title="Play this Ayah"
                        aria-label={`Play ayah ${ayah.verseKey}`}
                      >
                        {isPlayingThis ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleBookmark(ayah);
                        }}
                        className={`p-2 rounded-lg transition-colors cursor-pointer ${
                          bm
                            ? 'text-[var(--qm-gold)]'
                            : 'text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)]'
                        }`}
                        title="Bookmark Ayah"
                        aria-label={`Bookmark ayah ${ayah.verseKey}`}
                      >
                        <Bookmark className="w-4 h-4" fill={bm ? 'currentColor' : 'none'} />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuVerseKey(menuOpen ? null : ayah.verseKey);
                        }}
                        className="p-2 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)] cursor-pointer"
                        title="More actions"
                        aria-label={`Actions for ayah ${ayah.verseKey}`}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {/* Dedicated Verse Action Menu */}
                      {menuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-10 z-30 w-60 rounded-xl qm-card p-1.5 shadow-xl text-xs"
                        >
                          <button
                            onClick={() => {
                              setRepeatAyah(audio.repeatAyah === 'off' ? '3x' : audio.repeatAyah === '3x' ? 'loop' : 'off');
                              playAyah(ayah.surahId, ayah.ayahNumber);
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <Repeat className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
                            {lang === 'bn'
                              ? `আয়াত পুনরাবৃত্তি (${audio.repeatAyah === 'off' ? '৩×' : audio.repeatAyah === '3x' ? 'লুপ' : 'বন্ধ'})`
                              : lang === 'ar'
                              ? `تكرار الآية (${audio.repeatAyah === 'off' ? '٣×' : audio.repeatAyah === '3x' ? 'متواصل' : 'إيقاف'})`
                              : `Repeat Ayah (${audio.repeatAyah === 'off' ? '3×' : audio.repeatAyah === '3x' ? 'Loop' : 'Off'})`}
                          </button>

                          <button
                            onClick={() => {
                              copyText(displayArabic, lang === 'bn' ? 'আরবি পাঠ' : 'Arabic text');
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-[var(--qm-ink-muted)]" />
                            {lang === 'bn' ? 'আরবি কপি করুন' : lang === 'ar' ? 'نسخ النص العربي' : 'Copy Arabic'}
                          </button>

                          <button
                            onClick={() => {
                              copyText(
                                [ayah.translationBn, ayah.translationEn].filter(Boolean).join('\n\n'),
                                lang === 'bn' ? 'অনুবাদ' : 'translation'
                              );
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-[var(--qm-ink-muted)]" />
                            {lang === 'bn' ? 'অনুবাদ কপি করুন' : lang === 'ar' ? 'نسخ الترجمة' : 'Copy Translation'}
                          </button>

                          <button
                            onClick={() => {
                              shareAyah(ayah);
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5 text-[var(--qm-ink-muted)]" />
                            {lang === 'bn' ? 'আয়াত শেয়ার করুন' : lang === 'ar' ? 'مشاركة الآية' : 'Share Ayah'}
                          </button>

                          <button
                            onClick={() => {
                              setShareCardAyah(ayah);
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-[var(--qm-gold)]" />
                            {lang === 'bn' ? 'শেয়ারেবল আয়াত কার্ড (PNG)' : lang === 'ar' ? 'بطاقة صورة للآية' : 'Create Image Card (PNG)'}
                          </button>

                          <button
                            onClick={() => {
                              openLearn('tafsir', ayah.surahId, ayah.ayahNumber);
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <ScrollText className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
                            {lang === 'bn' ? 'তাফসীর দেখুন' : lang === 'ar' ? 'عرض التفسير' : 'View Tafsir'}
                          </button>

                          <button
                            onClick={() => {
                              openLearn('wbw', ayah.surahId, ayah.ayahNumber);
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <GraduationCap className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
                            {lang === 'bn' ? 'শব্দে শব্দে অর্থ' : lang === 'ar' ? 'معاني الكلمات' : 'Word-by-Word Meaning'}
                          </button>

                          <button
                            onClick={() => {
                              setNoteModalAyah(ayah);
                              setNoteDraft(note?.content || '');
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <StickyNote className="w-3.5 h-3.5 text-[var(--qm-gold)]" />
                            {lang === 'bn'
                              ? note ? 'ব্যক্তিগত নোট সম্পাদনা' : 'ব্যক্তিগত নোট যোগ করুন'
                              : lang === 'ar'
                              ? note ? 'تعديل الملاحظة' : 'إضافة ملاحظة'
                              : note ? 'Edit Personal Note' : 'Add Personal Note'}
                          </button>

                          <div className="mt-1 pt-1.5 border-t border-[var(--qm-border)] px-3 py-1.5">
                            <p className="text-[11px] text-[var(--qm-ink-muted)] mb-1.5 flex items-center gap-1.5">
                              <Highlighter className="w-3 h-3" />{' '}
                              {lang === 'bn' ? 'হাইলাইট' : lang === 'ar' ? 'تمييز' : 'Highlight'}
                            </p>
                            <div className="flex items-center gap-2">
                              {(['emerald', 'gold', 'teal'] as HighlightColor[]).map((c) => (
                                <button
                                  key={c}
                                  onClick={() => {
                                    setHighlight(ayah, hl?.color === c ? null : c);
                                    setOpenMenuVerseKey(null);
                                  }}
                                  className="w-6 h-6 rounded-full border border-[var(--qm-border-strong)] flex items-center justify-center cursor-pointer"
                                  style={{ backgroundColor: getHighlightBg(c) }}
                                  aria-label={`Highlight ${c}`}
                                >
                                  {hl?.color === c && <Check className="w-3 h-3 text-[var(--qm-ink)]" />}
                                </button>
                              ))}
                              {hl && (
                                <button
                                  onClick={() => {
                                    setHighlight(ayah, null);
                                    setOpenMenuVerseKey(null);
                                  }}
                                  className="text-[11px] text-[var(--qm-ink-muted)] hover:underline ml-auto cursor-pointer"
                                >
                                  {lang === 'bn' ? 'মুছুন' : lang === 'ar' ? 'مسح' : 'Clear'}
                                </button>
                              )}
                            </div>
                          </div>

                          {bm && (
                            <div className="mt-1 pt-1.5 border-t border-[var(--qm-border)] px-3 py-1.5">
                              <label className="text-[11px] text-[var(--qm-ink-muted)] block mb-1">
                                {lang === 'bn' ? 'বুকমার্ক ফোল্ডার' : lang === 'ar' ? 'مجلد المرجعية' : 'Bookmark Folder'}
                              </label>
                              <select
                                value={bm.folderId}
                                onChange={(e) => {
                                  moveBookmarkFolder(ayah.verseKey, e.target.value);
                                  showToast(lang === 'bn' ? 'বুকমার্ক সরানো হয়েছে' : 'Moved bookmark');
                                }}
                                className="w-full rounded border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2 py-1 text-[11px]"
                              >
                                {folders.map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Arabic Uthmani Text (or Inline Word-by-Word / Tajweed / Hifz Self-Test) */}
                  {settings.hifzTestMode && !isOpeningBismillah && !revealedKeys[ayah.verseKey] ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRevealedKeys((prev) => ({ ...prev, [ayah.verseKey]: true }));
                      }}
                      className="w-full my-2 py-8 px-4 rounded-xl border border-dashed border-[var(--qm-border-strong)] bg-[var(--qm-surface-alt)]/55 hover:bg-[var(--qm-primary-soft)]/50 flex flex-col items-center justify-center gap-2 text-[var(--qm-ink-muted)] hover:text-[var(--qm-primary)] transition-colors cursor-pointer"
                    >
                      <Eye className="w-5 h-5" />
                      <span className="text-xs font-medium">
                        {lang === 'bn'
                          ? 'আয়াত ও অর্থ দেখতে ট্যাপ করুন'
                          : lang === 'ar'
                          ? 'انقر لإظهار الآية والمعنى'
                          : 'Tap to reveal Arabic & translation'}
                      </span>
                    </button>
                  ) : (
                    <>
                      {settings.showInlineWordByWord && words.length > 0 ? (
                        <div className="flex flex-wrap gap-2 justify-start mb-4" dir="rtl">
                          {words
                            .filter((w) => w.charType === 'word')
                            .map((w) => (
                              <button
                                key={w.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playWordAudio(w.audioUrl);
                                }}
                                className="px-2.5 py-2 rounded-lg border border-[var(--qm-border)] hover:border-[var(--qm-primary)] hover:bg-[var(--qm-primary-soft)] transition-colors text-center cursor-pointer"
                                title="Tap to hear word"
                              >
                                <span className={`block ${arabicFontClass} text-2xl text-[var(--qm-ink)] leading-relaxed`}>
                                  {w.textUthmani}
                                </span>
                                {showBn && (
                                  <span className="block font-bengali text-[11px] text-[var(--qm-ink)] mt-0.5" dir="ltr">
                                    {w.meaningBn}
                                  </span>
                                )}
                                {showEn && (
                                  <span className="block text-[10px] text-[var(--qm-ink-muted)]" dir="ltr">
                                    {w.meaningEn}
                                  </span>
                                )}
                              </button>
                            ))}
                        </div>
                      ) : settings.showTajweed && ayah.textTajweed ? (
                        <p
                          className={`arabic-text font-quran-uthmani ${
                            isOpeningBismillah ? 'text-center' : 'text-right'
                          } text-[var(--qm-ink)] qm-line-scalable-ar mb-4`}
                          style={{ fontSize: `${settings.arabicFontSize}px` }}
                          lang="ar"
                        >
                          <TajweedText markup={ayah.textTajweed} />
                        </p>
                      ) : (
                        <p
                          className={`arabic-text ${arabicFontClass} ${
                            isOpeningBismillah ? 'text-center' : 'text-right'
                          } text-[var(--qm-ink)] qm-line-scalable-ar mb-4`}
                          style={{ fontSize: `${settings.arabicFontSize}px` }}
                          lang="ar"
                        >
                          {(() => {
                            const split67 = dispInfo.isCombined67
                              ? splitFatihahLastAyahForMushaf(displayArabic)
                              : null;
                            if (split67 && settings.arabicFont === 'indopak') {
                              return (
                                <>
                                  {split67[0]}
                                  <IndopakAyahCircle number={6} />
                                  {split67[1]}
                                  <IndopakAyahCircle number={7} />
                                </>
                              );
                            }
                            return (
                              <>
                                {displayArabic}
                                {settings.arabicFont === 'indopak' && !isOpeningBismillah && (
                                  <IndopakAyahCircle
                                    number={dispInfo.shortNum}
                                    label={dispInfo.isCombined67 ? dispInfo.arabicLabel : undefined}
                                  />
                                )}
                              </>
                            );
                          })()}
                        </p>
                      )}

                      {/* Bengali Pronunciation Guide (বাংলা উচ্চারণ) */}
                      {settings.showTransliteration && bnPron.text && (
                        <div className="mb-3 qm-pronunciation-box px-3.5 py-2.5">
                          <p className="font-bengali text-[14px] text-[var(--qm-primary)] leading-relaxed">
                            <span className="text-[11px] font-semibold tracking-wide text-[var(--qm-gold)] mr-1.5">
                              উচ্চারণ:
                            </span>
                            {bnPron.text}
                          </p>
                        </div>
                      )}

                      {/* Bengali & English Translations */}
                      {(showBn || showEn) && (
                        <div className="space-y-3 pt-3 border-t border-[var(--qm-border)]/70">
                          {showBn && ayah.translationBn && (
                            <p
                              className="font-bengali text-[var(--qm-ink)] qm-line-scalable"
                              style={{ fontSize: `${settings.bengaliFontSize}px` }}
                              lang="bn"
                            >
                              {ayah.translationBn}
                            </p>
                          )}
                          {showEn && ayah.translationEn && (
                            <p
                              className="text-[var(--qm-ink-muted)] qm-line-scalable"
                              style={{ fontSize: `${settings.englishFontSize}px` }}
                              lang="en"
                            >
                              {ayah.translationEn}
                            </p>
                          )}
                        </div>
                      )}

                      {settings.hifzTestMode && !isOpeningBismillah && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRevealedKeys((prev) => ({ ...prev, [ayah.verseKey]: false }));
                          }}
                          className="mt-3 inline-flex items-center gap-1 text-[11px] text-[var(--qm-ink-muted)] hover:text-[var(--qm-primary)] cursor-pointer"
                        >
                          <EyeOff className="w-3 h-3" />
                          {lang === 'bn' ? 'আবার লুকান' : lang === 'ar' ? 'إخفاء' : 'Hide again'}
                        </button>
                      )}
                    </>
                  )}

                  {/* Saved Personal Note Preview */}
                  {note && (
                    <div className="mt-4 pt-3 border-t border-[var(--qm-border)] flex items-start justify-between gap-3">
                      <p className="text-xs text-[var(--qm-ink)] leading-relaxed">
                        <span className="font-semibold text-[var(--qm-gold)] mr-1.5">
                          {lang === 'bn' ? 'নোট:' : lang === 'ar' ? 'ملاحظة:' : 'Note:'}
                        </span>
                        {note.content}
                      </p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setNoteModalAyah(ayah);
                          setNoteDraft(note.content);
                        }}
                        className="text-[11px] text-[var(--qm-primary)] hover:underline shrink-0 cursor-pointer"
                      >
                        {lang === 'bn' ? 'সম্পাদনা' : lang === 'ar' ? 'تعديل' : 'Edit'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Prev / Next Navigation */}
        {!loading && (
          <div className="pt-4">
            <IslamicDivider className="mb-5" />
            <div className="flex items-center justify-between gap-4">
              {settings.readerLayout === 'page' ? (
                <>
                  <button
                    disabled={activePage <= 1}
                    onClick={() => {
                      setActivePage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl qm-card text-sm font-medium disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />{' '}
                    {lang === 'bn' ? 'পূর্ববর্তী পৃষ্ঠা' : lang === 'ar' ? 'الصفحة السابقة' : 'Previous Page'}
                  </button>
                  <button
                    disabled={activePage >= TOTAL_MUSHAF_PAGES}
                    onClick={() => {
                      setActivePage((p) => Math.min(TOTAL_MUSHAF_PAGES, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-sm font-medium disabled:opacity-40 cursor-pointer"
                  >
                    {lang === 'bn' ? 'পরবর্তী পৃষ্ঠা' : lang === 'ar' ? 'الصفحة التالية' : 'Next Page'}{' '}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    disabled={activeSurahId <= 1}
                    onClick={() => {
                      setActiveSurahId((id) => Math.max(1, id - 1));
                      setHighlightAyah(1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl qm-card text-sm font-medium disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="truncate max-w-[140px]">
                      {(() => {
                        const prev = surahs.find((s) => s.id === activeSurahId - 1);
                        if (!prev) return lang === 'bn' ? 'পূর্ববর্তী' : lang === 'ar' ? 'السابق' : 'Previous';
                        return lang === 'bn' ? prev.nameBengali : lang === 'ar' ? prev.nameArabic : prev.nameSimple;
                      })()}
                    </span>
                  </button>
                  <button
                    disabled={activeSurahId >= 114}
                    onClick={() => {
                      setActiveSurahId((id) => Math.min(114, id + 1));
                      setHighlightAyah(1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-sm font-medium disabled:opacity-40 cursor-pointer"
                  >
                    <span className="truncate max-w-[140px]">
                      {(() => {
                        const next = surahs.find((s) => s.id === activeSurahId + 1);
                        if (!next) return lang === 'bn' ? 'পরবর্তী' : lang === 'ar' ? 'التالي' : 'Next';
                        return lang === 'bn' ? next.nameBengali : lang === 'ar' ? next.nameArabic : next.nameSimple;
                      })()}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Personal Note Modal */}
      {noteModalAyah && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNoteModalAyah(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl qm-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-[var(--qm-ink)]">
                {lang === 'bn' ? 'ব্যক্তিগত নোট' : lang === 'ar' ? 'ملاحظة شخصية' : 'Personal Note'} · {formatNumber(getDisplayAyahInfo(noteModalAyah.surahId, noteModalAyah.ayahNumber).verseKeyLabel, lang)}
              </h3>
              <button
                onClick={() => setNoteModalAyah(null)}
                className="p-1 text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={5}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'এই আয়াত থেকে আপনার উপলব্ধি বা শিক্ষা লিখুন…'
                  : lang === 'ar'
                  ? 'اكتب تأملك أو درسك من هذه الآية…'
                  : 'Write your reflection, study reminder, or lesson from this Ayah…'
              }
              className="w-full rounded-xl border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] p-3 text-sm text-[var(--qm-ink)] outline-none focus:border-[var(--qm-primary)]"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setNoteModalAyah(null)}
                className="px-4 py-2 rounded-lg border border-[var(--qm-border)] text-xs font-medium cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                onClick={() => {
                  saveNote(noteModalAyah, noteDraft);
                  setNoteModalAyah(null);
                }}
                className="px-4 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium cursor-pointer"
              >
                {lang === 'bn' ? 'নোট সংরক্ষণ' : lang === 'ar' ? 'حفظ الملاحظة' : 'Save Note'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shareable Ayah Image Card Modal */}
      {shareCardAyah && (
        <AyahShareModal
          ayah={shareCardAyah}
          surahName={
            (() => {
              const sMeta = surahs.find((s) => s.id === shareCardAyah.surahId);
              if (!sMeta) return `Surah ${shareCardAyah.surahId}`;
              return lang === 'bn'
                ? sMeta.nameBengali
                : lang === 'ar'
                ? sMeta.nameArabic
                : sMeta.nameSimple;
            })()
          }
          arabicFont={settings.arabicFont}
          lang={lang}
          onClose={() => setShareCardAyah(null)}
          onToast={showToast}
        />
      )}
    </div>
  );
};
