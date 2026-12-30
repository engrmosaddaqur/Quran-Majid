export interface SajdahEntry {
  order: number;
  surahId: number;
  ayahNumber: number;
  juz: number;
  noteEn: string;
  noteBn: string;
  noteAr: string;
}

/**
 * Canonical 15 Sajdah Tilawah (Prostration of Recitation) locations in the Quran.
 * Verse Arabic text is always loaded dynamically from verified Quran.com API / cache.
 */
export const SAJDAH_VERSES: SajdahEntry[] = [
  {
    order: 1,
    surahId: 7,
    ayahNumber: 206,
    juz: 9,
    noteEn: 'Al-A\'raf · Agreed upon by all schools',
    noteBn: 'আল-আরাফ · সর্বসম্মত সিজদাহ',
    noteAr: 'الأعراف · محل سجدة متفق عليه',
  },
  {
    order: 2,
    surahId: 13,
    ayahNumber: 15,
    juz: 13,
    noteEn: 'Ar-Ra\'d · Agreed upon by all schools',
    noteBn: 'আর-রাদ · সর্বসম্মত সিজদাহ',
    noteAr: 'الرعد · محل سجدة متفق عليه',
  },
  {
    order: 3,
    surahId: 16,
    ayahNumber: 50,
    juz: 14,
    noteEn: 'An-Nahl · Agreed upon by all schools',
    noteBn: 'আন-নাহল · সর্বসম্মত সিজদাহ',
    noteAr: 'النحل · محل سجدة متفق عليه',
  },
  {
    order: 4,
    surahId: 17,
    ayahNumber: 109,
    juz: 15,
    noteEn: 'Al-Isra · Agreed upon by all schools',
    noteBn: 'আল-ইসরা · সর্বসম্মত সিজদাহ',
    noteAr: 'الإسراء · محل سجدة متفق عليه',
  },
  {
    order: 5,
    surahId: 19,
    ayahNumber: 58,
    juz: 16,
    noteEn: 'Maryam · Agreed upon by all schools',
    noteBn: 'মারইয়াম · সর্বসম্মত সিজদাহ',
    noteAr: 'مريم · محل سجدة متفق عليه',
  },
  {
    order: 6,
    surahId: 22,
    ayahNumber: 18,
    juz: 17,
    noteEn: 'Al-Hajj (1st) · Agreed upon by all schools',
    noteBn: 'আল-হাজ্জ (১ম) · সর্বসম্মত সিজদাহ',
    noteAr: 'الحج (الأولى) · متفق عليه',
  },
  {
    order: 7,
    surahId: 22,
    ayahNumber: 77,
    juz: 17,
    noteEn: 'Al-Hajj (2nd) · Shafi\'i & Hanbali (not Hanafi)',
    noteBn: 'আল-হাজ্জ (২য়) · শাফেয়ী ও হাম্বলী মত (হানাফী নয়)',
    noteAr: 'الحج (الثانية) · عند الشافعية والحنابلة',
  },
  {
    order: 8,
    surahId: 25,
    ayahNumber: 60,
    juz: 19,
    noteEn: 'Al-Furqan · Agreed upon by all schools',
    noteBn: 'আল-ফুরকান · সর্বসম্মত সিজদাহ',
    noteAr: 'الفرقان · محل سجدة متفق عليه',
  },
  {
    order: 9,
    surahId: 27,
    ayahNumber: 26,
    juz: 19,
    noteEn: 'An-Naml · Agreed upon by all schools',
    noteBn: 'আন-নামল · সর্বসম্মত সিজদাহ',
    noteAr: 'النمل · محل سجدة متفق عليه',
  },
  {
    order: 10,
    surahId: 32,
    ayahNumber: 15,
    juz: 21,
    noteEn: 'As-Sajdah · Agreed upon by all schools',
    noteBn: 'আস-সাজদাহ · সর্বসম্মত সিজদাহ',
    noteAr: 'السجدة · محل سجدة متفق عليه',
  },
  {
    order: 11,
    surahId: 38,
    ayahNumber: 24,
    juz: 23,
    noteEn: 'Sad · Wajib in Hanafi; prostration of gratitude in Shafi\'i',
    noteBn: 'সাদ · হানাফী মতে ওয়াজিব সিজদাহ',
    noteAr: 'ص · واجبة عند الحنفية وسجدة شكر عند الشافعية',
  },
  {
    order: 12,
    surahId: 41,
    ayahNumber: 38,
    juz: 24,
    noteEn: 'Fussilat · Hanafi at end of 41:38',
    noteBn: 'ফুসসিলাত · হানাফী মতে ৩৮ আয়াত শেষে',
    noteAr: 'فصلت · عند نهاية الآية ٣٨ في المذهب الحنفي',
  },
  {
    order: 13,
    surahId: 53,
    ayahNumber: 62,
    juz: 27,
    noteEn: 'An-Najm · Agreed upon by all schools',
    noteBn: 'আন-নাজম · সর্বসম্মত সিজদাহ',
    noteAr: 'النجم · محل سجدة متفق عليه',
  },
  {
    order: 14,
    surahId: 84,
    ayahNumber: 21,
    juz: 30,
    noteEn: 'Al-Inshiqaq · Agreed upon by all schools',
    noteBn: 'আল-ইনশিকাক · সর্বসম্মত সিজদাহ',
    noteAr: 'الانشقاق · محل سجدة متفق عليه',
  },
  {
    order: 15,
    surahId: 96,
    ayahNumber: 19,
    juz: 30,
    noteEn: 'Al-Alaq · Agreed upon by all schools',
    noteBn: 'আল-আলাক · সর্বসম্মত সিজদাহ',
    noteAr: 'العلق · محل سجدة متفق عليه',
  },
];
