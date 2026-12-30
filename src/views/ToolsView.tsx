import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Compass,
  HandHeart,
  LocateFixed,
  MapPin,
  MoonStar,
  Sparkles,
  SunMoon,
  Timer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INTERNATIONAL_CITIES, PRESET_CITIES, formatNumber } from '../lib/catalog';
import { BANGLADESH_DISTRICTS, BD_DIVISIONS } from '../lib/bangladeshDistricts';
import {
  PRAYER_METHODS,
  calculateDistanceToKaabaKm,
  calculatePrayerTimes,
  calculateQiblaBearing,
  compassDirectionLabel,
  formatLocalizedNumber,
  formatMinutesDelta,
  getBanglaDateFormatted,
  getHijriDateFormatted,
  getNumericHijriParts,
  localizeCityName,
  localizeGregorianDate,
  localizePrayerDesc,
  localizePrayerMethod,
  localizePrayerName,
  localizeTime,
  localizeWeekdayShort,
  toArDigits,
  toBnDigits,
} from '../lib/islamicTools';
import { t } from '../lib/i18n';
import type { AsrSchool, PrayerCalcMethod } from '../types/quran';
import { CornerArabesque } from '../components/Ornaments';
import { RamadanTimetableCard } from '../components/tools/RamadanTimetableCard';
import { TasbihCard } from '../components/tools/TasbihCard';
import { ZakatCalculatorCard } from '../components/tools/ZakatCalculatorCard';
import { DuasCollectionCard } from '../components/tools/DuasCollectionCard';
import { AdhkarCard } from '../components/tools/AdhkarCard';
import { AsmaUlHusnaCard } from '../components/tools/AsmaUlHusnaCard';
import { HabitTrackerCard } from '../components/tools/HabitTrackerCard';

interface IslamicOccasion {
  month: number;
  day: number;
  labelEn: string;
  labelBn: string;
  labelAr: string;
}

const ISLAMIC_OCCASIONS: IslamicOccasion[] = [
  { month: 1, day: 1, labelEn: 'Islamic New Year (1 Muharram)', labelBn: 'হিজরি নববর্ষ (১ মুহাররম)', labelAr: 'رأس السنة الهجرية' },
  { month: 1, day: 10, labelEn: 'Day of Ashura (10 Muharram)', labelBn: 'পবিত্র আশুরা (১০ মুহাররম)', labelAr: 'يوم عاشوراء' },
  { month: 3, day: 12, labelEn: '12 Rabi al-Awwal', labelBn: '১২ রবিউল আউয়াল', labelAr: '١٢ ربيع الأول' },
  { month: 8, day: 15, labelEn: '15 Shaban (Nisf Shaban)', labelBn: '১৫ শাবান (শবে বরাত)', labelAr: 'ليلة النصف من شعبان' },
  { month: 9, day: 1, labelEn: 'First Day of Ramadan', labelBn: 'পবিত্র রমজান শুরু', labelAr: 'بداية شهر رمضان' },
  { month: 9, day: 27, labelEn: '27th Ramadan (Odd night)', labelBn: '২৭ রমজান (শবে কদরের সম্ভাব্য রাত)', labelAr: 'ليلة ٢٧ رمضان' },
  { month: 10, day: 1, labelEn: 'Eid ul-Fitr', labelBn: 'ঈদুল ফিতর', labelAr: 'عيد الفطر' },
  { month: 12, day: 9, labelEn: 'Day of Arafah (9 Dhul Hijjah)', labelBn: 'আরাফার দিন (৯ জিলহজ)', labelAr: 'يوم عرفة' },
  { month: 12, day: 10, labelEn: 'Eid ul-Adha', labelBn: 'ঈদুল আযহা', labelAr: 'عيد الأضحى' },
];

export const ToolsView: React.FC = () => {
  const { settings, updateSettings, showToast, toolsSubTab, setToolsSubTab } = useApp();
  const lang = settings.uiLanguage;
  const tr = t(lang);
  const [locLoading, setLocLoading] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [compassActive, setCompassActive] = useState(false);
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);
  const hijri = useMemo(
    () => getHijriDateFormatted(now, settings.uiLanguage, settings.hijriAdjustmentDays),
    [now, settings.uiLanguage, settings.hijriAdjustmentDays]
  );
  const banglaToday = useMemo(
    () => getBanglaDateFormatted(now, settings.uiLanguage),
    [now, settings.uiLanguage]
  );

  const schedule = useMemo(
    () =>
      calculatePrayerTimes(
        now,
        settings.prayerLocation.lat,
        settings.prayerLocation.lng,
        settings.prayerMethod,
        settings.asrSchool,
        settings.prayerLocation.timezoneOffsetHours
      ),
    [now, settings.prayerLocation, settings.prayerMethod, settings.asrSchool]
  );

  const qiblaBearing = useMemo(
    () => calculateQiblaBearing(settings.prayerLocation.lat, settings.prayerLocation.lng),
    [settings.prayerLocation]
  );
  const kaabaKm = useMemo(
    () => calculateDistanceToKaabaKm(settings.prayerLocation.lat, settings.prayerLocation.lng),
    [settings.prayerLocation]
  );

  // Build selected Gregorian month paired with Hijri day, Bangla date, Sunnah fasts, and occasions
  const calendarDays = useMemo(() => {
    const viewDate = new Date(now.getFullYear(), now.getMonth() + calendarMonthOffset, 1);
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<{
      iso: string;
      date: Date;
      gDay: number;
      hDay: string;
      hNum: number;
      hMonth: number;
      bDay: string;
      isToday: boolean;
      isWhiteDay: boolean;
      isSunnahFast: boolean;
      occasion?: IslamicOccasion;
    } | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const date = new Date(year, month, d);
      const { day: hNum, month: hMonth } = getNumericHijriParts(date, settings.hijriAdjustmentDays);
      const hDay =
        settings.uiLanguage === 'bn'
          ? toBnDigits(hNum)
          : settings.uiLanguage === 'ar'
          ? toArDigits(hNum)
          : String(hNum);
      const bParts = getBanglaDateFormatted(date, settings.uiLanguage);
      const bDay = `${bParts.day} ${bParts.month}`;
      const dow = date.getDay();
      const isToday =
        d === now.getDate() && month === now.getMonth() && year === now.getFullYear();
      const isWhiteDay = hNum === 13 || hNum === 14 || hNum === 15;
      const isSunnahFast = dow === 1 || dow === 4;
      const occasion = ISLAMIC_OCCASIONS.find((o) => o.month === hMonth && o.day === hNum);
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        iso,
        date,
        gDay: d,
        hDay,
        hNum,
        hMonth,
        bDay,
        isToday,
        isWhiteDay,
        isSunnahFast,
        occasion,
      });
    }
    const monthTitle =
      lang === 'bn'
        ? viewDate.toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' })
        : lang === 'ar'
        ? viewDate.toLocaleDateString('ar-SA', { month: 'long', year: 'numeric' })
        : viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    return {
      monthTitle,
      cells,
    };
  }, [now, calendarMonthOffset, lang, settings.hijriAdjustmentDays, settings.uiLanguage]);

  const selectedCell = useMemo(() => {
    if (!selectedDayIso) return null;
    return calendarDays.cells.find((c) => c?.iso === selectedDayIso) || null;
  }, [calendarDays.cells, selectedDayIso]);

  const requestGPS = () => {
    if (!navigator.geolocation) {
      showToast(
        lang === 'bn'
          ? 'এই ব্রাউজারে জিপিএস সমর্থিত নয়।'
          : lang === 'ar'
          ? 'تحديد الموقع غير مدعوم في هذا المتصفح.'
          : 'Geolocation is not supported in this browser.'
      );
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateSettings({
          prayerLocation: {
            name: `GPS (${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°)`,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            timezoneOffsetHours: -new Date().getTimezoneOffset() / 60,
            source: 'gps',
          },
        });
        setLocLoading(false);
        showToast(
          lang === 'bn'
            ? 'জিপিএস থেকে অবস্থান হালনাগাদ করা হয়েছে'
            : lang === 'ar'
            ? 'تم تحديث الموقع من GPS'
            : 'Updated prayer location from GPS'
        );
      },
      () => {
        setLocLoading(false);
        showToast(
          lang === 'bn'
            ? 'লোকেশন অনুমতি পাওয়া যায়নি — তালিকা থেকে জেলা নির্বাচন করুন।'
            : lang === 'ar'
            ? 'تم رفض إذن الموقع — اختر مدينة يدوياً.'
            : 'Location permission denied — choose a city manually.'
        );
      },
      { timeout: 8000 }
    );
  };

  useEffect(() => {
    if (!compassActive) return;
    let hasAbsolute = false;
    const handleAbsolute = (e: Event) => {
      const de = e as DeviceOrientationEvent;
      if (typeof de.alpha === 'number') {
        hasAbsolute = true;
        setDeviceHeading((360 - de.alpha) % 360);
      }
    };
    const handler = (e: DeviceOrientationEvent) => {
      const ext = e as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof ext.webkitCompassHeading === 'number') {
        setDeviceHeading(ext.webkitCompassHeading);
      } else if (!hasAbsolute && typeof e.alpha === 'number') {
        setDeviceHeading((360 - e.alpha) % 360);
      }
    };
    window.addEventListener('deviceorientationabsolute', handleAbsolute, true);
    window.addEventListener('deviceorientation', handler, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleAbsolute, true);
      window.removeEventListener('deviceorientation', handler, true);
    };
  }, [compassActive]);

  const enableCompass = async () => {
    const devOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const res = await devOri.requestPermission();
        if (res !== 'granted') {
          showToast(
            lang === 'bn'
              ? 'কম্পাস সেন্সরের অনুমতি পাওয়া যায়নি।'
              : lang === 'ar'
              ? 'تم رفض إذن البوصلة.'
              : 'Compass sensor permission denied.'
          );
          return;
        }
      } catch {
        showToast(
          lang === 'bn'
            ? 'কম্পাস সেন্সর উপলব্ধ নয়।'
            : lang === 'ar'
            ? 'مستشعر البوصلة غير متوفر.'
            : 'Compass sensor unavailable.'
        );
        return;
      }
    }
    setCompassActive(true);
    showToast(
      lang === 'bn'
        ? 'কম্পাস সেন্সর চালু হয়েছে (সমর্থিত মোবাইল ডিভাইসে কাজ করে)।'
        : lang === 'ar'
        ? 'تم تفعيل مستشعر البوصلة.'
        : 'Compass sensor enabled (available on supported mobile devices).'
    );
  };

  const needleRotation = deviceHeading !== null ? qiblaBearing - deviceHeading : qiblaBearing;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--qm-primary)]">
            {lang === 'bn'
              ? 'সহায়ক ইসলামী টুলস'
              : lang === 'ar'
              ? 'أدوات إسلامية مساعدة'
              : 'Supplementary Islamic Tools'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
            {lang === 'bn'
              ? 'নামাজ, রমজান, তাসবিহ, যাকাত ও দোয়া'
              : lang === 'ar'
              ? 'الصلاة ورمضان والتسبيح والزكاة والأدعية'
              : 'Prayer, Ramadan, Tasbih, Zakat & Duas'}
          </h1>
          <p className="text-xs text-[var(--qm-ink-muted)] mt-1">
            {lang === 'bn'
              ? 'বাংলাদেশের ৬৪ জেলা ও আন্তর্জাতিক শহরের সঠিক সময়সূচী। আপনার ডিভাইসেই হিসাব করা হয়।'
              : lang === 'ar'
              ? 'مواقيت دقيقة لـ ٦٤ منطقة في بنغلاديش ومدن عالمية — تُحسب محلياً على جهازك.'
              : 'Accurate local calculations for all 64 Bangladesh districts & world cities — computed privately on your device.'}
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <nav
        className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--qm-surface-alt)] w-fit max-w-full overflow-x-auto"
        aria-label="Islamic tools sections"
      >
        {(
          [
            ['prayer', lang === 'bn' ? 'নামাজ ও কিবলা' : lang === 'ar' ? 'الصلاة والقبلة' : 'Prayer & Qibla', Compass],
            ['ramadan', lang === 'bn' ? 'রমজান সূচি' : lang === 'ar' ? 'رمضان' : 'Ramadan', MoonStar],
            ['tasbih', lang === 'bn' ? 'তাসবিহ' : lang === 'ar' ? 'التسبيح' : 'Tasbih', Timer],
            ['adhkar', lang === 'bn' ? 'সকাল-সন্ধ্যা আযকার' : lang === 'ar' ? 'الأذكار' : 'Adhkar', SunMoon],
            ['habits', lang === 'bn' ? 'দৈনিক আমল' : lang === 'ar' ? 'المتابعة اليومية' : 'Habits', CheckSquare],
            ['asma', lang === 'bn' ? '৯৯ নাম' : lang === 'ar' ? 'الأسماء الحسنى' : '99 Names', Sparkles],
            ['zakat', lang === 'bn' ? 'যাকাত' : lang === 'ar' ? 'الزكاة' : 'Zakat', Calculator],
            ['duas', lang === 'bn' ? 'দোয়া ও জিকির' : lang === 'ar' ? 'الأدعية' : 'Duas', HandHeart],
          ] as const
        ).map(([id, lbl, Icon]) => {
          const active = toolsSubTab === id;
          return (
            <button
              key={id}
              onClick={() => setToolsSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                  : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {lbl}
            </button>
          );
        })}
      </nav>

      {/* Location & Calculation Controls (shown on Prayer & Ramadan tabs) */}
      {(toolsSubTab === 'prayer' || toolsSubTab === 'ramadan') && (
      <section className="rounded-2xl qm-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <label className="text-[11px] font-medium text-[var(--qm-ink-muted)] block mb-1">
            {lang === 'bn'
              ? 'জেলা / শহর (৬৪ জেলা)'
              : lang === 'ar'
              ? 'المنطقة / المدينة (٦٤ منطقة)'
              : 'District / City (64 BD Districts)'}
          </label>
          <div className="flex gap-2">
            <select
              value={settings.prayerLocation.name}
              onChange={(e) => {
                const hit = PRESET_CITIES.find((c) => c.name === e.target.value);
                if (hit) updateSettings({ prayerLocation: hit });
              }}
              className="flex-1 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
            >
              {!PRESET_CITIES.some((c) => c.name === settings.prayerLocation.name) && (
                <option value={settings.prayerLocation.name}>
                  {settings.prayerLocation.name}
                </option>
              )}
              {BD_DIVISIONS.map((div) => (
                <optgroup
                  key={div.id}
                  label={lang === 'bn' ? div.bn : lang === 'ar' ? div.ar : div.en}
                >
                  {BANGLADESH_DISTRICTS.filter((d) => d.division === div.id).map((d) => (
                    <option key={d.name} value={d.name}>
                      {lang === 'bn' ? d.nameBn : lang === 'ar' ? d.nameAr : d.name}
                    </option>
                  ))}
                </optgroup>
              ))}
              <optgroup
                label={lang === 'bn' ? 'আন্তর্জাতিক শহর' : lang === 'ar' ? 'مدن عالمية' : 'International Cities'}
              >
                {INTERNATIONAL_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {localizeCityName(c.name, lang)}
                  </option>
                ))}
              </optgroup>
            </select>
            <button
              onClick={requestGPS}
              disabled={locLoading}
              className="px-3 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              title="Use GPS location"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              {locLoading ? '…' : lang === 'bn' ? 'জিপিএস' : lang === 'ar' ? 'موقع' : 'GPS'}
            </button>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-medium text-[var(--qm-ink-muted)] block mb-1">
            {lang === 'bn' ? 'হিসাবের পদ্ধতি' : lang === 'ar' ? 'طريقة الحساب' : 'Calculation Method'}
          </label>
          <select
            value={settings.prayerMethod}
            onChange={(e) => updateSettings({ prayerMethod: e.target.value as PrayerCalcMethod })}
            className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
          >
            {Object.values(PRAYER_METHODS).map((m) => (
              <option key={m.id} value={m.id}>
                {localizePrayerMethod(m.id, lang).name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-medium text-[var(--qm-ink-muted)] block mb-1">
            {lang === 'bn' ? 'আসরের মাজহাব' : lang === 'ar' ? 'مذهب العصر' : 'Asr Juristic School'}
          </label>
          <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg">
            {(
              [
                ['hanafi', lang === 'bn' ? 'হানাফি' : lang === 'ar' ? 'حنفي' : 'Hanafi'],
                ['shafi', lang === 'bn' ? 'শাফেয়ী / সাধারণ' : lang === 'ar' ? 'شافعي / قياسي' : 'Shafi / Standard'],
              ] as Array<[AsrSchool, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                onClick={() => updateSettings({ asrSchool: val })}
                className={`flex-1 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  settings.asrSchool === val
                    ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                    : 'text-[var(--qm-ink-muted)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </section>
      )}

      {toolsSubTab === 'ramadan' && <RamadanTimetableCard />}
      {toolsSubTab === 'tasbih' && <TasbihCard />}
      {toolsSubTab === 'adhkar' && <AdhkarCard />}
      {toolsSubTab === 'habits' && <HabitTrackerCard />}
      {toolsSubTab === 'asma' && <AsmaUlHusnaCard />}
      {toolsSubTab === 'zakat' && <ZakatCalculatorCard />}
      {toolsSubTab === 'duas' && <DuasCollectionCard />}

      {toolsSubTab === 'prayer' && (
      <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Prayer Times Card */}
        <section className="lg:col-span-6 rounded-2xl qm-card p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                {lang === 'bn' ? 'দৈনিক নামাজের সময়সূচী' : lang === 'ar' ? 'جدول الصلوات اليومي' : 'Daily Prayer Schedule'}
              </h2>
              <span className="text-xs font-medium text-[var(--qm-gold)] tabular-nums">
                {localizePrayerName(schedule.nextPrayer.name, lang)}{' '}
                {tr.inPrefix ? `${tr.inPrefix} ` : ''}
                {formatMinutesDelta(schedule.nextPrayer.inMinutes, lang)}
                {tr.afterSuffix ? ` ${tr.afterSuffix}` : ''}
              </span>
            </div>
            <p className="text-xs text-[var(--qm-ink-muted)] inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
              {localizeCityName(settings.prayerLocation.name, lang)} ·{' '}
              {(() => {
                const tz =
                  typeof settings.prayerLocation.timezoneOffsetHours === 'number'
                    ? settings.prayerLocation.timezoneOffsetHours
                    : -now.getTimezoneOffset() / 60;
                const shifted = new Date(now.getTime() + tz * 3600_000);
                const cityLocalNoon = new Date(
                  shifted.getUTCFullYear(),
                  shifted.getUTCMonth(),
                  shifted.getUTCDate(),
                  12,
                  0,
                  0
                );
                return localizeGregorianDate(cityLocalNoon, lang, true);
              })()}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div className="rounded-xl border border-[var(--qm-border)] bg-[var(--qm-surface-alt)]/70 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-[var(--qm-ink-muted)] font-medium">
                {localizePrayerName('Sehri', lang)}
              </span>
              <span className="text-sm font-semibold text-[var(--qm-ink)]">
                {localizeTime(schedule.sehriEnd, lang)}
              </span>
            </div>
            <div className="rounded-xl border border-[var(--qm-gold-line)]/60 bg-[var(--qm-gold-soft)]/50 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-[var(--qm-ink-muted)] font-medium">
                {localizePrayerName('Iftar', lang)}
              </span>
              <span className="text-sm font-semibold text-[var(--qm-gold)]">
                {localizeTime(schedule.iftar, lang)}
              </span>
            </div>
          </div>

          <div className="divide-y divide-[var(--qm-border)] border-y border-[var(--qm-border)]">
            {[
              ['Fajr', schedule.fajr],
              ['Sunrise', schedule.sunrise],
              ['Dhuhr', schedule.dhuhr],
              ['Asr', schedule.asr],
              ['Maghrib', schedule.maghrib],
              ['Isha', schedule.isha],
            ].map(([name, time]) => {
              const isNext = schedule.nextPrayer.name === name;
              return (
                <div
                  key={name}
                  className={`py-3 px-2 flex items-center justify-between ${
                    isNext ? 'bg-[var(--qm-primary-soft)] rounded-lg my-0.5' : ''
                  }`}
                >
                  <div>
                    <p className={`text-sm font-semibold ${isNext ? 'text-[var(--qm-primary)]' : 'text-[var(--qm-ink)]'}`}>
                      {localizePrayerName(name, lang)} {isNext ? `· ${tr.nextLabel}` : ''}
                    </p>
                    <p className="text-[11px] text-[var(--qm-ink-muted)]">
                      {localizePrayerDesc(name, lang, settings.asrSchool === 'hanafi')}
                    </p>
                  </div>
                  <span className={`text-base font-semibold tabular-nums ${isNext ? 'text-[var(--qm-primary)]' : 'text-[var(--qm-ink)]'}`}>
                    {localizeTime(time, lang)}
                  </span>
                </div>
              );
            })}
          </div>

          {(() => {
            const parseMin = (str: string) => {
              const m = str.match(/(\d{1,2}):(\d{2})/);
              if (!m) return 0;
              let h = Number(m[1]);
              const min = Number(m[2]);
              if (/pm/i.test(str) && h !== 12) h += 12;
              if (/am/i.test(str) && h === 12) h = 0;
              return h * 60 + min;
            };
            const fajrMin = parseMin(schedule.fajr);
            const ishaMin = parseMin(schedule.isha);
            const curMin = schedule.currentMinutes;
            const span = Math.max(1, ishaMin - fajrMin);
            const pct = Math.max(0, Math.min(100, ((curMin - fajrMin) / span) * 100));
            return (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[var(--qm-ink-muted)] tabular-nums">
                  <span>{localizePrayerName('Fajr', lang)} ({localizeTime(schedule.fajr, lang)})</span>
                  <span className="font-medium text-[var(--qm-primary)]">
                    {lang === 'bn'
                      ? `${toBnDigits(Math.round(pct))}% সময় অতিবাহিত`
                      : lang === 'ar'
                      ? `${toArDigits(Math.round(pct))}% من اليوم`
                      : `${Math.round(pct)}% of prayer day`}
                  </span>
                  <span>{localizePrayerName('Isha', lang)} ({localizeTime(schedule.isha, lang)})</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--qm-surface-alt)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      background: 'linear-gradient(90deg, var(--qm-primary), var(--qm-gold))',
                    }}
                  />
                </div>
              </div>
            );
          })()}

          <p className="text-[11px] text-[var(--qm-ink-muted)] leading-relaxed">
            <strong>{lang === 'bn' ? 'পদ্ধতি নোট:' : lang === 'ar' ? 'ملاحظة:' : 'Method note:'}</strong>{' '}
            {localizePrayerMethod(settings.prayerMethod, lang).description}.{' '}
            {lang === 'bn'
              ? 'ইসলামিক ফাউন্ডেশন বাংলাদেশের মানদণ্ড অনুসারে সাহরির শেষ সময় ফজরের ১০ মিনিট আগে এবং ইফতার মাগরিবের সময় ধরা হয়েছে।'
              : lang === 'ar'
              ? 'يُحسب وقت نهاية السحور قبل الفجر بـ ١٠ دقائق احتياطاً والإفطار عند أذان المغرب.'
              : <>Sehri ends includes a 10-minute precautionary margin before Fajr (Islamic Foundation Bangladesh standard); Iftar begins at Maghrib/sunset.</>}
          </p>
        </section>

        {/* Interactive Qibla Compass */}
        <section className="lg:col-span-6 rounded-2xl qm-folio-frame qm-pattern-subtle p-6 sm:p-7 flex flex-col items-center justify-between text-center space-y-4">
          <CornerArabesque position="tl" />
          <CornerArabesque position="tr" />
          <CornerArabesque position="bl" />
          <CornerArabesque position="br" />
          <div className="relative z-10 w-full flex items-center justify-between">
            <div className="text-left">
              <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                {lang === 'bn' ? 'কিবলা কম্পাস' : lang === 'ar' ? 'بوصلة القبلة' : 'Qibla Compass'}
              </h2>
              <p className="text-xs text-[var(--qm-ink-muted)] tabular-nums">
                {formatNumber(qiblaBearing.toFixed(1), lang)}° {compassDirectionLabel(qiblaBearing, lang)}{' '}
                · {formatLocalizedNumber(kaabaKm, lang)} {tr.kmUnit}
              </p>
            </div>
            <button
              onClick={enableCompass}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
              {compassActive
                ? lang === 'bn'
                  ? 'সেন্সর চালু'
                  : lang === 'ar'
                  ? 'المستشعر يعمل'
                  : 'Sensor On'
                : lang === 'bn'
                ? 'লাইভ সেন্সর'
                : lang === 'ar'
                ? 'مستشعر حي'
                : 'Live Sensor'}
            </button>
          </div>

          {/* Heirloom Brass & Emerald Astrolabe Qibla Compass */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 my-2">
            <svg viewBox="0 0 260 260" className="w-full h-full">
              <defs>
                <radialGradient id="qm-dial-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--qm-surface)" />
                  <stop offset="78%" stopColor="var(--qm-surface)" />
                  <stop offset="100%" stopColor="var(--qm-surface-alt)" />
                </radialGradient>
                <filter id="qm-needle-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#09382c" floodOpacity="0.25" />
                </filter>
              </defs>

              {/* Outer brass bezel */}
              <circle
                cx="130"
                cy="130"
                r="122"
                fill="var(--qm-surface-alt)"
                stroke="var(--qm-gold-line)"
                strokeWidth="1.5"
              />
              <circle
                cx="130"
                cy="130"
                r="116"
                fill="url(#qm-dial-glow)"
                stroke="var(--qm-border-strong)"
                strokeWidth="1"
              />

              {/* Fine engraved degree ticks (every 5° / 15° / 30°) */}
              {Array.from({ length: 72 }, (_, i) => {
                const deg = i * 5;
                const ang = (deg * Math.PI) / 180;
                const isMajor = deg % 30 === 0;
                const isMid = deg % 15 === 0 && !isMajor;
                const rOuter = 114;
                const rInner = isMajor ? 102 : isMid ? 106 : 109.5;
                return (
                  <line
                    key={deg}
                    x1={130 + rInner * Math.sin(ang)}
                    y1={130 - rInner * Math.cos(ang)}
                    x2={130 + rOuter * Math.sin(ang)}
                    y2={130 - rOuter * Math.cos(ang)}
                    stroke={isMajor ? 'var(--qm-gold)' : 'var(--qm-ink-muted)'}
                    strokeOpacity={isMajor ? 0.9 : isMid ? 0.6 : 0.35}
                    strokeWidth={isMajor ? 1.8 : isMid ? 1.2 : 0.7}
                  />
                );
              })}

              {/* Concentric emerald & gold astrolabe rings */}
              <circle
                cx="130"
                cy="130"
                r="86"
                fill="none"
                stroke="var(--qm-gold)"
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
              <circle
                cx="130"
                cy="130"
                r="62"
                fill="none"
                stroke="var(--qm-primary)"
                strokeOpacity="0.16"
                strokeWidth="0.8"
                strokeDasharray="3 4"
              />
              {/* Subtle geometric 8-point inner star */}
              <g opacity="0.14" stroke="var(--qm-primary)" strokeWidth="0.9" fill="none">
                <rect x="92" y="92" width="76" height="76" />
                <rect x="92" y="92" width="76" height="76" transform="rotate(45 130 130)" />
              </g>

              {/* Crosshairs */}
              <line x1="130" y1="48" x2="130" y2="212" stroke="var(--qm-border-strong)" strokeOpacity="0.4" strokeWidth="0.7" />
              <line x1="48" y1="130" x2="212" y2="130" stroke="var(--qm-border-strong)" strokeOpacity="0.4" strokeWidth="0.7" />

              {/* Cardinal Labels */}
              <text x="130" y="38" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--qm-primary)">N</text>
              <text x="225" y="135" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--qm-ink-muted)">E</text>
              <text x="130" y="230" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--qm-ink-muted)">S</text>
              <text x="35" y="135" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--qm-ink-muted)">W</text>

              {/* Intercardinal Labels */}
              <text x="193" y="69" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="var(--qm-ink-muted)" opacity="0.75">NE</text>
              <text x="193" y="196" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="var(--qm-ink-muted)" opacity="0.75">SE</text>
              <text x="67" y="196" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="var(--qm-ink-muted)" opacity="0.75">SW</text>
              <text x="67" y="69" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="var(--qm-ink-muted)" opacity="0.75">NW</text>

              {/* Rotating Qibla Pointer with detailed Kaaba crest */}
              <g
                transform={`rotate(${needleRotation} 130 130)`}
                style={{ transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                filter="url(#qm-needle-shadow)"
              >
                <polygon points="130,48 138,130 130,130" fill="var(--qm-primary)" />
                <polygon points="130,48 122,130 130,130" fill="var(--qm-primary-deep)" />
                <polygon points="130,198 136,130 124,130" fill="var(--qm-ink-muted)" opacity="0.32" />

                {/* Miniature Kaaba crest (black stone cube with gold Kiswah band) */}
                <g transform="translate(130 48)">
                  <rect x="-8.5" y="-13" width="17" height="17" rx="2.5" fill="#171715" stroke="var(--qm-gold)" strokeWidth="1.2" />
                  <rect x="-8" y="-8.5" width="16" height="2.6" fill="var(--qm-gold)" />
                </g>

                {/* Gilded center pivot */}
                <circle cx="130" cy="130" r="9.5" fill="var(--qm-surface)" stroke="var(--qm-gold)" strokeWidth="2.2" />
                <circle cx="130" cy="130" r="3.5" fill="var(--qm-primary)" />
              </g>
            </svg>
          </div>

          <p className="text-[11px] text-[var(--qm-ink-muted)] leading-relaxed max-w-sm">
            {deviceHeading !== null
              ? lang === 'bn'
                ? `লাইভ দিক: ${toBnDigits(Math.round(deviceHeading))}°। সোনালি কাবা চিহ্নটি সোজা সামনে রাখুন।`
                : lang === 'ar'
                ? `الاتجاه المباشر: ${toArDigits(Math.round(deviceHeading))}°. وجّه علامة الكعبة الذهبية للأمام.`
                : `Live heading: ${Math.round(deviceHeading)}°. Align the gold Kaaba marker straight ahead.`
              : lang === 'bn'
              ? 'ম্যাগনেটোমিটারবিহীন ব্রাউজারে কাঁটাটি উত্তর দিক থেকে মসজিদুল হারামের (২১.৪২২৫° উত্তর, ৩৯.৮২৬২° পূর্ব) সঠিক কোণ নির্দেশ করে।'
              : lang === 'ar'
              ? 'في المتصفحات بدون مستشعر مغناطيسي، يشير المؤشر للزاوية الدقيقة نحو المسجد الحرام.'
              : 'On desktop browsers without a magnetometer, the needle shows the exact bearing clockwise from True North toward Al-Masjid al-Haram (21.4225° N, 39.8262° E).'}
          </p>
        </section>
      </div>

      {/* Interactive Monthly Hijri / Bangla / Gregorian Calendar */}
      <section className="rounded-2xl qm-card p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[var(--qm-primary)]" />
              {calendarDays.monthTitle}
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
              {lang === 'bn' ? 'আজকের হিজরি তারিখ:' : lang === 'ar' ? 'التاريخ الهجري اليوم:' : 'Corresponding Hijri date today:'}{' '}
              <strong className="text-[var(--qm-ink)]">{hijri.formatted}</strong>{' '}
              (
              {settings.hijriAdjustmentDays === -1
                ? lang === 'bn'
                  ? 'ইসলামিক ফাউন্ডেশন বাংলাদেশ · চাঁদ দেখা সমন্বয় -১ দিন'
                  : lang === 'ar'
                  ? 'مؤسسة بنغلاديش الإسلامية · تعديل -١ يوم'
                  : 'Islamic Foundation Bangladesh · -1 day'
                : settings.hijriAdjustmentDays === 0
                ? lang === 'bn'
                  ? 'উম্মুল কুরা / সৌদি আরব'
                  : lang === 'ar'
                  ? 'أم القرى / السعودية'
                  : 'Umm al-Qura / Saudi'
                : lang === 'bn'
                ? `সমন্বয় ${settings.hijriAdjustmentDays > 0 ? '+' : ''}${toBnDigits(settings.hijriAdjustmentDays)} দিন`
                : lang === 'ar'
                ? `تعديل ${settings.hijriAdjustmentDays > 0 ? '+' : ''}${toArDigits(settings.hijriAdjustmentDays)} يوم`
                : `Adjusted ${settings.hijriAdjustmentDays > 0 ? '+' : ''}${settings.hijriAdjustmentDays}d`}
              )
            </p>
            <p className="text-xs font-bengali text-[var(--qm-primary)] font-medium mt-0.5">
              {lang === 'bn' ? 'বাংলা তারিখ:' : lang === 'ar' ? 'التاريخ البنغالي:' : 'Bangla date:'}{' '}
              {banglaToday.formatted}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setCalendarMonthOffset((v) => v - 1);
                  setSelectedDayIso(null);
                }}
                className="px-2.5 py-1.5 text-xs text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] inline-flex items-center gap-0.5 cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{lang === 'bn' ? 'পূর্ববর্তী' : 'Prev'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalendarMonthOffset(0);
                  setSelectedDayIso(null);
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-[var(--qm-primary)] border-x border-[var(--qm-border)] hover:bg-[var(--qm-primary-soft)] cursor-pointer"
              >
                {lang === 'bn' ? 'আজ' : lang === 'ar' ? 'اليوم' : 'Today'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalendarMonthOffset((v) => v + 1);
                  setSelectedDayIso(null);
                }}
                className="px-2.5 py-1.5 text-xs text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] inline-flex items-center gap-0.5 cursor-pointer"
                aria-label="Next month"
              >
                <span className="hidden sm:inline">{lang === 'bn' ? 'পরবর্তী' : 'Next'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <label className="flex items-center gap-1.5 text-xs text-[var(--qm-ink-muted)]">
              <select
                value={settings.hijriAdjustmentDays}
                onChange={(e) => updateSettings({ hijriAdjustmentDays: Number(e.target.value) })}
                aria-label="Hijri adjustment"
                className="rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs text-[var(--qm-ink)]"
              >
                <option value={-2}>
                  {lang === 'bn' ? '-২ দিন' : lang === 'ar' ? '-٢ يوم' : '-2 days'}
                </option>
                <option value={-1}>
                  {lang === 'bn'
                    ? '-১ দিন (বাংলাদেশ / ই.ফা.)'
                    : lang === 'ar'
                    ? '-١ يوم (بنغلاديش)'
                    : '-1 day (Bangladesh / IFB)'}
                </option>
                <option value={0}>
                  {lang === 'bn'
                    ? '০ দিন (সৌদি / উম্মুল কুরা)'
                    : lang === 'ar'
                    ? '٠ يوم (أم القرى)'
                    : '0 days (Umm al-Qura)'}
                </option>
                <option value={1}>
                  {lang === 'bn' ? '+১ দিন' : lang === 'ar' ? '+١ يوم' : '+1 day'}
                </option>
                <option value={2}>
                  {lang === 'bn' ? '+২ দিন' : lang === 'ar' ? '+٢ يوم' : '+2 days'}
                </option>
              </select>
            </label>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--qm-ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--qm-gold)]" />
            {lang === 'bn' ? 'আইয়ামে বীয (১৩, ১৪, ১৫ হিজরি)' : lang === 'ar' ? 'الأيام البيض (١٣، ١٤، ١٥)' : 'Ayyam al-Beed (13/14/15 Hijri)'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--qm-primary)]" />
            {lang === 'bn' ? 'সোম/বৃহস্পতি সুন্নাত রোজা' : lang === 'ar' ? 'صيام الإثنين والخميس' : 'Mon/Thu Sunnah Fast'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--qm-gold-soft)] border border-[var(--qm-gold)]" />
            {lang === 'bn' ? 'বিশেষ ইসলামী দিবস' : lang === 'ar' ? 'مناسبة إسلامية' : 'Islamic Occasion'}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--qm-ink-muted)]">
          {[0, 1, 2, 3, 4, 5, 6].map((dIdx) => (
            <div key={dIdx} className="py-1">
              {localizeWeekdayShort(dIdx, lang)}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {calendarDays.cells.map((cell, i) =>
            cell ? (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedDayIso(cell.iso === selectedDayIso ? null : cell.iso)}
                className={`rounded-lg py-2 px-1 text-center border tabular-nums transition-colors cursor-pointer relative ${
                  cell.isToday
                    ? 'border-[var(--qm-gold)] bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] shadow-sm ring-1 ring-[var(--qm-gold)]/50'
                    : cell.iso === selectedDayIso
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-ink)]'
                    : cell.occasion
                    ? 'border-[var(--qm-gold)] bg-[var(--qm-gold-soft)]/55 text-[var(--qm-ink)]'
                    : cell.isWhiteDay
                    ? 'border-[var(--qm-gold-line)] bg-[var(--qm-surface-alt)]/70 text-[var(--qm-ink)]'
                    : 'border-[var(--qm-border)] bg-[var(--qm-bg)]/60 text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]/60'
                }`}
              >
                <p className="text-xs font-semibold leading-none">{formatNumber(cell.gDay, lang)}</p>
                <p
                  className={`text-[10px] mt-1 leading-none ${
                    cell.isToday ? 'opacity-95' : 'text-[var(--qm-gold)]'
                  }`}
                >
                  {cell.hDay}
                </p>
                <p
                  className={`text-[9px] font-bengali mt-0.5 leading-tight truncate ${
                    cell.isToday ? 'text-white/85' : 'text-[var(--qm-primary)]/85'
                  }`}
                  title={cell.bDay}
                >
                  {cell.bDay}
                </p>
                {(cell.isWhiteDay || cell.isSunnahFast) && (
                  <span className="mt-1 flex items-center justify-center gap-0.5" aria-hidden="true">
                    {cell.isWhiteDay && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          cell.isToday ? 'bg-amber-200' : 'bg-[var(--qm-gold)]'
                        }`}
                      />
                    )}
                    {cell.isSunnahFast && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          cell.isToday ? 'bg-white/85' : 'bg-[var(--qm-primary)]'
                        }`}
                      />
                    )}
                  </span>
                )}
              </button>
            ) : (
              <div key={i} />
            )
          )}
        </div>

        {selectedCell && (
          <div className="rounded-xl border border-[var(--qm-border-strong)] bg-[var(--qm-surface-alt)]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5">
              <p className="font-semibold text-[var(--qm-ink)]">
                {localizeGregorianDate(selectedCell.date, lang, true)} ·{' '}
                <span className="text-[var(--qm-gold)]">
                  {getHijriDateFormatted(selectedCell.date, lang, settings.hijriAdjustmentDays).formatted}
                </span>
              </p>
              <p className="font-bengali text-[var(--qm-primary)]">
                {getBanglaDateFormatted(selectedCell.date, lang).formatted}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {selectedCell.occasion && (
                <span className="px-2.5 py-1 rounded-md bg-[var(--qm-gold-soft)] border border-[var(--qm-gold)]/50 text-[var(--qm-ink)] font-medium">
                  {lang === 'bn'
                    ? selectedCell.occasion.labelBn
                    : lang === 'ar'
                    ? selectedCell.occasion.labelAr
                    : selectedCell.occasion.labelEn}
                </span>
              )}
              {selectedCell.isWhiteDay && (
                <span className="px-2.5 py-1 rounded-md bg-[var(--qm-surface)] border border-[var(--qm-gold-line)] text-[var(--qm-gold)] font-medium">
                  {lang === 'bn' ? 'আইয়ামে বীয (নফল রোজা)' : 'Ayyam al-Beed Fast'}
                </span>
              )}
              {selectedCell.isSunnahFast && (
                <span className="px-2.5 py-1 rounded-md bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] font-medium">
                  {lang === 'bn' ? 'সুন্নাত রোজা (সোম/বৃহস্পতি)' : 'Mon/Thu Sunnah Fast'}
                </span>
              )}
            </div>
          </div>
        )}
      </section>
      </>
      )}
    </div>
  );
};
