import React, { useEffect, useState } from 'react';
import { ListMusic, Play, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatNumber } from '../lib/catalog';

const STORAGE_KEY = 'qm_audio_playlists_v1';

export interface AudioPlaylist {
  id: string;
  name: string;
  surahIds: number[];
}

const DEFAULT_PLAYLISTS: AudioPlaylist[] = [
  { id: 'protection', name: 'Daily Protection (Ayat al-Kursi / 3 Quls)', surahIds: [1, 112, 113, 114] },
  { id: 'night', name: 'Night Routine (Yasin, Waqiah, Mulk)', surahIds: [36, 56, 67] },
  { id: 'short', name: 'Short Surahs (103–114)', surahIds: [103, 108, 109, 110, 112, 113, 114] },
];

function loadPlaylists(): AudioPlaylist[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PLAYLISTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as AudioPlaylist[];
  } catch {
    // ignore corrupt storage
  }
  return DEFAULT_PLAYLISTS;
}

export const AudioPlaylistsCard: React.FC = () => {
  const { surahs, settings, playSurah, showToast } = useApp();
  const lang = settings.uiLanguage;
  const [playlists, setPlaylists] = useState<AudioPlaylist[]>(() => loadPlaylists());
  const [activeId, setActiveId] = useState<string>(playlists[0]?.id || 'protection');
  const [newName, setNewName] = useState('');
  const [addSurahId, setAddSurahId] = useState<number>(18);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(playlists));
    } catch {
      // ignore quota errors
    }
  }, [playlists]);

  const active = playlists.find((p) => p.id === activeId) || playlists[0];

  const createPlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const id = `pl-${Date.now()}`;
    setPlaylists((prev) => [...prev, { id, name: trimmed, surahIds: [1] }]);
    setActiveId(id);
    setNewName('');
    showToast(lang === 'bn' ? 'নতুন প্লেলিস্ট তৈরি হয়েছে' : 'Playlist created');
  };

  const deletePlaylist = (id: string) => {
    setPlaylists((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length > 0 && activeId === id) setActiveId(next[0].id);
      return next.length > 0 ? next : DEFAULT_PLAYLISTS;
    });
  };

  const addSurahToActive = () => {
    if (!active) return;
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === active.id && !p.surahIds.includes(addSurahId)
          ? { ...p, surahIds: [...p.surahIds, addSurahId] }
          : p
      )
    );
  };

  const removeSurahFromActive = (surahId: number) => {
    if (!active) return;
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === active.id ? { ...p, surahIds: p.surahIds.filter((x) => x !== surahId) } : p
      )
    );
  };

  return (
    <section className="rounded-2xl qm-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
          <ListMusic className="w-4 h-4 text-[var(--qm-primary)]" />
          {lang === 'bn' ? 'আমার প্লেলিস্ট ও হিফয কিউ' : 'Custom Playlists & Queue'}
        </h3>
        <form onSubmit={createPlaylist} className="flex items-center gap-1.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={lang === 'bn' ? 'নতুন প্লেলিস্টের নাম…' : 'New playlist name…'}
            className="w-40 sm:w-48 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1 text-xs outline-none focus:border-[var(--qm-primary)]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'তৈরি' : 'Add'}
          </button>
        </form>
      </div>

      {/* Playlist selector pills */}
      <div className="flex flex-wrap gap-2">
        {playlists.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setActiveId(p.id)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
              active?.id === p.id
                ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                : 'border-[var(--qm-border)] text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]'
            }`}
          >
            {p.name} ({formatNumber(p.surahIds.length, lang)})
          </button>
        ))}
      </div>

      {active && (
        <div className="space-y-3 pt-2 border-t border-[var(--qm-border)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <select
                value={addSurahId}
                onChange={(e) => setAddSurahId(Number(e.target.value))}
                className="rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs max-w-[200px]"
              >
                {surahs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatNumber(s.id, lang)}. {lang === 'bn' ? s.nameBengali : s.nameSimple}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addSurahToActive}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] cursor-pointer"
              >
                + {lang === 'bn' ? 'যোগ করুন' : 'Add Surah'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              {active.surahIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => playSurah(active.surahIds[0], settings.reciterId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'প্লেলিস্ট চালান' : 'Play First'}
                </button>
              )}
              <button
                type="button"
                onClick={() => deletePlaylist(active.id)}
                className="p-1.5 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                aria-label="Delete playlist"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {active.surahIds.map((sid) => {
              const s = surahs.find((x) => x.id === sid);
              return (
                <span
                  key={sid}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--qm-border)] bg-[var(--qm-bg)]/60 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => playSurah(sid, settings.reciterId)}
                    className="font-medium text-[var(--qm-primary)] hover:underline cursor-pointer"
                  >
                    {formatNumber(sid, lang)}. {s ? (lang === 'bn' ? s.nameBengali : s.nameSimple) : `Surah ${sid}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSurahFromActive(sid)}
                    className="text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
                    aria-label="Remove from playlist"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
