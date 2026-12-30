import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Loader2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  RECITERS,
  formatNumber,
  getArabicFontClass,
  getDisplayArabicText,
  getDisplayAyahInfo,
} from '../lib/catalog';
import { getBengaliPronunciation } from '../lib/bnTranslit';
import { fetchSurahAyahs } from '../lib/quranApi';
import { t } from '../lib/i18n';
import type { AyahData } from '../types/quran';
import { WaveformBars } from './Ornaments';

const PEEK_STORAGE_KEY = 'qm_player_verse_peek_v1';

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const MiniAudioPlayer: React.FC = () => {
  const {
    audio,
    surahs,
    bnTranslitMap,
    togglePlayPause,
    stopAudio,
    nextAyah,
    prevAyah,
    seekAudio,
    playAyah,
    playSurah,
    openSurah,
    setActiveTab,
    settings,
    sleepTimer,
    setSleepTimer,
  } = useApp();
  const lang = settings.uiLanguage;
  const tr = t(lang);

  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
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

  const [peekOpen, setPeekOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PEEK_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [peekAyah, setPeekAyah] = useState<AyahData | null>(null);
  const [peekLoading, setPeekLoading] = useState(false);

  // Stay visible throughout the whole audio session (playing, paused, loading, or between ayahs)
  const visible =
    audio.isPlaying ||
    audio.isLoading ||
    audio.duration > 0 ||
    audio.ayahNumber > 0 ||
    audio.isBismillah ||
    Boolean(audio.error);

  const togglePeek = () => {
    setPeekOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PEEK_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!visible || !peekOpen) return;
    let alive = true;
    const targetSurah = audio.isBismillah ? 1 : audio.surahId;
    const targetAyah = audio.isBismillah ? 1 : Math.max(1, audio.ayahNumber || 1);

    setPeekLoading(true);
    fetchSurahAyahs(targetSurah, settings.bnEditionId, settings.enEditionId)
      .then((list) => {
        if (!alive) return;
        setPeekAyah(list.find((a) => a.ayahNumber === targetAyah) || list[0] || null);
      })
      .catch(() => {
        if (alive) setPeekAyah(null);
      })
      .finally(() => {
        if (alive) setPeekLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [
    visible,
    peekOpen,
    audio.surahId,
    audio.ayahNumber,
    audio.isBismillah,
    settings.bnEditionId,
    settings.enEditionId,
  ]);

  if (!visible) return null;

  const surah = surahs.find((s) => s.id === audio.surahId);
  const reciter = RECITERS.find((r) => r.id === audio.reciterId);
  const progressPct =
    audio.duration > 0 ? Math.min(100, (audio.currentTime / audio.duration) * 100) : 0;

  const pauseText =
    lang === 'bn' ? 'বিরতি' : lang === 'ar' ? 'إيقاف' : 'Pause';
  const continueText =
    lang === 'bn' ? 'চালিয়ে যান' : lang === 'ar' ? 'متابعة' : 'Continue';
  const replayLabel =
    lang === 'bn' ? 'পুনরায় শুনুন' : lang === 'ar' ? 'إعادة الآية' : 'Replay ayah';
  const peekLabel =
    lang === 'bn'
      ? peekOpen
        ? 'অর্থ লুকান'
        : 'আরবি ও অর্থ'
      : lang === 'ar'
      ? peekOpen
        ? 'إخفاء الآية'
        : 'الآية والمعنى'
      : peekOpen
      ? 'Hide Ayah'
      : 'Ayah & Meaning';

  const statusText = audio.error
    ? audio.error
    : audio.isLoading
    ? lang === 'bn'
      ? 'অডিও লোড হচ্ছে…'
      : lang === 'ar'
      ? 'جارٍ التحميل…'
      : 'Loading audio…'
    : !audio.isPlaying
    ? lang === 'bn'
      ? 'বিরতি · পড়ে আবার শুরু করুন'
      : lang === 'ar'
      ? 'متوقف مؤقتاً · اقرأ ثم تابع'
      : 'Paused · Read & tap Continue'
    : lang === 'bn'
    ? reciter?.nameBn || 'যাচাইকৃত কারী'
    : reciter?.name || 'Verified Reciter';

  const handleReplay = () => {
    if (audio.duration > 0 && audio.ayahNumber > 0) {
      seekAudio(0);
      if (!audio.isPlaying) togglePlayPause();
      return;
    }
    if (audio.isBismillah) {
      playSurah(audio.surahId, audio.reciterId);
    } else if (audio.ayahNumber > 0) {
      playAyah(audio.surahId, audio.ayahNumber, audio.reciterId);
    } else {
      playSurah(audio.surahId, audio.reciterId);
    }
  };

  const dispInfo = !audio.isBismillah && audio.ayahNumber > 0
    ? getDisplayAyahInfo(audio.surahId, audio.ayahNumber)
    : null;

  const peekArabic = peekAyah
    ? getDisplayArabicText(peekAyah, settings.arabicFont)
    : '';
  const peekPron =
    peekAyah && settings.showTransliteration
      ? getBengaliPronunciation(peekAyah.verseKey, peekArabic, bnTranslitMap).text
      : '';

  return (
    <div
      className="fixed bottom-[calc(60px+env(safe-area-inset-bottom,0px))] md:bottom-0 left-0 right-0 z-40 border-t border-[var(--qm-gold-line)] bg-[var(--qm-surface)]/98 backdrop-blur-lg shadow-[0_-8px_28px_rgba(6,38,30,0.14)]"
      role="region"
      aria-label={lang === 'bn' ? 'অডিও প্লেয়ার নিয়ন্ত্রণ' : 'Audio playback controls'}
    >
      {/* Expandable Live Arabic + Bangla Meaning Peek Sheet */}
      {peekOpen && (
        <div className="border-b border-[var(--qm-border)] bg-[var(--qm-bg)]/95 max-h-[42vh] overflow-y-auto">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[var(--qm-gold)]">
                {surah
                  ? lang === 'bn'
                    ? surah.nameBengali
                    : surah.nameSimple
                  : `${lang === 'bn' ? 'সূরা' : 'Surah'} ${formatNumber(audio.surahId, lang)}`}
                {audio.isBismillah || dispInfo?.isOpeningBismillah
                  ? ` · ${tr.bismillahLabel}`
                  : dispInfo
                  ? ` · ${lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'الآية' : 'Ayah'} ${formatNumber(dispInfo.label, lang)}`
                  : ''}
              </p>
              <button
                onClick={() =>
                  audio.isBismillah
                    ? setActiveTab('audio')
                    : openSurah(audio.surahId, Math.max(1, audio.ayahNumber || 1))
                }
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--qm-primary)] hover:underline cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {tr.openReader}
              </button>
            </div>

            {peekLoading && !peekAyah ? (
              <div className="py-4 flex items-center justify-center gap-2 text-xs text-[var(--qm-ink-muted)]">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--qm-primary)]" />
                {tr.loadingVerse}
              </div>
            ) : peekAyah ? (
              <div className="space-y-2.5">
                <p
                  className={`arabic-text ${getArabicFontClass(settings.arabicFont)} text-right text-[var(--qm-ink)] leading-[2.2]`}
                  style={{ fontSize: `${Math.max(22, Math.min(30, settings.arabicFontSize - 2))}px` }}
                  lang="ar"
                >
                  {peekArabic}
                </p>
                {peekPron && (
                  <p className="font-bengali text-[13px] text-[var(--qm-primary)] leading-relaxed">
                    <span className="font-semibold text-[var(--qm-gold)] mr-1">
                      {lang === 'en' ? 'Pronunciation:' : 'উচ্চারণ:'}
                    </span>
                    {peekPron}
                  </p>
                )}
                {peekAyah.translationBn && (
                  <p className="font-bengali text-sm text-[var(--qm-ink)] leading-relaxed" lang="bn">
                    {peekAyah.translationBn}
                  </p>
                )}
                {(settings.languageMode === 'ar-en' || settings.languageMode === 'ar-bn-en') &&
                  peekAyah.translationEn && (
                    <p className="text-xs text-[var(--qm-ink-muted)] leading-relaxed" lang="en">
                      {peekAyah.translationEn}
                    </p>
                  )}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Interactive Slim Progress Scrubber (works on both mobile & desktop) */}
      <div className="relative h-2 w-full bg-[var(--qm-surface-alt)] group">
        <div
          className="h-full bg-gradient-to-r from-[var(--qm-primary)] via-[var(--qm-gold)] to-[var(--qm-primary)] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
        <input
          type="range"
          min={0}
          max={audio.duration || 100}
          value={Math.min(audio.currentTime, audio.duration || 100)}
          onChange={(e) => seekAudio(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          aria-label={lang === 'bn' ? 'অডিও অগ্রগতি' : 'Audio progress'}
        />
      </div>

      {/* Main Dock Controls */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Track Info & Tap-to-Expand */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="hidden sm:flex text-[var(--qm-primary)] shrink-0">
            <WaveformBars active={audio.isPlaying} />
          </div>

          <button
            onClick={() =>
              audio.isBismillah
                ? setActiveTab('audio')
                : audio.ayahNumber > 0
                ? openSurah(audio.surahId, audio.ayahNumber)
                : setActiveTab('audio')
            }
            className="min-w-0 flex-1 text-left cursor-pointer"
          >
            <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">
              {surah
                ? lang === 'bn'
                  ? surah.nameBengali
                  : surah.nameSimple
                : `${lang === 'bn' ? 'সূরা' : 'Surah'} ${formatNumber(audio.surahId, lang)}`}
              {audio.isBismillah
                ? ` · ${tr.bismillahLabel}`
                : dispInfo
                ? dispInfo.isOpeningBismillah
                  ? ` · ${tr.bismillahLabel}`
                  : ` · ${lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'الآية' : 'Ayah'} ${formatNumber(dispInfo.label, lang)}`
                : ` · ${tr.fullSurahRecitation}`}
            </p>
            <p
              className={`text-[11px] truncate ${
                !audio.isPlaying && !audio.isLoading && !audio.error
                  ? 'text-[var(--qm-gold)] font-medium'
                  : 'text-[var(--qm-ink-muted)]'
              }`}
            >
              {statusText}
            </p>
          </button>
        </div>

        {/* Desktop Time Readout */}
        <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-[var(--qm-ink-muted)] tabular-nums shrink-0">
          <span>{formatClock(audio.currentTime)}</span>
          <span aria-hidden="true">/</span>
          <span>{formatClock(audio.duration)}</span>
        </div>

        {/* Transport & Comfortable Pause/Continue Action */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            onClick={togglePeek}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 min-h-[38px] rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              peekOpen
                ? 'border-[var(--qm-gold-line)] bg-[var(--qm-gold-soft)]/50 text-[var(--qm-ink)]'
                : 'border-[var(--qm-border-strong)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]'
            }`}
            aria-expanded={peekOpen}
            aria-label={peekLabel}
          >
            {peekOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{peekLabel}</span>
          </button>

          <button
            onClick={togglePeek}
            className={`sm:hidden p-2 min-h-[40px] min-w-[36px] rounded-lg border flex items-center justify-center cursor-pointer ${
              peekOpen
                ? 'border-[var(--qm-gold-line)] bg-[var(--qm-gold-soft)]/50 text-[var(--qm-primary)]'
                : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)]'
            }`}
            aria-expanded={peekOpen}
            aria-label={peekLabel}
            title={peekLabel}
          >
            {peekOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>

          <button
            onClick={prevAyah}
            className="hidden sm:inline-flex p-2 min-h-[40px] min-w-[40px] rounded-lg items-center justify-center text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)] transition-colors cursor-pointer"
            aria-label={lang === 'bn' ? 'পূর্ববর্তী আয়াত' : 'Previous'}
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={handleReplay}
            className="hidden md:inline-flex p-2 min-h-[40px] min-w-[40px] rounded-lg items-center justify-center text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-primary)] transition-colors cursor-pointer"
            aria-label={replayLabel}
            title={replayLabel}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Compact Sleep Timer button + popover */}
          <div className="relative">
            <button
              onClick={() => setSleepMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 min-h-[40px] min-w-[34px] justify-center rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                sleepTimer.mode !== 'off'
                  ? 'bg-[var(--qm-gold-soft)] text-[var(--qm-gold)] border border-[var(--qm-gold-line)]'
                  : 'text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-primary)]'
              }`}
              aria-label={lang === 'bn' ? 'স্লিপ টাইমার' : 'Sleep timer'}
              title={lang === 'bn' ? 'স্লিপ টাইমার' : 'Sleep timer'}
            >
              <Moon className="w-3.5 h-3.5" />
              {sleepTimer.mode === 'minutes' && (
                <span className="tabular-nums hidden sm:inline">{formatClock(sleepRemainingSec)}</span>
              )}
              {sleepTimer.mode === 'end_of_surah' && (
                <span className="hidden sm:inline">{lang === 'bn' ? 'সূরা' : 'End'}</span>
              )}
            </button>
            {sleepMenuOpen && (
              <div className="absolute right-0 bottom-12 z-50 w-44 rounded-xl qm-card p-1.5 shadow-xl text-xs space-y-0.5">
                <p className="px-2.5 py-1 text-[10px] font-semibold text-[var(--qm-gold)]">
                  {lang === 'bn' ? 'স্লিপ টাইমার' : lang === 'ar' ? 'مؤقت النوم' : 'Sleep Timer'}
                </p>
                {([15, 30, 45, 60] as const).map((mins) => (
                  <button
                    key={mins}
                    onClick={() => {
                      setSleepTimer('minutes', mins);
                      setSleepMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--qm-surface-alt)] cursor-pointer ${
                      sleepTimer.mode === 'minutes' && sleepTimer.minutes === mins
                        ? 'text-[var(--qm-primary)] font-semibold bg-[var(--qm-primary-soft)]'
                        : 'text-[var(--qm-ink)]'
                    }`}
                  >
                    {formatNumber(mins, lang)} {lang === 'bn' ? 'মিনিট' : lang === 'ar' ? 'دقيقة' : 'min'}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setSleepTimer('end_of_surah');
                    setSleepMenuOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--qm-surface-alt)] cursor-pointer ${
                    sleepTimer.mode === 'end_of_surah'
                      ? 'text-[var(--qm-primary)] font-semibold bg-[var(--qm-primary-soft)]'
                      : 'text-[var(--qm-ink)]'
                  }`}
                >
                  {lang === 'bn' ? 'সূরা শেষে বন্ধ' : lang === 'ar' ? 'نهاية السورة' : 'End of Surah'}
                </button>
                {sleepTimer.mode !== 'off' && (
                  <button
                    onClick={() => {
                      setSleepTimer('off');
                      setSleepMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] border-t border-[var(--qm-border)] mt-1 cursor-pointer"
                  >
                    {lang === 'bn' ? 'টাইমার বন্ধ করুন' : lang === 'ar' ? 'إيقاف المؤقت' : 'Turn Off'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Prominent, easy-to-tap Pause / Continue Primary Icon Control */}
          <button
            onClick={togglePlayPause}
            className={`w-11 h-11 rounded-full inline-flex items-center justify-center shadow-sm transition-all active:scale-[0.96] cursor-pointer shrink-0 ${
              audio.isPlaying
                ? 'bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] hover:bg-[var(--qm-primary-hover)]'
                : 'bg-[var(--qm-gold)] text-[#141715] hover:opacity-95'
            }`}
            aria-label={audio.isPlaying ? pauseText : continueText}
            title={audio.isPlaying ? pauseText : continueText}
          >
            {audio.isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin shrink-0" />
            ) : audio.isPlaying ? (
              <Pause className="w-5 h-5 shrink-0" />
            ) : (
              <Play className="w-5 h-5 shrink-0 ml-0.5" />
            )}
          </button>

          <button
            onClick={nextAyah}
            className="p-2 min-h-[40px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)] transition-colors cursor-pointer"
            aria-label={lang === 'bn' ? 'পরবর্তী আয়াত' : 'Next'}
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Visually separated Close button so users never hit Close by mistake when pausing */}
          <span className="h-6 w-px bg-[var(--qm-border-strong)] mx-0.5 hidden sm:block" aria-hidden="true" />
          <button
            onClick={stopAudio}
            className="p-2 min-h-[40px] min-w-[34px] rounded-lg flex items-center justify-center text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)] transition-colors cursor-pointer"
            aria-label={lang === 'bn' ? 'প্লেয়ার বন্ধ করুন' : 'Close player'}
            title={lang === 'bn' ? 'প্লেয়ার বন্ধ করুন' : 'Close player'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
