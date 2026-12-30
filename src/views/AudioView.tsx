import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Loader2,
  Moon,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  RECITERS,
  formatNumber,
  getArabicFontClass,
  getDisplayArabicText,
  getDisplayAyahInfo,
  splitFatihahLastAyahForMushaf,
} from '../lib/catalog';
import { t } from '../lib/i18n';
import { getBengaliPronunciation } from '../lib/bnTranslit';
import {
  cacheAudioForSurah,
  fetchSurahAyahs,
  getCachedAudioMap,
  getCachedAudioUrls,
  removeCachedAudioForSurah,
} from '../lib/quranApi';
import type { AyahData } from '../types/quran';
import {
  AyahMedallion,
  CornerArabesque,
  IlluminatedArchBackdrop,
  IndopakAyahCircle,
  IslamicDivider,
  SurahNumberEmblem,
  WaveformBars,
} from '../components/Ornaments';
import audioSanctuaryBg from '../assets/images/audio_sanctuary_bg_1798288681469.jpg';
import { AudioPlaylistsCard } from '../components/AudioPlaylistsCard';

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const AudioView: React.FC = () => {
  const {
    surahs,
    audio,
    settings,
    bnTranslitMap,
    progress,
    playSurah,
    playAyah,
    togglePlayPause,
    nextAyah,
    prevAyah,
    seekAudio,
    setRepeatAyah,
    setRepeatSurah,
    setHifzLoop,
    setAudioSpeed,
    updateSettings,
    openSurah,
    showToast,
    sleepTimer,
    setSleepTimer,
  } = useApp();

  const lang = settings.uiLanguage;
  const tr = t(lang);
  const [sleepRemainingSec, setSleepRemainingSec] = useState(0);

  useEffect(() => {
    if (sleepTimer.mode !== 'minutes' || !sleepTimer.endAt) {
      setSleepRemainingSec(0);
      return;
    }
    const update = () => {
      setSleepRemainingSec(Math.max(0, Math.ceil((sleepTimer.endAt! - Date.now()) / 1000)));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [sleepTimer.mode, sleepTimer.endAt]);
  const [selectedReciter, setSelectedReciter] = useState(audio.reciterId || RECITERS[0].id);
  const [filter, setFilter] = useState('');
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [cachedUrls, setCachedUrls] = useState<string[]>([]);
  const [cachedMap, setCachedMap] = useState<Record<string, string>>(() => getCachedAudioMap());
  const [activeSurahAyahs, setActiveSurahAyahs] = useState<AyahData[]>([]);
  const [bismillahAyah, setBismillahAyah] = useState<AyahData | null>(null);
  const [ayahLoading, setAyahLoading] = useState(false);

  useEffect(() => {
    getCachedAudioUrls().then((urls) => {
      setCachedUrls(urls);
      setCachedMap(getCachedAudioMap());
    });
  }, []);

  useEffect(() => {
    setSelectedReciter(audio.reciterId);
  }, [audio.reciterId]);

  // Preload Surah 1:1 (Bismillah) with verified translations matching user editions
  useEffect(() => {
    let alive = true;
    fetchSurahAyahs(1, settings.bnEditionId, settings.enEditionId)
      .then((list) => {
        if (alive && list.length > 0) setBismillahAyah(list[0]);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [settings.bnEditionId, settings.enEditionId]);

  // Keep active Surah verses loaded so whichever ayah plays is displayed live
  useEffect(() => {
    let alive = true;
    setAyahLoading(true);
    fetchSurahAyahs(audio.surahId, settings.bnEditionId, settings.enEditionId)
      .then((list) => {
        if (alive) {
          setActiveSurahAyahs(list);
          setAyahLoading(false);
        }
      })
      .catch(() => {
        if (alive) {
          setActiveSurahAyahs([]);
          setAyahLoading(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [audio.surahId, settings.bnEditionId, settings.enEditionId]);

  const currentSurah = surahs.find((s) => s.id === audio.surahId) || surahs[0];
  const currentReciter = RECITERS.find((r) => r.id === selectedReciter) || RECITERS[0];
  const arabicFontClass = getArabicFontClass(settings.arabicFont);
  const showBn = settings.languageMode === 'ar-bn' || settings.languageMode === 'ar-bn-en';
  const showEn = settings.languageMode === 'ar-en' || settings.languageMode === 'ar-bn-en';

  const currentPlayingAyah: AyahData | null = audio.isBismillah
    ? bismillahAyah
    : audio.ayahNumber > 0
    ? activeSurahAyahs.find((a) => a.ayahNumber === audio.ayahNumber) || null
    : null;
  const shouldShowLiveAyah = audio.isBismillah || audio.ayahNumber > 0;

  const filtered = surahs.filter((s) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      s.nameSimple.toLowerCase().includes(q) ||
      s.nameArabic.includes(filter.trim()) ||
      s.nameBengali.toLowerCase().includes(q) ||
      s.nameEnglishMeaning.toLowerCase().includes(q) ||
      String(s.id) === q
    );
  });

  const handleDownload = async (surahId: number) => {
    setDownloadingId(surahId);
    const ok = await cacheAudioForSurah(surahId, selectedReciter);
    if (ok) {
      const updated = await getCachedAudioUrls();
      setCachedUrls(updated);
      setCachedMap(getCachedAudioMap());
      showToast(
        lang === 'bn'
          ? `সূরা ${formatNumber(surahId, 'bn')} অফলাইনের জন্য সংরক্ষিত হয়েছে`
          : lang === 'ar'
          ? `تم حفظ سورة ${formatNumber(surahId, 'ar')} للاستماع دون اتصال`
          : `Cached Surah ${surahId} audio for offline playback`
      );
    } else {
      showToast(
        lang === 'bn'
          ? 'এই কারী বা ব্রাউজারে অডিও ডাউনলোড সীমাবদ্ধ (CORS)'
          : lang === 'ar'
          ? 'تعذر تنزيل الصوت لهذا القارئ أو المتصفح'
          : 'Audio download unavailable for this reciter/browser (CORS restriction)'
      );
    }
    setDownloadingId(null);
  };

  const handleRemoveCache = async (surahId: number) => {
    await removeCachedAudioForSurah(surahId, selectedReciter);
    const updated = await getCachedAudioUrls();
    setCachedUrls(updated);
    setCachedMap(getCachedAudioMap());
    showToast(
      lang === 'bn'
        ? `সূরা ${formatNumber(surahId, 'bn')} এর অফলাইন অডিও মুছে ফেলা হয়েছে`
        : lang === 'ar'
        ? `تم حذف الصوت المحفوظ لسورة ${formatNumber(surahId, 'ar')}`
        : `Removed cached audio for Surah ${surahId}`
    );
  };

  const isSurahCached = (surahId: number) => {
    const mappedUrl = cachedMap[`${selectedReciter}:${surahId}`];
    if (mappedUrl) return cachedUrls.includes(mappedUrl);
    return false;
  };

  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs font-medium text-[var(--qm-primary)]">
          {lang === 'bn' ? 'তিলাওয়াত ও শ্রবণ' : lang === 'ar' ? 'التلاوة والاستماع' : 'Tilawah & Listening'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
          {lang === 'bn' ? 'অডিও কুরআন প্লেয়ার' : lang === 'ar' ? 'مشغل القرآن الصوتي' : 'Audio Quran Player'}
        </h1>
        <p className="text-xs text-[var(--qm-ink-muted)] mt-1">
          {lang === 'bn'
            ? 'যাচাইকৃত কারীগণের পূর্ণ সূরা ও আয়াত-ভিত্তিক তিলাওয়াত, পুনরাবৃত্তি এবং লক-স্ক্রিন নিয়ন্ত্রণসহ।'
            : lang === 'ar'
            ? 'تلاوات موثقة كاملة وآية بآية مع التكرار والتحكم من شاشة القفل.'
            : 'Verified Qaris with full-Surah and Ayah-by-Ayah recitation, repeat controls, and lock-screen Media Session support.'}
        </p>
      </div>

      {/* Main Studio Player Card — Emerald Sanctuary */}
      <section className="relative overflow-hidden rounded-2xl qm-sanctuary p-6 sm:p-9 space-y-6">
        <img
          src={audioSanctuaryBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-85 pointer-events-none select-none"
        />
        <div className="absolute inset-0 qm-sanctuary-scrim pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-0 qm-pattern-bg opacity-20 pointer-events-none" aria-hidden="true" />
        <div
          className="absolute -top-20 -right-20 w-72 h-72 rounded-full pointer-events-none opacity-22"
          style={{ background: 'radial-gradient(circle, #e5c97f 0%, transparent 70%)' }}
          aria-hidden="true"
        />
        <IlluminatedArchBackdrop className="hidden sm:block absolute right-4 bottom-0 w-72 h-56 text-[#e5c97f] opacity-30" />
        <div className="qm-sanctuary-frame" aria-hidden="true" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <p className="text-xs font-medium tracking-wide text-[#e5c97f]">
                {audio.isPlaying ? tr.nowReciting : tr.nowSelected}
              </p>
              <WaveformBars active={audio.isPlaying} className="text-[#e5c97f]" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#f9f7f2] leading-tight">
              {currentSurah
                ? `${formatNumber(currentSurah.id, lang)}. ${
                    lang === 'bn' ? currentSurah.nameBengali : currentSurah.nameSimple
                  }`
                : lang === 'bn'
                ? 'আল-ফাতিহা'
                : 'Al-Fatihah'}
            </h2>
            <p className="text-sm text-white/80">
              {lang === 'bn' ? currentReciter.nameBn : currentReciter.name} ·{' '}
              {audio.isBismillah
                ? tr.bismillahLabel
                : audio.ayahNumber > 0
                ? (() => {
                    const info = getDisplayAyahInfo(audio.surahId, audio.ayahNumber);
                    return info.isOpeningBismillah
                      ? tr.bismillahLabel
                      : `${lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'الآية' : 'Ayah'} ${formatNumber(info.label, lang)}`;
                  })()
                : tr.fullSurahRecitation}
            </p>
          </div>
          {currentSurah && (
            <span
              className="arabic-text font-quran-uthmani text-4xl sm:text-5xl text-[#f3e6c2] leading-relaxed pr-1"
              lang="ar"
            >
              {currentSurah.nameArabic}
            </span>
          )}
        </div>

        {/* Progress Scrubber */}
        <div className="relative z-10 space-y-2">
          <div className="relative">
            <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d8b663] to-[#f2dd9d] transition-[width] duration-150"
                style={{
                  width: `${
                    audio.duration > 0
                      ? Math.min(100, (audio.currentTime / audio.duration) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={audio.duration || 100}
              value={Math.min(audio.currentTime, audio.duration || 100)}
              onChange={(e) => seekAudio(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              aria-label="Seek audio"
            />
          </div>
          <div className="flex justify-between text-xs text-white/75 tabular-nums">
            <span>{fmtTime(audio.currentTime)}</span>
            <span>{fmtTime(audio.duration)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <button
              onClick={prevAyah}
              className="p-2.5 rounded-full border border-[#e5c97f]/35 text-[#f9f7f2] hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Previous"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={togglePlayPause}
              className="w-13 h-13 rounded-full bg-[#f9f7f2] text-[#094f3c] hover:bg-white flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
              aria-label={audio.isPlaying ? 'Pause' : 'Play'}
            >
              {audio.isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : audio.isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" />
              )}
            </button>
            <button
              onClick={nextAyah}
              className="p-2.5 rounded-full border border-[#e5c97f]/35 text-[#f9f7f2] hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Next"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() =>
                setRepeatAyah(
                  audio.repeatAyah === 'off' ? '3x' : audio.repeatAyah === '3x' ? 'loop' : 'off'
                )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                audio.repeatAyah !== 'off'
                  ? 'border-[#e5c97f] bg-[#e5c97f]/20 text-[#f3e6c2]'
                  : 'border-white/25 text-white/80 hover:bg-white/10'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'আয়াত:' : lang === 'ar' ? 'الآية:' : 'Ayah:'}{' '}
              {audio.repeatAyah === 'off'
                ? lang === 'bn'
                  ? 'বন্ধ'
                  : lang === 'ar'
                  ? 'إيقاف'
                  : 'off'
                : audio.repeatAyah === '3x'
                ? lang === 'bn'
                  ? '৩ বার'
                  : '3x'
                : lang === 'bn'
                ? 'লুপ'
                : lang === 'ar'
                ? 'تكرار'
                : 'loop'}
            </button>

            <button
              onClick={() => setRepeatSurah(!audio.repeatSurah)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                audio.repeatSurah
                  ? 'border-[#e5c97f] bg-[#e5c97f]/20 text-[#f3e6c2]'
                  : 'border-white/25 text-white/80 hover:bg-white/10'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'সূরা:' : lang === 'ar' ? 'السورة:' : 'Surah:'}{' '}
              {audio.repeatSurah
                ? lang === 'bn'
                  ? 'চালু'
                  : lang === 'ar'
                  ? 'تشغيل'
                  : 'On'
                : lang === 'bn'
                ? 'বন্ধ'
                : lang === 'ar'
                ? 'إيقاف'
                : 'Off'}
            </button>

            <button
              onClick={() => updateSettings({ autoNextSurah: !settings.autoNextSurah })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                settings.autoNextSurah
                  ? 'border-[#e5c97f] bg-[#e5c97f]/20 text-[#f3e6c2]'
                  : 'border-white/25 text-white/80 hover:bg-white/10'
              }`}
              title={lang === 'bn' ? 'এক সূরা শেষ হলে পরবর্তী সূরা চালু হবে' : 'Automatically play next Surah'}
            >
              <SkipForward className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'পরবর্তী সূরা:' : lang === 'ar' ? 'السورة التالية:' : 'Auto-next:'}{' '}
              {settings.autoNextSurah
                ? lang === 'bn'
                  ? 'চালু'
                  : lang === 'ar'
                  ? 'تشغيل'
                  : 'On'
                : lang === 'bn'
                ? 'বন্ধ'
                : lang === 'ar'
                ? 'إيقاف'
                : 'Off'}
            </button>

            <select
              value={audio.ayahNumber > 0 ? audio.ayahNumber : 1}
              onChange={(e) => playAyah(audio.surahId, Number(e.target.value), selectedReciter)}
              className="rounded-lg border border-white/25 bg-[#094f3c] text-[#f9f7f2] px-2.5 py-1.5 text-xs tabular-nums cursor-pointer"
              aria-label={lang === 'bn' ? 'আয়াতে যান' : 'Jump to Ayah'}
            >
              {Array.from({ length: currentSurah?.versesCount || 7 }, (_, i) => i + 1).map((n) => {
                const info = getDisplayAyahInfo(audio.surahId, n);
                return (
                  <option key={n} value={n}>
                    {info.isOpeningBismillah
                      ? tr.bismillahLabel
                      : `${lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'آية' : 'Ayah'} ${formatNumber(info.label, lang)}`}
                  </option>
                );
              })}
            </select>

            <select
              value={audio.speed}
              onChange={(e) => setAudioSpeed(Number(e.target.value))}
              className="rounded-lg border border-white/25 bg-[#094f3c] text-[#f9f7f2] px-2.5 py-1.5 text-xs tabular-nums cursor-pointer"
              aria-label="Playback speed"
            >
              {[0.75, 1, 1.25, 1.5].map((sp) => (
                <option key={sp} value={sp}>
                  {formatNumber(sp, lang)}× {lang === 'bn' ? 'গতি' : lang === 'ar' ? 'سرعة' : 'speed'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sleep Timer Bar */}
        <div className="relative z-10 flex flex-wrap items-center gap-2 pt-3 border-t border-white/15 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#f3e6c2] font-medium mr-1">
            <Moon className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'স্লিপ টাইমার:' : lang === 'ar' ? 'مؤقت النوم:' : 'Sleep Timer:'}
            {sleepTimer.mode === 'minutes' && (
              <span className="tabular-nums text-white font-semibold ml-1">
                {fmtTime(sleepRemainingSec)}
              </span>
            )}
          </span>
          {(
            [
              ['off', 0, lang === 'bn' ? 'বন্ধ' : lang === 'ar' ? 'إيقاف' : 'Off'],
              ['minutes', 15, `${formatNumber(15, lang)}${lang === 'bn' ? ' মি.' : 'm'}`],
              ['minutes', 30, `${formatNumber(30, lang)}${lang === 'bn' ? ' মি.' : 'm'}`],
              ['minutes', 45, `${formatNumber(45, lang)}${lang === 'bn' ? ' মি.' : 'm'}`],
              ['minutes', 60, `${formatNumber(60, lang)}${lang === 'bn' ? ' মি.' : 'm'}`],
              ['end_of_surah', 0, lang === 'bn' ? 'সূরা শেষে' : lang === 'ar' ? 'نهاية السورة' : 'End of Surah'],
            ] as const
          ).map(([mode, mins, label]) => {
            const active =
              mode === 'minutes'
                ? sleepTimer.mode === 'minutes' && sleepTimer.minutes === mins
                : sleepTimer.mode === mode;
            return (
              <button
                key={`${mode}-${mins}`}
                onClick={() => setSleepTimer(mode, mins)}
                className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#e5c97f] bg-[#e5c97f]/25 text-[#f3e6c2] font-medium'
                    : 'border-white/20 text-white/75 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {audio.error && (
          <p className="relative z-10 text-xs text-[#f3e6c2]">{audio.error}</p>
        )}
      </section>

      {/* Hifz Memorization Range Loop Panel */}
      <section className="rounded-2xl qm-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
              <Repeat className="w-4 h-4 text-[var(--qm-primary)]" />
              {lang === 'bn'
                ? 'হিফজ আয়াত রেঞ্জ লুপ'
                : lang === 'ar'
                ? 'تكرار نطاق الآيات للحفظ'
                : 'Hifz Memorization Range Loop'}
            </h3>
            <p className="text-[11px] text-[var(--qm-ink-muted)] mt-0.5">
              {lang === 'bn'
                ? 'নির্দিষ্ট আয়াত থেকে আয়াত পর্যন্ত বারবার শুনুন ও বিরতি দিন।'
                : lang === 'ar'
                ? 'اختر نطاق الآيات وعدد التكرارات ومدة التوقف بينها.'
                : 'Loop any verse range with repeat count and pause gap for memorization.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--qm-ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={audio.hifzLoop.enabled}
                onChange={(e) => setHifzLoop({ enabled: e.target.checked })}
                className="accent-[var(--qm-primary)] w-4 h-4"
              />
              <span>
                {audio.hifzLoop.enabled
                  ? lang === 'bn'
                    ? 'চালু'
                    : lang === 'ar'
                    ? 'مفعل'
                    : 'Active'
                  : lang === 'bn'
                  ? 'বন্ধ'
                  : lang === 'ar'
                  ? 'إيقاف'
                  : 'Off'}
              </span>
            </label>
            {audio.hifzLoop.enabled && (
              <button
                onClick={() => playAyah(audio.surahId, audio.hifzLoop.startAyah, selectedReciter)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'লুপ শুরু' : lang === 'ar' ? 'ابدأ' : 'Start Loop'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[11px] text-[var(--qm-ink-muted)] block">
              {lang === 'bn' ? 'শুরু আয়াত' : lang === 'ar' ? 'من آية' : 'From Ayah'}
            </span>
            <input
              type="number"
              min={1}
              max={currentSurah?.versesCount || 286}
              value={audio.hifzLoop.startAyah}
              onChange={(e) =>
                setHifzLoop({
                  startAyah: Math.max(1, Math.min(currentSurah?.versesCount || 286, Number(e.target.value) || 1)),
                })
              }
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 tabular-nums text-[var(--qm-ink)]"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[11px] text-[var(--qm-ink-muted)] block">
              {lang === 'bn' ? 'শেষ আয়াত' : lang === 'ar' ? 'إلى آية' : 'To Ayah'}
            </span>
            <input
              type="number"
              min={1}
              max={currentSurah?.versesCount || 286}
              value={audio.hifzLoop.endAyah}
              onChange={(e) =>
                setHifzLoop({
                  endAyah: Math.max(1, Math.min(currentSurah?.versesCount || 286, Number(e.target.value) || 1)),
                })
              }
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 tabular-nums text-[var(--qm-ink)]"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[11px] text-[var(--qm-ink-muted)] block">
              {lang === 'bn' ? 'পুনরাবৃত্তি' : lang === 'ar' ? 'التكرار' : 'Repeat'}
            </span>
            <select
              value={audio.hifzLoop.repeat}
              onChange={(e) => setHifzLoop({ repeat: Number(e.target.value) })}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-[var(--qm-ink)]"
            >
              <option value={1}>{formatNumber(1, lang)}×</option>
              <option value={3}>{formatNumber(3, lang)}×</option>
              <option value={5}>{formatNumber(5, lang)}×</option>
              <option value={10}>{formatNumber(10, lang)}×</option>
              <option value={0}>∞ {lang === 'bn' ? 'অসীম' : lang === 'ar' ? 'مستمر' : 'Loop'}</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] text-[var(--qm-ink-muted)] block">
              {lang === 'bn' ? 'বিরতি' : lang === 'ar' ? 'التوقف' : 'Pause Gap'}
            </span>
            <select
              value={audio.hifzLoop.pauseSec}
              onChange={(e) => setHifzLoop({ pauseSec: Number(e.target.value) })}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-[var(--qm-ink)]"
            >
              <option value={0}>{formatNumber(0, lang)}s</option>
              <option value={2}>{formatNumber(2, lang)}s</option>
              <option value={5}>{formatNumber(5, lang)}s</option>
            </select>
          </label>
        </div>
      </section>

      {/* Live Currently-Playing Ayah Card */}
      {shouldShowLiveAyah && (
        <section className="rounded-2xl qm-folio-frame qm-pattern-subtle p-6 sm:p-8 space-y-4">
          <CornerArabesque position="tl" />
          <CornerArabesque position="tr" />
          <CornerArabesque position="bl" />
          <CornerArabesque position="br" />
          <div className="relative z-10 space-y-4">
            {(() => {
              const info = audio.isBismillah
                ? getDisplayAyahInfo(1, 1)
                : getDisplayAyahInfo(audio.surahId, audio.ayahNumber);
              const isBis = audio.isBismillah || info.isOpeningBismillah;
              const fallbackBisAr =
                settings.arabicFont === 'indopak'
                  ? 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ'
                  : 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
              const displayAr = currentPlayingAyah
                ? getDisplayArabicText(currentPlayingAyah, settings.arabicFont)
                : isBis
                ? fallbackBisAr
                : '';
              const split67 =
                !isBis && info.isCombined67 ? splitFatihahLastAyahForMushaf(displayAr) : null;
              const bnPron = displayAr
                ? getBengaliPronunciation(
                    isBis ? '1:1' : `${audio.surahId}:${audio.ayahNumber}`,
                    displayAr,
                    bnTranslitMap
                  )
                : { text: '' };

              return (
                <>
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--qm-border)]">
                    <div className="flex items-center gap-3 min-w-0">
                      {isBis ? (
                        <span
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--qm-gold-soft)] text-[var(--qm-gold)] shrink-0"
                          aria-hidden="true"
                        >
                          <svg viewBox="0 0 28 28" className="w-4 h-4">
                            <path
                              d="M14 2 L17 11 L26 14 L17 17 L14 26 L11 17 L2 14 L11 11 Z"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.6"
                            />
                          </svg>
                        </span>
                      ) : (
                        <AyahMedallion
                          number={info.shortNum}
                          label={info.isCombined67 ? info.arabicLabel : undefined}
                          size="sm"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--qm-gold)] font-bengali truncate">
                          {isBis
                            ? settings.uiLanguage === 'en'
                              ? 'Bismillah · Opening Invocation'
                              : settings.uiLanguage === 'ar'
                              ? 'البسملة · افتتاحية'
                              : 'বিসমিল্লাহ · সূচনা'
                            : `${currentSurah?.nameSimple || `Surah ${audio.surahId}`} · ${info.verseKeyLabel}`}
                          {!isBis && info.isCombined67 && (
                            <span className="ml-1.5 text-[var(--qm-gold)]">(আয়াত ৬ ও ৭ একত্রে)</span>
                          )}
                        </p>
                        <div className="text-[11px] text-[var(--qm-ink-muted)] flex items-center gap-1.5">
                          <span>{audio.isPlaying ? tr.playingLive : tr.pausedLabel}</span>
                          <WaveformBars active={audio.isPlaying} className="text-[var(--qm-primary)] scale-75 origin-left" />
                        </div>
                      </div>
                    </div>

                    {!audio.isBismillah && audio.ayahNumber > 0 && (
                      <button
                        onClick={() => openSurah(audio.surahId, audio.ayahNumber)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-surface)] text-xs text-[var(--qm-ink)] hover:border-[var(--qm-gold-line)] shrink-0 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
                        <span className="hidden sm:inline">{tr.openReader}</span>
                      </button>
                    )}
                  </div>

                  {ayahLoading && !displayAr ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-xs text-[var(--qm-ink-muted)]">
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--qm-primary)]" />
                      Loading current ayah…
                    </div>
                  ) : (
                    <>
                      <p
                        className={`arabic-text ${arabicFontClass} ${
                          isBis ? 'text-center' : 'text-right'
                        } text-[var(--qm-ink)] leading-[2.35]`}
                        style={{ fontSize: `${Math.max(24, settings.arabicFontSize)}px` }}
                        lang="ar"
                      >
                        {split67 && settings.arabicFont === 'indopak' ? (
                          <>
                            {split67[0]}
                            <IndopakAyahCircle number={6} />
                            {split67[1]}
                            <IndopakAyahCircle number={7} />
                          </>
                        ) : (
                          <>
                            {displayAr}
                            {settings.arabicFont === 'indopak' && !isBis && (
                              <IndopakAyahCircle
                                number={info.shortNum}
                                label={info.isCombined67 ? info.arabicLabel : undefined}
                              />
                            )}
                          </>
                        )}
                      </p>

                      {settings.showTransliteration && bnPron.text && (
                        <div className="qm-pronunciation-box px-3.5 py-2.5">
                          <p className="font-bengali text-[14px] text-[var(--qm-primary)] leading-relaxed">
                            <span className="text-[11px] font-semibold tracking-wide text-[var(--qm-gold)] mr-1.5">
                              উচ্চারণ:
                            </span>
                            {bnPron.text}
                          </p>
                        </div>
                      )}

                      {currentPlayingAyah && (showBn || showEn) && (
                        <>
                          <IslamicDivider />
                          <div className="space-y-2.5">
                            {showBn && currentPlayingAyah.translationBn && (
                              <p
                                className="font-bengali text-[var(--qm-ink)] leading-relaxed"
                                style={{ fontSize: `${settings.bengaliFontSize}px` }}
                                lang="bn"
                              >
                                {currentPlayingAyah.translationBn}
                              </p>
                            )}
                            {showEn && currentPlayingAyah.translationEn && (
                              <p
                                className="text-[var(--qm-ink-muted)] leading-relaxed"
                                style={{ fontSize: `${settings.englishFontSize}px` }}
                                lang="en"
                              >
                                {currentPlayingAyah.translationEn}
                              </p>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </>
              );
            })()}
          </div>
        </section>
      )}

      {/* Reciter Selector */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[var(--qm-ink)]">
          {lang === 'bn' ? 'কারী নির্বাচন করুন' : lang === 'ar' ? 'اختر القارئ' : 'Select Qari / Reciter'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {RECITERS.map((r) => {
            const active = selectedReciter === r.id;
            return (
              <button
                key={r.id}
                onClick={() => {
                  setSelectedReciter(r.id);
                  updateSettings({ reciterId: r.id });
                  if (audio.isPlaying) {
                    if (audio.isBismillah) playSurah(audio.surahId, r.id);
                    else playAyah(audio.surahId, Math.max(1, audio.ayahNumber), r.id);
                  }
                }}
                className={`rounded-xl p-4 text-left border transition-all cursor-pointer qm-card-interactive ${
                  active
                    ? 'border-[var(--qm-gold-line)] bg-[var(--qm-primary-soft)] shadow-sm'
                    : 'qm-card'
                }`}
              >
                <p className="text-xs font-semibold text-[var(--qm-ink)] leading-snug">
                  {lang === 'bn' ? r.nameBn : r.name}
                </p>
                <p className="font-bengali text-[11px] text-[var(--qm-ink-muted)] mt-1">
                  {lang === 'bn' ? r.name : r.nameBn}
                </p>
                <p className="text-[11px] text-[var(--qm-primary)] mt-1.5">
                  {lang === 'bn' ? 'মুরাত্তাল' : r.style}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Played */}
      {progress.recentRecitations.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[var(--qm-ink)]">
            {lang === 'bn' ? 'সম্প্রতি শোনা হয়েছে' : lang === 'ar' ? 'تم الاستماع مؤخراً' : 'Recently Played'}
          </h3>
          <div className="flex flex-wrap gap-2">
            {progress.recentRecitations.slice(0, 6).map((rc) => {
              const s = surahs.find((x) => x.id === rc.surahId);
              return (
                <button
                  key={`${rc.surahId}-${rc.reciterId}-${rc.timestamp}`}
                  onClick={() =>
                    rc.ayahNumber > 0
                      ? playAyah(rc.surahId, rc.ayahNumber, rc.reciterId)
                      : playSurah(rc.surahId, rc.reciterId)
                  }
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] bg-[var(--qm-surface)] text-xs hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
                  <span>
                    {s
                      ? lang === 'bn'
                        ? s.nameBengali
                        : s.nameSimple
                      : `${lang === 'bn' ? 'সূরা' : 'Surah'} ${formatNumber(rc.surahId, lang)}`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Custom Audio Playlists & Queue */}
      <AudioPlaylistsCard />

      {/* Full 114 Surah Audio Playlist */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[var(--qm-ink)]">{tr.allSurahs}</h3>
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={lang === 'bn' ? 'সূরা খুঁজুন…' : lang === 'ar' ? 'ابحث عن سورة…' : 'Filter Surah…'}
            className="w-full sm:w-64 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-surface)] px-3 py-1.5 text-xs outline-none focus:border-[var(--qm-primary)]"
          />
        </div>

        <div className="rounded-2xl qm-card divide-y divide-[var(--qm-border)] overflow-hidden">
          {filtered.map((s) => {
            const playingThis = audio.isPlaying && audio.surahId === s.id;
            const cached = isSurahCached(s.id);
            return (
              <div
                key={s.id}
                className={`px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--qm-surface-alt)]/55 transition-colors ${
                  playingThis ? 'bg-[var(--qm-primary-soft)]/60' : ''
                }`}
              >
                <button
                  onClick={() => playSurah(s.id, selectedReciter)}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <SurahNumberEmblem number={s.id} className="w-9 h-9" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">
                        {lang === 'bn' ? s.nameBengali : s.nameSimple}{' '}
                        <span className="font-normal font-bengali text-[var(--qm-ink-muted)]">
                          · {lang === 'bn' ? s.nameSimple : s.nameBengali}
                        </span>
                      </p>
                      {playingThis && <WaveformBars active className="text-[var(--qm-primary)] shrink-0" />}
                    </div>
                    <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums">
                      {formatNumber(s.versesCount, lang)} {tr.ayahs} ·{' '}
                      {s.revelationPlace === 'makkah' ? tr.makki : tr.madani}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => playAyah(s.id, 1, selectedReciter)}
                    className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg border border-[var(--qm-border)] text-[11px] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                  >
                    {lang === 'bn' ? 'আয়াত মোড' : lang === 'ar' ? 'وضع الآية' : 'Ayah mode'}
                  </button>
                  <button
                    onClick={() => (cached ? handleRemoveCache(s.id) : handleDownload(s.id))}
                    disabled={downloadingId === s.id}
                    className="p-2 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-primary)] cursor-pointer inline-flex items-center gap-1"
                    title={
                      cached
                        ? lang === 'bn'
                          ? 'অফলাইন অডিও মুছুন'
                          : 'Remove cached offline audio'
                        : lang === 'bn'
                        ? 'অফলাইনের জন্য সংরক্ষণ করুন'
                        : 'Cache for offline playback'
                    }
                    aria-label={cached ? `Remove cached Surah ${s.id}` : `Cache Surah ${s.id}`}
                  >
                    {downloadingId === s.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : cached ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[var(--qm-primary)]" />
                        <Trash2 className="w-3.5 h-3.5 text-[var(--qm-ink-muted)] hover:text-red-600" />
                      </>
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => (playingThis ? togglePlayPause() : playSurah(s.id, selectedReciter))}
                    className="w-8 h-8 rounded-full bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] hover:bg-[var(--qm-primary)] hover:text-[var(--qm-primary-ink)] flex items-center justify-center transition-colors cursor-pointer"
                    aria-label={`Play Surah ${s.nameSimple}`}
                  >
                    {playingThis ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
