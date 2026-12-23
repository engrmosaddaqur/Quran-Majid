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
import { RECITERS } from '../lib/catalog';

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
  } = useApp();

  const visible = audio.isPlaying || audio.duration > 0 || audio.isLoading || Boolean(audio.error);
  if (!visible) return null;

  const surah = surahs.find((s) => s.id === audio.surahId);
  const reciter = RECITERS.find((r) => r.id === audio.reciterId);

  return (
    <div className="fixed bottom-15 md:bottom-0 left-0 right-0 z-30 border-t border-[var(--qm-border-strong)] bg-[var(--qm-surface)]/97 backdrop-blur-md shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-3 sm:gap-5">
        <button
          onClick={() => (audio.ayahNumber > 0 ? openSurah(audio.surahId, audio.ayahNumber) : setActiveTab('audio'))}
          className="min-w-0 flex-1 text-left cursor-pointer"
        >
          <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">
            {surah ? surah.nameSimple : `Surah ${audio.surahId}`}
            {audio.ayahNumber > 0 ? ` · Ayah ${audio.ayahNumber}` : ' · Full Surah'}
          </p>
          <p className="text-xs text-[var(--qm-ink-muted)] truncate">
            {audio.error ? audio.error : reciter?.name || 'Verified Reciter'}
          </p>
        </button>

        <div className="hidden sm:flex items-center gap-2.5 w-60 lg:w-80">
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
            className="w-9 h-9 rounded-full bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] hover:bg-[var(--qm-primary-hover)] flex items-center justify-center transition-colors cursor-pointer"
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
