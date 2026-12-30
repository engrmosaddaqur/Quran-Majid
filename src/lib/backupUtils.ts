import type { AyahNote, BookmarkFolder, BookmarkItem, SurahSummary } from '../types/quran';

const LAST_BACKUP_KEY = 'qm_last_backup_at_v1';

export function getLastBackupTimestamp(): number | null {
  try {
    const raw = localStorage.getItem(LAST_BACKUP_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function markBackupCompleted(): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export function daysSinceLastBackup(): number | null {
  const ts = getLastBackupTimestamp();
  if (!ts) return null;
  return Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));
}

export interface BackupPreviewSummary {
  bookmarksCount: number;
  foldersCount: number;
  notesCount: number;
  highlightsCount: number;
  favoriteWordsCount: number;
  hifzCount: number;
  habitDaysCount: number;
  playlistsCount: number;
  hasAdhkar: boolean;
  hasTasbih: boolean;
  hasSettings: boolean;
  hasProgress: boolean;
  exportedAt?: string;
}

export function inspectBackupPayload(parsed: unknown): BackupPreviewSummary | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;
  const data =
    obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : obj;

  const isObj = (v: unknown) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const bookmarks = Array.isArray(data.bookmarks) ? data.bookmarks.length : 0;
  const folders = Array.isArray(data.folders) ? data.folders.length : 0;
  const notes = isObj(data.notes) ? Object.keys(data.notes as object).length : 0;
  const highlights = isObj(data.highlights) ? Object.keys(data.highlights as object).length : 0;
  const favoriteWords = Array.isArray(data.favoriteWords) ? data.favoriteWords.length : 0;
  const hifzCount = isObj(data.hifzTracker) ? Object.keys(data.hifzTracker as object).length : 0;
  const habitDaysCount = isObj(data.habitLog) ? Object.keys(data.habitLog as object).length : 0;
  const playlistsCount = Array.isArray(data.audioPlaylists) ? data.audioPlaylists.length : 0;
  const hasAdhkar = isObj(data.adhkarState);
  const hasTasbih = isObj(data.tasbihState);
  const hasSettings = isObj(data.settings);
  const hasProgress = isObj(data.progress);

  if (
    bookmarks === 0 &&
    folders === 0 &&
    notes === 0 &&
    highlights === 0 &&
    favoriteWords === 0 &&
    hifzCount === 0 &&
    habitDaysCount === 0 &&
    playlistsCount === 0 &&
    !hasAdhkar &&
    !hasTasbih &&
    !hasSettings &&
    !hasProgress
  ) {
    return null;
  }

  return {
    bookmarksCount: bookmarks,
    foldersCount: folders,
    notesCount: notes,
    highlightsCount: highlights,
    favoriteWordsCount: favoriteWords,
    hifzCount,
    habitDaysCount,
    playlistsCount,
    hasAdhkar,
    hasTasbih,
    hasSettings,
    hasProgress,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined,
  };
}

export function downloadNotesAndBookmarksMarkdown(
  bookmarks: BookmarkItem[],
  folders: BookmarkFolder[],
  notes: Record<string, AyahNote>,
  surahs: SurahSummary[]
): void {
  const folderName = (id: string) => folders.find((f) => f.id === id)?.name || id;
  const surahName = (id: number) => {
    const s = surahs.find((x) => x.id === id);
    return s ? `${s.nameSimple} (${s.nameBengali})` : `Surah ${id}`;
  };

  const lines: string[] = [
    '# QURAN MAJID — Personal Bookmarks & Reflections',
    `_Exported on ${new Date().toLocaleString()}_`,
    '',
  ];

  lines.push(`## Bookmarks (${bookmarks.length})`);
  lines.push('');
  if (bookmarks.length === 0) {
    lines.push('_No bookmarks saved yet._');
  } else {
    for (const b of bookmarks) {
      lines.push(`### ${surahName(b.surahId)} — ${b.verseKey}  `);
      lines.push(`- **Folder:** ${folderName(b.folderId)}`);
      if (b.snippetAr) lines.push(`- **Arabic:** ${b.snippetAr}`);
      if (b.snippetTr) lines.push(`- **Translation:** ${b.snippetTr}`);
      lines.push('');
    }
  }

  const noteItems = Object.values(notes).sort((a, b) => b.updatedAt - a.updatedAt);
  lines.push('');
  lines.push(`## Personal Notes (${noteItems.length})`);
  lines.push('');
  if (noteItems.length === 0) {
    lines.push('_No personal notes written yet._');
  } else {
    for (const n of noteItems) {
      lines.push(`### ${surahName(n.surahId)} — ${n.verseKey}`);
      lines.push(n.content);
      lines.push('');
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `quran-majid-notes-${new Date().toISOString().slice(0, 10)}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
