import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Compass,
  GraduationCap,
  Headphones,
  Loader2,
  Play,
  ScrollText,
  Search,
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
  formatMinutesDelta,
  getHijriDateFormatted,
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
    setSearchOpen,
    openSurah,
    openLearn,
    playAyah,
    playSurah,
  } = useApp();

  const tr = t(settings.uiLanguage);
  const now = useMemo(() => new Date(), []);
  const hijri = useMemo(
    () => getHijriDateFormatted(now, settings.uiLanguage),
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
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span
              className="arabic-text font-quran-amiri text-xl sm:text-2xl text-[var(--qm-gold)] leading-snug"
              lang="ar"
            >
              اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ
            </span>
            <p className="text-xs font-medium tracking-wide text-[var(--qm-primary)]">
              {tr.greeting}
            </p>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-1 leading-tight">
            {hijri.formatted}
          </h1>
          <p className="text-xs text-[var(--qm-ink-muted)] mt-1">
            {hijri.gregorian}
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>Umm al-Qura calendar (may vary by local moon sighting)</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton compact />
          <button
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
            Quick Jump
          </button>
        </div>
      </section>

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
                  if (lastInfo.isOpeningBismillah) return 'Bismillah';
                  return `Ayah ${formatNumber(lastInfo.label, settings.uiLanguage)}${
                    lastSurah ? ` of ${formatNumber(lastSurah.versesCount, settings.uiLanguage)}` : ''
                  }`;
                })()}
                <span aria-hidden="true" className="mx-1.5">·</span>
                {lastSurah?.revelationPlace === 'madinah' ? tr.madani : tr.makki}
                {lastSurah ? ` · Page ${lastSurah.pages[0]}` : ''}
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
                <span>Quran Journey</span>
                <span>
                  {progress.readVerseKeys.length} / {TOTAL_QURAN_AYAHS} ayahs explored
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
                Qibla & Schedule
              </button>
            </div>
            <p className="text-sm font-medium text-[var(--qm-ink)] mt-1 truncate">
              {settings.prayerLocation.name}
            </p>

            <div className="mt-4 py-3 border-y border-[var(--qm-border)] flex items-baseline justify-between">
              <div>
                <p className="text-xs text-[var(--qm-ink-muted)]">Next · {prayer.nextPrayer.name}</p>
                <p className="font-display text-3xl font-semibold text-[var(--qm-primary)] tabular-nums leading-tight">
                  {prayer.nextPrayer.time}
                </p>
              </div>
              <p className="text-xs font-medium text-[var(--qm-gold)] tabular-nums">
                in {formatMinutesDelta(prayer.nextPrayer.inMinutes)}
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
                  <p className="text-[var(--qm-ink-muted)] text-[11px]">{label}</p>
                  <p
                    className={`font-medium ${
                      prayer.nextPrayer.name === label
                        ? 'text-[var(--qm-primary)]'
                        : 'text-[var(--qm-ink)]'
                    }`}
                  >
                    {time}
                  </p>
                </div>
              ))}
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
              const fajrMin = parseMin(prayer.fajr);
              const ishaMin = parseMin(prayer.isha);
              const curMin = prayer.currentMinutes;
              const span = Math.max(1, ishaMin - fajrMin);
              const pct = Math.max(0, Math.min(100, ((curMin - fajrMin) / span) * 100));
              return (
                <div className="mt-3 pt-2">
                  <div className="flex items-center justify-between text-[10px] text-[var(--qm-ink-muted)] mb-1 tabular-nums">
                    <span>Fajr</span>
                    <span>Day Progress</span>
                    <span>Isha</span>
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
              Qibla {qiblaBearing.toFixed(1)}° {compassDirectionLabel(qiblaBearing)}
            </span>
            <span className="tabular-nums">{kaabaKm.toLocaleString()} km to Kaaba</span>
          </button>
        </div>
      </section>

      {/* Full-Width 4-Column Reading Routine & Stats Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl qm-card p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[var(--qm-ink-muted)]">{tr.dailyGoal}</p>
            <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
              {progress.todayAyahsRead}{' '}
              <span className="text-sm font-normal text-[var(--qm-ink-muted)]">
                / {progress.dailyGoalAyahs}
              </span>
            </p>
            <p className="text-[11px] text-[var(--qm-ink-muted)] mt-1">ayahs today</p>
          </div>
          <CircularProgressRing percent={goalPct} size={52} strokeWidth={4.5} label={`${goalPct}%`} />
        </div>

        <div className="rounded-xl qm-card p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[var(--qm-ink-muted)]">{tr.streak}</p>
            <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
              {progress.streakDays}{' '}
              <span className="text-sm font-normal text-[var(--qm-ink-muted)]">
                {progress.streakDays === 1 ? 'day' : 'days'}
              </span>
            </p>
          </div>
          <p className="text-xs text-[var(--qm-gold)] mt-2 tabular-nums">
            Best streak: {progress.longestStreak} days
          </p>
        </div>

        <div className="rounded-xl qm-card p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[var(--qm-ink-muted)]">Juz Completed</p>
            <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
              {progress.completedJuz.length}{' '}
              <span className="text-sm font-normal text-[var(--qm-ink-muted)]">
                / {juzs.length || 30}
              </span>
            </p>
            <button
              onClick={() => setActiveTab('bookmarks')}
              className="text-[11px] text-[var(--qm-primary)] hover:underline mt-1 cursor-pointer"
            >
              ~{khatamDailyPages} pages/day plan
            </button>
          </div>
          <CircularProgressRing
            percent={Math.round((progress.completedJuz.length / Math.max(1, juzs.length || 30)) * 100)}
            size={52}
            strokeWidth={4.5}
            label={`${progress.completedJuz.length}`}
          />
        </div>

        <div className="rounded-xl qm-card p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[var(--qm-ink-muted)]">Saved Bookmarks</p>
            <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
              {bookmarks.length}{' '}
              <span className="text-sm font-normal text-[var(--qm-ink-muted)]">verses</span>
            </p>
          </div>
          <button
            onClick={() => setActiveTab('bookmarks')}
            className="text-xs text-[var(--qm-primary)] hover:underline mt-2 text-left cursor-pointer"
          >
            Manage folders →
          </button>
        </div>
      </section>

      {/* Quick Access Navigation Tiles */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: tr.allSurahs, sub: '114 Chapters', icon: BookOpen, onClick: () => setActiveTab('quran') },
          { label: tr.browseJuz, sub: '30 Parts', icon: ScrollText, onClick: () => setActiveTab('quran') },
          { label: tr.wordByWord, sub: 'BN & EN gloss', icon: GraduationCap, onClick: () => openLearn('wbw', 1, 1) },
          { label: tr.tafsir, sub: 'Ibn Kathir & more', icon: ScrollText, onClick: () => openLearn('tafsir', 1, 1) },
          { label: tr.navAudio, sub: '5 Verified Qaris', icon: Headphones, onClick: () => setActiveTab('audio') },
          { label: tr.navBookmarks, sub: 'Notes & Planners', icon: Bookmark, onClick: () => setActiveTab('bookmarks') },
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
                  return dInfo.isOpeningBismillah
                    ? `${dailySurahMeta.nameSimple} · Bismillah`
                    : `${dailySurahMeta.nameSimple} · Ayah ${dInfo.label}`;
                }
                return `Surah ${dInfo.verseKeyLabel}`;
              })()}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => playAyah(dailyPick.surah, dailyPick.ayah)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-surface)] text-xs font-medium text-[var(--qm-ink)] hover:border-[var(--qm-gold-line)] cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
              Listen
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
              Loading verified verse…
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
              Connect to the internet once to cache today’s verse from Quran.com.
            </p>
          )}
        </div>
      </section>

      {/* Featured Surahs Index */}
      <section>
        <div className="flex items-end justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--qm-ink)]">
              Essential Surahs
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
              Frequently recited chapters with Arabic, Bengali, and English
            </p>
          </div>
          <button
            onClick={() => setActiveTab('quran')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--qm-primary)] hover:underline whitespace-nowrap cursor-pointer"
          >
            View all 114 <ArrowRight className="w-3.5 h-3.5" />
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
                    {s.nameSimple}
                  </p>
                  <p className="text-xs text-[var(--qm-ink-muted)] truncate font-bengali">
                    {s.nameBengali}
                  </p>
                  <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums mt-0.5">
                    {s.versesCount} ayahs · {s.revelationPlace === 'makkah' ? tr.makki : tr.madani}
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
