import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RECITERS } from '../lib/catalog';
import { cacheAudioForSurah, getCachedAudioUrls } from '../lib/quranApi';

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
    progress,
    playSurah,
    playAyah,
    togglePlayPause,
    nextAyah,
    prevAyah,
    seekAudio,
    setRepeatAyah,
    setRepeatSurah,
    setAudioSpeed,
    updateSettings,
    showToast,
  } = useApp();

  const [selectedReciter, setSelectedReciter] = useState(audio.reciterId || RECITERS[0].id);
  const [filter, setFilter] = useState('');
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [cachedUrls, setCachedUrls] = useState<string[]>([]);

  useEffect(() => {
    getCachedAudioUrls().then(setCachedUrls);
  }, []);

  useEffect(() => {
    setSelectedReciter(audio.reciterId);
  }, [audio.reciterId]);

  const currentSurah = surahs.find((s) => s.id === audio.surahId) || surahs[0];
  const currentReciter = RECITERS.find((r) => r.id === selectedReciter) || RECITERS[0];

  const filtered = surahs.filter((s) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      s.nameSimple.toLowerCase().includes(q) ||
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
      showToast(`Cached Surah ${surahId} audio for offline playback`);
    } else {
      showToast('Audio download unavailable for this reciter/browser (CORS restriction)');
    }
    setDownloadingId(null);
  };

  const isSurahCached = (surahId: number) =>
    cachedUrls.some((u) => u.endsWith(`/${surahId}.mp3`));

  return (
    <div className="space-y-7">
      <div>
        <p className="text-xs font-medium text-[var(--qm-primary)]">Tilawah & Listening</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
          Audio Quran Player
        </h1>
        <p className="text-xs text-[var(--qm-ink-muted)] mt-1">
          Verified Qaris with full-Surah and Ayah-by-Ayah recitation, repeat controls, and lock-screen Media Session support.
        </p>
      </div>

      {/* Main Studio Player Card */}
      <section className="rounded-2xl qm-card qm-pattern-subtle p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--qm-gold)]">Now Selected</p>
            <h2 className="font-display text-3xl font-semibold text-[var(--qm-ink)]">
              {currentSurah ? `${currentSurah.id}. ${currentSurah.nameSimple}` : 'Al-Fatihah'}
            </h2>
            <p className="text-sm text-[var(--qm-ink-muted)]">
              {currentReciter.name} ·{' '}
              {audio.ayahNumber > 0 ? `Ayah ${audio.ayahNumber}` : 'Full Surah Recitation'}
            </p>
          </div>
          {currentSurah && (
            <span className="arabic-text font-quran-uthmani text-4xl text-[var(--qm-ink)]" lang="ar">
              {currentSurah.nameArabic}
            </span>
          )}
        </div>

        {/* Progress Scrubber */}
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={audio.duration || 100}
            value={Math.min(audio.currentTime, audio.duration || 100)}
            onChange={(e) => seekAudio(Number(e.target.value))}
            className="qm-range w-full"
            aria-label="Seek audio"
          />
          <div className="flex justify-between text-xs text-[var(--qm-ink-muted)] tabular-nums">
            <span>{fmtTime(audio.currentTime)}</span>
            <span>{fmtTime(audio.duration)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={prevAyah}
              className="p-2.5 rounded-full border border-[var(--qm-border-strong)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
              aria-label="Previous"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={togglePlayPause}
              className="w-12 h-12 rounded-full bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] hover:bg-[var(--qm-primary-hover)] flex items-center justify-center shadow-sm cursor-pointer"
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
              className="p-2.5 rounded-full border border-[var(--qm-border-strong)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer ${
                audio.repeatAyah !== 'off'
                  ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Ayah: {audio.repeatAyah}
            </button>

            <button
              onClick={() => setRepeatSurah(!audio.repeatSurah)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer ${
                audio.repeatSurah
                  ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Surah: {audio.repeatSurah ? 'On' : 'Off'}
            </button>

            <select
              value={audio.speed}
              onChange={(e) => setAudioSpeed(Number(e.target.value))}
              className="rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs tabular-nums"
              aria-label="Playback speed"
            >
              {[0.75, 1, 1.25, 1.5].map((sp) => (
                <option key={sp} value={sp}>
                  {sp}× speed
                </option>
              ))}
            </select>
          </div>
        </div>

        {audio.error && (
          <p className="text-xs text-[var(--qm-gold)]">{audio.error}</p>
        )}
      </section>

      {/* Reciter Selector */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[var(--qm-ink)]">Select Qari / Reciter</h3>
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
                    if (audio.mode === 'surah') playSurah(audio.surahId, r.id);
                    else playAyah(audio.surahId, Math.max(1, audio.ayahNumber), r.id);
                  }
                }}
                className={`rounded-xl p-4 text-left border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)]'
                    : 'qm-card hover:border-[var(--qm-border-strong)]'
                }`}
              >
                <p className="text-xs font-semibold text-[var(--qm-ink)] leading-snug">{r.name}</p>
                <p className="font-bengali text-[11px] text-[var(--qm-ink-muted)] mt-1">{r.nameBn}</p>
                <p className="text-[11px] text-[var(--qm-primary)] mt-1.5">{r.style}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Played */}
      {progress.recentRecitations.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[var(--qm-ink)]">Recently Played</h3>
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
                  <span>{s?.nameSimple || `Surah ${rc.surahId}`}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Full 114 Surah Audio Playlist */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[var(--qm-ink)]">All 114 Surahs</h3>
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter Surah…"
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
                  <span className="text-xs font-semibold tabular-nums text-[var(--qm-primary)] w-7 shrink-0">
                    {s.id}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--qm-ink)] truncate">
                      {s.nameSimple}{' '}
                      <span className="font-normal font-bengali text-[var(--qm-ink-muted)]">
                        · {s.nameBengali}
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums">
                      {s.versesCount} ayahs · {s.revelationPlace === 'makkah' ? 'Makki' : 'Madani'}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => playAyah(s.id, 1, selectedReciter)}
                    className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg border border-[var(--qm-border)] text-[11px] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                  >
                    Ayah mode
                  </button>
                  <button
                    onClick={() => handleDownload(s.id)}
                    disabled={downloadingId === s.id}
                    className="p-2 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-primary)] cursor-pointer"
                    title={cached ? 'Cached offline' : 'Cache for offline playback'}
                    aria-label={`Cache Surah ${s.id}`}
                  >
                    {downloadingId === s.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : cached ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--qm-primary)]" />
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
