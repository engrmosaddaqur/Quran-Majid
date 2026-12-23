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
} from '../lib/catalog';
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
import { IslamicDivider } from '../components/Ornaments';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const HomeView: React.FC = () => {
  const {
    surahs,
    juzs,
    settings,
    progress,
    bookmarks,
    setActiveTab,
    setSearchOpen,
    openSurah,
    openLearn,
    playAyah,
    playSurah,
  } = useApp();

  const tr = t(settings.uiLanguage);
  const now = useMemo(() => new Date(), []);
  const hijri = useMemo(() => getHijriDateFormatted(now), [now]);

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
          <p className="text-xs font-medium tracking-wide text-[var(--qm-primary)]">
            {tr.greeting}
          </p>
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
        {/* Dominant Focal Anchor: Continue Reading */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] p-6 sm:p-8 flex flex-col justify-between">
          <div className="absolute inset-0 qm-pattern-bg opacity-35 pointer-events-none" aria-hidden="true" />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium opacity-80">{tr.continueReading}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold mt-1 text-balance">
                {lastSurah ? lastSurah.nameSimple : 'Al-Fatihah'}
              </h2>
              <p className="text-sm opacity-85 mt-1 font-bengali">
                {lastSurah ? `${lastSurah.nameBengali} · ${lastSurah.nameEnglishMeaning}` : 'সূচনা · The Opening'}
              </p>
              <p className="text-xs opacity-75 mt-2 tabular-nums">
                Ayah {formatNumber(progress.lastAyahNumber, settings.uiLanguage)}
                {lastSurah ? ` of ${formatNumber(lastSurah.versesCount, settings.uiLanguage)}` : ''}
                <span aria-hidden="true" className="mx-1.5">·</span>
                {lastSurah?.revelationPlace === 'madinah' ? tr.madani : tr.makki}
                {lastSurah ? ` · Page ${lastSurah.pages[0]}` : ''}
              </p>
            </div>
            {lastSurah && (
              <span
                className="arabic-text font-quran-uthmani text-3xl sm:text-5xl opacity-90 shrink-0 hidden sm:block leading-tight"
                lang="ar"
              >
                {lastSurah.nameArabic}
              </span>
            )}
          </div>

          <div className="relative z-10 mt-8 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs opacity-85 mb-1.5 tabular-nums">
                <span>Quran Journey</span>
                <span>
                  {progress.readVerseKeys.length} / {TOTAL_QURAN_AYAHS} ayahs explored
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#E5C878] transition-all duration-300"
                  style={{
                    width: `${Math.max(2, Math.min(100, (progress.readVerseKeys.length / TOTAL_QURAN_AYAHS) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => openSurah(progress.lastSurahId || 1, progress.lastAyahNumber || 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#0B5D47] font-semibold text-sm hover:bg-[#f4f1ea] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                {tr.resumeReading}
              </button>
              <button
                onClick={() => playSurah(progress.lastSurahId || 1)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/30 text-white text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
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
        <div className="rounded-xl qm-card p-5">
          <p className="text-xs text-[var(--qm-ink-muted)]">{tr.dailyGoal}</p>
          <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
            {progress.todayAyahsRead}{' '}
            <span className="text-sm font-normal text-[var(--qm-ink-muted)]">
              / {progress.dailyGoalAyahs} ayahs
            </span>
          </p>
          <div className="h-1.5 rounded-full bg-[var(--qm-surface-alt)] mt-3 overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--qm-primary)] transition-all"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl qm-card p-5">
          <p className="text-xs text-[var(--qm-ink-muted)]">{tr.streak}</p>
          <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
            {progress.streakDays}{' '}
            <span className="text-sm font-normal text-[var(--qm-ink-muted)]">
              {progress.streakDays === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="text-xs text-[var(--qm-ink-muted)] mt-2 tabular-nums">
            Best: {progress.longestStreak} days
          </p>
        </div>

        <div className="rounded-xl qm-card p-5">
          <p className="text-xs text-[var(--qm-ink-muted)]">Juz Completed</p>
          <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
            {progress.completedJuz.length}{' '}
            <span className="text-sm font-normal text-[var(--qm-ink-muted)]">/ {juzs.length || 30}</span>
          </p>
          <button
            onClick={() => setActiveTab('bookmarks')}
            className="text-xs text-[var(--qm-primary)] hover:underline mt-2 cursor-pointer"
          >
            Khatam: ~{khatamDailyPages} pages/day
          </button>
        </div>

        <div className="rounded-xl qm-card p-5">
          <p className="text-xs text-[var(--qm-ink-muted)]">Saved Bookmarks</p>
          <p className="text-2xl font-semibold text-[var(--qm-ink)] mt-1 tabular-nums">
            {bookmarks.length}{' '}
            <span className="text-sm font-normal text-[var(--qm-ink-muted)]">verses</span>
          </p>
          <button
            onClick={() => setActiveTab('bookmarks')}
            className="text-xs text-[var(--qm-primary)] hover:underline mt-2 cursor-pointer"
          >
            Manage folders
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
              className="rounded-xl qm-card p-4 text-left hover:border-[var(--qm-primary)]/40 transition-colors cursor-pointer group"
            >
              <Icon className="w-5 h-5 text-[var(--qm-primary)] mb-2.5 group-hover:scale-105 transition-transform" />
              <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">{item.label}</p>
              <p className="text-xs text-[var(--qm-ink-muted)] truncate mt-0.5">{item.sub}</p>
            </button>
          );
        })}
      </section>

      {/* Daily Ayah Spotlight (Verified Authentic Text) */}
      <section className="rounded-2xl qm-card qm-pattern-subtle p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <p className="text-xs font-medium text-[var(--qm-gold)]">{tr.dailyAyah}</p>
            <h3 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
              {dailySurahMeta
                ? `${dailySurahMeta.nameSimple} · Ayah ${dailyPick.ayah}`
                : `Surah ${dailyPick.surah}:${dailyPick.ayah}`}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => playAyah(dailyPick.surah, dailyPick.ayah)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
              Listen
            </button>
            <button
              onClick={() => openSurah(dailyPick.surah, dailyPick.ayah)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--qm-primary-soft)] text-xs font-medium text-[var(--qm-primary)] hover:opacity-90 cursor-pointer"
            >
              {tr.openReader}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {dailyLoading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-[var(--qm-ink-muted)]">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--qm-primary)]" />
            Loading verified verse…
          </div>
        ) : dailyAyah ? (
          <div className="space-y-5">
            <p
              className={`arabic-text ${getArabicFontClass(settings.arabicFont)} text-3xl sm:text-4xl leading-[2.25] text-right text-[var(--qm-ink)]`}
              lang="ar"
            >
              {dailyAyah.textUthmani}
            </p>
            <IslamicDivider />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dailyAyah.translationBn && (
                <div>
                  <p className="text-[11px] font-medium text-[var(--qm-ink-muted)] mb-1">
                    বাংলা · {bnEdition?.nameBn || bnEdition?.name}
                  </p>
                  <p className="font-bengali text-base leading-relaxed text-[var(--qm-ink)]">
                    {dailyAyah.translationBn}
                  </p>
                </div>
              )}
              {dailyAyah.translationEn && (
                <div>
                  <p className="text-[11px] font-medium text-[var(--qm-ink-muted)] mb-1">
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
              className="rounded-xl qm-card p-4 text-left hover:border-[var(--qm-primary)]/45 transition-colors flex items-center justify-between gap-3 cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                  {s.id}
                </span>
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
