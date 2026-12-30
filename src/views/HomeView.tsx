import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Compass,
  GraduationCap,
  Headphones,
  Loader2,
  Moon,
  Play,
  ScrollText,
  Search,
  SunMoon,
  Timer,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BN_TRANSLATIONS,
  DAILY_AYAH_POOL,
  EN_TRANSLATIONS,
  FEATURED_SURAH_IDS,
  TOTAL_QURAN_AYAHS,
  formatNumber,
  getArabicFontClass,
  getDisplayArabicText,
  getDisplayAyahInfo,
} from '../lib/catalog';
import { getBengaliPronunciation } from '../lib/bnTranslit';
import { t } from '../lib/i18n';
import {
  calculateDistanceToKaabaKm,
  calculatePrayerTimes,
  calculateQiblaBearing,
  compassDirectionLabel,
  formatCountdownHMS,
  formatLocalizedNumber,
  formatMinutesDelta,
  getBanglaDateFormatted,
  getHijriDateFormatted,
  getNextFastEvent,
  localizeCityName,
  localizePrayerName,
  localizeTime,
} from '../lib/islamicTools';
import { fetchSurahAyahs } from '../lib/quranApi';
import type { AyahData } from '../types/quran';
import {
  CircularProgressRing,
  CornerArabesque,
  IlluminatedArchBackdrop,
  IslamicDivider,
  SurahNumberEmblem,
} from '../components/Ornaments';
import { PWAInstallButton } from '../components/PWAInstallButton';
import sanctuaryHeroBg from '../assets/images/sanctuary_hero_bg_1798288678851.jpg';

export const HomeView: React.FC = () => {
  const {
    surahs,
    juzs,
    settings,
    progress,
    bookmarks,
    bnTranslitMap,
    setActiveTab,
    setToolsSubTab,
    setSearchOpen,
    openSurah,
    openLearn,
    playAyah,
    playSurah,
  } = useApp();

  const tr = t(settings.uiLanguage);
  const [tickNow, setTickNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setTickNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const now = useMemo(() => new Date(), []);
  const hijri = useMemo(
    () => getHijriDateFormatted(now, settings.uiLanguage, settings.hijriAdjustmentDays),
    [now, settings.uiLanguage, settings.hijriAdjustmentDays]
  );
  const banglaDate = useMemo(
    () => getBanglaDateFormatted(now, settings.uiLanguage),
    [now, settings.uiLanguage]
  );

  const prayer = useMemo(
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

  const fastEvent = useMemo(
    () => getNextFastEvent(tickNow, prayer, settings.prayerLocation.timezoneOffsetHours),
    [tickNow, prayer, settings.prayerLocation.timezoneOffsetHours]
  );

  const qiblaBearing = useMemo(
    () => calculateQiblaBearing(settings.prayerLocation.lat, settings.prayerLocation.lng),
    [settings.prayerLocation]
  );
  const kaabaKm = useMemo(
    () => calculateDistanceToKaabaKm(settings.prayerLocation.lat, settings.prayerLocation.lng),
    [settings.prayerLocation]
  );

  const lastSurah = surahs.find((s) => s.id === progress.lastSurahId) || surahs[0];
  const featuredSurahs = useMemo(
    () =>
      FEATURED_SURAH_IDS.map((id) => surahs.find((s) => s.id === id)).filter(Boolean) as typeof surahs,
    [surahs]
  );

  // Deterministic Daily Ayah from verified pool (never AI-generated)
  const dailyPick = useMemo(() => {
    const start = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000);
    return DAILY_AYAH_POOL[dayOfYear % DAILY_AYAH_POOL.length];
  }, [now]);

  const [dailyAyah, setDailyAyah] = useState<AyahData | null>(null);
  const [dailyLoading, setDailyLoading] = useState(true);

  const hijriRef = useRef<HTMLHeadingElement | null>(null);
  const salamRef = useRef<HTMLParagraphElement | null>(null);
  const [salamFontSize, setSalamFontSize] = useState<number>(28);

  useLayoutEffect(() => {
    const measure = () => {
      const hEl = hijriRef.current;
      const sEl = salamRef.current;
      if (!hEl || !sEl) return;
      const targetWidth = hEl.getBoundingClientRect().width;
      if (targetWidth <= 0) return;

      const wordEls = Array.from(sEl.children) as HTMLElement[];
      if (wordEls.length === 0) return;
      const wordsWidth = wordEls.reduce((sum, el) => sum + el.getBoundingClientRect().width, 0);
      if (wordsWidth <= 0) return;

      const currentPx = parseFloat(window.getComputedStyle(sEl).fontSize) || 28;
      // Reserve balanced natural spacing (~12% total across 3 gaps) so cursive Arabic stays natural
      const naturalWidth = wordsWidth * 1.12;
      const nextPx = Math.max(16, Math.min(46, Math.round((currentPx * (targetWidth / naturalWidth)) * 10) / 10));
      setSalamFontSize((prev) => (Math.abs(prev - nextPx) > 0.5 ? nextPx : prev));
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro && hijriRef.current) ro.observe(hijriRef.current);

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    return () => {
      cancelled = true;
      ro?.disconnect();
    };
  }, [hijri.formatted, settings.uiLanguage]);

  useEffect(() => {
    let active = true;
    setDailyLoading(true);
    fetchSurahAyahs(dailyPick.surah, settings.bnEditionId, settings.enEditionId)
      .then((list) => {
        if (!active) return;
        const hit = list.find((a) => a.ayahNumber === dailyPick.ayah) || list[0] || null;
        setDailyAyah(hit);
      })
      .catch(() => {
        if (active) setDailyAyah(null);
      })
      .finally(() => {
        if (active) setDailyLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dailyPick, settings.bnEditionId, settings.enEditionId]);

  const dailySurahMeta = surahs.find((s) => s.id === dailyPick.surah);
  const bnEdition = BN_TRANSLATIONS.find((e) => e.id === settings.bnEditionId);
  const enEdition = EN_TRANSLATIONS.find((e) => e.id === settings.enEditionId);

  const goalPct = Math.min(100, Math.round((progress.todayAyahsRead / Math.max(1, progress.dailyGoalAyahs)) * 100));
  const khatamDailyPages = Math.max(1, Math.ceil(604 / Math.max(1, progress.khatamPlan.targetDays)));

  return (
    <div className="space-y-8">
      {/* Greeting & Dates Header */}
      <section className="flex flex-col items-center text-center gap-4">
        <div className="min-w-0 flex flex-col items-center">
          <div className="inline-flex flex-col max-w-full">
            <p
              ref={salamRef}
              className="arabic-text font-quran-amiri text-[var(--qm-gold)] leading-[1.35] w-0 min-w-full flex items-baseline justify-between whitespace-nowrap"
              style={{ fontSize: `${salamFontSize}px` }}
              dir="rtl"
              lang="ar"
            >
              <span>اَلسَّلَامُ</span>
              <span>عَلَيْكُمْ</span>
              <span>وَرَحْمَةُ</span>
              <span>اللّٰهِ</span>
            </p>
            <h1
              ref={hijriRef}
              className="font-display text-3xl sm:text-[2.5rem] font-semibold text-[var(--qm-ink)] mt-0.5 leading-tight sm:whitespace-nowrap"
            >
              {hijri.formatted}
            </h1>
          </div>
          <p className="text-[22px] sm:text-2xl font-medium text-[var(--qm-ink)]/90 mt-2 leading-snug">
            {hijri.gregorian}
          </p>
          <p
            className="text-[22px] sm:text-2xl font-medium font-bengali text-[var(--qm-primary)] mt-1 leading-snug"
            lang={settings.uiLanguage === 'ar' ? 'ar' : settings.uiLanguage === 'bn' ? 'bn' : 'en'}
          >
            {banglaDate.formatted}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2.5 shrink-0">
          <PWAInstallButton compact />
          <button
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
            {tr.quickJump}
          </button>
        </div>
      </section>

      {/* Contextual Time-Aware Reminders Strip */}
      {(() => {
        const hour = now.getHours();
        const isFriday = now.getDay() === 5;
        const isNight = hour >= 18 || hour < 4;
        const isMorning = hour >= 4 && hour < 12;
        const isEvening = hour >= 15 && hour < 20;
        let hifzDueCount = 0;
        try {
          const raw = localStorage.getItem('qm_hifz_tracker_v1');
          if (raw) {
            const parsed = JSON.parse(raw) as Record<string, { status?: string; lastReviewedAt?: number }>;
            for (const entry of Object.values(parsed)) {
              if (
                entry?.status === 'memorized' &&
                (!entry.lastReviewedAt || Date.now() - entry.lastReviewedAt >= 7 * 86_400_000)
              ) {
                hifzDueCount += 1;
              }
            }
          }
        } catch {
          // ignore
        }

        const items: Array<{
          key: string;
          label: string;
          sub: string;
          icon: React.ComponentType<{ className?: string }>;
          onClick: () => void;
          gold?: boolean;
        }> = [];

        if (isFriday) {
          items.push({
            key: 'kahf',
            label: settings.uiLanguage === 'bn' ? 'জুমার সুন্নাত: সূরা কাহফ' : 'Friday Sunnah: Surah Al-Kahf',
            sub: settings.uiLanguage === 'bn' ? 'নূর ও বরকতের জন্য তিলাওয়াত করুন' : 'Open Surah 18 in Reader',
            icon: BookOpen,
            gold: true,
            onClick: () => openSurah(18, 1),
          });
        }
        if (isNight) {
          items.push({
            key: 'mulk',
            label: settings.uiLanguage === 'bn' ? 'রাতের আমল: সূরা আল-মুলক' : 'Nightly Sunnah: Surah Al-Mulk',
            sub: settings.uiLanguage === 'bn' ? 'ঘুমানোর আগে তিলাওয়াত করুন' : 'Open Surah 67 in Reader',
            icon: Moon,
            gold: true,
            onClick: () => openSurah(67, 1),
          });
        }
        if (isMorning || isEvening) {
          items.push({
            key: 'adhkar',
            label:
              settings.uiLanguage === 'bn'
                ? isMorning
                  ? 'সকালের মাসনূন আযকার'
                  : 'সন্ধ্যার মাসনূন আযকার'
                : isMorning
                ? 'Morning Adhkar'
                : 'Evening Adhkar',
            sub: settings.uiLanguage === 'bn' ? 'কাউন্টারসহ জিকির শুরু করুন' : 'Open daily counter',
            icon: SunMoon,
            onClick: () => {
              setToolsSubTab('adhkar');
              setActiveTab('tools');
            },
          });
        }
        if (hifzDueCount > 0) {
          items.push({
            key: 'hifz',
            label:
              settings.uiLanguage === 'bn'
                ? `${formatNumber(hifzDueCount, 'bn')}টি সূরা রিভিশন বাকি`
                : `${hifzDueCount} Surah${hifzDueCount === 1 ? '' : 's'} due for Hifz revision`,
            sub: settings.uiLanguage === 'bn' ? 'হিফয ট্র্যাকার খুলুন' : 'Open Hifz Tracker',
            icon: Clock,
            onClick: () => setActiveTab('bookmarks'),
          });
        }
        if (items.length === 0) return null;
        return (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((it) => {
              const Icon = it.icon;
              return (
                <button
                  key={it.key}
                  type="button"
                  onClick={it.onClick}
                  className={`rounded-xl px-4 py-3 border flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    it.gold
                      ? 'border-[var(--qm-gold-line)] bg-[var(--qm-gold-soft)]/45 hover:bg-[var(--qm-gold-soft)]/70'
                      : 'border-[var(--qm-border)] bg-[var(--qm-surface)] hover:bg-[var(--qm-surface-alt)]'
                  }`}
                >
                  <span className="w-8 h-8 rounded-lg bg-[var(--qm-surface)] border border-[var(--qm-border)] flex items-center justify-center shrink-0 text-[var(--qm-primary)]">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--qm-ink)] truncate">{it.label}</p>
                    <p className="text-[11px] text-[var(--qm-ink-muted)] truncate">{it.sub}</p>
                  </div>
                </button>
              );
            })}
          </section>
        );
      })()}

      {/* Primary Hero Split: Continue Reading + Prayer/Qibla Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Dominant Focal Anchor: Emerald Sanctuary Hero */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-2xl qm-sanctuary p-6 sm:p-9 flex flex-col justify-between">
          {/* Sacred mosque courtyard archway photography beneath contrast scrim */}
          <img
            src={sanctuaryHeroBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-85 pointer-events-none select-none"
          />
          <div className="absolute inset-0 qm-sanctuary-scrim pointer-events-none" aria-hidden="true" />
          <div className="absolute inset-0 qm-pattern-bg opacity-25 pointer-events-none" aria-hidden="true" />
          {/* Ambient golden glow */}
          <div
            className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none opacity-25"
            style={{ background: 'radial-gradient(circle, #e5c97f 0%, transparent 70%)' }}
            aria-hidden="true"
          />
          {/* Subtle Mihrab pointed-arch artwork */}
          <IlluminatedArchBackdrop className="hidden sm:block absolute right-3 bottom-0 w-72 h-60 text-[#e5c97f] opacity-35" />
          {/* Delicate inset bookplate gold hairline */}
          <div className="qm-sanctuary-frame" aria-hidden="true" />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wide text-[#e5c97f]">
                {tr.continueReading}
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold mt-1.5 text-balance leading-tight">
                {lastSurah ? lastSurah.nameSimple : 'Al-Fatihah'}
              </h2>
              <p className="text-sm opacity-90 mt-1.5 font-bengali">
                {lastSurah
                  ? `${lastSurah.nameBengali} · ${lastSurah.nameEnglishMeaning}`
                  : 'সূচনা · The Opening'}
              </p>
              <p className="text-xs opacity-75 mt-2 tabular-nums">
                {(() => {
                  const lastInfo = getDisplayAyahInfo(
                    progress.lastSurahId || 1,
                    progress.lastAyahNumber || 1
                  );
                  if (lastInfo.isOpeningBismillah) return tr.bismillahLabel;
                  const aNum = formatNumber(lastInfo.label, settings.uiLanguage);
                  const total = lastSurah ? formatNumber(lastSurah.versesCount, settings.uiLanguage) : '';
                  return settings.uiLanguage === 'bn'
                    ? `আয়াত ${aNum}${total ? ` / ${total}` : ''}`
                    : settings.uiLanguage === 'ar'
                    ? `الآية ${aNum}${total ? ` من ${total}` : ''}`
                    : `Ayah ${aNum}${total ? ` of ${total}` : ''}`;
                })()}
                <span aria-hidden="true" className="mx-1.5">·</span>
                {lastSurah?.revelationPlace === 'madinah' ? tr.madani : tr.makki}
                {lastSurah ? ` · ${tr.pageLabel} ${formatNumber(lastSurah.pages[0], settings.uiLanguage)}` : ''}
              </p>
            </div>
            {lastSurah && (
              <span
                className="arabic-text font-quran-uthmani text-4xl sm:text-5xl text-[#f3e6c2] shrink-0 hidden sm:block leading-relaxed pr-2"
                lang="ar"
              >
                {lastSurah.nameArabic}
              </span>
            )}
          </div>

          <div className="relative z-10 mt-9 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs opacity-85 mb-1.5 tabular-nums">
                <span>{tr.quranJourney}</span>
                <span>
                  {formatNumber(progress.readVerseKeys.length, settings.uiLanguage)} /{' '}
                  {formatNumber(TOTAL_QURAN_AYAHS, settings.uiLanguage)} {tr.ayahsExplored}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#d8b663] to-[#f0d998] transition-all duration-300"
                  style={{
                    width: `${Math.max(2, Math.min(100, (progress.readVerseKeys.length / TOTAL_QURAN_AYAHS) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => openSurah(progress.lastSurahId || 1, progress.lastAyahNumber || 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#f9f7f2] text-[#094f3c] font-semibold text-sm hover:bg-white shadow-sm transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                {tr.resumeReading}
              </button>
              <button
                onClick={() => playSurah(progress.lastSurahId || 1)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#e5c97f]/40 text-[#f9f7f2] text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {tr.listenSurah}
              </button>
            </div>
          </div>
        </div>

        {/* Right Balanced Card: Prayer Times & Qibla Snapshot */}
        <div className="lg:col-span-4 rounded-2xl qm-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--qm-ink-muted)]">{tr.prayerTimes}</p>
              <button
                onClick={() => setActiveTab('tools')}
                className="text-xs font-medium text-[var(--qm-primary)] hover:underline cursor-pointer"
              >
                {tr.qiblaAndSchedule}
              </button>
            </div>
            <p className="text-sm font-medium text-[var(--qm-ink)] mt-1 truncate">
              {localizeCityName(settings.prayerLocation.name, settings.uiLanguage)}
            </p>

            <div className="mt-4 py-3 border-y border-[var(--qm-border)] flex items-baseline justify-between">
              <div>
                <p className="text-xs text-[var(--qm-ink-muted)]">
                  {tr.nextLabel} · {localizePrayerName(prayer.nextPrayer.name, settings.uiLanguage)}
                </p>
                <p className="font-display text-3xl font-semibold text-[var(--qm-primary)] tabular-nums leading-tight">
                  {localizeTime(prayer.nextPrayer.time, settings.uiLanguage)}
                </p>
              </div>
              <p className="text-xs font-medium text-[var(--qm-gold)] tabular-nums">
                {tr.inPrefix ? `${tr.inPrefix} ` : ''}
                {formatMinutesDelta(prayer.nextPrayer.inMinutes, settings.uiLanguage)}
                {tr.afterSuffix ? ` ${tr.afterSuffix}` : ''}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-2 text-xs tabular-nums">
              {[
                ['Fajr', prayer.fajr],
                ['Dhuhr', prayer.dhuhr],
                ['Asr', prayer.asr],
                ['Maghrib', prayer.maghrib],
                ['Isha', prayer.isha],
                ['Sunrise', prayer.sunrise],
              ].map(([label, time]) => (
                <div key={label} className="py-1">
                  <p className="text-[var(--qm-ink-muted)] text-[11px]">
                    {localizePrayerName(label, settings.uiLanguage)}
                  </p>
                  <p
                    className={`font-medium ${
                      prayer.nextPrayer.name === label
                        ? 'text-[var(--qm-primary)]'
                        : 'text-[var(--qm-ink)]'
                    }`}
                  >
                    {localizeTime(time, settings.uiLanguage)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-2.5 pt-2.5 border-t border-[var(--qm-border)]/70 grid grid-cols-2 gap-2 text-xs tabular-nums">
              <div className="rounded-lg bg-[var(--qm-surface-alt)]/70 px-2.5 py-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--qm-ink-muted)]">
                  {localizePrayerName('Sehri', settings.uiLanguage)}
                </span>
                <span className="font-semibold text-[var(--qm-ink)]">
                  {localizeTime(prayer.sehriEnd, settings.uiLanguage)}
                </span>
              </div>
              <div className="rounded-lg bg-[var(--qm-surface-alt)]/70 px-2.5 py-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--qm-ink-muted)]">
                  {localizePrayerName('Iftar', settings.uiLanguage)}
                </span>
                <span className="font-semibold text-[var(--qm-gold)]">
                  {localizeTime(prayer.iftar, settings.uiLanguage)}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setToolsSubTab('ramadan');
                setActiveTab('tools');
              }}
              className="mt-2 w-full rounded-lg border border-[var(--qm-gold-line)]/50 bg-[var(--qm-gold-soft)]/35 hover:bg-[var(--qm-gold-soft)]/60 px-2.5 py-1.5 flex items-center justify-between text-[11px] transition-colors cursor-pointer tabular-nums"
            >
              <span className="inline-flex items-center gap-1.5 text-[var(--qm-ink)] font-medium">
                <Timer className="w-3.5 h-3.5 text-[var(--qm-gold)]" />
                {localizePrayerName(fastEvent.kind, settings.uiLanguage)}{' '}
                {settings.uiLanguage === 'bn'
                  ? 'বাকি'
                  : settings.uiLanguage === 'ar'
                  ? 'المتبقي'
                  : 'countdown'}
              </span>
              <span className="font-semibold text-[var(--qm-gold)]">
                {formatCountdownHMS(fastEvent.remainingSeconds, settings.uiLanguage)}
              </span>
            </button>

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
              const fajrMin = parseMin(prayer.fajr);
              const ishaMin = parseMin(prayer.isha);
              const curMin = prayer.currentMinutes;
              const span = Math.max(1, ishaMin - fajrMin);
              const pct = Math.max(0, Math.min(100, ((curMin - fajrMin) / span) * 100));
              return (
                <div className="mt-3 pt-2">
                  <div className="flex items-center justify-between text-[10px] text-[var(--qm-ink-muted)] mb-1 tabular-nums">
                    <span>{localizePrayerName('Fajr', settings.uiLanguage)}</span>
                    <span>{tr.dayProgress}</span>
                    <span>{localizePrayerName('Isha', settings.uiLanguage)}</span>
                  </div>
                  <div className="h-1 rounded-full bg-[var(--qm-surface-alt)] overflow-hidden relative">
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
          </div>

          <button
            onClick={() => setActiveTab('tools')}
            className="mt-4 pt-3 border-t border-[var(--qm-border)] flex items-center justify-between text-xs text-[var(--qm-ink-muted)] hover:text-[var(--qm-primary)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[var(--qm-gold)]" />
              {tr.qiblaShort} {formatNumber(qiblaBearing.toFixed(1), settings.uiLanguage)}°{' '}
              {compassDirectionLabel(qiblaBearing, settings.uiLanguage)}
            </span>
            <span className="tabular-nums">
              {settings.uiLanguage === 'bn'
                ? `${tr.toKaaba} ${formatLocalizedNumber(kaabaKm, 'bn')} ${tr.kmUnit}`
                : settings.uiLanguage === 'ar'
                ? `${formatLocalizedNumber(kaabaKm, 'ar')} ${tr.kmUnit} ${tr.toKaaba}`
                : `${kaabaKm.toLocaleString()} ${tr.kmUnit} ${tr.toKaaba}`}
            </span>
          </button>
        </div>
      </section>

      {/* Full-Width 4-Column Reading Routine & Stats Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl qm-card p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[var(--qm-ink-muted)]">{tr.dailyGoal}</p>
            <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
              {formatNumber(progress.todayAyahsRead, settings.uiLanguage)}{' '}
              <span className="text-sm font-normal text-[var(--qm-ink-muted)]">
                / {formatNumber(progress.dailyGoalAyahs, settings.uiLanguage)}
              </span>
            </p>
            <p className="text-[11px] text-[var(--qm-ink-muted)] mt-1">{tr.ayahsToday}</p>
          </div>
          <CircularProgressRing
            percent={goalPct}
            size={52}
            strokeWidth={4.5}
            label={`${formatNumber(goalPct, settings.uiLanguage)}%`}
          />
        </div>

        <div className="rounded-xl qm-card p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[var(--qm-ink-muted)]">{tr.streak}</p>
            <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
              {formatNumber(progress.streakDays, settings.uiLanguage)}{' '}
              <span className="text-sm font-normal text-[var(--qm-ink-muted)]">
                {progress.streakDays === 1 ? tr.dayUnit : tr.daysUnit}
              </span>
            </p>
          </div>
          <p className="text-xs text-[var(--qm-gold)] mt-2 tabular-nums">
            {tr.bestStreak}: {formatNumber(progress.longestStreak, settings.uiLanguage)} {tr.daysUnit}
          </p>
        </div>

        <div className="rounded-xl qm-card p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[var(--qm-ink-muted)]">{tr.juzCompleted}</p>
            <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
              {formatNumber(progress.completedJuz.length, settings.uiLanguage)}{' '}
              <span className="text-sm font-normal text-[var(--qm-ink-muted)]">
                / {formatNumber(juzs.length || 30, settings.uiLanguage)}
              </span>
            </p>
            <button
              onClick={() => setActiveTab('bookmarks')}
              className="text-[11px] text-[var(--qm-primary)] hover:underline mt-1 cursor-pointer"
            >
              ~{formatNumber(khatamDailyPages, settings.uiLanguage)} {tr.pagesPerDayPlan}
            </button>
          </div>
          <CircularProgressRing
            percent={Math.round((progress.completedJuz.length / Math.max(1, juzs.length || 30)) * 100)}
            size={52}
            strokeWidth={4.5}
            label={formatNumber(progress.completedJuz.length, settings.uiLanguage)}
          />
        </div>

        <div className="rounded-xl qm-card p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[var(--qm-ink-muted)]">{tr.savedBookmarks}</p>
            <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
              {formatNumber(bookmarks.length, settings.uiLanguage)}{' '}
              <span className="text-sm font-normal text-[var(--qm-ink-muted)]">{tr.versesUnit}</span>
            </p>
          </div>
          <button
            onClick={() => setActiveTab('bookmarks')}
            className="text-xs text-[var(--qm-primary)] hover:underline mt-2 text-left cursor-pointer"
          >
            {tr.manageFolders}
          </button>
        </div>
      </section>

      {/* Quick Access Navigation Tiles */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: tr.allSurahs, sub: tr.chapters114, icon: BookOpen, onClick: () => setActiveTab('quran') },
          { label: tr.browseJuz, sub: tr.parts30, icon: ScrollText, onClick: () => setActiveTab('quran') },
          { label: tr.wordByWord, sub: tr.bnEnGloss, icon: GraduationCap, onClick: () => openLearn('wbw', 1, 1) },
          { label: tr.tafsir, sub: tr.tafsirSub, icon: ScrollText, onClick: () => openLearn('tafsir', 1, 1) },
          { label: tr.navAudio, sub: tr.verifiedQaris, icon: Headphones, onClick: () => setActiveTab('audio') },
          { label: tr.navBookmarks, sub: tr.notesAndPlanners, icon: Bookmark, onClick: () => setActiveTab('bookmarks') },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={item.onClick}
              className="rounded-xl qm-card qm-card-interactive p-4 text-left cursor-pointer group"
            >
              <span className="w-9 h-9 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] flex items-center justify-center mb-3 group-hover:bg-[var(--qm-primary)] group-hover:text-[var(--qm-primary-ink)] transition-colors">
                <Icon className="w-4 h-4" />
              </span>
              <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">{item.label}</p>
              <p className="text-xs text-[var(--qm-ink-muted)] truncate mt-0.5">{item.sub}</p>
            </button>
          );
        })}
      </section>

      {/* Daily Ayah Illuminated Folio Spotlight */}
      <section className="rounded-2xl qm-folio-frame qm-pattern-subtle p-7 sm:p-10">
        <CornerArabesque position="tl" />
        <CornerArabesque position="tr" />
        <CornerArabesque position="bl" />
        <CornerArabesque position="br" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <p className="text-xs font-medium tracking-wide text-[var(--qm-gold)]">{tr.dailyAyah}</p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--qm-ink)]">
              {(() => {
                const dInfo = getDisplayAyahInfo(dailyPick.surah, dailyPick.ayah);
                if (dailySurahMeta) {
                  const sTitle =
                    settings.uiLanguage === 'bn'
                      ? dailySurahMeta.nameBengali
                      : settings.uiLanguage === 'ar'
                      ? dailySurahMeta.nameArabic
                      : dailySurahMeta.nameSimple;
                  return dInfo.isOpeningBismillah
                    ? `${sTitle} · ${tr.bismillahLabel}`
                    : `${sTitle} · ${settings.uiLanguage === 'bn' ? 'আয়াত' : settings.uiLanguage === 'ar' ? 'الآية' : 'Ayah'} ${formatNumber(dInfo.label, settings.uiLanguage)}`;
                }
                return `${settings.uiLanguage === 'bn' ? 'সূরা' : settings.uiLanguage === 'ar' ? 'سورة' : 'Surah'} ${formatNumber(dInfo.verseKeyLabel, settings.uiLanguage)}`;
              })()}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => playAyah(dailyPick.surah, dailyPick.ayah)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-surface)] text-xs font-medium text-[var(--qm-ink)] hover:border-[var(--qm-gold-line)] cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
              {tr.listen}
            </button>
            <button
              onClick={() => openSurah(dailyPick.surah, dailyPick.ayah)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--qm-primary-soft)] text-xs font-medium text-[var(--qm-primary)] hover:opacity-90 cursor-pointer"
            >
              {tr.openReader}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative z-10">
          {dailyLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-sm text-[var(--qm-ink-muted)]">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--qm-primary)]" />
              {tr.loadingVerse}
            </div>
          ) : dailyAyah ? (
            <div className="space-y-6">
              <p
                className={`arabic-text ${getArabicFontClass(settings.arabicFont)} text-3xl sm:text-[2.6rem] leading-[2.35] text-center text-[var(--qm-ink)] max-w-4xl mx-auto`}
                lang="ar"
              >
                {getDisplayArabicText(dailyAyah, settings.arabicFont)}
              </p>
              {settings.showTransliteration && (
                <p className="font-bengali text-sm sm:text-base text-center text-[var(--qm-primary)] leading-relaxed max-w-3xl mx-auto">
                  {getBengaliPronunciation(dailyAyah.verseKey, getDisplayArabicText(dailyAyah, settings.arabicFont), bnTranslitMap).text}
                </p>
              )}
              <IslamicDivider className="max-w-md mx-auto" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                {dailyAyah.translationBn && (
                  <div>
                    <p className="text-[11px] font-medium text-[var(--qm-gold)] mb-1">
                      বাংলা · {bnEdition?.nameBn || bnEdition?.name}
                    </p>
                    <p className="font-bengali text-base leading-relaxed text-[var(--qm-ink)]">
                      {dailyAyah.translationBn}
                    </p>
                  </div>
                )}
                {dailyAyah.translationEn && (
                  <div>
                    <p className="text-[11px] font-medium text-[var(--qm-gold)] mb-1">
                      English · {enEdition?.name}
                    </p>
                    <p className="text-sm sm:text-base leading-relaxed text-[var(--qm-ink)]">
                      {dailyAyah.translationEn}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--qm-ink-muted)]">
              {tr.offlineVerseHint}
            </p>
          )}
        </div>
      </section>

      {/* Featured Surahs Index */}
      <section>
        <div className="flex items-end justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--qm-ink)]">
              {tr.essentialSurahs}
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
              {tr.essentialSurahsSub}
            </p>
          </div>
          <button
            onClick={() => setActiveTab('quran')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--qm-primary)] hover:underline whitespace-nowrap cursor-pointer"
          >
            {tr.viewAll114} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {featuredSurahs.map((s) => (
            <button
              key={s.id}
              onClick={() => openSurah(s.id, 1)}
              className="rounded-xl qm-card qm-card-interactive p-4 text-left flex items-center justify-between gap-3 cursor-pointer group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <SurahNumberEmblem number={s.id} className="w-10 h-10" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--qm-ink)] truncate group-hover:text-[var(--qm-primary)] transition-colors">
                    {settings.uiLanguage === 'bn' ? s.nameBengali : s.nameSimple}
                  </p>
                  <p className="text-xs text-[var(--qm-ink-muted)] truncate font-bengali">
                    {settings.uiLanguage === 'bn' ? s.nameSimple : s.nameBengali}
                  </p>
                  <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums mt-0.5">
                    {formatNumber(s.versesCount, settings.uiLanguage)} {tr.ayahs} ·{' '}
                    {s.revelationPlace === 'makkah' ? tr.makki : tr.madani}
                  </p>
                </div>
              </div>
              <span className="arabic-text font-quran-uthmani text-xl text-[var(--qm-ink)] shrink-0" lang="ar">
                {s.nameArabic}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
