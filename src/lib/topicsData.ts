export interface TopicRef {
  surahId: number;
  ayahNumber: number;
  labelEn: string;
  labelBn: string;
}

export interface QuranTopic {
  id: string;
  titleEn: string;
  titleBn: string;
  titleAr: string;
  descEn: string;
  descBn: string;
  refs: TopicRef[];
}

/**
 * Curated thematic index linking strictly to canonical Surah:Ayah references.
 * Verified Arabic text and translations are always fetched live / from local Quran.com cache.
 */
export const QURAN_TOPICS: QuranTopic[] = [
  {
    id: 'patience',
    titleEn: 'Patience & Perseverance (Sabr)',
    titleBn: 'ধৈর্য ও অবিচলতা (সবর)',
    titleAr: 'الصبر والثبات',
    descEn: 'Verses on steadfastness, ease after hardship, and Allah\'s companionship with the patient.',
    descBn: 'কষ্টের পর স্বস্তি এবং ধৈর্যশীলদের সাথে আল্লাহর সাহায্যের আয়াতসমূহ।',
    refs: [
      { surahId: 2, ayahNumber: 153, labelEn: 'Seek help through patience & prayer', labelBn: 'সবর ও সালাতের মাধ্যমে সাহায্য চাও' },
      { surahId: 2, ayahNumber: 286, labelEn: 'No soul burdened beyond capacity', labelBn: 'সাধ্যের অতিরিক্ত বোঝা দেওয়া হয় না' },
      { surahId: 94, ayahNumber: 5, labelEn: 'With hardship comes ease', labelBn: 'কষ্টের সাথেই স্বস্তি রয়েছে' },
      { surahId: 39, ayahNumber: 10, labelEn: 'Reward of the patient without measure', labelBn: 'ধৈর্যশীলদের অপরিমেয় প্রতিদান' },
      { surahId: 103, ayahNumber: 3, labelEn: 'Enjoining truth and patience', labelBn: 'সত্য ও ধৈর্যের উপদেশ' },
    ],
  },
  {
    id: 'mercy',
    titleEn: 'Mercy, Hope & Forgiveness',
    titleBn: 'রহমত, আশা ও ক্ষমা (তাওবা)',
    titleAr: 'الرحمة والمغفرة',
    descEn: 'Never despairing of Allah\'s mercy and turning back in sincere repentance.',
    descBn: 'আল্লাহর রহমত থেকে নিরাশ না হওয়া ও খাঁটি তাওবা।',
    refs: [
      { surahId: 39, ayahNumber: 53, labelEn: 'Do not despair of Allah\'s mercy', labelBn: 'আল্লাহর রহমত থেকে নিরাশ হয়ো না' },
      { surahId: 6, ayahNumber: 54, labelEn: 'Allah decreed mercy upon Himself', labelBn: 'আল্লাহ নিজের ওপর রহমত অপরিহার্য করেছেন' },
      { surahId: 7, ayahNumber: 156, labelEn: 'My mercy encompasses all things', labelBn: 'আমার রহমত সবকিছুকে পরিবেষ্টন করে আছে' },
      { surahId: 66, ayahNumber: 8, labelEn: 'Sincere repentance (Tawbah Nasuh)', labelBn: 'খাঁটি তাওবা করার আহ্বান' },
      { surahId: 2, ayahNumber: 222, labelEn: 'Allah loves those who repent', labelBn: 'আল্লাহ তাওবাকারীদের ভালোবাসেন' },
    ],
  },
  {
    id: 'dua',
    titleEn: 'Prophetic Duas & Calling Upon Allah',
    titleBn: 'কুরআনের দোয়া ও প্রার্থনা',
    titleAr: 'أدعية قرآنية',
    descEn: 'Selected Quranic supplications for guidance, wellness, knowledge, and steadiness.',
    descBn: 'হেদায়েত, জ্ঞান, কল্যাণ ও দৃঢ়তার জন্য কুরআনের নির্বাচিত দোয়া।',
    refs: [
      { surahId: 2, ayahNumber: 201, labelEn: 'Rabbana Atina (Good in both worlds)', labelBn: 'দুনিয়া ও আখিরাতে কল্যাণের দোয়া' },
      { surahId: 2, ayahNumber: 186, labelEn: 'Indeed I am near — answer the caller', labelBn: 'আমি অতি নিকটে — দোয়াকারীর ডাকে সাড়া দিই' },
      { surahId: 20, ayahNumber: 114, labelEn: 'My Lord, increase me in knowledge', labelBn: 'হে আমার রব, আমার জ্ঞান বৃদ্ধি করুন' },
      { surahId: 3, ayahNumber: 8, labelEn: 'Keep our hearts steadfast after guidance', labelBn: 'হেদায়েতের পর অন্তর বক্র না হওয়ার দোয়া' },
      { surahId: 21, ayahNumber: 87, labelEn: 'Dua of Yunus (AS) in distress', labelBn: 'বিপদে ইউনুস (আ.)-এর দোয়া' },
      { surahId: 25, ayahNumber: 74, labelEn: 'Dua for righteous spouse & children', labelBn: 'নেক স্ত্রী ও সন্তানের দোয়া' },
    ],
  },
  {
    id: 'parents',
    titleEn: 'Parents, Family & Good Character',
    titleBn: 'পিতামাতা, পরিবার ও উত্তম চরিত্র',
    titleAr: 'الوالدان وحسن الخلق',
    descEn: 'Honoring parents with gentleness, kindness to kin, and noble conduct.',
    descBn: 'পিতামাতার প্রতি সদাচরণ, আত্মীয়তার সম্পর্ক ও সুন্দর আচরণ।',
    refs: [
      { surahId: 17, ayahNumber: 23, labelEn: 'Kindness and respect to parents', labelBn: 'পিতামাতার প্রতি সদ্ব্যবহার' },
      { surahId: 17, ayahNumber: 24, labelEn: 'Mercy for parents in old age', labelBn: 'পিতামাতার জন্য রহমতের দোয়া' },
      { surahId: 31, ayahNumber: 14, labelEn: 'Gratitude to Allah and parents', labelBn: 'আল্লাহ ও পিতামাতার প্রতি কৃতজ্ঞতা' },
      { surahId: 49, ayahNumber: 13, labelEn: 'Most noble is the most righteous', labelBn: 'আল্লাহর কাছে সবচেয়ে সম্মানিত সেই যে মুত্তাকি' },
      { surahId: 3, ayahNumber: 134, labelEn: 'Restraining anger & pardoning people', labelBn: 'রাগ সংবরণ ও মানুষকে ক্ষমা করা' },
    ],
  },
  {
    id: 'gratitude',
    titleEn: 'Gratitude & Remembrance (Shukr & Dhikr)',
    titleBn: 'কৃতজ্ঞতা ও যিকির (শুকর)',
    titleAr: 'الشكر والذكر',
    descEn: 'Peace of hearts through remembrance and blessings increased through gratitude.',
    descBn: 'যিকিরে অন্তরের প্রশান্তি ও শুকরিয়ায় নেয়ামত বৃদ্ধি।',
    refs: [
      { surahId: 14, ayahNumber: 7, labelEn: 'If you are grateful, I will increase you', labelBn: 'শুকরিয়া আদায় করলে নেয়ামত বাড়িয়ে দেব' },
      { surahId: 13, ayahNumber: 28, labelEn: 'In remembrance of Allah hearts find rest', labelBn: 'আল্লাহর স্মরণেই অন্তর প্রশান্ত হয়' },
      { surahId: 2, ayahNumber: 152, labelEn: 'Remember Me; I will remember you', labelBn: 'আমাকে স্মরণ করো, আমিও তোমাদের স্মরণ করব' },
      { surahId: 16, ayahNumber: 18, labelEn: 'Blessings beyond counting', labelBn: 'আল্লাহর নেয়ামত গণনা করে শেষ করা যাবে না' },
    ],
  },
  {
    id: 'trust',
    titleEn: 'Trust in Allah & Provision (Tawakkul & Rizq)',
    titleBn: 'তাওয়াক্কুল ও রিযিক (ভরসা)',
    titleAr: 'التوكل والرزق',
    descEn: 'Reliance upon Allah, Taqwa opening doors, and certainty about provision.',
    descBn: 'আল্লাহর ওপর ভরসা, তাকওয়া ও হালাল রিযিকের নিশ্চয়তা।',
    refs: [
      { surahId: 65, ayahNumber: 2, labelEn: 'A way out for those mindful of Allah', labelBn: 'মুত্তাকিদের জন্য উত্তরণের পথ' },
      { surahId: 65, ayahNumber: 3, labelEn: 'Allah is sufficient for those who trust Him', labelBn: 'যে ভরসা করে আল্লাহ তার জন্য যথেষ্ট' },
      { surahId: 11, ayahNumber: 6, labelEn: 'Every creature\'s provision is with Allah', labelBn: 'সকল প্রাণীর রিযিকের দায়িত্ব আল্লাহর' },
      { surahId: 3, ayahNumber: 159, labelEn: 'When resolved, put trust in Allah', labelBn: 'দৃঢ় সংকল্প করে আল্লাহর ওপর ভরসা করো' },
      { surahId: 9, ayahNumber: 129, labelEn: 'Hasbiyallahu la ilaha illa Huwa', labelBn: 'আল্লাহই আমার জন্য যথেষ্ট' },
    ],
  },
  {
    id: 'protection',
    titleEn: 'Protection & Light (Ayat al-Kursi & Key Verses)',
    titleBn: 'নিরাপত্তা ও হেফাজতের আয়াত',
    titleAr: 'آيات الحفظ والنور',
    descEn: 'Widely recited protective verses and reminders of Allah\'s majesty.',
    descBn: 'প্রতিদিন তিলাওয়াতযোগ্য ফজিলতপূর্ণ হেফাজতের আয়াতসমূহ।',
    refs: [
      { surahId: 2, ayahNumber: 255, labelEn: 'Ayat al-Kursi', labelBn: 'আয়াতুল কুরসি' },
      { surahId: 2, ayahNumber: 285, labelEn: 'Last two verses of Al-Baqarah', labelBn: 'সূরা বাকারার শেষ দুই আয়াত' },
      { surahId: 24, ayahNumber: 35, labelEn: 'Ayat an-Nur (Verse of Light)', labelBn: 'আয়াতুন নূর (আলোর আয়াত)' },
      { surahId: 67, ayahNumber: 1, labelEn: 'Opening of Surah Al-Mulk', labelBn: 'সূরা মুলকের সূচনা' },
      { surahId: 112, ayahNumber: 1, labelEn: 'Surah Al-Ikhlas', labelBn: 'সূরা আল-ইখলাস' },
    ],
  },
  {
    id: 'salah',
    titleEn: 'Prayer, Fasting & Charity',
    titleBn: 'নামাজ, রোজা ও দান-সদকা',
    titleAr: 'الصلاة والصيام والصدقة',
    descEn: 'Core pillars of worship and spiritual discipline in the Quran.',
    descBn: 'ইবাদতের মূল স্তম্ভ — সালাত, সিয়াম ও দান-সদকার নির্দেশনা।',
    refs: [
      { surahId: 2, ayahNumber: 183, labelEn: 'Fasting prescribed for Taqwa', labelBn: 'তাকওয়া অর্জনের জন্য সিয়াম ফরজ' },
      { surahId: 29, ayahNumber: 45, labelEn: 'Prayer restrains from indecency', labelBn: 'নামাজ অশ্লীল ও মন্দ কাজ থেকে বিরত রাখে' },
      { surahId: 2, ayahNumber: 261, labelEn: 'Parable of charity multiplied', labelBn: 'আল্লাহর পথে ব্যয়ের বহুগুণ প্রতিদান' },
      { surahId: 9, ayahNumber: 60, labelEn: 'Recipients of Zakat', labelBn: 'যাকাত প্রদানের আটটি খাত' },
    ],
  },
];
