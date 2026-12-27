import type {
  AppSettings,
  BengaliTranslationEdition,
  EnglishTranslationEdition,
  PrayerLocation,
  Reciter,
  TafsirEdition,
} from '../types/quran';

export const TOTAL_QURAN_SURAHS = 114;
export const TOTAL_QURAN_JUZ = 30;
export const TOTAL_QURAN_AYAHS = 6236;
export const TOTAL_MUSHAF_PAGES = 604;

export const BN_TRANSLATIONS: BengaliTranslationEdition[] = [
  {
    id: 'bn.taisirul',
    source: 'qurancom',
    code: 161,
    name: 'Taisirul Quran',
    nameBn: 'তাইসীরুল কুরআন',
    author: 'Tawheed Publication',
    description: 'Clear contemporary Bengali translation by Tawheed Publication.',
  },
  {
    id: 'bn.muhiuddin',
    source: 'alqurancloud',
    code: 'bn.bengali',
    name: 'Muhiuddin Khan',
    nameBn: 'মাওলানা মুহিউদ্দীন খান',
    author: 'Maulana Muhiuddin Khan',
    description: 'Widely read classic Bengali translation (AlQuran.cloud).',
  },
  {
    id: 'bn.rawai',
    source: 'qurancom',
    code: 162,
    name: 'Rawai Al-Bayan',
    nameBn: 'রাওয়াইউল বায়ান',
    author: 'Bayaan Foundation',
    description: 'Fluent Bengali translation published by Bayaan Foundation.',
  },
  {
    id: 'bn.mujibur',
    source: 'qurancom',
    code: 163,
    name: 'Sheikh Mujibur Rahman',
    nameBn: 'শেখ মুজিবুর রহমান',
    author: 'Darussalaam Publication',
    description: 'Verified Bengali translation by Darussalaam Publication.',
  },
  {
    id: 'bn.zakaria',
    source: 'qurancom',
    code: 213,
    name: 'Dr. Abu Bakr Muhammad Zakaria',
    nameBn: 'ড. আবু বকর মুহাম্মাদ যাকারিয়া',
    author: 'King Fahd Quran Complex',
    description: 'Scholarly Bengali translation from King Fahd Complex.',
  },
  {
    id: 'bn.hoque',
    source: 'alqurancloud',
    code: 'bn.hoque',
    name: 'Zohurul Hoque',
    nameBn: 'ড. জহুরুল হক',
    author: 'Dr. Zohurul Hoque',
    description: 'Verified Bengali rendering (AlQuran.cloud).',
  },
];

export const EN_TRANSLATIONS: EnglishTranslationEdition[] = [
  {
    id: 'en.sahih',
    source: 'qurancom',
    code: 20,
    name: 'Saheeh International',
    author: 'Saheeh International',
    description: 'Accurate, widely adopted contemporary English translation.',
  },
  {
    id: 'en.haleem',
    source: 'qurancom',
    code: 85,
    name: 'M.A.S. Abdel Haleem',
    author: 'Muhammad A. S. Abdel Haleem',
    description: 'Clear, modern English translation (Oxford World’s Classics).',
  },
  {
    id: 'en.usmani',
    source: 'qurancom',
    code: 84,
    name: 'Mufti Taqi Usmani',
    author: 'Mufti Taqi Usmani',
    description: 'Clear, authoritative English translation by Mufti Taqi Usmani.',
  },
  {
    id: 'en.yusufali',
    source: 'qurancom',
    code: 22,
    name: 'Abdullah Yusuf Ali',
    author: 'Abdullah Yusuf Ali',
    description: 'Classic literary English translation.',
  },
  {
    id: 'en.pickthall',
    source: 'qurancom',
    code: 19,
    name: 'Marmaduke Pickthall',
    author: 'Mohammed Marmaduke William Pickthall',
    description: 'Traditional literal English translation.',
  },
  {
    id: 'en.hilali',
    source: 'qurancom',
    code: 203,
    name: 'Al-Hilali & Khan',
    author: 'Muhammad Taqi-ud-Din al-Hilali & M. M. Khan',
    description: 'Detailed English translation with classical context.',
  },
];

export const TAFSIR_EDITIONS: TafsirEdition[] = [
  {
    slug: 'bn-tafseer-ibn-e-kaseer',
    language: 'bn',
    name: 'Tafseer Ibn Kathir',
    nameLocal: 'তাফসীর ইবনে কাছীর',
    author: 'Tawheed Publication',
    category: 'tafsir',
  },
  {
    slug: 'bn-tafsir-ahsanul-bayaan',
    language: 'bn',
    name: 'Tafsir Ahsanul Bayaan',
    nameLocal: 'তাফসীর আহসানুল বায়ান',
    author: 'Bayaan Foundation',
    category: 'tafsir',
  },
  {
    slug: 'bn-tafsir-abu-bakr-zakaria',
    language: 'bn',
    name: 'Tafsir Abu Bakr Zakaria',
    nameLocal: 'তাফসীর আবু বকর যাকারিয়া',
    author: 'King Fahd Quran Printing Complex',
    category: 'tafsir',
  },
  {
    slug: 'bn-tafisr-fathul-majid',
    language: 'bn',
    name: 'Tafsir Fathul Majid',
    nameLocal: 'তাফসীর ফাতহুল মাজীদ',
    author: 'AbdulRahman Bin Hasan Al-Alshaikh',
    category: 'tafsir',
  },
  {
    slug: 'en-tafisr-ibn-kathir',
    language: 'en',
    name: 'Tafsir Ibn Kathir (Abridged)',
    nameLocal: 'Tafsir Ibn Kathir',
    author: 'Hafiz Ibn Kathir',
    category: 'tafsir',
  },
  {
    slug: 'en-tafsir-maarif-ul-quran',
    language: 'en',
    name: 'Maarif-ul-Quran',
    nameLocal: 'Maarif-ul-Quran',
    author: 'Mufti Muhammad Shafi',
    category: 'tafsir',
  },
  {
    slug: 'en-al-jalalayn',
    language: 'en',
    name: 'Tafsir al-Jalalayn',
    nameLocal: 'Al-Jalalayn',
    author: 'Jalal al-Din al-Mahalli & al-Suyuti',
    category: 'tafsir',
  },
  {
    slug: 'en-asbab-al-nuzul-by-al-wahidi',
    language: 'en',
    name: 'Asbab al-Nuzul (Revelation Context)',
    nameLocal: 'Asbab al-Nuzul',
    author: 'Imam Al-Wahidi',
    category: 'revelation',
  },
];

export const RECITERS: Reciter[] = [
  {
    id: 7,
    name: 'Mishary Rashid Alafasy',
    nameBn: 'মিশারি রশিদ আল-আফাসি',
    style: 'Murattal',
    alquranEdition: 'ar.alafasy',
    audioBaseHint: 'Alafasy/mp3',
  },
  {
    id: 2,
    name: 'AbdulBaset AbdulSamad',
    nameBn: 'আব্দুল বাসিত আব্দুস সামাদ',
    style: 'Murattal',
    alquranEdition: 'ar.abdulbasitmurattal',
    audioBaseHint: 'AbdulBaset/Murattal/mp3',
  },
  {
    id: 6,
    name: 'Mahmoud Khalil Al-Husary',
    nameBn: 'মাহমুদ খলিল আল-হুসারি',
    style: 'Murattal',
    alquranEdition: 'ar.husary',
    audioBaseHint: 'Husary_64kbps',
  },
  {
    id: 4,
    name: 'Abu Bakr Al-Shatri',
    nameBn: 'আবু বকর আল-শাতরি',
    style: 'Murattal',
    alquranEdition: 'ar.shaatree',
    audioBaseHint: 'Shatri/mp3',
  },
  {
    id: 9,
    name: 'Mohamed Siddiq Al-Minshawi',
    nameBn: 'মুহাম্মাদ সিদ্দিক আল-মিনশাবি',
    style: 'Murattal',
    alquranEdition: 'ar.minshawi',
    audioBaseHint: 'Minshawi/Murattal/mp3',
  },
];

export const FEATURED_SURAH_IDS = [1, 2, 18, 36, 55, 56, 67, 112];

export const DAILY_AYAH_POOL: Array<{ surah: number; ayah: number }> = [
  { surah: 2, ayah: 255 },
  { surah: 94, ayah: 6 },
  { surah: 13, ayah: 28 },
  { surah: 2, ayah: 286 },
  { surah: 39, ayah: 53 },
  { surah: 65, ayah: 3 },
  { surah: 2, ayah: 152 },
  { surah: 3, ayah: 139 },
  { surah: 55, ayah: 13 },
  { surah: 3, ayah: 173 },
  { surah: 24, ayah: 35 },
  { surah: 16, ayah: 97 },
  { surah: 29, ayah: 69 },
  { surah: 40, ayah: 60 },
  { surah: 93, ayah: 5 },
  { surah: 2, ayah: 186 },
  { surah: 31, ayah: 17 },
  { surah: 49, ayah: 13 },
  { surah: 14, ayah: 7 },
  { surah: 67, ayah: 2 },
  { surah: 1, ayah: 5 },
  { surah: 112, ayah: 1 },
  { surah: 103, ayah: 2 },
  { surah: 21, ayah: 87 },
];

export const PRESET_CITIES: PrayerLocation[] = [
  { name: 'Dhaka, Bangladesh', lat: 23.8103, lng: 90.4125, timezoneOffsetHours: 6, source: 'preset' },
  { name: 'Chattogram, Bangladesh', lat: 22.3569, lng: 91.7832, timezoneOffsetHours: 6, source: 'preset' },
  { name: 'Sylhet, Bangladesh', lat: 24.8949, lng: 91.8687, timezoneOffsetHours: 6, source: 'preset' },
  { name: 'Rajshahi, Bangladesh', lat: 24.3745, lng: 88.6042, timezoneOffsetHours: 6, source: 'preset' },
  { name: 'Khulna, Bangladesh', lat: 22.8456, lng: 89.5403, timezoneOffsetHours: 6, source: 'preset' },
  { name: 'Barishal, Bangladesh', lat: 22.701, lng: 90.3535, timezoneOffsetHours: 6, source: 'preset' },
  { name: 'Rangpur, Bangladesh', lat: 25.7439, lng: 89.2752, timezoneOffsetHours: 6, source: 'preset' },
  { name: 'Mymensingh, Bangladesh', lat: 24.7471, lng: 90.4203, timezoneOffsetHours: 6, source: 'preset' },
  { name: 'Makkah, Saudi Arabia', lat: 21.4225, lng: 39.8262, timezoneOffsetHours: 3, source: 'preset' },
  { name: 'Madinah, Saudi Arabia', lat: 24.4672, lng: 39.6112, timezoneOffsetHours: 3, source: 'preset' },
  { name: 'Kolkata, India', lat: 22.5726, lng: 88.3639, timezoneOffsetHours: 5.5, source: 'preset' },
  { name: 'Kuala Lumpur, Malaysia', lat: 3.139, lng: 101.6869, timezoneOffsetHours: 8, source: 'preset' },
  { name: 'Istanbul, Türkiye', lat: 41.0082, lng: 28.9784, timezoneOffsetHours: 3, source: 'preset' },
  { name: 'London, United Kingdom', lat: 51.5072, lng: -0.1276, timezoneOffsetHours: 0, source: 'preset' },
  { name: 'New York, USA', lat: 40.7128, lng: -74.006, timezoneOffsetHours: -5, source: 'preset' },
  { name: 'Cairo, Egypt', lat: 30.0444, lng: 31.2357, timezoneOffsetHours: 2, source: 'preset' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  uiLanguage: 'en',
  theme: 'light',
  arabicFont: 'indopak',
  arabicFontSize: 30,
  bengaliFontSize: 17,
  englishFontSize: 15,
  languageMode: 'ar-bn-en',
  showTransliteration: true,
  showInlineWordByWord: false,
  readerLayout: 'verse',
  bnEditionId: 'bn.taisirul',
  enEditionId: 'en.sahih',
  tafsirSlug: 'bn-tafseer-ibn-e-kaseer',
  reciterId: 7,
  audioSpeed: 1,
  audioMode: 'ayah',
  wakeLockEnabled: false,
  remindersEnabled: false,
  reminderTime: '06:00',
  prayerMethod: 'karachi',
  asrSchool: 'hanafi',
  prayerLocation: PRESET_CITIES[0],
  hijriAdjustmentDays: -1,
  hasCustomBnTranslit: false,
  bnTranslitSourceName: '',
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

export function toBengaliDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function formatNumber(n: number | string, lang: 'en' | 'bn' | 'ar'): string {
  if (lang === 'bn') return toBengaliDigits(n);
  if (lang === 'ar') return toArabicDigits(n);
  return String(n);
}

export function getArabicFontClass(font: AppSettings['arabicFont']): string {
  if (font === 'indopak') return 'font-quran-indopak';
  if (font === 'amiri') return 'font-quran-amiri';
  if (font === 'scheherazade') return 'font-quran-scheherazade';
  return 'font-quran-uthmani';
}

export function getDisplayArabicText(
  ayah: { textUthmani: string; textIndopak?: string },
  font: AppSettings['arabicFont']
): string {
  if (font === 'indopak' && ayah.textIndopak) return ayah.textIndopak;
  return ayah.textUthmani;
}

export interface DisplayAyahInfo {
  isOpeningBismillah: boolean;
  label: string;
  arabicLabel: string;
  shortNum: number;
  isCombined67: boolean;
  verseKeyLabel: string;
}

/**
 * Display ayah numbering matching the Indo-Pak / Hanafi Mushaf convention where
 * Bismillah is an unnumbered opening invocation across all Surahs:
 * - Surahs 2–114: unchanged (already start at 1 after Bismillah; Surah 9 has no Bismillah).
 * - Surah 1 (Al-Fatihah):
 *   - API 1:1 (Bismillah) → unnumbered opening invocation
 *   - API 1:2..1:6 → Ayah 1..5 (verseKeyLabel "1:1".."1:5")
 *   - API 1:7 → Ayah 6–7 (verseKeyLabel "1:6–7", both ayahs combined in Hafs API)
 * Canonical API keys (`ayah.ayahNumber` / `ayah.verseKey`) remain untouched for audio,
 * Tafsir, bookmarks, notes, highlights, and offline storage integrity.
 */
export function getDisplayAyahInfo(surahId: number, ayahNumber: number): DisplayAyahInfo {
  if (surahId === 1) {
    if (ayahNumber === 1) {
      return {
        isOpeningBismillah: true,
        label: '',
        arabicLabel: '',
        shortNum: 0,
        isCombined67: false,
        verseKeyLabel: 'Bismillah',
      };
    }
    if (ayahNumber === 7) {
      return {
        isOpeningBismillah: false,
        label: '6–7',
        arabicLabel: `${toArabicDigits(6)}–${toArabicDigits(7)}`,
        shortNum: 6,
        isCombined67: true,
        verseKeyLabel: '1:6–7',
      };
    }
    const n = Math.max(1, ayahNumber - 1);
    return {
      isOpeningBismillah: false,
      label: String(n),
      arabicLabel: toArabicDigits(n),
      shortNum: n,
      isCombined67: false,
      verseKeyLabel: `1:${n}`,
    };
  }
  return {
    isOpeningBismillah: false,
    label: String(ayahNumber),
    arabicLabel: toArabicDigits(ayahNumber),
    shortNum: ayahNumber,
    isCombined67: false,
    verseKeyLabel: `${surahId}:${ayahNumber}`,
  };
}

/**
 * Locate the classical Indo-Pak / Hanafi ayah-6 pause after "عَلَيْهِمْ" inside
 * canonical Hafs Surah 1:7 solely for rendering inline markers (٦) and (٧) in
 * continuous Mushaf view without altering any underlying Arabic text string.
 */
export function splitFatihahLastAyahForMushaf(text: string): [string, string] | null {
  if (!text) return null;
  const idx = text.indexOf('غَ');
  if (idx > 0) {
    const first = text.slice(0, idx).trim();
    const second = text.slice(idx).trim();
    if (first && second) return [first, second];
  }
  return null;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function pad3(n: number): string {
  return String(n).padStart(3, '0');
}
