import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  GraduationCap,
  Highlighter,
  List,
  Loader2,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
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
  SurahNumberEmblem,
} from '../components/Ornaments';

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

  const tr = t(settings.uiLanguage);

  const [mode, setMode] = useState<'index' | 'reader'>(readerTarget.ts > 0 ? 'reader' : 'index');
  const [indexTab, setIndexTab] = useState<'surah' | 'juz' | 'page'>('surah');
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

  const [scrollProgress, setScrollProgress] = useState(0);

  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const readerContainerRef = useRef<HTMLDivElement | null>(null);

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
            <p className="text-xs font-medium text-[var(--qm-primary)]">Al-Quran al-Kareem</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
              Surah, Juz & Mushaf Index
            </h1>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-1 tabular-nums">
              114 Surahs · 30 Juz · 6,236 Ayahs · 604 Mushaf Pages
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg w-fit">
            {(
              [
                ['surah', tr.surahs],
                ['juz', tr.juz],
                ['page', tr.pages],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setIndexTab(k)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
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
            Loading 114 Surahs & 30 Juz…
          </div>
        )}

        {!indexLoading && indexTab === 'surah' && (
          <>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <input
                type="text"
                value={indexQuery}
                onChange={(e) => setIndexQuery(e.target.value)}
                placeholder="Filter by Surah number, English, বাংলা, or Arabic name…"
                className="flex-1 rounded-xl border border-[var(--qm-border-strong)] bg-[var(--qm-surface)] px-4 py-2.5 text-sm text-[var(--qm-ink)] placeholder:text-[var(--qm-ink-muted)] outline-none focus:border-[var(--qm-primary)]"
              />
              <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg w-fit">
                {(
                  [
                    ['all', 'All'],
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
                        {s.nameSimple}
                      </p>
                      <p className="text-xs text-[var(--qm-ink-muted)] truncate font-bengali">
                        {s.nameBengali} · {s.nameEnglishMeaning}
                      </p>
                      <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums mt-0.5">
                        {s.revelationPlace === 'makkah' ? tr.makki : tr.madani} · {s.versesCount} ayahs · p.{s.pages[0]}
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
                      Juz {j.juzNumber}
                    </span>
                    <span className="text-xs text-[var(--qm-ink-muted)] tabular-nums">
                      {j.versesCount} ayahs
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[var(--qm-ink)]">
                    Starts at {firstMeta?.nameSimple || `Surah ${firstSurahId}`} ({firstSurahId}:{firstAyah})
                  </p>
                  <p className="text-xs text-[var(--qm-ink-muted)] mt-1 truncate">
                    Surahs:{' '}
                    {entries
                      .map(([sid, range]) => `${sid}:${range}`)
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
                Jump to Madinah Mushaf Page (1–604)
              </h2>
              <p className="text-xs text-[var(--qm-ink-muted)] mt-1">
                Verified 604-page mapping via Quran.com API v4.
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
                Open Page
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
                  Page {p}
                </button>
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
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Compact Reader Toolbar */}
        <div
          className={`sticky ${
            isFullscreen ? 'top-0' : 'top-14'
          } z-20 rounded-xl qm-card overflow-hidden`}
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
              <span className="hidden sm:inline">Index</span>
            </button>
            <span className="h-4 w-px bg-[var(--qm-border)]" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">
                {settings.readerLayout === 'page'
                  ? `Mushaf Page ${activePage}`
                  : activeSurah
                  ? `${activeSurah.id}. ${activeSurah.nameSimple}`
                  : `Surah ${activeSurahId}`}
              </p>
              <p className="text-[11px] text-[var(--qm-ink-muted)] truncate tabular-nums">
                {ayahs[0] ? `Juz ${ayahs[0].juzNumber} · Page ${ayahs[0].pageNumber}` : ''}
                {activeSurah && settings.readerLayout !== 'page'
                  ? ` · ${activeSurah.versesCount} ayahs`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() =>
                isPlayingThisSurah ? togglePlayPause() : playSurah(toolbarSurahId)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-medium hover:opacity-90 cursor-pointer"
              title="Play full Surah"
            >
              {isPlayingThisSurah ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isPlayingThisSurah ? 'Pause' : 'Play'}</span>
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
              <span className="hidden sm:inline">Display</span>
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg border border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
              aria-label="Toggle fullscreen reading"
              title="Full-screen reading"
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
                <p className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">Reading Mode</p>
                <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg">
                  {(
                    [
                      ['verse', 'Verse-by-Verse'],
                      ['mushaf', 'Continuous'],
                      ['page', 'Page (1–604)'],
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
                <p className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">Languages</p>
                <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg">
                  {(
                    [
                      ['ar', 'AR'],
                      ['ar-bn', 'AR+BN'],
                      ['ar-en', 'AR+EN'],
                      ['ar-bn-en', 'All 3'],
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
                <p className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">Reading Theme</p>
                <div className="flex items-center gap-2">
                  {(
                    [
                      ['light', 'Light', Sun],
                      ['sepia', 'Sepia', BookOpen],
                      ['dark', 'Dark', Moon],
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
                <p className="text-xs font-medium text-[var(--qm-ink-muted)] mb-2">Arabic Script Font</p>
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
                  <span className="text-[var(--qm-ink-muted)]">Arabic Size</span>
                  <span className="tabular-nums font-medium">{settings.arabicFontSize}px</span>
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
                  <span className="text-[var(--qm-ink-muted)]">Bengali Size</span>
                  <span className="tabular-nums font-medium">{settings.bengaliFontSize}px</span>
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
                  <span className="text-[var(--qm-ink-muted)]">English Size</span>
                  <span className="tabular-nums font-medium">{settings.englishFontSize}px</span>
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
                <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">Bengali Translation</label>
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
                <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">English Translation</label>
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
                <span>Show Pronunciation Guide</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showInlineWordByWord}
                  onChange={(e) => updateSettings({ showInlineWordByWord: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>Inline Word-by-Word</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.wakeLockEnabled}
                  onChange={(e) => updateSettings({ wakeLockEnabled: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>Keep Screen Awake</span>
              </label>
            </div>
          </div>
        )}

        {/* Surah Header Banner (Illuminated Folio Cartouche) */}
        {activeSurah && settings.readerLayout !== 'page' && (
          <div className="rounded-2xl qm-folio-frame qm-pattern-subtle p-7 sm:p-10 text-center">
            <CornerArabesque position="tl" />
            <CornerArabesque position="tr" />
            <CornerArabesque position="bl" />
            <CornerArabesque position="br" />
            <div className="relative z-10">
              <p className="text-xs font-medium text-[var(--qm-gold)] tracking-wide tabular-nums">
                Surah {activeSurah.id} · {activeSurah.revelationPlace === 'makkah' ? tr.makki : tr.madani} ·{' '}
                {activeSurah.versesCount} Ayahs · Pages {activeSurah.pages[0]}–{activeSurah.pages[1]}
              </p>
              <h1
                className={`arabic-text ${arabicFontClass} text-4xl sm:text-5xl text-[var(--qm-ink)] mt-2.5 leading-tight`}
                lang="ar"
              >
                سورة {activeSurah.nameArabic}
              </h1>
              <IslamicDivider className="max-w-xs mx-auto my-3" />
              <p className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                {activeSurah.nameSimple} — {activeSurah.nameEnglishMeaning}
              </p>
              <p className="font-bengali text-sm text-[var(--qm-ink-muted)] mt-0.5">
                {activeSurah.nameBengali}
              </p>

              {/* Translator attribution */}
              {(showBn || showEn) && (
                <p className="text-[11px] text-[var(--qm-ink-muted)] mt-3.5">
                  {showBn ? `BN: ${bnEdition?.name}` : ''}
                  {showBn && showEn ? ' · ' : ''}
                  {showEn ? `EN: ${enEdition?.name}` : ''}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Loading / Error States */}
        {loading && (
          <div className="py-16 flex flex-col items-center gap-3 text-sm text-[var(--qm-ink-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--qm-primary)]" />
            Loading verified Arabic text & translations…
          </div>
        )}

        {error && !loading && (
          <div className="rounded-xl qm-card p-6 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--qm-ink)]">{error}</p>
            <p className="text-xs text-[var(--qm-ink-muted)]">
              Connect to the internet once to cache this Surah for offline reading.
            </p>
          </div>
        )}

        {/* Bismillah (strictly respecting authentic bismillah_pre convention) */}
        {!loading &&
          !error &&
          settings.readerLayout !== 'page' &&
          activeSurah?.bismillahPre && <BismillahBanner font={settings.arabicFont} />}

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
            <div className="rounded-2xl qm-folio-frame p-7 sm:p-12 space-y-6">
              <CornerArabesque position="tl" />
              <CornerArabesque position="tr" />
              <CornerArabesque position="bl" />
              <CornerArabesque position="br" />
              <div className="relative z-10 space-y-6">
              {settings.readerLayout === 'page' && (
                <div className="flex items-center justify-between text-xs text-[var(--qm-ink-muted)] pb-3 border-b border-[var(--qm-gold-line)]/60 tabular-nums">
                  <span>Juz {ayahs[0]?.juzNumber || 1}</span>
                  <span className="font-semibold text-[var(--qm-ink)]">
                    Page {activePage} / {TOTAL_MUSHAF_PAGES}
                  </span>
                  <span>
                    {surahs.find((s) => s.id === ayahs[0]?.surahId)?.nameSimple || ''}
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
                        <span className="block my-5 py-3 border-y-2 border-[var(--qm-gold)]/55 text-center bg-[var(--qm-gold-soft)]/45 rounded-lg">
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
                        return `Selected Ayah ${sel.verseKeyLabel} · Juz ${mushafSelectedAyah.juzNumber}`;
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
                      <Volume2 className="w-3.5 h-3.5" /> Play
                    </button>
                    <button
                      onClick={() => toggleBookmark(mushafSelectedAyah)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" /> Bookmark
                    </button>
                    <button
                      onClick={() => openLearn('tafsir', mushafSelectedAyah.surahId, mushafSelectedAyah.ayahNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs cursor-pointer"
                    >
                      <ScrollText className="w-3.5 h-3.5" /> Tafsir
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
                              {dispInfo.verseKeyLabel}
                            </span>
                            {dispInfo.isCombined67 && (
                              <span className="ml-1.5 font-bengali text-[var(--qm-gold)]">
                                (আয়াত ৬ ও ৭ একত্রে)
                              </span>
                            )}
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>Juz {ayah.juzNumber}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>Ruku {ayah.rukuNumber}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>p.{ayah.pageNumber}</span>
                            {ayah.sajdahNumber && (
                              <span className="ml-2 font-semibold text-[var(--qm-gold)]">
                                · Sajdah Tilawah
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
                            Repeat Ayah ({audio.repeatAyah === 'off' ? '3×' : audio.repeatAyah === '3x' ? 'Loop' : 'Off'})
                          </button>

                          <button
                            onClick={() => {
                              copyText(displayArabic, 'Arabic text');
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-[var(--qm-ink-muted)]" />
                            Copy Arabic
                          </button>

                          <button
                            onClick={() => {
                              copyText(
                                [ayah.translationBn, ayah.translationEn].filter(Boolean).join('\n\n'),
                                'translation'
                              );
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-[var(--qm-ink-muted)]" />
                            Copy Translation
                          </button>

                          <button
                            onClick={() => {
                              shareAyah(ayah);
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5 text-[var(--qm-ink-muted)]" />
                            Share Ayah
                          </button>

                          <button
                            onClick={() => {
                              openLearn('tafsir', ayah.surahId, ayah.ayahNumber);
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <ScrollText className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
                            View Tafsir
                          </button>

                          <button
                            onClick={() => {
                              openLearn('wbw', ayah.surahId, ayah.ayahNumber);
                              setOpenMenuVerseKey(null);
                            }}
                            className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[var(--qm-surface-alt)] text-[var(--qm-ink)] cursor-pointer"
                          >
                            <GraduationCap className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
                            Word-by-Word Meaning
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
                            {note ? 'Edit Personal Note' : 'Add Personal Note'}
                          </button>

                          <div className="mt-1 pt-1.5 border-t border-[var(--qm-border)] px-3 py-1.5">
                            <p className="text-[11px] text-[var(--qm-ink-muted)] mb-1.5 flex items-center gap-1.5">
                              <Highlighter className="w-3 h-3" /> Highlight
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
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>

                          {bm && (
                            <div className="mt-1 pt-1.5 border-t border-[var(--qm-border)] px-3 py-1.5">
                              <label className="text-[11px] text-[var(--qm-ink-muted)] block mb-1">
                                Bookmark Folder
                              </label>
                              <select
                                value={bm.folderId}
                                onChange={(e) => {
                                  moveBookmarkFolder(ayah.verseKey, e.target.value);
                                  showToast('Moved bookmark');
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

                  {/* Arabic Uthmani Text (or Inline Word-by-Word) */}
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
                  ) : (
                    <p
                      className={`arabic-text ${arabicFontClass} ${
                        isOpeningBismillah ? 'text-center' : 'text-right'
                      } text-[var(--qm-ink)] leading-[2.35] mb-4`}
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
                    <div className="mb-3 rounded-lg bg-[var(--qm-primary-soft)]/55 border-l-2 border-[var(--qm-primary)] px-3.5 py-2.5">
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
                          className="font-bengali text-[var(--qm-ink)] leading-relaxed"
                          style={{ fontSize: `${settings.bengaliFontSize}px` }}
                          lang="bn"
                        >
                          {ayah.translationBn}
                        </p>
                      )}
                      {showEn && ayah.translationEn && (
                        <p
                          className="text-[var(--qm-ink-muted)] leading-relaxed"
                          style={{ fontSize: `${settings.englishFontSize}px` }}
                          lang="en"
                        >
                          {ayah.translationEn}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Saved Personal Note Preview */}
                  {note && (
                    <div className="mt-4 pt-3 border-t border-[var(--qm-border)] flex items-start justify-between gap-3">
                      <p className="text-xs text-[var(--qm-ink)] leading-relaxed">
                        <span className="font-semibold text-[var(--qm-gold)] mr-1.5">Note:</span>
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
                        Edit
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
                    <ChevronLeft className="w-4 h-4" /> Previous Page
                  </button>
                  <button
                    disabled={activePage >= TOTAL_MUSHAF_PAGES}
                    onClick={() => {
                      setActivePage((p) => Math.min(TOTAL_MUSHAF_PAGES, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-sm font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Next Page <ChevronRight className="w-4 h-4" />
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
                      {surahs.find((s) => s.id === activeSurahId - 1)?.nameSimple || 'Previous'}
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
                      {surahs.find((s) => s.id === activeSurahId + 1)?.nameSimple || 'Next'}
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
                Personal Note · {getDisplayAyahInfo(noteModalAyah.surahId, noteModalAyah.ayahNumber).verseKeyLabel}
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
              placeholder="Write your reflection, study reminder, or lesson from this Ayah…"
              className="w-full rounded-xl border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] p-3 text-sm text-[var(--qm-ink)] outline-none focus:border-[var(--qm-primary)]"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setNoteModalAyah(null)}
                className="px-4 py-2 rounded-lg border border-[var(--qm-border)] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  saveNote(noteModalAyah, noteDraft);
                  setNoteModalAyah(null);
                }}
                className="px-4 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium cursor-pointer"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
