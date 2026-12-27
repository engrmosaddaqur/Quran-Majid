import type { PrayerLocation } from '../types/quran';

export interface BangladeshDistrict extends PrayerLocation {
  division:
    | 'Dhaka'
    | 'Chattogram'
    | 'Rajshahi'
    | 'Khulna'
    | 'Barishal'
    | 'Sylhet'
    | 'Rangpur'
    | 'Mymensingh';
  nameBn: string;
  nameAr: string;
}

export const BD_DIVISIONS: Array<{
  id: BangladeshDistrict['division'];
  en: string;
  bn: string;
  ar: string;
}> = [
  { id: 'Dhaka', en: 'Dhaka Division', bn: 'ঢাকা বিভাগ', ar: 'قسم دكا' },
  { id: 'Chattogram', en: 'Chattogram Division', bn: 'চট্টগ্রাম বিভাগ', ar: 'قسم شيتاغونغ' },
  { id: 'Rajshahi', en: 'Rajshahi Division', bn: 'রাজশাহী বিভাগ', ar: 'قسم راجشاهي' },
  { id: 'Khulna', en: 'Khulna Division', bn: 'খুলনা বিভাগ', ar: 'قسم خولنا' },
  { id: 'Barishal', en: 'Barishal Division', bn: 'বরিশাল বিভাগ', ar: 'قسم باريشال' },
  { id: 'Sylhet', en: 'Sylhet Division', bn: 'সিলেট বিভাগ', ar: 'قسم سيلهيت' },
  { id: 'Rangpur', en: 'Rangpur Division', bn: 'রংপুর বিভাগ', ar: 'قسم رانجبور' },
  { id: 'Mymensingh', en: 'Mymensingh Division', bn: 'ময়মনসিংহ বিভাগ', ar: 'قسم ميمينسينغ' },
];

const mk = (
  division: BangladeshDistrict['division'],
  en: string,
  bn: string,
  ar: string,
  lat: number,
  lng: number
): BangladeshDistrict => ({
  division,
  name: `${en}, Bangladesh`,
  nameBn: `${bn}, বাংলাদেশ`,
  nameAr: `${ar}، بنغلاديش`,
  lat,
  lng,
  timezoneOffsetHours: 6,
  source: 'preset',
});

/** All 64 official districts of Bangladesh with coordinates (UTC+6, no DST). */
export const BANGLADESH_DISTRICTS: BangladeshDistrict[] = [
  // Dhaka Division (13)
  mk('Dhaka', 'Dhaka', 'ঢাকা', 'دكا', 23.8103, 90.4125),
  mk('Dhaka', 'Faridpur', 'ফরিদপুর', 'فريدبور', 23.6071, 89.8429),
  mk('Dhaka', 'Gazipur', 'গাজীপুর', 'غازيبور', 23.9999, 90.4203),
  mk('Dhaka', 'Gopalganj', 'গোপালগঞ্জ', 'غوبالغنج', 23.0051, 89.8266),
  mk('Dhaka', 'Kishoreganj', 'কিশোরগঞ্জ', 'كيشورغنج', 24.4449, 90.7766),
  mk('Dhaka', 'Madaripur', 'মাদারীপুর', 'ماداريبور', 23.1641, 90.1897),
  mk('Dhaka', 'Manikganj', 'মানিকগঞ্জ', 'مانيكغنج', 23.8644, 90.0047),
  mk('Dhaka', 'Munshiganj', 'মুন্সীগঞ্জ', 'مونشيغنج', 23.5422, 90.5305),
  mk('Dhaka', 'Narayanganj', 'নারায়ণগঞ্জ', 'نارايانغنج', 23.6238, 90.5),
  mk('Dhaka', 'Narsingdi', 'নরসিংদী', 'نارسينغدي', 23.9322, 90.7154),
  mk('Dhaka', 'Rajbari', 'রাজবাড়ী', 'راجباري', 23.7574, 89.6445),
  mk('Dhaka', 'Shariatpur', 'শরীয়তপুর', 'شرياتبور', 23.2423, 90.4348),
  mk('Dhaka', 'Tangail', 'টাঙ্গাইল', 'تانغايل', 24.2513, 89.9167),

  // Chattogram Division (11)
  mk('Chattogram', 'Chattogram', 'চট্টগ্রাম', 'شيتاغونغ', 22.3569, 91.7832),
  mk('Chattogram', 'Bandarban', 'বান্দরবান', 'باندربان', 22.1953, 92.2184),
  mk('Chattogram', 'Brahmanbaria', 'ব্রাহ্মণবাড়িয়া', 'براهمانباريا', 23.9571, 91.1119),
  mk('Chattogram', 'Chandpur', 'চাঁদপুর', 'تشاندبور', 23.2333, 90.6713),
  mk('Chattogram', 'Cumilla', 'কুমিল্লা', 'كوميلا', 23.4607, 91.1809),
  mk('Chattogram', "Cox's Bazar", 'কক্সবাজার', 'كوكس بازار', 21.4272, 92.0058),
  mk('Chattogram', 'Feni', 'ফেনী', 'فيني', 23.0159, 91.3976),
  mk('Chattogram', 'Khagrachhari', 'খাগড়াছড়ি', 'خاغراتشاري', 23.1193, 91.9847),
  mk('Chattogram', 'Lakshmipur', 'লক্ষ্মীপুর', 'لاكشميبور', 22.9425, 90.8412),
  mk('Chattogram', 'Noakhali', 'নোয়াখালী', 'نواخالي', 22.8696, 91.0994),
  mk('Chattogram', 'Rangamati', 'রাঙামাটি', 'رانغاماتي', 22.6533, 92.1789),

  // Rajshahi Division (8)
  mk('Rajshahi', 'Rajshahi', 'রাজশাহী', 'راجشاهي', 24.3745, 88.6042),
  mk('Rajshahi', 'Bogura', 'বগুড়া', 'بوغورا', 24.8465, 89.3776),
  mk('Rajshahi', 'Chapainawabganj', 'চাঁপাইনবাবগঞ্জ', 'تشاباينوابغنج', 24.5965, 88.2775),
  mk('Rajshahi', 'Joypurhat', 'জয়পুরহাট', 'جويبورهات', 25.0968, 89.0227),
  mk('Rajshahi', 'Naogaon', 'নওগাঁ', 'ناوغاؤون', 24.7936, 88.9318),
  mk('Rajshahi', 'Natore', 'নাটোর', 'ناتور', 24.4206, 89.0006),
  mk('Rajshahi', 'Pabna', 'পাবনা', 'بابنا', 24.0064, 89.2372),
  mk('Rajshahi', 'Sirajganj', 'সিরাজগঞ্জ', 'سيراجغنج', 24.4534, 89.7007),

  // Khulna Division (10)
  mk('Khulna', 'Khulna', 'খুলনা', 'خولنا', 22.8456, 89.5403),
  mk('Khulna', 'Bagerhat', 'বাগেরহাট', 'باغيرهات', 22.6516, 89.7859),
  mk('Khulna', 'Chuadanga', 'চুয়াডাঙ্গা', 'تشوادانغا', 23.6402, 88.8418),
  mk('Khulna', 'Jashore', 'যশোর', 'جاشور', 23.1664, 89.2081),
  mk('Khulna', 'Jhenaidah', 'ঝিনাইদহ', 'جهينايداه', 23.5448, 89.1539),
  mk('Khulna', 'Kushtia', 'কুষ্টিয়া', 'كوشتيا', 23.9013, 89.1205),
  mk('Khulna', 'Magura', 'মাগুরা', 'ماغورا', 23.4873, 89.4199),
  mk('Khulna', 'Meherpur', 'মেহেরপুর', 'ميهيربور', 23.7622, 88.6318),
  mk('Khulna', 'Narail', 'নড়াইল', 'ناريل', 23.1725, 89.5127),
  mk('Khulna', 'Satkhira', 'সাতক্ষীরা', 'ساتخيرا', 22.7185, 89.0705),

  // Barishal Division (6)
  mk('Barishal', 'Barishal', 'বরিশাল', 'باريشال', 22.701, 90.3535),
  mk('Barishal', 'Barguna', 'বরগুনা', 'بارغونا', 22.1592, 90.1256),
  mk('Barishal', 'Bhola', 'ভোলা', 'بهولا', 22.6859, 90.6482),
  mk('Barishal', 'Jhalokati', 'ঝালকাঠি', 'جهالوكاتي', 22.6406, 90.1987),
  mk('Barishal', 'Patuakhali', 'পটুয়াখালী', 'باتواخالي', 22.3596, 90.3299),
  mk('Barishal', 'Pirojpur', 'পিরোজপুর', 'بيروجبور', 22.5841, 89.972),

  // Sylhet Division (4)
  mk('Sylhet', 'Sylhet', 'সিলেট', 'سيلهيت', 24.8949, 91.8687),
  mk('Sylhet', 'Habiganj', 'হবিগঞ্জ', 'هابيغنج', 24.374, 91.4155),
  mk('Sylhet', 'Moulvibazar', 'মৌলভীবাজার', 'مولفيبازار', 24.4829, 91.7774),
  mk('Sylhet', 'Sunamganj', 'সুনামগঞ্জ', 'سونامغنج', 25.0658, 91.395),

  // Rangpur Division (8)
  mk('Rangpur', 'Rangpur', 'রংপুর', 'رانجبور', 25.7439, 89.2752),
  mk('Rangpur', 'Dinajpur', 'দিনাজপুর', 'ديناجبور', 25.6217, 88.6355),
  mk('Rangpur', 'Gaibandha', 'গাইবান্ধা', 'غايباندها', 25.3288, 89.5281),
  mk('Rangpur', 'Kurigram', 'কুড়িগ্রাম', 'كوريغرام', 25.8054, 89.6362),
  mk('Rangpur', 'Lalmonirhat', 'লালমনিরহাট', 'لالمونيرهات', 25.9923, 89.2847),
  mk('Rangpur', 'Nilphamari', 'নীলফামারী', 'نيلفاماري', 25.9318, 88.856),
  mk('Rangpur', 'Panchagarh', 'পঞ্চগড়', 'بانتشاغار', 26.3411, 88.5542),
  mk('Rangpur', 'Thakurgaon', 'ঠাকুরগাঁও', 'ثاكورغاؤون', 26.0337, 88.4617),

  // Mymensingh Division (4)
  mk('Mymensingh', 'Mymensingh', 'ময়মনসিংহ', 'ميمينسينغ', 24.7471, 90.4203),
  mk('Mymensingh', 'Jamalpur', 'জামালপুর', 'جمالبور', 24.9375, 89.9378),
  mk('Mymensingh', 'Netrokona', 'নেত্রকোনা', 'نيتروكونا', 24.871, 90.7279),
  mk('Mymensingh', 'Sherpur', 'শেরপুর', 'شيربور', 25.0205, 90.0153),
];

export const BD_DISTRICT_BY_NAME: Record<string, BangladeshDistrict> = Object.fromEntries(
  BANGLADESH_DISTRICTS.map((d) => [d.name, d])
);
