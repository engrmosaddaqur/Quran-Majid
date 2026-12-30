import type { AsrSchool, PrayerCalcMethod } from '../types/quran';
import { BD_DISTRICT_BY_NAME } from './bangladeshDistricts';

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

function deg2rad(d: number): number {
  return (d * Math.PI) / 180;
}

function rad2deg(r: number): number {
  return (r * 180) / Math.PI;
}

function normalizeAngle(deg: number): number {
  let a = deg % 360;
  if (a < 0) a += 360;
  return a;
}

export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = deg2rad(lat);
  const phi2 = deg2rad(KAABA_LAT);
  const deltaLambda = deg2rad(KAABA_LNG - lng);
  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);
  return normalizeAngle(rad2deg(Math.atan2(y, x)));
}

export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = deg2rad(KAABA_LAT - lat);
  const dLng = deg2rad(KAABA_LNG - lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(deg2rad(lat)) * Math.cos(deg2rad(KAABA_LAT)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function compassDirectionLabel(bearing: number, lang: 'en' | 'bn' | 'ar' = 'en'): string {
  const dirsEn = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const dirsBn = ['উত্তর', 'উত্তর-পূর্ব', 'পূর্ব', 'দক্ষিণ-পূর্ব', 'দক্ষিণ', 'দক্ষিণ-পশ্চিম', 'পশ্চিম', 'উত্তর-পশ্চিম'];
  const dirsAr = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
  const idx = Math.round(normalizeAngle(bearing) / 45) % 8;
  if (lang === 'bn') return dirsBn[idx];
  if (lang === 'ar') return dirsAr[idx];
  return dirsEn[idx];
}

export function localizePrayerName(name: string, lang: 'en' | 'bn' | 'ar'): string {
  if (lang === 'en') return name;
  const bn: Record<string, string> = {
    Fajr: 'ফজর',
    Sunrise: 'সূর্যোদয়',
    Dhuhr: 'যোহর',
    Asr: 'আসর',
    Maghrib: 'মাগরিব',
    Isha: 'ইশা',
    Sehri: 'সাহরি শেষ',
    Iftar: 'ইফতার',
  };
  const ar: Record<string, string> = {
    Fajr: 'الفجر',
    Sunrise: 'الشروق',
    Dhuhr: 'الظهر',
    Asr: 'العصر',
    Maghrib: 'المغرب',
    Isha: 'العشاء',
    Sehri: 'نهاية السحور',
    Iftar: 'الإفطار',
  };
  return (lang === 'bn' ? bn[name] : ar[name]) || name;
}

export function localizePrayerDesc(key: string, lang: 'en' | 'bn' | 'ar', isHanafi = false): string {
  if (lang === 'bn') {
    const map: Record<string, string> = {
      Fajr: 'ভোর',
      Sunrise: 'শুরুক',
      Dhuhr: 'দুপুর',
      Asr: isHanafi ? 'বিকাল (হানাফি)' : 'বিকাল',
      Maghrib: 'সূর্যাস্ত',
      Isha: 'রাত',
    };
    return map[key] || key;
  }
  if (lang === 'ar') {
    const map: Record<string, string> = {
      Fajr: 'الفجر',
      Sunrise: 'الشروق',
      Dhuhr: 'الزوال',
      Asr: isHanafi ? 'العصر (حنفي)' : 'العصر',
      Maghrib: 'الغروب',
      Isha: 'الليل',
    };
    return map[key] || key;
  }
  const en: Record<string, string> = {
    Fajr: 'Dawn',
    Sunrise: 'Shuruq',
    Dhuhr: 'Noon',
    Asr: isHanafi ? 'Afternoon (Hanafi)' : 'Afternoon',
    Maghrib: 'Sunset',
    Isha: 'Night',
  };
  return en[key] || key;
}

export function localizeCityName(name: string, lang: 'en' | 'bn' | 'ar'): string {
  if (lang === 'en') return name;
  const dist = BD_DISTRICT_BY_NAME[name];
  if (dist) return lang === 'bn' ? dist.nameBn : dist.nameAr;
  const bn: Record<string, string> = {
    'Makkah, Saudi Arabia': 'মক্কা, সৌদি আরব',
    'Madinah, Saudi Arabia': 'মদিনা, সৌদি আরব',
    'Kolkata, India': 'কলকাতা, ভারত',
    'Kuala Lumpur, Malaysia': 'কুয়ালালামপুর, মালয়েশিয়া',
    'Istanbul, Türkiye': 'ইস্তানবুল, তুরস্ক',
    'London, United Kingdom': 'লন্ডন, যুক্তরাজ্য',
    'New York, USA': 'নিউ ইয়র্ক, যুক্তরাষ্ট্র',
    'Cairo, Egypt': 'কায়রো, মিশর',
  };
  const ar: Record<string, string> = {
    'Makkah, Saudi Arabia': 'مكة المكرمة، السعودية',
    'Madinah, Saudi Arabia': 'المدينة المنورة، السعودية',
    'Kolkata, India': 'كولكاتا، الهند',
    'Kuala Lumpur, Malaysia': 'كوالالمبور، ماليزيا',
    'Istanbul, Türkiye': 'إسطنبول، تركيا',
    'London, United Kingdom': 'لندن، المملكة المتحدة',
    'New York, USA': 'نيويورك، الولايات المتحدة',
    'Cairo, Egypt': 'القاهرة، مصر',
  };
  return (lang === 'bn' ? bn[name] : ar[name]) || name;
}

export function localizePrayerMethod(
  id: PrayerCalcMethod,
  lang: 'en' | 'bn' | 'ar'
): { name: string; description: string } {
  const base = PRAYER_METHODS[id] || PRAYER_METHODS.karachi;
  if (lang === 'bn') {
    const map: Record<PrayerCalcMethod, { name: string; description: string }> = {
      karachi: {
        name: 'করাচি (দক্ষিণ এশিয়া / বাংলাদেশ মানদণ্ড)',
        description: 'ফজর ১৮° · ইশা ১৮° — ইসলামিক সায়েন্সেস বিশ্ববিদ্যালয়, করাচি',
      },
      mwl: {
        name: 'মুসলিম ওয়ার্ল্ড লিগ (MWL)',
        description: 'ফজর ১৮° · ইশা ১৭° — আন্তর্জাতিক মানদণ্ড',
      },
      isna: {
        name: 'ISNA (উত্তর আমেরিকা)',
        description: 'ফজর ১৫° · ইশা ১৫° — ইসলামিক সোসাইটি অব নর্থ আমেরিকা',
      },
      egypt: {
        name: 'মিশরীয় সাধারণ কর্তৃপক্ষ',
        description: 'ফজর ১৯.৫° · ইশা ১৭.৫°',
      },
      umm_al_qura: {
        name: 'উম্মুল কুরা (মক্কা)',
        description: 'ফজর ১৮.৫° · মাগরিবের ৯০ মিনিট পর ইশা',
      },
    };
    return map[id] || { name: base.name, description: base.description };
  }
  if (lang === 'ar') {
    const map: Record<PrayerCalcMethod, { name: string; description: string }> = {
      karachi: {
        name: 'كراتشي (جنوب آسيا / بنغلاديش)',
        description: 'الفجر ١٨° · العشاء ١٨° — جامعة العلوم الإسلامية بكراتشي',
      },
      mwl: {
        name: 'رابطة العالم الإسلامي',
        description: 'الفجر ١٨° · العشاء ١٧°',
      },
      isna: {
        name: 'الجمعية الإسلامية لأمريكا الشمالية',
        description: 'الفجر ١٥° · العشاء ١٥°',
      },
      egypt: {
        name: 'الهيئة المصرية العامة للمساحة',
        description: 'الفجر ١٩.٥° · العشاء ١٧.٥°',
      },
      umm_al_qura: {
        name: 'أم القرى (مكة المكرمة)',
        description: 'الفجر ١٨.٥° · العشاء بعد المغرب بـ ٩٠ دقيقة',
      },
    };
    return map[id] || { name: base.name, description: base.description };
  }
  return { name: base.name, description: base.description };
}

export function localizeTime(timeStr: string, lang: 'en' | 'bn' | 'ar'): string {
  if (lang === 'en') return timeStr;
  const m = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) {
    return lang === 'bn' ? toBnDigits(timeStr) : toArDigits(timeStr);
  }
  const h12 = Number(m[1]);
  const mm = m[2];
  const isPM = m[3].toUpperCase() === 'PM';
  let h24 = h12 % 12;
  if (isPM) h24 += 12;

  if (lang === 'bn') {
    let period = 'সকাল';
    if (h24 < 4) period = 'রাত';
    else if (h24 < 6) period = 'ভোর';
    else if (h24 < 12) period = 'সকাল';
    else if (h24 < 15) period = 'দুপুর';
    else if (h24 < 17) period = 'বিকাল';
    else if (h24 < 19) period = 'সন্ধ্যা';
    else period = 'রাত';
    return `${period} ${toBnDigits(h12)}:${toBnDigits(mm)}`;
  }

  const suffix = isPM ? 'م' : 'ص';
  return `${toArDigits(h12)}:${toArDigits(mm)} ${suffix}`;
}

export function localizeGregorianDate(date: Date, lang: 'en' | 'bn' | 'ar', includeWeekday = true): string {
  const weekdaysBn = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const monthsBn = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
  ];
  if (lang === 'bn') {
    const wd = weekdaysBn[date.getDay()];
    const day = toBnDigits(date.getDate());
    const mon = monthsBn[date.getMonth()];
    const yr = toBnDigits(date.getFullYear());
    return includeWeekday ? `${wd}, ${day} ${mon} ${yr}` : `${mon} ${yr}`;
  }
  if (lang === 'ar') {
    try {
      return date.toLocaleDateString('ar-u-nu-arab', {
        weekday: includeWeekday ? 'long' : undefined,
        day: includeWeekday ? 'numeric' : undefined,
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return date.toLocaleDateString('en-US', {
        weekday: includeWeekday ? 'long' : undefined,
        day: includeWeekday ? 'numeric' : undefined,
        month: 'long',
        year: 'numeric',
      });
    }
  }
  return date.toLocaleDateString('en-US', {
    weekday: includeWeekday ? 'long' : undefined,
    day: includeWeekday ? 'numeric' : undefined,
    month: 'long',
    year: 'numeric',
  });
}

export function localizeWeekdayShort(dayIndex: number, lang: 'en' | 'bn' | 'ar'): string {
  const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const bn = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
  const ar = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const idx = ((dayIndex % 7) + 7) % 7;
  if (lang === 'bn') return bn[idx];
  if (lang === 'ar') return ar[idx];
  return en[idx];
}

export function formatLocalizedNumber(n: number, lang: 'en' | 'bn' | 'ar'): string {
  const formatted = n.toLocaleString('en-US');
  if (lang === 'bn') return toBnDigits(formatted);
  if (lang === 'ar') return toArDigits(formatted);
  return formatted;
}

export interface MethodParams {
  id: PrayerCalcMethod;
  name: string;
  description: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaIntervalMin?: number;
}

export const PRAYER_METHODS: Record<PrayerCalcMethod, MethodParams> = {
  karachi: {
    id: 'karachi',
    name: 'Karachi (South Asia / Bangladesh standard)',
    description: 'Fajr 18° · Isha 18° — University of Islamic Sciences, Karachi',
    fajrAngle: 18,
    ishaAngle: 18,
  },
  mwl: {
    id: 'mwl',
    name: 'Muslim World League (MWL)',
    description: 'Fajr 18° · Isha 17° — Global standard',
    fajrAngle: 18,
    ishaAngle: 17,
  },
  isna: {
    id: 'isna',
    name: 'ISNA (North America)',
    description: 'Fajr 15° · Isha 15° — Islamic Society of North America',
    fajrAngle: 15,
    ishaAngle: 15,
  },
  egypt: {
    id: 'egypt',
    name: 'Egyptian General Authority',
    description: 'Fajr 19.5° · Isha 17.5°',
    fajrAngle: 19.5,
    ishaAngle: 17.5,
  },
  umm_al_qura: {
    id: 'umm_al_qura',
    name: 'Umm al-Qura (Makkah)',
    description: 'Fajr 18.5° · Isha 90 min after Maghrib',
    fajrAngle: 18.5,
    ishaIntervalMin: 90,
  },
};

export interface PrayerSchedule {
  sehriEnd: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  iftar: string;
  isha: string;
  nextPrayer: { name: string; time: string; inMinutes: number };
  dateLabel: string;
  rawMinutes: Record<string, number>;
  currentMinutes: number;
}

function julianDay(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = normalizeAngle(357.529 + 0.98560028 * D);
  const q = normalizeAngle(280.459 + 0.98564736 * D);
  const L = normalizeAngle(q + 1.915 * Math.sin(deg2rad(g)) + 0.02 * Math.sin(deg2rad(2 * g)));
  const e = 23.439 - 0.00000036 * D;
  const RA = rad2deg(Math.atan2(Math.cos(deg2rad(e)) * Math.sin(deg2rad(L)), Math.cos(deg2rad(L)))) / 15;
  const decl = rad2deg(Math.asin(Math.sin(deg2rad(e)) * Math.sin(deg2rad(L))));
  let eqTime = q / 15 - RA;
  while (eqTime > 12) eqTime -= 24;
  while (eqTime < -12) eqTime += 24;
  return { decl, eqTime };
}

function hourAngle(lat: number, decl: number, angleDeg: number): number {
  const num = -Math.sin(deg2rad(angleDeg)) - Math.sin(deg2rad(lat)) * Math.sin(deg2rad(decl));
  const den = Math.cos(deg2rad(lat)) * Math.cos(deg2rad(decl));
  const val = Math.max(-1, Math.min(1, num / den));
  return rad2deg(Math.acos(val)) / 15;
}

function formatTimeFromHours(hours: number): string {
  const norm = ((hours % 24) + 24) % 24;
  const totalMin = Math.round(norm * 60);
  const hh = Math.floor(totalMin / 60) % 24;
  const mm = totalMin % 60;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  methodId: PrayerCalcMethod,
  asrSchool: AsrSchool,
  timezoneOffsetHours?: number
): PrayerSchedule {
  const tz =
    typeof timezoneOffsetHours === 'number'
      ? timezoneOffsetHours
      : -date.getTimezoneOffset() / 60;
  const method = PRAYER_METHODS[methodId] || PRAYER_METHODS.karachi;
  const cityDate = new Date(date.getTime() + tz * 3600_000);
  const cityYear = cityDate.getUTCFullYear();
  const cityMonth = cityDate.getUTCMonth() + 1;
  const cityDay = cityDate.getUTCDate();
  const jd = julianDay(cityYear, cityMonth, cityDay) - lng / (15 * 24);
  const { decl, eqTime } = sunPosition(jd + 0.5);

  const dhuhrSolar = 12 + tz - lng / 15 - eqTime;
  const sunriseHa = hourAngle(lat, decl, 0.833);
  const fajrHa = hourAngle(lat, decl, method.fajrAngle);

  const shadowFactor = asrSchool === 'hanafi' ? 2 : 1;
  const asrAlt = rad2deg(Math.atan(1 / (shadowFactor + Math.tan(Math.abs(deg2rad(lat - decl))))));
  const asrHa = hourAngle(lat, decl, -asrAlt);

  const fajr = dhuhrSolar - fajrHa;
  const sunrise = dhuhrSolar - sunriseHa;
  const dhuhr = dhuhrSolar + 1 / 60; // slight precaution
  const asr = dhuhrSolar + asrHa;
  const maghrib = dhuhrSolar + sunriseHa;
  const isha = method.ishaIntervalMin
    ? maghrib + method.ishaIntervalMin / 60
    : dhuhrSolar + hourAngle(lat, decl, method.ishaAngle ?? 17);

  const toMin = (h: number) => Math.round((((h % 24) + 24) % 24) * 60);
  const rawMinutes: Record<string, number> = {
    Fajr: toMin(fajr),
    Sunrise: toMin(sunrise),
    Dhuhr: toMin(dhuhr),
    Asr: toMin(asr),
    Maghrib: toMin(maghrib),
    Isha: toMin(isha),
  };

  const nowMin = cityDate.getUTCHours() * 60 + cityDate.getUTCMinutes();
  const order = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  let nextName = 'Fajr';
  let nextIn = rawMinutes.Fajr + 1440 - nowMin;
  for (const name of order) {
    if (rawMinutes[name] > nowMin) {
      nextName = name;
      nextIn = rawMinutes[name] - nowMin;
      break;
    }
  }

  const sehriEnd = fajr - 10 / 60; // Islamic Foundation Bangladesh precautionary Sehri end margin

  return {
    sehriEnd: formatTimeFromHours(sehriEnd),
    fajr: formatTimeFromHours(fajr),
    sunrise: formatTimeFromHours(sunrise),
    dhuhr: formatTimeFromHours(dhuhr),
    asr: formatTimeFromHours(asr),
    maghrib: formatTimeFromHours(maghrib),
    iftar: formatTimeFromHours(maghrib),
    isha: formatTimeFromHours(isha),
    nextPrayer: {
      name: nextName,
      time: formatTimeFromHours(
        nextName === 'Fajr'
          ? fajr
          : nextName === 'Dhuhr'
          ? dhuhr
          : nextName === 'Asr'
          ? asr
          : nextName === 'Maghrib'
          ? maghrib
          : isha
      ),
      inMinutes: nextIn,
    },
    dateLabel: new Date(Date.UTC(cityYear, cityMonth - 1, cityDay, 12, 0, 0)).toLocaleDateString(
      'en-US',
      {
        timeZone: 'UTC',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }
    ),
    rawMinutes,
    currentMinutes: nowMin,
  };
}

const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Thani',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah',
];

const HIJRI_MONTHS_BN = [
  'মুহাররম',
  'সফর',
  'রবিউল আউয়াল',
  'রবিউস সানি',
  'জমাদিউল আউয়াল',
  'জমাদিউস সানি',
  'রজব',
  'শাবান',
  'রমজান',
  'শাওয়াল',
  'জিলকদ',
  'জিলহজ',
];

const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

export function toBnDigits(val: number | string): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(val).replace(/\d/g, (d) => map[Number(d)]);
}

export function toArDigits(val: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(val).replace(/\d/g, (d) => map[Number(d)]);
}

/** Pure mathematical tabular Islamic (Kuwaiti) fallback if Intl lacks Hijri support */
function gregorianToHijriFallback(date: Date): { day: number; month: number; year: number } {
  let d = date.getDate();
  let m = date.getMonth() + 1;
  let y = date.getFullYear();
  let jd =
    Math.floor((1461 * (y + 4800 + Math.floor((m - 14) / 12))) / 4) +
    Math.floor((367 * (m - 2 - 12 * Math.floor((m - 14) / 12))) / 12) -
    Math.floor((3 * Math.floor((y + 4900 + Math.floor((m - 14) / 12)) / 100)) / 4) +
    d -
    32075;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hMonth = Math.floor((24 * l) / 709);
  const hDay = l - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;
  return { day: hDay, month: hMonth, year: hYear };
}

export function getNumericHijriParts(
  date: Date,
  adjustmentDays = 0
): { day: number; month: number; year: number } {
  const adjusted =
    adjustmentDays !== 0
      ? new Date(date.getTime() + adjustmentDays * 86_400_000)
      : date;
  for (const cal of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
    try {
      const fmt = new Intl.DateTimeFormat(`en-u-ca-${cal}-nu-latn`, {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      });
      const parts = fmt.formatToParts(adjusted);
      const day = Number(parts.find((p) => p.type === 'day')?.value);
      const month = Number(parts.find((p) => p.type === 'month')?.value);
      const year = Number(parts.find((p) => p.type === 'year')?.value);
      if (day >= 1 && day <= 30 && month >= 1 && month <= 12 && year >= 1300 && year <= 1700) {
        return { day, month, year };
      }
    } catch {
      // try next calendar identifier
    }
  }
  return gregorianToHijriFallback(adjusted);
}

export function getHijriDateFormatted(
  date: Date,
  lang: 'en' | 'bn' | 'ar' = 'en',
  adjustmentDays = 0
): {
  formatted: string;
  day: string;
  month: string;
  year: string;
  gregorian: string;
} {
  const { day: dNum, month: mNum, year: yNum } = getNumericHijriParts(date, adjustmentDays);
  const idx = Math.max(0, Math.min(11, mNum - 1));

  const monthEn = HIJRI_MONTHS_EN[idx];
  const monthBn = HIJRI_MONTHS_BN[idx];
  const monthAr = HIJRI_MONTHS_AR[idx];

  let formatted = `${dNum} ${monthEn} ${yNum} AH`;
  let day = String(dNum);
  let month = monthEn;
  let year = String(yNum);

  if (lang === 'bn') {
    day = toBnDigits(dNum);
    month = monthBn;
    year = toBnDigits(yNum);
    formatted = `${day} ${month} ${year} হিজরি`;
  } else if (lang === 'ar') {
    day = toArDigits(dNum);
    month = monthAr;
    year = toArDigits(yNum);
    formatted = `${day} ${month} ${year} هـ`;
  }

  const gregorian = localizeGregorianDate(date, lang, true);
  return { formatted, day, month, year, gregorian };
}

const BANGLA_MONTHS_BN = [
  'বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন',
  'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র',
];

const BANGLA_MONTHS_EN = [
  'Boishakh', 'Joishtho', 'Asharh', 'Srabon', 'Bhadro', 'Ashwin',
  'Kartik', 'Agrahayan', 'Poush', 'Magh', 'Falgun', 'Chaitro',
];

const BANGLA_MONTHS_AR = [
  'بويشاخ', 'جويشتو', 'آشار', 'سرابون', 'بهادرو', 'آشوين',
  'كارتيك', 'أغراهايان', 'بوش', 'ماغ', 'فالغون', 'تشايترو',
];

function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Converts a Gregorian date to the Revised Bangladesh Bangla Academy calendar (বঙ্গাব্দ).
 * - Pohela Boishakh = 14 April every year.
 * - First 6 months (Boishakh–Ashwin) = 31 days; Kartik–Magh & Chaitro = 30 days.
 * - Falgun = 29 days (30 days in Gregorian leap years, i.e., Bangla year + 594).
 */
export function getBanglaDateParts(date: Date): {
  day: number;
  monthIndex: number;
  year: number;
} {
  const gYear = date.getFullYear();
  const gMonth = date.getMonth();
  const gDay = date.getDate();

  const currentUtc = Date.UTC(gYear, gMonth, gDay);
  const pohelaBoishakhThisYearUtc = Date.UTC(gYear, 3, 14); // April 14

  let banglaYear: number;
  let startUtc: number;
  if (currentUtc >= pohelaBoishakhThisYearUtc) {
    banglaYear = gYear - 593;
    startUtc = pohelaBoishakhThisYearUtc;
  } else {
    banglaYear = gYear - 594;
    startUtc = Date.UTC(gYear - 1, 3, 14);
  }

  let remainingDays = Math.floor((currentUtc - startUtc) / 86_400_000);
  const falgunDays = isGregorianLeapYear(banglaYear + 594) ? 30 : 29;
  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];

  let monthIndex = 0;
  while (monthIndex < 11 && remainingDays >= monthLengths[monthIndex]) {
    remainingDays -= monthLengths[monthIndex];
    monthIndex += 1;
  }

  return { day: remainingDays + 1, monthIndex, year: banglaYear };
}

export function getBanglaDateFormatted(
  date: Date,
  lang: 'en' | 'bn' | 'ar' = 'en'
): {
  formatted: string;
  banglaScript: string;
  day: string;
  month: string;
  year: string;
} {
  const { day: dNum, monthIndex, year: yNum } = getBanglaDateParts(date);
  const safeIdx = Math.max(0, Math.min(11, monthIndex));
  const banglaScript = `${toBnDigits(dNum)} ${BANGLA_MONTHS_BN[safeIdx]} ${toBnDigits(yNum)} বঙ্গাব্দ`;

  if (lang === 'bn') {
    return {
      formatted: banglaScript,
      banglaScript,
      day: toBnDigits(dNum),
      month: BANGLA_MONTHS_BN[safeIdx],
      year: toBnDigits(yNum),
    };
  }
  if (lang === 'ar') {
    const day = toArDigits(dNum);
    const month = BANGLA_MONTHS_AR[safeIdx];
    const year = toArDigits(yNum);
    return {
      formatted: `${day} ${month} ${year} بنغالي`,
      banglaScript,
      day,
      month,
      year,
    };
  }
  return {
    formatted: `${dNum} ${BANGLA_MONTHS_EN[safeIdx]} ${yNum} BS`,
    banglaScript,
    day: String(dNum),
    month: BANGLA_MONTHS_EN[safeIdx],
    year: String(yNum),
  };
}

export function formatMinutesDelta(mins: number, lang: 'en' | 'bn' | 'ar' = 'en'): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (lang === 'bn') {
    if (h <= 0) return `${toBnDigits(m)} মিনিট`;
    return `${toBnDigits(h)} ঘণ্টা ${toBnDigits(m)} মিনিট`;
  }
  if (lang === 'ar') {
    if (h <= 0) return `${toArDigits(m)} د`;
    return `${toArDigits(h)} س ${toArDigits(m)} د`;
  }
  if (h <= 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function formatCountdownHMS(totalSeconds: number, lang: 'en' | 'bn' | 'ar' = 'en'): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  const raw = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  if (lang === 'bn') return toBnDigits(raw);
  if (lang === 'ar') return toArDigits(raw);
  return raw;
}

export function getNextFastEvent(
  now: Date,
  schedule: PrayerSchedule,
  timezoneOffsetHours?: number
): { kind: 'Sehri' | 'Iftar'; time: string; remainingSeconds: number } {
  const tz =
    typeof timezoneOffsetHours === 'number'
      ? timezoneOffsetHours
      : -now.getTimezoneOffset() / 60;
  const cityNow = new Date(now.getTime() + tz * 3600_000);
  const nowSec =
    cityNow.getUTCHours() * 3600 + cityNow.getUTCMinutes() * 60 + cityNow.getUTCSeconds();

  const parseToSec = (t: string) => {
    const m = t.match(/(\d{1,2}):(\d{2})/);
    if (!m) return 0;
    let h = Number(m[1]);
    const min = Number(m[2]);
    if (/pm/i.test(t) && h !== 12) h += 12;
    if (/am/i.test(t) && h === 12) h = 0;
    return h * 3600 + min * 60;
  };

  const sehriSec = parseToSec(schedule.sehriEnd);
  const iftarSec = parseToSec(schedule.iftar);

  if (nowSec < sehriSec) {
    return { kind: 'Sehri', time: schedule.sehriEnd, remainingSeconds: sehriSec - nowSec };
  }
  if (nowSec < iftarSec) {
    return { kind: 'Iftar', time: schedule.iftar, remainingSeconds: iftarSec - nowSec };
  }
  return {
    kind: 'Sehri',
    time: schedule.sehriEnd,
    remainingSeconds: 86400 - nowSec + sehriSec,
  };
}

export interface RamadanDayRow {
  ramadanDay: number;
  date: Date;
  isToday: boolean;
  sehriEnd: string;
  fajr: string;
  iftar: string;
  dhuhr: string;
  asr: string;
  isha: string;
  hijriYear: number;
}

/**
 * Finds the current or next Ramadan 1st date under the active Hijri adjustment
 * and generates a 30-day Sehri / Fajr / Iftar timetable for the chosen coordinates.
 */
export function calculateRamadanTimetable(
  referenceDate: Date,
  lat: number,
  lng: number,
  methodId: PrayerCalcMethod,
  asrSchool: AsrSchool,
  timezoneOffsetHours?: number,
  adjustmentDays = 0
): { hijriYear: number; isCurrentlyRamadan: boolean; days: RamadanDayRow[] } {
  // Scan forward up to 380 days (or rewind if currently in Ramadan)
  const baseNoon = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0,
    0
  );
  const todayParts = getNumericHijriParts(baseNoon, adjustmentDays);
  let startDate = new Date(baseNoon);
  let isCurrentlyRamadan = false;

  if (todayParts.month === 9) {
    isCurrentlyRamadan = true;
    startDate.setDate(startDate.getDate() - (todayParts.day - 1));
  } else {
    for (let i = 1; i <= 380; i++) {
      const probe = new Date(baseNoon);
      probe.setDate(probe.getDate() + i);
      const p = getNumericHijriParts(probe, adjustmentDays);
      if (p.month === 9 && p.day === 1) {
        startDate = probe;
        break;
      }
    }
  }

  const targetYear = getNumericHijriParts(startDate, adjustmentDays).year;
  const days: RamadanDayRow[] = [];

  for (let i = 0; i < 30; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const sched = calculatePrayerTimes(d, lat, lng, methodId, asrSchool, timezoneOffsetHours);
    const isToday =
      d.getFullYear() === referenceDate.getFullYear() &&
      d.getMonth() === referenceDate.getMonth() &&
      d.getDate() === referenceDate.getDate();
    days.push({
      ramadanDay: i + 1,
      date: d,
      isToday,
      sehriEnd: sched.sehriEnd,
      fajr: sched.fajr,
      iftar: sched.iftar,
      dhuhr: sched.dhuhr,
      asr: sched.asr,
      isha: sched.isha,
      hijriYear: targetYear,
    });
  }

  return { hijriYear: targetYear, isCurrentlyRamadan, days };
}

