import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  RECITERS,
  getDisplayArabicText,
  getDisplayAyahInfo,
  getTodayISO,
} from '../lib/catalog';
import { offlineDB } from '../lib/db';
import {
  buildDirectAyahAudioFallback,
  fetchAllJuzs,
  fetchAllSurahs,
  fetchFullSurahAudioUrl,
  fetchSurahAudioMap,
} from '../lib/quranApi';
import { calculatePrayerTimes, localizePrayerName, localizeTime } from '../lib/islamicTools';
import { getNotificationPermission, maybeFireScheduledAlert } from '../lib/prayerAlerts';
import { syncNativePrayerNotifications } from '../lib/nativeAlerts';
import { computeStreak, localStore } from '../lib/storage';
import type {
  AppSettings,
  AppTab,
  AyahData,
  AyahHighlight,
  AyahNote,
  BookmarkFolder,
  BookmarkItem,
  FavoriteWord,
  HighlightColor,
  JuzSummary,
  ReadingProgress,
  SavedSearchResult,
  SearchHistoryItem,
  SurahSummary,
} from '../types/quran';

export type ToolsSubTab = 'prayer' | 'ramadan' | 'tasbih' | 'adhkar' | 'habits' | 'asma' | 'zakat' | 'duas';

export interface HifzLoopConfig {
  enabled: boolean;
  startAyah: number;
  endAyah: number;
  repeat: number; // 0 = infinite
  pauseSec: number;
}

export type SleepTimerMode = 'off' | 'minutes' | 'end_of_surah';

export interface SleepTimerState {
  mode: SleepTimerMode;
  minutes: number;
  endAt: number | null;
}

export interface AudioState {
  isPlaying: boolean;
  isLoading: boolean;
  mode: 'ayah' | 'surah';
  surahId: number;
  ayahNumber: number; // 0 when reciting opening Bismillah or monolithic offline MP3
  isBismillah: boolean; // true while reciting opening Bismillah before Surah 2-114 (except 9)
  reciterId: number;
  currentTime: number;
  duration: number;
  repeatAyah: 'off' | '3x' | 'loop';
  repeatSurah: boolean;
  hifzLoop: HifzLoopConfig;
  speed: number;
  error: string | null;
}

interface AppContextValue {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  toolsSubTab: ToolsSubTab;
  setToolsSubTab: (tab: ToolsSubTab) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  surahs: SurahSummary[];
  juzs: JuzSummary[];
  indexLoading: boolean;
  indexError: string | null;
  reloadIndex: () => Promise<void>;

  readerTarget: { surahId: number; ayahNumber: number; pageNumber?: number; ts: number };
  learnTarget: { mode: 'wbw' | 'tafsir'; surahId: number; ayahNumber: number; ts: number };
  openSurah: (surahId: number, ayahNumber?: number) => void;
  openPage: (pageNumber: number) => void;
  openLearn: (mode: 'wbw' | 'tafsir', surahId: number, ayahNumber?: number) => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;

  bnTranslitMap: Record<string, string>;
  importBnTranslit: (map: Record<string, string>, sourceName: string) => Promise<void>;
  clearBnTranslit: () => Promise<void>;

  folders: BookmarkFolder[];
  addFolder: (name: string) => void;
  deleteFolder: (id: string) => void;

  bookmarks: BookmarkItem[];
  toggleBookmark: (ayah: AyahData, folderId?: string) => boolean;
  isBookmarked: (verseKey: string) => boolean;
  moveBookmarkFolder: (verseKey: string, folderId: string) => void;

  notes: Record<string, AyahNote>;
  saveNote: (ayah: AyahData, content: string) => void;
  deleteNote: (verseKey: string) => void;

  highlights: Record<string, AyahHighlight>;
  setHighlight: (ayah: AyahData, color: HighlightColor | null) => void;

  favoriteWords: FavoriteWord[];
  toggleFavoriteWord: (word: Omit<FavoriteWord, 'savedAt'>) => void;
  isFavoriteWord: (id: string) => boolean;

  progress: ReadingProgress;
  recordReading: (surahId: number, ayahNumber: number) => void;
  updateDailyGoal: (ayahs: number) => void;
  toggleCompletedJuz: (juzNum: number) => void;
  updateKhatamPlan: (targetDays: number, enabled?: boolean) => void;

  searchHistory: SearchHistoryItem[];
  addSearchHistory: (query: string, scope: SearchHistoryItem['scope']) => void;
  clearSearchHistory: () => void;

  savedSearch: SavedSearchResult[];
  toggleSavedSearch: (item: Omit<SavedSearchResult, 'savedAt'>) => void;

  audio: AudioState;
  playAyah: (surahId: number, ayahNumber: number, reciterOverride?: number) => Promise<void>;
  playSurah: (surahId: number, reciterOverride?: number) => Promise<void>;
  togglePlayPause: () => void;
  stopAudio: () => void;
  nextAyah: () => void;
  prevAyah: () => void;
  seekAudio: (seconds: number) => void;
  setRepeatAyah: (mode: AudioState['repeatAyah']) => void;
  setRepeatSurah: (val: boolean) => void;
  setHifzLoop: (patch: Partial<HifzLoopConfig>) => void;
  setAudioSpeed: (speed: number) => void;
  playWordAudio: (url: string | null) => void;
  sleepTimer: SleepTimerState;
  setSleepTimer: (mode: SleepTimerMode, minutes?: number) => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;
  replaceAllUserData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTabState] = useState<AppTab>('home');
  const [toolsSubTab, setToolsSubTab] = useState<ToolsSubTab>('prayer');
  const [searchOpen, setSearchOpen] = useState(false);

  const setActiveTab = useCallback((tab: AppTab) => {
    setActiveTabState((prev) => {
      if (prev !== tab && typeof window !== 'undefined' && window.history?.pushState) {
        try {
          window.history.pushState({ qmTab: tab }, '', `#${tab}`);
        } catch {
          // ignore history errors inside restricted frames
        }
      }
      return tab;
    });
  }, []);

  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [juzs, setJuzs] = useState<JuzSummary[]>([]);
  const [indexLoading, setIndexLoading] = useState(true);
  const [indexError, setIndexError] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(() => localStore.loadSettings());
  const [folders, setFolders] = useState<BookmarkFolder[]>(() => localStore.loadFolders());
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => localStore.loadBookmarks());
  const [notes, setNotes] = useState<Record<string, AyahNote>>(() => localStore.loadNotes());
  const [highlights, setHighlights] = useState<Record<string, AyahHighlight>>(() =>
    localStore.loadHighlights()
  );
  const [favoriteWords, setFavoriteWords] = useState<FavoriteWord[]>(() =>
    localStore.loadFavoriteWords()
  );
  const [progress, setProgress] = useState<ReadingProgress>(() => localStore.loadProgress());
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() =>
    localStore.loadSearchHistory()
  );
  const [savedSearch, setSavedSearch] = useState<SavedSearchResult[]>(() =>
    localStore.loadSavedSearch()
  );
  const [bnTranslitMap, setBnTranslitMap] = useState<Record<string, string>>({});

  const [readerTarget, setReaderTarget] = useState<{
    surahId: number;
    ayahNumber: number;
    pageNumber?: number;
    ts: number;
  }>({
    surahId: progress.lastSurahId || 1,
    ayahNumber: progress.lastAyahNumber || 1,
    ts: 0,
  });

  const [learnTarget, setLearnTarget] = useState<{
    mode: 'wbw' | 'tafsir';
    surahId: number;
    ayahNumber: number;
    ts: number;
  }>({
    mode: 'wbw',
    surahId: 1,
    ayahNumber: 1,
    ts: 0,
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  // Theme & accessibility application synced strictly to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.classList.toggle('high-contrast', Boolean(settings.highContrast));
    root.style.setProperty('--qm-line-scale', String(settings.lineSpacingScale || 1));
    if (settings.theme === 'sepia') {
      root.setAttribute('data-theme', 'sepia');
    } else {
      root.removeAttribute('data-theme');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        settings.theme === 'dark' ? '#0F1412' : settings.theme === 'sepia' ? '#F3E8D4' : '#0B5D47'
      );
    }
  }, [settings.theme, settings.highContrast, settings.lineSpacingScale]);

  const reloadIndex = useCallback(async () => {
    setIndexLoading(true);
    setIndexError(null);
    try {
      const [sList, jList] = await Promise.all([fetchAllSurahs(), fetchAllJuzs()]);
      setSurahs(sList);
      setJuzs(jList);
    } catch (e) {
      setIndexError(e instanceof Error ? e.message : 'Unable to load Quran index.');
    } finally {
      setIndexLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadIndex();
    offlineDB.getBnTranslitMap().then((m) => {
      if (m) setBnTranslitMap(m);
    });
  }, [reloadIndex]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...DEFAULT_SETTINGS, ...prev, ...patch };
      localStore.saveSettings(next);
      return next;
    });
  }, []);

  const importBnTranslit = useCallback(
    async (map: Record<string, string>, sourceName: string) => {
      await offlineDB.saveBnTranslitMap(map);
      setBnTranslitMap(map);
      updateSettings({ hasCustomBnTranslit: true, bnTranslitSourceName: sourceName });
      showToast(`Imported ${Object.keys(map).length} Bengali transliteration entries.`);
    },
    [showToast, updateSettings]
  );

  const clearBnTranslit = useCallback(async () => {
    await offlineDB.clearBnTranslitMap();
    setBnTranslitMap({});
    updateSettings({ hasCustomBnTranslit: false, bnTranslitSourceName: '' });
    showToast('Removed imported Bengali transliteration dataset.');
  }, [showToast, updateSettings]);

  const openSurah = useCallback(
    (surahId: number, ayahNumber = 1) => {
      setReaderTarget({ surahId, ayahNumber, pageNumber: undefined, ts: Date.now() });
      setActiveTab('quran');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setActiveTab]
  );

  const openPage = useCallback((pageNumber: number) => {
    const safePage = Math.max(1, Math.min(604, pageNumber));
    setReaderTarget({ surahId: 1, ayahNumber: 1, pageNumber: safePage, ts: Date.now() });
    updateSettings({ readerLayout: 'page' });
    setActiveTab('quran');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [setActiveTab, updateSettings]);

  const openLearn = useCallback((mode: 'wbw' | 'tafsir', surahId: number, ayahNumber = 1) => {
    setLearnTarget({ mode, surahId, ayahNumber, ts: Date.now() });
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [setActiveTab]);

  // Bookmarks & folders
  const addFolder = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setFolders((prev) => {
      const next = [...prev, { id: `f_${Date.now()}`, name: trimmed, createdAt: Date.now() }];
      localStore.saveFolders(next);
      return next;
    });
  }, []);

  const deleteFolder = useCallback((id: string) => {
    if (id === 'favorites') return;
    setFolders((prev) => {
      const next = prev.filter((f) => f.id !== id);
      localStore.saveFolders(next);
      return next;
    });
    setBookmarks((prev) => {
      const next = prev.map((b) => (b.folderId === id ? { ...b, folderId: 'favorites' } : b));
      localStore.saveBookmarks(next);
      return next;
    });
  }, []);

  const toggleBookmark = useCallback(
    (ayah: AyahData, folderId = 'favorites') => {
      let added = false;
      setBookmarks((prev) => {
        const exists = prev.find((b) => b.verseKey === ayah.verseKey);
        const trimWordBoundary = (str: string, maxLen: number) => {
          const clean = str.trim();
          if (clean.length <= maxLen) return clean;
          const cut = clean.slice(0, maxLen);
          const lastSpace = cut.lastIndexOf(' ');
          return (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim() + '…';
        };
        const rawAr = getDisplayArabicText(ayah, settings.arabicFont);
        const next = exists
          ? prev.filter((b) => b.verseKey !== ayah.verseKey)
          : [
              {
                id: `bm_${ayah.verseKey}`,
                verseKey: ayah.verseKey,
                surahId: ayah.surahId,
                ayahNumber: ayah.ayahNumber,
                folderId,
                snippetAr: trimWordBoundary(rawAr, 160),
                snippetTr: trimWordBoundary(ayah.translationBn || ayah.translationEn, 160),
                createdAt: Date.now(),
              },
              ...prev,
            ];
        added = !exists;
        localStore.saveBookmarks(next);
        return next;
      });
      const label = getDisplayAyahInfo(ayah.surahId, ayah.ayahNumber).verseKeyLabel;
      showToast(added ? `Bookmarked ${label}` : `Removed bookmark ${label}`);
      return added;
    },
    [showToast, settings.arabicFont]
  );

  const isBookmarked = useCallback(
    (verseKey: string) => bookmarks.some((b) => b.verseKey === verseKey),
    [bookmarks]
  );

  const moveBookmarkFolder = useCallback((verseKey: string, folderId: string) => {
    setBookmarks((prev) => {
      const next = prev.map((b) => (b.verseKey === verseKey ? { ...b, folderId } : b));
      localStore.saveBookmarks(next);
      return next;
    });
  }, []);

  // Notes
  const saveNote = useCallback(
    (ayah: AyahData, content: string) => {
      setNotes((prev) => {
        const trimmed = content.trim();
        const next = { ...prev };
        if (!trimmed) {
          delete next[ayah.verseKey];
        } else {
          next[ayah.verseKey] = {
            verseKey: ayah.verseKey,
            surahId: ayah.surahId,
            ayahNumber: ayah.ayahNumber,
            content: trimmed,
            updatedAt: Date.now(),
          };
        }
        localStore.saveNotes(next);
        return next;
      });
      showToast('Note saved locally');
    },
    [showToast]
  );

  const deleteNote = useCallback((verseKey: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      delete next[verseKey];
      localStore.saveNotes(next);
      return next;
    });
  }, []);

  // Highlights
  const setHighlight = useCallback((ayah: AyahData, color: HighlightColor | null) => {
    setHighlights((prev) => {
      const next = { ...prev };
      if (!color) delete next[ayah.verseKey];
      else {
        next[ayah.verseKey] = {
          verseKey: ayah.verseKey,
          surahId: ayah.surahId,
          ayahNumber: ayah.ayahNumber,
          color,
          updatedAt: Date.now(),
        };
      }
      localStore.saveHighlights(next);
      return next;
    });
  }, []);

  // Favorite words
  const toggleFavoriteWord = useCallback(
    (word: Omit<FavoriteWord, 'savedAt'>) => {
      let added = false;
      setFavoriteWords((prev) => {
        const exists = prev.some((w) => w.id === word.id);
        const next = exists
          ? prev.filter((w) => w.id !== word.id)
          : [{ ...word, savedAt: Date.now() }, ...prev];
        added = !exists;
        localStore.saveFavoriteWords(next);
        return next;
      });
      showToast(added ? 'Saved word to vocabulary' : 'Removed word from vocabulary');
    },
    [showToast]
  );

  const isFavoriteWord = useCallback(
    (id: string) => favoriteWords.some((w) => w.id === id),
    [favoriteWords]
  );

  // Reading progress
  const recordReading = useCallback((surahId: number, ayahNumber: number) => {
    const today = getTodayISO();
    const verseKey = `${surahId}:${ayahNumber}`;
    setProgress((prev) => {
      const alreadyRead = prev.readVerseKeys.includes(verseKey);
      const dailyLog = { ...prev.dailyLog };
      let todayCount = prev.todayDate === today ? prev.todayAyahsRead : dailyLog[today] || 0;
      if (!alreadyRead) {
        todayCount += 1;
        dailyLog[today] = todayCount;
      } else if (!dailyLog[today]) {
        dailyLog[today] = todayCount;
      }
      const streak = computeStreak(dailyLog);
      const recentSurahs = [
        { surahId, ayahNumber, timestamp: Date.now() },
        ...prev.recentSurahs.filter((r) => r.surahId !== surahId),
      ].slice(0, 12);
      const next: ReadingProgress = {
        ...prev,
        lastSurahId: surahId,
        lastAyahNumber: ayahNumber,
        lastReadAt: Date.now(),
        todayDate: today,
        todayAyahsRead: todayCount,
        dailyLog,
        streakDays: streak,
        longestStreak: Math.max(prev.longestStreak, streak),
        readVerseKeys: alreadyRead
          ? prev.readVerseKeys
          : [...prev.readVerseKeys.slice(-6500), verseKey],
        recentSurahs,
      };
      localStore.saveProgress(next);
      return next;
    });
  }, []);

  const updateDailyGoal = useCallback((ayahs: number) => {
    const safe = Math.max(1, Math.min(500, Math.round(ayahs)));
    setProgress((prev) => {
      const next = { ...prev, dailyGoalAyahs: safe };
      localStore.saveProgress(next);
      return next;
    });
  }, []);

  const toggleCompletedJuz = useCallback((juzNum: number) => {
    setProgress((prev) => {
      const exists = prev.completedJuz.includes(juzNum);
      const next = {
        ...prev,
        completedJuz: exists
          ? prev.completedJuz.filter((n) => n !== juzNum)
          : [...prev.completedJuz, juzNum].sort((a, b) => a - b),
      };
      localStore.saveProgress(next);
      return next;
    });
  }, []);

  const updateKhatamPlan = useCallback((targetDays: number, enabled = true) => {
    setProgress((prev) => {
      const next = {
        ...prev,
        khatamPlan: {
          targetDays: Math.max(7, Math.min(365, Math.round(targetDays))),
          startDate: prev.khatamPlan.startDate || getTodayISO(),
          enabled,
        },
      };
      localStore.saveProgress(next);
      return next;
    });
  }, []);

  // Search history & saved search
  const addSearchHistory = useCallback((query: string, scope: SearchHistoryItem['scope']) => {
    const q = query.trim();
    if (!q) return;
    setSearchHistory((prev) => {
      const next = [
        { query: q, scope, timestamp: Date.now() },
        ...prev.filter((i) => i.query.toLowerCase() !== q.toLowerCase()),
      ].slice(0, 15);
      localStore.saveSearchHistory(next);
      return next;
    });
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    localStore.saveSearchHistory([]);
  }, []);

  const toggleSavedSearch = useCallback((item: Omit<SavedSearchResult, 'savedAt'>) => {
    setSavedSearch((prev) => {
      const exists = prev.some((s) => s.verseKey === item.verseKey);
      const next = exists
        ? prev.filter((s) => s.verseKey !== item.verseKey)
        : [{ ...item, savedAt: Date.now() }, ...prev];
      localStore.saveSavedSearch(next);
      return next;
    });
  }, []);

  // AUDIO ENGINE
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheMapRef = useRef<Map<string, Map<number, string>>>(new Map());
  const repeatCounterRef = useRef<number>(0);
  const hifzRangeCounterRef = useRef<number>(0);
  const pauseTimerRef = useRef<number | null>(null);
  const playRequestIdRef = useRef<number>(0);

  const clearPauseTimer = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }, []);

  const [audio, setAudio] = useState<AudioState>({
    isPlaying: false,
    isLoading: false,
    mode: 'ayah',
    surahId: 1,
    ayahNumber: 0,
    isBismillah: false,
    reciterId: settings.reciterId,
    currentTime: 0,
    duration: 0,
    repeatAyah: 'off',
    repeatSurah: false,
    hifzLoop: {
      enabled: false,
      startAyah: 1,
      endAyah: 7,
      repeat: 3,
      pauseSec: 0,
    },
    speed: settings.audioSpeed || 1,
    error: null,
  });

  const audioStateRef = useRef(audio);
  audioStateRef.current = audio;
  const surahsRef = useRef(surahs);
  surahsRef.current = surahs;
  const uiLangRef = useRef(settings.uiLanguage);
  uiLangRef.current = settings.uiLanguage;
  const autoNextSurahRef = useRef(settings.autoNextSurah);
  autoNextSurahRef.current = settings.autoNextSurah;

  const [sleepTimer, setSleepTimerState] = useState<SleepTimerState>({
    mode: 'off',
    minutes: 0,
    endAt: null,
  });
  const sleepTimerRef = useRef(sleepTimer);
  sleepTimerRef.current = sleepTimer;
  const sleepTimeoutRef = useRef<number | null>(null);

  const setSleepTimer = useCallback(
    (mode: SleepTimerMode, minutes = 15) => {
      if (sleepTimeoutRef.current !== null) {
        window.clearTimeout(sleepTimeoutRef.current);
        sleepTimeoutRef.current = null;
      }
      if (mode === 'off') {
        setSleepTimerState({ mode: 'off', minutes: 0, endAt: null });
        showToast(settings.uiLanguage === 'bn' ? 'স্লিপ টাইমার বন্ধ করা হয়েছে' : 'Sleep timer off');
        return;
      }
      if (mode === 'end_of_surah') {
        setSleepTimerState({ mode: 'end_of_surah', minutes: 0, endAt: null });
        showToast(
          settings.uiLanguage === 'bn'
            ? 'সূরা শেষে অডিও স্বয়ংক্রিয়ভাবে বন্ধ হবে'
            : 'Audio will pause at the end of this Surah'
        );
        return;
      }
      const safeMin = Math.max(1, Math.min(180, Math.round(minutes)));
      const endAt = Date.now() + safeMin * 60_000;
      setSleepTimerState({ mode: 'minutes', minutes: safeMin, endAt });
      sleepTimeoutRef.current = window.setTimeout(() => {
        sleepTimeoutRef.current = null;
        if (audioRef.current) audioRef.current.pause();
        setAudio((prev) => ({ ...prev, isPlaying: false }));
        setSleepTimerState({ mode: 'off', minutes: 0, endAt: null });
        showToast(
          settings.uiLanguage === 'bn'
            ? 'স্লিপ টাইমার পূর্ণ হয়েছে — অডিও বিরতি দেওয়া হয়েছে'
            : 'Sleep timer finished — playback paused'
        );
      }, safeMin * 60_000);
      showToast(
        settings.uiLanguage === 'bn'
          ? `${safeMin} মিনিট পর অডিও বন্ধ হবে`
          : `Sleep timer set for ${safeMin} min`
      );
    },
    [settings.uiLanguage, showToast]
  );

  useEffect(() => {
    return () => {
      if (sleepTimeoutRef.current !== null) window.clearTimeout(sleepTimeoutRef.current);
    };
  }, []);

  // Keep player reciter synced with Settings when idle
  useEffect(() => {
    if (!audioStateRef.current.isPlaying) {
      setAudio((prev) =>
        prev.reciterId === settings.reciterId ? prev : { ...prev, reciterId: settings.reciterId }
      );
    }
  }, [settings.reciterId]);

  const logRecentRecitation = useCallback((surahId: number, ayahNumber: number, reciterId: number) => {
    setProgress((prev) => {
      const next = {
        ...prev,
        recentRecitations: [
          { surahId, ayahNumber, reciterId, timestamp: Date.now() },
          ...prev.recentRecitations.filter((r) => !(r.surahId === surahId && r.reciterId === reciterId)),
        ].slice(0, 10),
      };
      localStore.saveProgress(next);
      return next;
    });
  }, []);

  const tryPlayCachedFullSurah = useCallback(
    async (surahId: number, reciterId: number, reqId: number): Promise<boolean> => {
      try {
        const url = await fetchFullSurahAudioUrl(surahId, reciterId);
        if (!url || reqId !== playRequestIdRef.current) return false;
        const cache = await caches.open('quran-majid-audio-v1');
        const hit = await cache.match(url);
        if (!hit || reqId !== playRequestIdRef.current) return false;
        if (!audioRef.current) audioRef.current = new Audio();
        const el = audioRef.current;
        el.src = url;
        el.playbackRate = audioStateRef.current.speed;
        await el.play();
        if (reqId !== playRequestIdRef.current) return true;
        setAudio((prev) => ({
          ...prev,
          isPlaying: true,
          isLoading: false,
          mode: 'surah',
          surahId,
          ayahNumber: 0,
          isBismillah: false,
          error: null,
        }));
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  const playAyahInternal = useCallback(
    async (
      surahId: number,
      ayahNumber: number,
      reciterOverride: number | undefined,
      mode: 'ayah' | 'surah'
    ) => {
      const reqId = ++playRequestIdRef.current;
      const reciterId = reciterOverride ?? audioStateRef.current.reciterId;
      if (!audioRef.current) audioRef.current = new Audio();
      const el = audioRef.current;

      setAudio((prev) => ({
        ...prev,
        isLoading: true,
        error: null,
        mode,
        surahId,
        ayahNumber,
        isBismillah: false,
        reciterId,
      }));

      try {
        const key = `${surahId}:${reciterId}`;
        let map = audioCacheMapRef.current.get(key);
        if (!map) {
          map = await fetchSurahAudioMap(surahId, reciterId);
          if (map.size > 0) audioCacheMapRef.current.set(key, map);
        }
        if (reqId !== playRequestIdRef.current) return;
        const url = map.get(ayahNumber) || buildDirectAyahAudioFallback(surahId, ayahNumber, reciterId);
        el.src = url;
        el.playbackRate = audioStateRef.current.speed;
        await el.play();
        if (reqId !== playRequestIdRef.current) return;
        logRecentRecitation(surahId, ayahNumber, reciterId);
        setAudio((prev) => ({ ...prev, isPlaying: true, isLoading: false, error: null }));

        // Media Session API for lock screen & notification controls
        if ('mediaSession' in navigator) {
          const surahMeta = surahsRef.current.find((s) => s.id === surahId);
          const reciterMeta = RECITERS.find((r) => r.id === reciterId);
          const disp = getDisplayAyahInfo(surahId, ayahNumber);
          navigator.mediaSession.metadata = new MediaMetadata({
            title: surahMeta
              ? `${surahMeta.nameSimple} · ${disp.isOpeningBismillah ? 'Bismillah' : `Ayah ${disp.label}`}`
              : `Surah ${disp.verseKeyLabel}`,
            artist: reciterMeta?.name || 'Quran Recitation',
            album: 'QURAN MAJID',
          });
        }
      } catch {
        if (reqId !== playRequestIdRef.current) return;
        if (mode === 'surah' && !navigator.onLine) {
          const ok = await tryPlayCachedFullSurah(surahId, reciterId, reqId);
          if (ok) return;
        }
        setAudio((prev) => ({
          ...prev,
          isPlaying: false,
          isLoading: false,
          error: 'Audio could not be played. Verify your connection or select another reciter.',
        }));
      }
    },
    [logRecentRecitation, tryPlayCachedFullSurah]
  );

  const playAyah = useCallback(
    async (surahId: number, ayahNumber: number, reciterOverride?: number) => {
      await playAyahInternal(surahId, ayahNumber, reciterOverride, 'ayah');
    },
    [playAyahInternal]
  );

  const playOpeningBismillah = useCallback(
    async (surahId: number, reciterId: number) => {
      const reqId = ++playRequestIdRef.current;
      if (!audioRef.current) audioRef.current = new Audio();
      const el = audioRef.current;

      setAudio((prev) => ({
        ...prev,
        isLoading: true,
        error: null,
        mode: 'surah',
        surahId,
        ayahNumber: 0,
        isBismillah: true,
        reciterId,
      }));

      try {
        const key = `1:${reciterId}`;
        let map = audioCacheMapRef.current.get(key);
        if (!map) {
          map = await fetchSurahAudioMap(1, reciterId);
          if (map.size > 0) audioCacheMapRef.current.set(key, map);
        }
        if (reqId !== playRequestIdRef.current) return;
        const url = map.get(1) || buildDirectAyahAudioFallback(1, 1, reciterId);
        el.src = url;
        el.playbackRate = audioStateRef.current.speed;
        await el.play();
        if (reqId !== playRequestIdRef.current) return;
        logRecentRecitation(surahId, 0, reciterId);
        setAudio((prev) => ({ ...prev, isPlaying: true, isLoading: false, error: null }));

        if ('mediaSession' in navigator) {
          const surahMeta = surahsRef.current.find((s) => s.id === surahId);
          const reciterMeta = RECITERS.find((r) => r.id === reciterId);
          navigator.mediaSession.metadata = new MediaMetadata({
            title: surahMeta ? `${surahMeta.nameSimple} · Bismillah` : `Surah ${surahId} · Bismillah`,
            artist: reciterMeta?.name || 'Quran Recitation',
            album: 'QURAN MAJID',
          });
        }
      } catch {
        if (reqId !== playRequestIdRef.current) return;
        if (!navigator.onLine) {
          const ok = await tryPlayCachedFullSurah(surahId, reciterId, reqId);
          if (ok) return;
        }
        // Gracefully proceed to Ayah 1 if Bismillah stream fails
        await playAyahInternal(surahId, 1, reciterId, 'surah');
      }
    },
    [logRecentRecitation, playAyahInternal, tryPlayCachedFullSurah]
  );

  const playSurah = useCallback(
    async (surahId: number, reciterOverride?: number) => {
      const reciterId = reciterOverride ?? audioStateRef.current.reciterId;
      repeatCounterRef.current = 0;
      // Authentically recite Bismillah before every Surah except Surah 9 (At-Tawbah).
      // Surah 1 (Al-Fatihah) already has Bismillah as canonical verse 1:1, so avoid repeating it twice.
      const surahMeta = surahsRef.current.find((s) => s.id === surahId);
      const shouldPlayBismillah =
        surahId !== 1 && surahId !== 9 && (surahMeta ? surahMeta.bismillahPre : true);
      if (shouldPlayBismillah) {
        await playOpeningBismillah(surahId, reciterId);
      } else {
        await playAyahInternal(surahId, 1, reciterId, 'surah');
      }
    },
    [playAyahInternal, playOpeningBismillah]
  );

  const togglePlayPause = useCallback(() => {
    const el = audioRef.current;
    if (!el || !el.src) {
      const st = audioStateRef.current;
      if (st.ayahNumber > 0) {
        playAyahInternal(st.surahId || 1, st.ayahNumber, st.reciterId, st.mode);
      } else {
        playSurah(st.surahId || 1, st.reciterId);
      }
      return;
    }
    if (el.paused) {
      el.play().catch(() => undefined);
      setAudio((prev) => ({ ...prev, isPlaying: true }));
    } else {
      el.pause();
      setAudio((prev) => ({ ...prev, isPlaying: false }));
    }
  }, [playAyahInternal, playSurah]);

  const stopAudio = useCallback(() => {
    clearPauseTimer();
    playRequestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setAudio((prev) => ({
      ...prev,
      isPlaying: false,
      ayahNumber: 0,
      isBismillah: false,
      currentTime: 0,
      duration: 0,
      error: null,
    }));
  }, []);

  const nextAyah = useCallback(() => {
    const st = audioStateRef.current;
    const meta = surahsRef.current.find((s) => s.id === st.surahId);
    if (st.isBismillah) {
      playAyahInternal(st.surahId, 1, st.reciterId, 'surah');
      return;
    }
    if (st.mode === 'surah' && st.ayahNumber === 0) {
      const nextS = st.surahId < 114 ? st.surahId + 1 : 1;
      playSurah(nextS, st.reciterId);
      return;
    }
    if (meta && st.ayahNumber < meta.versesCount) {
      playAyahInternal(st.surahId, st.ayahNumber + 1, st.reciterId, st.mode);
    } else if (st.surahId < 114) {
      if (st.mode === 'surah') playSurah(st.surahId + 1, st.reciterId);
      else playAyah(st.surahId + 1, 1, st.reciterId);
    }
  }, [playAyah, playAyahInternal, playSurah]);

  const prevAyah = useCallback(() => {
    const st = audioStateRef.current;
    if (st.isBismillah) {
      const prevS = st.surahId > 1 ? st.surahId - 1 : 114;
      playSurah(prevS, st.reciterId);
      return;
    }
    if (st.mode === 'surah' && st.ayahNumber === 0) {
      const prevS = st.surahId > 1 ? st.surahId - 1 : 114;
      playSurah(prevS, st.reciterId);
      return;
    }
    if (st.ayahNumber > 1) {
      playAyahInternal(st.surahId, st.ayahNumber - 1, st.reciterId, st.mode);
    } else if (st.mode === 'surah' && st.surahId !== 1 && st.surahId !== 9) {
      playOpeningBismillah(st.surahId, st.reciterId);
    } else if (st.surahId > 1) {
      const prevMeta = surahsRef.current.find((s) => s.id === st.surahId - 1);
      playAyahInternal(st.surahId - 1, prevMeta?.versesCount || 1, st.reciterId, st.mode);
    }
  }, [playAyahInternal, playOpeningBismillah, playSurah]);

  const seekAudio = useCallback((seconds: number) => {
    if (audioRef.current && Number.isFinite(seconds)) {
      audioRef.current.currentTime = seconds;
      setAudio((prev) => ({ ...prev, currentTime: seconds }));
    }
  }, []);

  const setRepeatAyah = useCallback((mode: AudioState['repeatAyah']) => {
    repeatCounterRef.current = 0;
    setAudio((prev) => ({ ...prev, repeatAyah: mode }));
  }, []);

  const setRepeatSurah = useCallback((val: boolean) => {
    setAudio((prev) => ({ ...prev, repeatSurah: val }));
  }, []);

  const setHifzLoop = useCallback((patch: Partial<HifzLoopConfig>) => {
    hifzRangeCounterRef.current = 0;
    clearPauseTimer();
    setAudio((prev) => {
      const next = { ...prev.hifzLoop, ...patch };
      if (next.startAyah > next.endAyah) {
        if (patch.startAyah !== undefined) next.endAyah = next.startAyah;
        else next.startAyah = next.endAyah;
      }
      return { ...prev, hifzLoop: next };
    });
  }, [clearPauseTimer]);

  const setAudioSpeed = useCallback(
    (speed: number) => {
      if (audioRef.current) audioRef.current.playbackRate = speed;
      setAudio((prev) => ({ ...prev, speed }));
      updateSettings({ audioSpeed: speed });
    },
    [updateSettings]
  );

  const playWordAudio = useCallback((url: string | null) => {
    if (!url) return;
    if (!wordAudioRef.current) wordAudioRef.current = new Audio();
    wordAudioRef.current.src = url;
    wordAudioRef.current.play().catch(() => undefined);
  }, []);

  // Wire audio element events once
  useEffect(() => {
    if (!audioRef.current) audioRef.current = new Audio();
    const el = audioRef.current;

    const onTime = () => {
      setAudio((prev) => ({
        ...prev,
        currentTime: el.currentTime || 0,
        duration: Number.isFinite(el.duration) ? el.duration : 0,
      }));
    };

    const onEnded = () => {
      const st = audioStateRef.current;
      // Opening Bismillah completed -> immediately begin Ayah 1 of the Surah
      if (st.isBismillah) {
        repeatCounterRef.current = 0;
        playAyahInternal(st.surahId, 1, st.reciterId, 'surah');
        return;
      }
      // Monolithic offline cached Surah MP3 fallback
      if (st.mode === 'surah' && st.ayahNumber === 0) {
        if (sleepTimerRef.current.mode === 'end_of_surah') {
          setSleepTimerState({ mode: 'off', minutes: 0, endAt: null });
          setAudio((prev) => ({ ...prev, isPlaying: false }));
          showToast(
            uiLangRef.current === 'bn'
              ? 'সূরা শেষ — স্লিপ টাইমারে অডিও বিরতি'
              : 'End of Surah — paused by sleep timer'
          );
          return;
        }
        if (st.repeatSurah) {
          el.currentTime = 0;
          el.play().catch(() => undefined);
        } else if (autoNextSurahRef.current && st.surahId < 114) {
          playSurah(st.surahId + 1, st.reciterId);
        } else {
          setAudio((prev) => ({ ...prev, isPlaying: false }));
        }
        return;
      }
      if (st.repeatAyah === 'loop') {
        el.currentTime = 0;
        el.play().catch(() => undefined);
        return;
      }
      if (st.repeatAyah === '3x' && repeatCounterRef.current < 2) {
        repeatCounterRef.current += 1;
        el.currentTime = 0;
        el.play().catch(() => undefined);
        return;
      }
      repeatCounterRef.current = 0;

      // Hifz range loop handling (startAyah -> endAyah, repeat count, optional pause gap)
      if (st.hifzLoop.enabled) {
        const meta = surahsRef.current.find((s) => s.id === st.surahId);
        const maxV = meta?.versesCount || 286;
        const startA = Math.max(1, Math.min(maxV, st.hifzLoop.startAyah));
        const endA = Math.max(startA, Math.min(maxV, st.hifzLoop.endAyah));
        const scheduleNext = (targetAyah: number) => {
          const delayMs = Math.max(0, st.hifzLoop.pauseSec * 1000);
          clearPauseTimer();
          if (delayMs > 0) {
            pauseTimerRef.current = window.setTimeout(() => {
              pauseTimerRef.current = null;
              playAyahInternal(st.surahId, targetAyah, st.reciterId, st.mode);
            }, delayMs);
          } else {
            playAyahInternal(st.surahId, targetAyah, st.reciterId, st.mode);
          }
        };

        if (st.ayahNumber < endA) {
          scheduleNext(st.ayahNumber + 1);
          return;
        }
        const canRepeat =
          st.hifzLoop.repeat === 0 || hifzRangeCounterRef.current + 1 < st.hifzLoop.repeat;
        if (canRepeat) {
          hifzRangeCounterRef.current += 1;
          scheduleNext(startA);
          return;
        }
        hifzRangeCounterRef.current = 0;
        setAudio((prev) => ({ ...prev, isPlaying: false }));
        return;
      }

      const meta = surahsRef.current.find((s) => s.id === st.surahId);
      if (meta && st.ayahNumber < meta.versesCount) {
        playAyahInternal(st.surahId, st.ayahNumber + 1, st.reciterId, st.mode);
      } else if (sleepTimerRef.current.mode === 'end_of_surah') {
        setSleepTimerState({ mode: 'off', minutes: 0, endAt: null });
        setAudio((prev) => ({ ...prev, isPlaying: false }));
        showToast(
          uiLangRef.current === 'bn'
            ? 'সূরা শেষ — স্লিপ টাইমারে অডিও বিরতি'
            : 'End of Surah — paused by sleep timer'
        );
      } else if (st.repeatSurah) {
        if (st.mode === 'surah' && st.surahId !== 1 && st.surahId !== 9) {
          playOpeningBismillah(st.surahId, st.reciterId);
        } else {
          playAyahInternal(st.surahId, 1, st.reciterId, st.mode);
        }
      } else if (autoNextSurahRef.current && st.surahId < 114) {
        if (st.mode === 'surah') playSurah(st.surahId + 1, st.reciterId);
        else playAyahInternal(st.surahId + 1, 1, st.reciterId, st.mode);
      } else {
        setAudio((prev) => ({ ...prev, isPlaying: false }));
      }
    };

    const onPause = () => setAudio((prev) => ({ ...prev, isPlaying: false }));
    const onPlay = () => setAudio((prev) => ({ ...prev, isPlaying: true }));

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('ended', onEnded);
    el.addEventListener('pause', onPause);
    el.addEventListener('play', onPlay);

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', () => el.play().catch(() => undefined));
        navigator.mediaSession.setActionHandler('pause', () => el.pause());
        navigator.mediaSession.setActionHandler('previoustrack', () => prevAyah());
        navigator.mediaSession.setActionHandler('nexttrack', () => nextAyah());
      } catch {
        // unsupported handler on older browsers
      }
    }

    return () => {
      clearPauseTimer();
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('play', onPlay);
    };
  }, [clearPauseTimer, nextAyah, playAyahInternal, playOpeningBismillah, prevAyah]);

  // Background Prayer, Sehri/Iftar & Daily Reading Alert Scheduler (checks every 30s)
  useEffect(() => {
    const enabled =
      settings.prayerAlertsEnabled || settings.sehriIftarAlertsEnabled || settings.remindersEnabled;
    if (!enabled) return;

    const tick = () => {
      if (getNotificationPermission() !== 'granted') return;
      const now = new Date();
      const tz =
        typeof settings.prayerLocation.timezoneOffsetHours === 'number'
          ? settings.prayerLocation.timezoneOffsetHours
          : -now.getTimezoneOffset() / 60;
      const shifted = new Date(now.getTime() + tz * 3600_000);
      const dayKey = `${shifted.getUTCFullYear()}-${shifted.getUTCMonth() + 1}-${shifted.getUTCDate()}`;
      const curMin = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
      const lang = settings.uiLanguage;

      const schedule = calculatePrayerTimes(
        now,
        settings.prayerLocation.lat,
        settings.prayerLocation.lng,
        settings.prayerMethod,
        settings.asrSchool,
        settings.prayerLocation.timezoneOffsetHours
      );

      const parseClockMin = (str: string) => {
        const m = str.match(/(\d{1,2}):(\d{2})/);
        if (!m) return -1;
        let h = Number(m[1]);
        const min = Number(m[2]);
        if (/pm/i.test(str) && h !== 12) h += 12;
        if (/am/i.test(str) && h === 12) h = 0;
        return h * 60 + min;
      };

      if (settings.prayerAlertsEnabled) {
        const prayers: Array<[string, string]> = [
          ['Fajr', schedule.fajr],
          ['Dhuhr', schedule.dhuhr],
          ['Asr', schedule.asr],
          ['Maghrib', schedule.maghrib],
          ['Isha', schedule.isha],
        ];
        for (const [name, timeStr] of prayers) {
          const target = parseClockMin(timeStr);
          if (target >= 0 && curMin === target) {
            const localName = localizePrayerName(name, lang);
            const localTime = localizeTime(timeStr, lang);
            maybeFireScheduledAlert(
              `${dayKey}:prayer-${name}`,
              lang === 'bn' ? `${localName} এর ওয়াক্ত হয়েছে` : `${localName} Prayer Time`,
              lang === 'bn'
                ? `${localName} শুরু হয়েছে (${localTime})`
                : `It is time for ${localName} (${localTime}).`,
              settings.alertSoundEnabled
            );
          }
        }
      }

      if (settings.sehriIftarAlertsEnabled) {
        const sehriMin = parseClockMin(schedule.sehriEnd);
        if (sehriMin >= 0 && curMin === Math.max(0, sehriMin - 10)) {
          maybeFireScheduledAlert(
            `${dayKey}:sehri-warn`,
            lang === 'bn' ? 'সাহরির শেষ সময় আসন্ন' : 'Sehri Ending Soon',
            lang === 'bn'
              ? `সাহরি শেষ হতে ১০ মিনিট বাকি (${localizeTime(schedule.sehriEnd, lang)})`
              : `10 minutes until Sehri ends (${schedule.sehriEnd}).`,
            settings.alertSoundEnabled
          );
        }
        const iftarMin = parseClockMin(schedule.iftar);
        if (iftarMin >= 0 && curMin === iftarMin) {
          maybeFireScheduledAlert(
            `${dayKey}:iftar-now`,
            lang === 'bn' ? 'ইফতারের সময় হয়েছে' : 'Iftar Time',
            lang === 'bn'
              ? `আলহামদুলিল্লাহ! ইফতারের সময় হয়েছে (${localizeTime(schedule.iftar, lang)})`
              : `It is time for Iftar (${schedule.iftar}).`,
            settings.alertSoundEnabled
          );
        }
      }

      if (settings.remindersEnabled && settings.reminderTime) {
        const [rh, rm] = settings.reminderTime.split(':').map(Number);
        const localCurMin = now.getHours() * 60 + now.getMinutes();
        if (Number.isFinite(rh) && Number.isFinite(rm) && localCurMin === rh * 60 + rm) {
          const localDay = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
          maybeFireScheduledAlert(
            `${localDay}:daily-quran`,
            lang === 'bn' ? 'কুরআন তিলাওয়াতের সময়' : 'Daily Quran Reminder',
            lang === 'bn'
              ? 'আজকের তিলাওয়াত ও অধ্যয়ন শুরু করুন।'
              : 'Take a peaceful moment for your daily Quran reading.',
            settings.alertSoundEnabled
          );
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [
    settings.prayerAlertsEnabled,
    settings.sehriIftarAlertsEnabled,
    settings.alertSoundEnabled,
    settings.remindersEnabled,
    settings.reminderTime,
    settings.prayerLocation,
    settings.prayerMethod,
    settings.asrSchool,
    settings.uiLanguage,
  ]);

  // Keep native Android Capacitor local notifications synced (no-op on web)
  useEffect(() => {
    syncNativePrayerNotifications(settings).catch(() => undefined);
  }, [settings]);

  // Android back-button / browser popstate handling
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const targetTab = (e.state as { qmTab?: AppTab } | null)?.qmTab;
      if (targetTab) {
        setActiveTabState(targetTab);
      } else {
        setActiveTabState('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Global keyboard shortcuts (Cmd/Ctrl+K or '/' -> Search, Esc -> Close modal, Space on audio tab)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditable =
        tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(target?.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === 'Escape' && searchOpen) {
        e.preventDefault();
        setSearchOpen(false);
        return;
      }
      if (isEditable) return;
      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.code === 'Space' && activeTab === 'audio' && tag !== 'button') {
        e.preventDefault();
        togglePlayPause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, searchOpen, togglePlayPause]);

  const replaceAllUserData = useCallback(() => {
    setSettings(localStore.loadSettings());
    setFolders(localStore.loadFolders());
    setBookmarks(localStore.loadBookmarks());
    setNotes(localStore.loadNotes());
    setHighlights(localStore.loadHighlights());
    setFavoriteWords(localStore.loadFavoriteWords());
    setProgress(localStore.loadProgress());
    setSavedSearch(localStore.loadSavedSearch());
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      toolsSubTab,
      setToolsSubTab,
      searchOpen,
      setSearchOpen,
      surahs,
      juzs,
      indexLoading,
      indexError,
      reloadIndex,
      readerTarget,
      learnTarget,
      openSurah,
      openPage,
      openLearn,
      settings,
      updateSettings,
      bnTranslitMap,
      importBnTranslit,
      clearBnTranslit,
      folders,
      addFolder,
      deleteFolder,
      bookmarks,
      toggleBookmark,
      isBookmarked,
      moveBookmarkFolder,
      notes,
      saveNote,
      deleteNote,
      highlights,
      setHighlight,
      favoriteWords,
      toggleFavoriteWord,
      isFavoriteWord,
      progress,
      recordReading,
      updateDailyGoal,
      toggleCompletedJuz,
      updateKhatamPlan,
      searchHistory,
      addSearchHistory,
      clearSearchHistory,
      savedSearch,
      toggleSavedSearch,
      audio,
      playAyah,
      playSurah,
      togglePlayPause,
      stopAudio,
      nextAyah,
      prevAyah,
      seekAudio,
      setRepeatAyah,
      setRepeatSurah,
      setHifzLoop,
      setAudioSpeed,
      playWordAudio,
      sleepTimer,
      setSleepTimer,
      toastMessage,
      showToast,
      replaceAllUserData,
    }),
    [
      activeTab,
      setActiveTab,
      toolsSubTab,
      searchOpen,
      surahs,
      juzs,
      indexLoading,
      indexError,
      reloadIndex,
      readerTarget,
      learnTarget,
      openSurah,
      openPage,
      openLearn,
      settings,
      updateSettings,
      bnTranslitMap,
      importBnTranslit,
      clearBnTranslit,
      folders,
      addFolder,
      deleteFolder,
      bookmarks,
      toggleBookmark,
      isBookmarked,
      moveBookmarkFolder,
      notes,
      saveNote,
      deleteNote,
      highlights,
      setHighlight,
      favoriteWords,
      toggleFavoriteWord,
      isFavoriteWord,
      progress,
      recordReading,
      updateDailyGoal,
      toggleCompletedJuz,
      updateKhatamPlan,
      searchHistory,
      addSearchHistory,
      clearSearchHistory,
      savedSearch,
      toggleSavedSearch,
      audio,
      playAyah,
      playSurah,
      togglePlayPause,
      stopAudio,
      nextAyah,
      prevAyah,
      seekAudio,
      setRepeatAyah,
      setRepeatSurah,
      setHifzLoop,
      setAudioSpeed,
      playWordAudio,
      sleepTimer,
      setSleepTimer,
      toastMessage,
      showToast,
      replaceAllUserData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
