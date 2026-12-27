import React from 'react';
import {
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RECITERS, formatNumber, getDisplayAyahInfo } from '../lib/catalog';
import { t } from '../lib/i18n';
import { WaveformBars } from './Ornaments';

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
    togglePlayPause,
    stopAudio,
    nextAyah,
    prevAyah,
    seekAudio,
    openSurah,
    setActiveTab,
    settings,
  } = useApp();
  const lang = settings.uiLanguage;
  const tr = t(lang);

  const visible = audio.isPlaying || audio.duration > 0 || audio.isLoading || Boolean(audio.error);
  if (!visible) return null;

  const surah = surahs.find((s) => s.id === audio.surahId);
  const reciter = RECITERS.find((r) => r.id === audio.reciterId);
  const progressPct = audio.duration > 0 ? Math.min(100, (audio.currentTime / audio.duration) * 100) : 0;

  return (
    <div className="fixed bottom-15 md:bottom-0 left-0 right-0 z-30 border-t border-[var(--qm-gold-line)] bg-[var(--qm-surface)]/97 backdrop-blur-md shadow-xl">
      {/* Ultra-thin live progress hairline */}
      <div className="h-[2px] w-full bg-[var(--qm-surface-alt)] overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[var(--qm-primary)] via-[var(--qm-gold)] to-[var(--qm-primary)] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-3 sm:gap-5">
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
              : audio.ayahNumber > 0
              ? (() => {
                  const info = getDisplayAyahInfo(audio.surahId, audio.ayahNumber);
                  return info.isOpeningBismillah
                    ? ` · ${tr.bismillahLabel}`
                    : ` · ${lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'الآية' : 'Ayah'} ${formatNumber(info.label, lang)}`;
                })()
              : ` · ${tr.fullSurahRecitation}`}
          </p>
          <p className="text-xs text-[var(--qm-ink-muted)] truncate">
            {audio.error
              ? audio.error
              : lang === 'bn'
              ? reciter?.nameBn || 'যাচাইকৃত কারী'
              : reciter?.name || 'Verified Reciter'}
          </p>
        </button>

        <div className="hidden sm:flex items-center gap-2.5 w-56 lg:w-72">
          <span className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums w-9 text-right">
            {formatClock(audio.currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={audio.duration || 100}
            value={Math.min(audio.currentTime, audio.duration || 100)}
            onChange={(e) => seekAudio(Number(e.target.value))}
            className="qm-range flex-1"
            aria-label="Audio progress"
          />
          <span className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums w-9">
            {formatClock(audio.duration)}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={prevAyah}
            className="p-2 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)] transition-colors cursor-pointer"
            aria-label="Previous"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={togglePlayPause}
            className="w-9 h-9 rounded-full bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] hover:bg-[var(--qm-primary-hover)] flex items-center justify-center transition-colors shadow-sm cursor-pointer"
            aria-label={audio.isPlaying ? 'Pause' : 'Play'}
          >
            {audio.isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : audio.isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>
          <button
            onClick={nextAyah}
            className="p-2 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)] transition-colors cursor-pointer"
            aria-label="Next"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <button
            onClick={stopAudio}
            className="p-2 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)] transition-colors cursor-pointer"
            aria-label="Close player"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
