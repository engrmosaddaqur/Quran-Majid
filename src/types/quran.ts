export type AppTab =
  | 'home'
  | 'quran'
  | 'learn'
  | 'audio'
  | 'bookmarks'
  | 'tools'
  | 'settings';

export type UILanguage = 'en' | 'bn' | 'ar';
export type ReadingTheme = 'light' | 'dark' | 'sepia';
export type ArabicFont = 'indopak' | 'uthmani' | 'amiri' | 'scheherazade';
export type LanguageDisplayMode = 'ar' | 'ar-bn' | 'ar-en' | 'ar-bn-en';
export type ReaderLayoutMode = 'verse' | 'mushaf' | 'page';
export type HighlightColor = 'emerald' | 'gold' | 'teal';

export interface SurahSummary {
  id: number;
  nameArabic: string;
  nameSimple: string;
  nameComplex: string;
  nameEnglishMeaning: string;
  nameBengali: string;
  revelationPlace: 'makkah' | 'madinah';
  revelationOrder: number;
  bismillahPre: boolean;
  versesCount: number;
  pages: [number, number];
}

export interface JuzSummary {
  id: number;
  juzNumber: number;
  verseMapping: Record<string, string>;
  firstVerseId: number;
  lastVerseId: number;
  versesCount: number;
}

export interface AyahWord {
  id: number;
  position: number;
  textUthmani: string;
  charType: 'word' | 'end';
  meaningBn: string;
  meaningEn: string;
  transliteration: string;
  audioUrl: string | null;
}

export interface AyahData {
  surahId: number;
  ayahNumber: number;
  globalAyahId: number;
  verseKey: string; // e.g., "1:1"
  textUthmani: string;
  textIndopak?: string;
  textTajweed?: string;
  translationBn: string;
  translationEn: string;
  transliterationEn: string;
  juzNumber: number;
  hizbNumber: number;
  rukuNumber: number;
  pageNumber: number;
  sajdahNumber: number | null;
  audioUrl?: string;
  bnEditionId: string;
  enEditionId: string;
}

export interface SurahCacheRecord {
  surahId: number;
  bnEditionId: string;
  enEditionId: string;
  fetchedAt: number;
  ayahs: AyahData[];
}

export interface WordsCacheRecord {
  surahId: number;
  fetchedAt: number;
  byVerseKey: Record<string, AyahWord[]>;
}

export interface TafsirEntry {
  ayah: number;
  surah: number;
  text: string;
}

export interface TafsirCacheRecord {
  key: string; // `${slug}:${surahId}`
  slug: string;
  surahId: number;
  fetchedAt: number;
  entries: TafsirEntry[];
}

export interface BengaliTranslationEdition {
  id: string;
  source: 'qurancom' | 'alqurancloud';
  code: string | number;
  name: string;
  nameBn: string;
  author: string;
  description: string;
}

export interface EnglishTranslationEdition {
  id: string;
  source: 'qurancom' | 'alqurancloud';
  code: string | number;
  name: string;
  author: string;
  description: string;
}

export interface TafsirEdition {
  slug: string;
  language: 'bn' | 'en';
  name: string;
  nameLocal: string;
  author: string;
  category: 'tafsir' | 'revelation';
}

export interface Reciter {
  id: number;
  name: string;
  nameBn: string;
  style: string;
  alquranEdition: string;
  audioBaseHint: string;
}

export interface BookmarkFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface BookmarkItem {
  id: string;
  verseKey: string;
  surahId: number;
  ayahNumber: number;
  folderId: string;
  snippetAr: string;
  snippetTr: string;
  createdAt: number;
}

export interface AyahNote {
  verseKey: string;
  surahId: number;
  ayahNumber: number;
  content: string;
  updatedAt: number;
}

export interface AyahHighlight {
  verseKey: string;
  surahId: number;
  ayahNumber: number;
  color: HighlightColor;
  updatedAt: number;
}

export interface FavoriteWord {
  id: string; // `${verseKey}:${position}`
  verseKey: string;
  surahId: number;
  ayahNumber: number;
  textUthmani: string;
  meaningBn: string;
  meaningEn: string;
  transliteration: string;
  audioUrl: string | null;
  savedAt: number;
}

export interface SearchHistoryItem {
  query: string;
  scope: 'all' | 'bn' | 'en' | 'ar';
  timestamp: number;
}

export interface SavedSearchResult {
  verseKey: string;
  surahId: number;
  ayahNumber: number;
  text: string;
  edition: string;
  savedAt: number;
}

export interface ReadingHistoryItem {
  surahId: number;
  ayahNumber: number;
  timestamp: number;
}

export interface RecentRecitation {
  surahId: number;
  ayahNumber: number;
  reciterId: number;
  timestamp: number;
}

export interface KhatamPlan {
  targetDays: number;
  startDate: string; // YYYY-MM-DD
  enabled: boolean;
}

export interface ReadingProgress {
  lastSurahId: number;
  lastAyahNumber: number;
  lastReadAt: number;
  dailyGoalAyahs: number;
  todayDate: string; // YYYY-MM-DD
  todayAyahsRead: number;
  dailyLog: Record<string, number>; // YYYY-MM-DD -> count
  streakDays: number;
  longestStreak: number;
  completedJuz: number[];
  readVerseKeys: string[]; // unique count capped carefully for local storage
  recentSurahs: ReadingHistoryItem[];
  recentRecitations: RecentRecitation[];
  khatamPlan: KhatamPlan;
}

export type PrayerCalcMethod = 'karachi' | 'mwl' | 'isna' | 'egypt' | 'umm_al_qura';
export type AsrSchool = 'hanafi' | 'shafi';

export interface PrayerLocation {
  name: string;
  lat: number;
  lng: number;
  timezoneOffsetHours?: number;
  source: 'preset' | 'gps' | 'custom';
}

export interface AppSettings {
  uiLanguage: UILanguage;
  theme: ReadingTheme;
  arabicFont: ArabicFont;
  arabicFontSize: number; // px
  bengaliFontSize: number; // px
  englishFontSize: number; // px
  languageMode: LanguageDisplayMode;
  showTransliteration: boolean;
  showInlineWordByWord: boolean;
  showTajweed: boolean;
  hifzTestMode: boolean;
  readerLayout: ReaderLayoutMode;
  bnEditionId: string;
  enEditionId: string;
  tafsirSlug: string;
  reciterId: number;
  audioSpeed: number;
  audioMode: 'ayah' | 'surah';
  wakeLockEnabled: boolean;
  remindersEnabled: boolean;
  reminderTime: string; // HH:mm
  prayerAlertsEnabled: boolean;
  sehriIftarAlertsEnabled: boolean;
  alertSoundEnabled: boolean;
  autoFollowAudio: boolean;
  autoNextSurah: boolean;
  highContrast: boolean;
  lineSpacingScale: number; // 1.0 - 1.5
  prayerMethod: PrayerCalcMethod;
  asrSchool: AsrSchool;
  prayerLocation: PrayerLocation;
  hijriAdjustmentDays: number;
  hasCustomBnTranslit: boolean;
  bnTranslitSourceName: string;
}

export interface IntegrityReport {
  checkedAt: number;
  surahCount: number;
  juzCount: number;
  totalAyahsSum: number;
  expectedAyahs: number;
  missingSurahIds: number[];
  duplicateSurahIds: number[];
  cachedSurahsCount: number;
  alignmentErrors: string[];
  passed: boolean;
}
