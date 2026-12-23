import type { UILanguage } from '../types/quran';

export interface Translations {
  appName: string;
  greeting: string;
  navHome: string;
  navQuran: string;
  navLearn: string;
  navAudio: string;
  navBookmarks: string;
  navTools: string;
  navSettings: string;
  search: string;
  continueReading: string;
  resumeReading: string;
  startReading: string;
  dailyAyah: string;
  dailyGoal: string;
  streak: string;
  surahs: string;
  juz: string;
  pages: string;
  ayahs: string;
  makki: string;
  madani: string;
  prayerTimes: string;
  qibla: string;
  tafsir: string;
  wordByWord: string;
  transliterationDisclaimer: string;
  transliterationDisclaimerBn: string;
  offlineReady: string;
  allSurahs: string;
  browseJuz: string;
  openReader: string;
  listenSurah: string;
}

const STRINGS: Record<UILanguage, Translations> = {
  en: {
    appName: 'QURAN MAJID',
    greeting: 'Assalamu Alaikum',
    navHome: 'Home',
    navQuran: 'Quran',
    navLearn: 'Learn',
    navAudio: 'Audio',
    navBookmarks: 'Saved',
    navTools: 'Tools',
    navSettings: 'Settings',
    search: 'Search',
    continueReading: 'Continue Reading',
    resumeReading: 'Resume Reading',
    startReading: 'Start Reading',
    dailyAyah: 'Daily Ayah',
    dailyGoal: 'Daily Goal',
    streak: 'Streak',
    surahs: 'Surahs',
    juz: 'Juz',
    pages: 'Pages',
    ayahs: 'Ayahs',
    makki: 'Makki',
    madani: 'Madani',
    prayerTimes: 'Prayer Times',
    qibla: 'Qibla Direction',
    tafsir: 'Tafsir',
    wordByWord: 'Word-by-Word',
    transliterationDisclaimer:
      'Approximate reading aid only — transliteration cannot fully represent Arabic articulation points (Makharij) or Tajweed rules.',
    transliterationDisclaimerBn:
      'বাংলা/ইংরেজি উচ্চারণ কেবল সহায়ক নির্দেশিকা; এটি আরবি মাখরাজ ও তাজবীদের বিকল্প নয়।',
    offlineReady: 'Offline Available',
    allSurahs: 'All 114 Surahs',
    browseJuz: 'All 30 Juz',
    openReader: 'Open in Reader',
    listenSurah: 'Listen to Surah',
  },
  bn: {
    appName: 'কুরআন মাজীদ',
    greeting: 'আসসালামু আলাইকুম',
    navHome: 'হোম',
    navQuran: 'কুরআন',
    navLearn: 'শিখুন',
    navAudio: 'অডিও',
    navBookmarks: 'সংরক্ষিত',
    navTools: 'টুলস',
    navSettings: 'সেটিংস',
    search: 'খুঁজুন',
    continueReading: 'পড়া চালিয়ে যান',
    resumeReading: 'যেখানে শেষ করেছিলেন',
    startReading: 'পড়া শুরু করুন',
    dailyAyah: 'আজকের আয়াত',
    dailyGoal: 'দৈনিক লক্ষ্য',
    streak: 'ধারাবাহিকতা',
    surahs: 'সূরা',
    juz: 'পারা',
    pages: 'পৃষ্ঠা',
    ayahs: 'আয়াত',
    makki: 'মাক্কী',
    madani: 'মাদানী',
    prayerTimes: 'নামাজের সময়সূচী',
    qibla: 'কিবলার দিক',
    tafsir: 'তাফসীর',
    wordByWord: 'শব্দে শব্দে অর্থ',
    transliterationDisclaimer:
      'উচ্চারণ কেবল আনুমানিক পড়ার সহায়িকা — এটি আরবি মাখরাজ ও তাজবীদের পূর্ণ বিকল্প নয়।',
    transliterationDisclaimerBn:
      'বাংলা উচ্চারণ আরবি মাখরাজ ও তাজবীদের বিকল্প নয়।',
    offlineReady: 'অফলাইনে সংরক্ষিত',
    allSurahs: '১১৪টি সূরা',
    browseJuz: '৩০টি পারা',
    openReader: 'রিডারে খুলুন',
    listenSurah: 'সূরা তিলাওয়াত শুনুন',
  },
  ar: {
    appName: 'القرآن المجيد',
    greeting: 'السلام عليكم',
    navHome: 'الرئيسية',
    navQuran: 'القرآن',
    navLearn: 'تعلّم',
    navAudio: 'الصوتيات',
    navBookmarks: 'المحفوظات',
    navTools: 'الأدوات',
    navSettings: 'الإعدادات',
    search: 'بحث',
    continueReading: 'متابعة القراءة',
    resumeReading: 'استئناف القراءة',
    startReading: 'ابدأ القراءة',
    dailyAyah: 'آية اليوم',
    dailyGoal: 'الهدف اليومي',
    streak: 'المواظبة',
    surahs: 'السور',
    juz: 'الأجزاء',
    pages: 'الصفحات',
    ayahs: 'آيات',
    makki: 'مكية',
    madani: 'مدنية',
    prayerTimes: 'أوقات الصلاة',
    qibla: 'اتجاه القبلة',
    tafsir: 'التفسير',
    wordByWord: 'كلمة بكلمة',
    transliterationDisclaimer:
      'النطق الحرفي أداة مساعدة تقريبية فقط ولا يُغني عن تعلم المخارج وأحكام التجويد.',
    transliterationDisclaimerBn:
      'বাংলা উচ্চারণ আরবি মাখরাজ ও তাজবীদের বিকল্প নয়।',
    offlineReady: 'متاح دون اتصال',
    allSurahs: 'جميع السور (١١٤)',
    browseJuz: 'الأجزاء (٣٠)',
    openReader: 'افتح في القارئ',
    listenSurah: 'الاستماع للسورة',
  },
};

export function t(lang: UILanguage): Translations {
  return STRINGS[lang] || STRINGS.en;
}
