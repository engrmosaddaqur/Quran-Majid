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
  // Extended UI chrome strings
  quickJump: string;
  ummAlQuraNote: string;
  ofLabel: string;
  pageLabel: string;
  quranJourney: string;
  ayahsExplored: string;
  qiblaAndSchedule: string;
  nextLabel: string;
  inPrefix: string;
  afterSuffix: string;
  dayProgress: string;
  qiblaShort: string;
  toKaaba: string;
  kmUnit: string;
  ayahsToday: string;
  bestStreak: string;
  dayUnit: string;
  daysUnit: string;
  juzCompleted: string;
  pagesPerDayPlan: string;
  savedBookmarks: string;
  versesUnit: string;
  manageFolders: string;
  chapters114: string;
  parts30: string;
  bnEnGloss: string;
  tafsirSub: string;
  verifiedQaris: string;
  notesAndPlanners: string;
  listen: string;
  loadingVerse: string;
  offlineVerseHint: string;
  essentialSurahs: string;
  essentialSurahsSub: string;
  viewAll114: string;
  bismillahLabel: string;
  versionLabel: string;
  developerLabel: string;
  prayerAndQibla: string;
  sourcesAndPrivacy: string;
  offlineModeNotice: string;
  allLabel: string;
  fullSurahRecitation: string;
  nowReciting: string;
  nowSelected: string;
  playingLive: string;
  pausedLabel: string;
  playLabel: string;
  pauseLabel: string;
  indexLabel: string;
  displayLabel: string;
  bookmarkLabel: string;
  manageNotesLabel: string;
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
    quickJump: 'Quick Jump',
    ummAlQuraNote: 'Umm al-Qura calendar (may vary by local moon sighting)',
    ofLabel: 'of',
    pageLabel: 'Page',
    quranJourney: 'Quran Journey',
    ayahsExplored: 'ayahs explored',
    qiblaAndSchedule: 'Qibla & Schedule',
    nextLabel: 'Next',
    inPrefix: 'in',
    afterSuffix: '',
    dayProgress: 'Day Progress',
    qiblaShort: 'Qibla',
    toKaaba: 'to Kaaba',
    kmUnit: 'km',
    ayahsToday: 'ayahs today',
    bestStreak: 'Best streak',
    dayUnit: 'day',
    daysUnit: 'days',
    juzCompleted: 'Juz Completed',
    pagesPerDayPlan: 'pages/day plan',
    savedBookmarks: 'Saved Bookmarks',
    versesUnit: 'verses',
    manageFolders: 'Manage folders →',
    chapters114: '114 Chapters',
    parts30: '30 Parts',
    bnEnGloss: 'BN & EN gloss',
    tafsirSub: 'Ibn Kathir & more',
    verifiedQaris: '5 Verified Qaris',
    notesAndPlanners: 'Notes & Planners',
    listen: 'Listen',
    loadingVerse: 'Loading verified verse…',
    offlineVerseHint: 'Connect to the internet once to cache today’s verse from Quran.com.',
    essentialSurahs: 'Essential Surahs',
    essentialSurahsSub: 'Frequently recited chapters with Arabic, Bengali, and English',
    viewAll114: 'View all 114',
    bismillahLabel: 'Bismillah',
    versionLabel: 'Version 1.0.0',
    developerLabel: 'Developer: Mosaddaq',
    prayerAndQibla: 'Prayer & Qibla',
    sourcesAndPrivacy: 'Sources & Privacy',
    offlineModeNotice: 'Offline Mode — reading from local cache',
    allLabel: 'All',
    fullSurahRecitation: 'Full Surah Recitation',
    nowReciting: 'Now Reciting',
    nowSelected: 'Now Selected',
    playingLive: 'Playing live',
    pausedLabel: 'Paused',
    playLabel: 'Play',
    pauseLabel: 'Pause',
    indexLabel: 'Index',
    displayLabel: 'Display',
    bookmarkLabel: 'Bookmark',
    manageNotesLabel: 'Notes',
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
    quickJump: 'দ্রুত যান',
    ummAlQuraNote: 'উম্মুল কুরা ক্যালেন্ডার (স্থানীয় চাঁদ দেখার ওপর নির্ভরশীল)',
    ofLabel: '/',
    pageLabel: 'পৃষ্ঠা',
    quranJourney: 'কুরআন পাঠের অগ্রগতি',
    ayahsExplored: 'আয়াত পড়া হয়েছে',
    qiblaAndSchedule: 'কিবলা ও সময়সূচী',
    nextLabel: 'পরবর্তী',
    inPrefix: '',
    afterSuffix: 'পর',
    dayProgress: 'দিনের অগ্রগতি',
    qiblaShort: 'কিবলা',
    toKaaba: 'কাবা শরীফের দূরত্ব',
    kmUnit: 'কি.মি.',
    ayahsToday: 'আজকের আয়াত',
    bestStreak: 'সর্বোচ্চ ধারাবাহিকতা',
    dayUnit: 'দিন',
    daysUnit: 'দিন',
    juzCompleted: 'সম্পন্ন পারা',
    pagesPerDayPlan: 'পৃষ্ঠা/দিন পরিকল্পনা',
    savedBookmarks: 'সংরক্ষিত বুকমার্ক',
    versesUnit: 'আয়াত',
    manageFolders: 'ফোল্ডার দেখুন →',
    chapters114: '১১৪টি সূরা',
    parts30: '৩০টি পারা',
    bnEnGloss: 'বাংলা ও ইংরেজি অর্থ',
    tafsirSub: 'ইবনে কাছীর ও অন্যান্য',
    verifiedQaris: '৫ জন প্রখ্যাত কারী',
    notesAndPlanners: 'নোট ও খতম প্ল্যানার',
    listen: 'শুনুন',
    loadingVerse: 'যাচাইকৃত আয়াত লোড হচ্ছে…',
    offlineVerseHint: 'আজকের আয়াত সংরক্ষণের জন্য একবার ইন্টারনেটে সংযুক্ত হোন।',
    essentialSurahs: 'গুরুত্বপূর্ণ সূরাসমূহ',
    essentialSurahsSub: 'নিয়মিত পঠিত সূরা — আরবি, বাংলা ও ইংরেজি অর্থসহ',
    viewAll114: 'সব ১১৪টি সূরা দেখুন',
    bismillahLabel: 'বিসমিল্লাহ',
    versionLabel: 'সংস্করণ ১.০.০',
    developerLabel: 'ডেভেলপার: মোসাদ্দাক',
    prayerAndQibla: 'নামাজ ও কিবলা',
    sourcesAndPrivacy: 'উৎস ও গোপনীয়তা',
    offlineModeNotice: 'অফলাইন মোড — সংরক্ষিত তথ্য থেকে পড়া হচ্ছে',
    allLabel: 'সব',
    fullSurahRecitation: 'পূর্ণ সূরা তিলাওয়াত',
    nowReciting: 'তিলাওয়াত চলছে',
    nowSelected: 'নির্বাচিত সূরা',
    playingLive: 'চলমান আয়াত',
    pausedLabel: 'বিরতি',
    playLabel: 'চালান',
    pauseLabel: 'বিরতি',
    indexLabel: 'তালিকা',
    displayLabel: 'প্রদর্শন',
    bookmarkLabel: 'বুকমার্ক',
    manageNotesLabel: 'নোট',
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
    quickJump: 'انتقال سريع',
    ummAlQuraNote: 'تقويم أم القرى (قد يختلف حسب رؤية الهلال محلياً)',
    ofLabel: 'من',
    pageLabel: 'صفحة',
    quranJourney: 'رحلة القرآن',
    ayahsExplored: 'آية تمت قراءتها',
    qiblaAndSchedule: 'القبلة والجدول',
    nextLabel: 'التالي',
    inPrefix: 'بعد',
    afterSuffix: '',
    dayProgress: 'تقدّم اليوم',
    qiblaShort: 'القبلة',
    toKaaba: 'إلى الكعبة',
    kmUnit: 'كم',
    ayahsToday: 'آيات اليوم',
    bestStreak: 'أفضل مواظبة',
    dayUnit: 'يوم',
    daysUnit: 'أيام',
    juzCompleted: 'الأجزاء المكتملة',
    pagesPerDayPlan: 'صفحة/يوم خطة الختم',
    savedBookmarks: 'المرجعيات المحفوظة',
    versesUnit: 'آيات',
    manageFolders: 'إدارة المجلدات ←',
    chapters114: '١١٤ سورة',
    parts30: '٣٠ جزءاً',
    bnEnGloss: 'معاني بنغالية وإنجليزية',
    tafsirSub: 'ابن كثير وغيرها',
    verifiedQaris: '٥ قرّاء موثوقين',
    notesAndPlanners: 'ملاحظات وخطط',
    listen: 'استمع',
    loadingVerse: 'جاري تحميل الآية الموثقة…',
    offlineVerseHint: 'اتصل بالإنترنت مرة واحدة لحفظ آية اليوم.',
    essentialSurahs: 'سور مختارة',
    essentialSurahsSub: 'سور كثيرة التلاوة مع الترجمة البنغالية والإنجليزية',
    viewAll114: 'عرض جميع السور',
    bismillahLabel: 'البسملة',
    versionLabel: 'الإصدار ١.٠.٠',
    developerLabel: 'المطوّر: مصدق',
    prayerAndQibla: 'الصلاة والقبلة',
    sourcesAndPrivacy: 'المصادر والخصوصية',
    offlineModeNotice: 'وضع عدم الاتصال — القراءة من الذاكرة المحلية',
    allLabel: 'الكل',
    fullSurahRecitation: 'تلاوة السورة كاملة',
    nowReciting: 'يتلو الآن',
    nowSelected: 'المحدد الآن',
    playingLive: 'يعمل الآن',
    pausedLabel: 'متوقف مؤقتاً',
    playLabel: 'تشغيل',
    pauseLabel: 'إيقاف',
    indexLabel: 'الفهرس',
    displayLabel: 'العرض',
    bookmarkLabel: 'مرجعية',
    manageNotesLabel: 'ملاحظات',
  },
};

export function t(lang: UILanguage): Translations {
  return STRINGS[lang] || STRINGS.en;
}
