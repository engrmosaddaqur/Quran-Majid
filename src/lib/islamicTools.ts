import type { AsrSchool, PrayerCalcMethod } from '../types/quran';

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

export function compassDirectionLabel(bearing: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(normalizeAngle(bearing) / 45) % 8;
  return dirs[idx];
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
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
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

  return {
    fajr: formatTimeFromHours(fajr),
    sunrise: formatTimeFromHours(sunrise),
    dhuhr: formatTimeFromHours(dhuhr),
    asr: formatTimeFromHours(asr),
    maghrib: formatTimeFromHours(maghrib),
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

export function getNumericHijriParts(date: Date): { day: number; month: number; year: number } {
  for (const cal of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
    try {
      const fmt = new Intl.DateTimeFormat(`en-u-ca-${cal}-nu-latn`, {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      });
      const parts = fmt.formatToParts(date);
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
  return gregorianToHijriFallback(date);
}

export function getHijriDateFormatted(
  date: Date,
  lang: 'en' | 'bn' | 'ar' = 'en'
): {
  formatted: string;
  day: string;
  month: string;
  year: string;
  gregorian: string;
} {
  const { day: dNum, month: mNum, year: yNum } = getNumericHijriParts(date);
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

  const gregorian = date.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return { formatted, day, month, year, gregorian };
}

export function formatMinutesDelta(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return `${m}m`;
  return `${h}h ${m}m`;
}
