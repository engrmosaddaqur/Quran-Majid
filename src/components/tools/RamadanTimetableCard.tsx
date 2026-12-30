import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Printer, Timer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../lib/catalog';
import {
  calculatePrayerTimes,
  calculateRamadanTimetable,
  formatCountdownHMS,
  getNextFastEvent,
  localizeCityName,
  localizeGregorianDate,
  localizePrayerName,
  localizeTime,
} from '../../lib/islamicTools';

export const RamadanTimetableCard: React.FC = () => {
  const { settings } = useApp();
  const lang = settings.uiLanguage;
  const [tickNow, setTickNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setTickNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todaySchedule = useMemo(
    () =>
      calculatePrayerTimes(
        tickNow,
        settings.prayerLocation.lat,
        settings.prayerLocation.lng,
        settings.prayerMethod,
        settings.asrSchool,
        settings.prayerLocation.timezoneOffsetHours
      ),
    [tickNow, settings.prayerLocation, settings.prayerMethod, settings.asrSchool]
  );

  const fastEvent = useMemo(
    () => getNextFastEvent(tickNow, todaySchedule, settings.prayerLocation.timezoneOffsetHours),
    [tickNow, todaySchedule, settings.prayerLocation.timezoneOffsetHours]
  );

  const timetable = useMemo(
    () =>
      calculateRamadanTimetable(
        new Date(tickNow.getFullYear(), tickNow.getMonth(), tickNow.getDate(), 12, 0, 0),
        settings.prayerLocation.lat,
        settings.prayerLocation.lng,
        settings.prayerMethod,
        settings.asrSchool,
        settings.prayerLocation.timezoneOffsetHours,
        settings.hijriAdjustmentDays
      ),
    [
      tickNow.getFullYear(),
      tickNow.getMonth(),
      tickNow.getDate(),
      settings.prayerLocation,
      settings.prayerMethod,
      settings.asrSchool,
      settings.hijriAdjustmentDays,
    ]
  );

  return (
    <div className="space-y-5">
      {/* Live Countdown Banner */}
      <div className="rounded-2xl qm-sanctuary p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden print:hidden">
        <div className="qm-sanctuary-frame" aria-hidden="true" />
        <div className="relative z-10 space-y-1">
          <p className="text-xs font-medium text-[#e5c97f] inline-flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5" />
            {lang === 'bn'
              ? fastEvent.kind === 'Sehri'
                ? 'পরবর্তী সাহরির শেষ সময় বাকি'
                : 'আজকের ইফতারের বাকি সময়'
              : lang === 'ar'
              ? fastEvent.kind === 'Sehri'
                ? 'الوقت المتبقي لنهاية السحور'
                : 'الوقت المتبقي للإفطار'
              : fastEvent.kind === 'Sehri'
              ? 'Countdown to Sehri Ends'
              : 'Countdown to Iftar'}
          </p>
          <p className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white tabular-nums">
            {formatCountdownHMS(fastEvent.remainingSeconds, lang)}
          </p>
          <p className="text-xs text-[#e8e3d6]/80">
            {localizeCityName(settings.prayerLocation.name, lang)} ·{' '}
            {localizePrayerName(fastEvent.kind, lang)}: {localizeTime(fastEvent.time, lang)}
          </p>
        </div>
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="rounded-xl bg-white/10 border border-[#e5c97f]/30 px-4 py-2.5 text-center tabular-nums">
            <p className="text-[11px] text-[#e5c97f]">
              {localizePrayerName('Sehri', lang)}
            </p>
            <p className="text-sm font-semibold text-white">
              {localizeTime(todaySchedule.sehriEnd, lang)}
            </p>
          </div>
          <div className="rounded-xl bg-white/10 border border-[#e5c97f]/30 px-4 py-2.5 text-center tabular-nums">
            <p className="text-[11px] text-[#e5c97f]">
              {localizePrayerName('Iftar', lang)}
            </p>
            <p className="text-sm font-semibold text-white">
              {localizeTime(todaySchedule.iftar, lang)}
            </p>
          </div>
        </div>
      </div>

      {/* 30-Day Ramadan Timetable */}
      <div className="rounded-2xl qm-card p-5 sm:p-6 space-y-4 qm-ramadan-print-sheet">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[var(--qm-primary)]" />
              {lang === 'bn'
                ? `রমজানের ৩০ দিনের সময়সূচী (${formatNumber(timetable.hijriYear, lang)} হিজরি)`
                : lang === 'ar'
                ? `جدول رمضان ٣٠ يومًا (${formatNumber(timetable.hijriYear, lang)} هـ)`
                : `30-Day Ramadan Timetable (${timetable.hijriYear} AH)`}
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
              {localizeCityName(settings.prayerLocation.name, lang)} ·{' '}
              {lang === 'bn'
                ? 'ইসলামিক ফাউন্ডেশন বাংলাদেশের নিয়ম অনুসারে সাহরির শেষ সময় ফজরের ১০ মিনিট আগে।'
                : lang === 'ar'
                ? 'نهاية السحور قبل الفجر بـ ١٠ دقائق احتياطاً والإفطار عند أذان المغرب.'
                : 'Sehri ends 10 minutes before Fajr; Iftar begins at Maghrib sunset (IFB standard).'}
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer print:hidden"
          >
            <Printer className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
            {lang === 'bn' ? 'প্রিন্ট / সংরক্ষণ' : lang === 'ar' ? 'طباعة' : 'Print Table'}
          </button>
        </div>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full text-xs sm:text-sm tabular-nums border-collapse">
            <thead>
              <tr className="border-b border-[var(--qm-border-strong)] text-[var(--qm-ink-muted)] text-left">
                <th className="py-2.5 px-2 font-medium">
                  {lang === 'bn' ? 'রমজান' : lang === 'ar' ? 'رمضان' : 'Day'}
                </th>
                <th className="py-2.5 px-2 font-medium">
                  {lang === 'bn' ? 'তারিখ' : lang === 'ar' ? 'التاريخ' : 'Date'}
                </th>
                <th className="py-2.5 px-2 font-medium text-right">
                  {localizePrayerName('Sehri', lang)}
                </th>
                <th className="py-2.5 px-2 font-medium text-right">
                  {localizePrayerName('Fajr', lang)}
                </th>
                <th className="py-2.5 px-2 font-medium text-right">
                  {localizePrayerName('Iftar', lang)}
                </th>
                <th className="py-2.5 px-2 font-medium text-right hidden sm:table-cell">
                  {localizePrayerName('Isha', lang)}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--qm-border)]">
              {timetable.days.map((row) => (
                <tr
                  key={row.ramadanDay}
                  className={
                    row.isToday
                      ? 'bg-[var(--qm-primary-soft)] font-semibold text-[var(--qm-primary)]'
                      : 'hover:bg-[var(--qm-surface-alt)]/50'
                  }
                >
                  <td className="py-2.5 px-2 font-semibold text-[var(--qm-primary)]">
                    {formatNumber(row.ramadanDay, lang)}
                  </td>
                  <td className="py-2.5 px-2 text-[var(--qm-ink)] whitespace-nowrap">
                    {localizeGregorianDate(row.date, lang, true)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-medium">
                    {localizeTime(row.sehriEnd, lang)}
                  </td>
                  <td className="py-2.5 px-2 text-right text-[var(--qm-ink-muted)]">
                    {localizeTime(row.fajr, lang)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-semibold text-[var(--qm-gold)]">
                    {localizeTime(row.iftar, lang)}
                  </td>
                  <td className="py-2.5 px-2 text-right text-[var(--qm-ink-muted)] hidden sm:table-cell">
                    {localizeTime(row.isha, lang)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
