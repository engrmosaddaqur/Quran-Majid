import { DEFAULT_SETTINGS, getTodayISO } from './catalog';
import type {
  AppSettings,
  AyahHighlight,
  AyahNote,
  BookmarkFolder,
  BookmarkItem,
  FavoriteWord,
  ReadingProgress,
  SavedSearchResult,
  SearchHistoryItem,
} from '../types/quran';

const KEYS = {
  settings: 'qm_settings_v1',
  folders: 'qm_bookmark_folders_v1',
  bookmarks: 'qm_bookmarks_v1',
  notes: 'qm_notes_v1',
  highlights: 'qm_highlights_v1',
  favoriteWords: 'qm_fav_words_v1',
  progress: 'qm_progress_v1',
  searchHistory: 'qm_search_history_v1',
  savedSearch: 'qm_saved_search_v1',
} as const;

export const DEFAULT_FOLDERS: BookmarkFolder[] = [
  { id: 'favorites', name: 'Favorites', createdAt: 1 },
  { id: 'memorization', name: 'Memorization (Hifz)', createdAt: 2 },
  { id: 'reflection', name: 'Daily Reflection', createdAt: 3 },
];

export function defaultProgress(): ReadingProgress {
  const today = getTodayISO();
  return {
    lastSurahId: 1,
    lastAyahNumber: 1,
    lastReadAt: Date.now(),
    dailyGoalAyahs: 20,
    todayDate: today,
    todayAyahsRead: 0,
    dailyLog: {},
    streakDays: 0,
    longestStreak: 0,
    completedJuz: [],
    readVerseKeys: [],
    recentSurahs: [],
    recentRecitations: [],
    khatamPlan: {
      targetDays: 30,
      startDate: today,
      enabled: true,
    },
  };
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}



const INDOPAK_MIGRATED_KEY = 'qm_indopak_default_v1';
const IFB_HIJRI_MIGRATED_KEY = 'qm_ifb_hijri_default_v1';

export const localStore = {
  loadSettings: (): AppSettings => {
    const saved = safeRead<Partial<AppSettings>>(KEYS.settings, {});
    const merged: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...saved,
    };
    if (merged.enEditionId === 'en.clear') {
      merged.enEditionId = 'en.sahih';
    }
    try {
      let dirty = false;
      if (!localStorage.getItem(INDOPAK_MIGRATED_KEY)) {
        merged.arabicFont = 'indopak';
        localStorage.setItem(INDOPAK_MIGRATED_KEY, '1');
        dirty = true;
      }
      if (!localStorage.getItem(IFB_HIJRI_MIGRATED_KEY)) {
        merged.hijriAdjustmentDays = -1;
        localStorage.setItem(IFB_HIJRI_MIGRATED_KEY, '1');
        dirty = true;
      }
      if (dirty) {
        safeWrite(KEYS.settings, merged);
      }
    } catch {
      // ignore storage access issues
    }
    return merged;
  },
  saveSettings: (s: AppSettings) => safeWrite(KEYS.settings, s),

  loadFolders: (): BookmarkFolder[] => {
    const loaded = safeRead<BookmarkFolder[]>(KEYS.folders, []);
    return loaded.length > 0 ? loaded : DEFAULT_FOLDERS;
  },
  saveFolders: (f: BookmarkFolder[]) => safeWrite(KEYS.folders, f),

  loadBookmarks: (): BookmarkItem[] => safeRead<BookmarkItem[]>(KEYS.bookmarks, []),
  saveBookmarks: (b: BookmarkItem[]) => safeWrite(KEYS.bookmarks, b),

  loadNotes: (): Record<string, AyahNote> => safeRead<Record<string, AyahNote>>(KEYS.notes, {}),
  saveNotes: (n: Record<string, AyahNote>) => safeWrite(KEYS.notes, n),

  loadHighlights: (): Record<string, AyahHighlight> =>
    safeRead<Record<string, AyahHighlight>>(KEYS.highlights, {}),
  saveHighlights: (h: Record<string, AyahHighlight>) => safeWrite(KEYS.highlights, h),

  loadFavoriteWords: (): FavoriteWord[] => safeRead<FavoriteWord[]>(KEYS.favoriteWords, []),
  saveFavoriteWords: (w: FavoriteWord[]) => safeWrite(KEYS.favoriteWords, w),

  loadProgress: (): ReadingProgress => {
    const loaded = {
      ...defaultProgress(),
      ...safeRead<Partial<ReadingProgress>>(KEYS.progress, {}),
    };
    const today = getTodayISO();
    if (loaded.todayDate !== today) {
      loaded.todayDate = today;
      loaded.todayAyahsRead = loaded.dailyLog[today] || 0;
    }
    return loaded;
  },
  saveProgress: (p: ReadingProgress) => safeWrite(KEYS.progress, p),

  loadSearchHistory: (): SearchHistoryItem[] =>
    safeRead<SearchHistoryItem[]>(KEYS.searchHistory, []),
  saveSearchHistory: (h: SearchHistoryItem[]) => safeWrite(KEYS.searchHistory, h.slice(0, 20)),

  loadSavedSearch: (): SavedSearchResult[] => safeRead<SavedSearchResult[]>(KEYS.savedSearch, []),
  saveSavedSearch: (s: SavedSearchResult[]) => safeWrite(KEYS.savedSearch, s),

  exportBackup(): string {
    return JSON.stringify(
      {
        app: 'QURAN MAJID',
        version: '1.1.0',
        exportedAt: new Date().toISOString(),
        settings: localStore.loadSettings(),
        folders: localStore.loadFolders(),
        bookmarks: localStore.loadBookmarks(),
        notes: localStore.loadNotes(),
        highlights: localStore.loadHighlights(),
        favoriteWords: localStore.loadFavoriteWords(),
        progress: localStore.loadProgress(),
        savedSearch: localStore.loadSavedSearch(),
        hifzTracker: safeRead<Record<string, unknown>>('qm_hifz_tracker_v1', {}),
        adhkarState: safeRead<Record<string, unknown> | null>('qm_adhkar_state_v1', null),
        tasbihState: safeRead<Record<string, unknown> | null>('qm_tasbih_state_v1', null),
        habitLog: safeRead<Record<string, unknown>>('qm_habits_v1', {}),
        audioPlaylists: safeRead<unknown[]>('qm_audio_playlists_v1', []),
      },
      null,
      2
    );
  },

  importBackup(jsonText: string): boolean {
    try {
      const data = JSON.parse(jsonText);
      if (data.settings) localStore.saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      if (Array.isArray(data.folders)) localStore.saveFolders(data.folders);
      if (Array.isArray(data.bookmarks)) localStore.saveBookmarks(data.bookmarks);
      if (data.notes && typeof data.notes === 'object') localStore.saveNotes(data.notes);
      if (data.highlights && typeof data.highlights === 'object')
        localStore.saveHighlights(data.highlights);
      if (Array.isArray(data.favoriteWords)) localStore.saveFavoriteWords(data.favoriteWords);
      if (data.progress) localStore.saveProgress({ ...defaultProgress(), ...data.progress });
      if (Array.isArray(data.savedSearch)) localStore.saveSavedSearch(data.savedSearch);
      if (data.hifzTracker && typeof data.hifzTracker === 'object' && !Array.isArray(data.hifzTracker)) {
        safeWrite('qm_hifz_tracker_v1', data.hifzTracker);
      }
      if (data.adhkarState && typeof data.adhkarState === 'object' && !Array.isArray(data.adhkarState)) {
        safeWrite('qm_adhkar_state_v1', data.adhkarState);
      }
      if (data.tasbihState && typeof data.tasbihState === 'object' && !Array.isArray(data.tasbihState)) {
        safeWrite('qm_tasbih_state_v1', data.tasbihState);
      }
      if (data.habitLog && typeof data.habitLog === 'object' && !Array.isArray(data.habitLog)) {
        safeWrite('qm_habits_v1', data.habitLog);
      }
      if (Array.isArray(data.audioPlaylists)) {
        safeWrite('qm_audio_playlists_v1', data.audioPlaylists);
      }
      return true;
    } catch {
      return false;
    }
  },
};

export function computeStreak(dailyLog: Record<string, number>): number {
  let streak = 0;
  const cursor = new Date();
  const todayKey = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
  if (!dailyLog[todayKey]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (true) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if ((dailyLog[key] || 0) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
    if (streak > 3650) break;
  }
  return streak;
}
