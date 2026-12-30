import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Download,
  FolderPlus,
  History,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  TOTAL_MUSHAF_PAGES,
  TOTAL_QURAN_AYAHS,
  formatNumber,
  getArabicFontClass,
  getDisplayAyahInfo,
} from '../lib/catalog';
import { localizeWeekdayShort } from '../lib/islamicTools';
import { t } from '../lib/i18n';
import { CircularProgressRing } from '../components/Ornaments';
import { HifzTracker } from '../components/HifzTracker';
import { daysSinceLastBackup, downloadNotesAndBookmarksMarkdown } from '../lib/backupUtils';

export const BookmarksView: React.FC = () => {
  const {
    surahs,
    folders,
    addFolder,
    deleteFolder,
    bookmarks,
    moveBookmarkFolder,
    notes,
    deleteNote,
    highlights,
    progress,
    settings,
    updateDailyGoal,
    toggleCompletedJuz,
    updateKhatamPlan,
    openSurah,
    showToast,
  } = useApp();

  const lang = settings.uiLanguage;
  const tr = t(lang);
  const [tab, setTab] = useState<'bookmarks' | 'notes' | 'routine' | 'hifz'>('bookmarks');
  const backupAgeDays = daysSinceLastBackup();
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [newFolderName, setNewFolderName] = useState('');
  const [goalDraft, setGoalDraft] = useState<string | null>(null);

  const filteredBookmarks = useMemo(
    () =>
      selectedFolder === 'all'
        ? bookmarks
        : bookmarks.filter((b) => b.folderId === selectedFolder),
    [bookmarks, selectedFolder]
  );

  const notesList = useMemo(
    () => Object.values(notes).sort((a, b) => b.updatedAt - a.updatedAt),
    [notes]
  );

  const highlightsList = useMemo(
    () => Object.values(highlights).sort((a, b) => b.updatedAt - a.updatedAt),
    [highlights]
  );

  // Last 7 days bar chart data (from real local dailyLog)
  const last7Days = useMemo(() => {
    const out: Array<{ label: string; key: string; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      out.push({
        label: localizeWeekdayShort(d.getDay(), lang),
        key,
        count: progress.dailyLog[key] || 0,
      });
    }
    return out;
  }, [progress.dailyLog, lang]);

  const maxDayCount = Math.max(progress.dailyGoalAyahs, ...last7Days.map((d) => d.count), 1);

  const dailyAyahsKhatam = Math.ceil(TOTAL_QURAN_AYAHS / Math.max(1, progress.khatamPlan.targetDays));
  const dailyPagesKhatam = Math.ceil(TOTAL_MUSHAF_PAGES / Math.max(1, progress.khatamPlan.targetDays));

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--qm-primary)]">
            {lang === 'bn' ? 'ব্যক্তিগত লাইব্রেরি' : lang === 'ar' ? 'المكتبة الشخصية' : 'Personal Library'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
            {lang === 'bn'
              ? 'বুকমার্ক, নোট ও পাঠের রুটিন'
              : lang === 'ar'
              ? 'المرجعيات والملاحظات والورد اليومي'
              : 'Bookmarks, Notes & Routine'}
          </h1>
          <p className="text-xs text-[var(--qm-ink-muted)] mt-1">
            {lang === 'bn'
              ? 'সব তথ্য আপনার ডিভাইসেই নিরাপদে সংরক্ষিত থাকে। সেটিংস থেকে যেকোনো সময় এক্সপোর্ট করতে পারবেন।'
              : lang === 'ar'
              ? 'تُحفظ خصوصيتك محلياً على جهازك. يمكنك التصدير في أي وقت من الإعدادات.'
              : 'Stored privately on your device by default. Export anytime from Settings.'}
            {' · '}
            <span className={backupAgeDays === null || backupAgeDays >= 14 ? 'text-[var(--qm-gold)] font-medium' : ''}>
              {backupAgeDays === null
                ? lang === 'bn'
                  ? 'এখনও ব্যাকআপ নেওয়া হয়নি'
                  : 'No backup yet'
                : backupAgeDays === 0
                ? lang === 'bn'
                  ? 'সর্বশেষ ব্যাকআপ: আজ'
                  : 'Last backup: Today'
                : lang === 'bn'
                ? `সর্বশেষ ব্যাকআপ: ${formatNumber(backupAgeDays, 'bn')} দিন আগে`
                : `Last backup: ${backupAgeDays}d ago`}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              downloadNotesAndBookmarksMarkdown(bookmarks, folders, notes, surahs);
              showToast(
                lang === 'bn' ? 'নোট ও বুকমার্ক Markdown (.md) হিসেবে সংরক্ষিত হয়েছে' : 'Exported notes & bookmarks as Markdown (.md)'
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
            {lang === 'bn' ? 'নোট (.md)' : 'Export .md'}
          </button>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg w-fit">
            {(
              [
                ['bookmarks', `${tr.bookmarkLabel} (${formatNumber(bookmarks.length, lang)})`],
                ['notes', `${tr.manageNotesLabel} (${formatNumber(notesList.length, lang)})`],
                ['routine', lang === 'bn' ? 'লক্ষ্য ও খতম' : lang === 'ar' ? 'الأهداف والختم' : 'Goals & Khatam'],
                ['hifz', lang === 'bn' ? 'হিফয' : lang === 'ar' ? 'الحفظ' : 'Hifz'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                    : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* BOOKMARKS & FOLDERS */}
      {tab === 'bookmarks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Folders Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl qm-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--qm-ink)]">
                {lang === 'bn' ? 'ফোল্ডারসমূহ' : lang === 'ar' ? 'المجلدات' : 'Folders'}
              </h2>
              <div className="space-y-1">
                <button
                  onClick={() => setSelectedFolder('all')}
                  className={`w-full px-3 py-2 rounded-lg text-left text-xs font-medium flex justify-between cursor-pointer ${
                    selectedFolder === 'all'
                      ? 'bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                      : 'text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]'
                  }`}
                >
                  <span>{lang === 'bn' ? 'সকল বুকমার্ক' : lang === 'ar' ? 'جميع المرجعيات' : 'All Bookmarks'}</span>
                  <span className="tabular-nums">{formatNumber(bookmarks.length, lang)}</span>
                </button>
                {folders.map((f) => {
                  const count = bookmarks.filter((b) => b.folderId === f.id).length;
                  return (
                    <div
                      key={f.id}
                      className={`flex items-center rounded-lg px-3 py-1.5 ${
                        selectedFolder === f.id
                          ? 'bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                          : 'text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]'
                      }`}
                    >
                      <button
                        onClick={() => setSelectedFolder(f.id)}
                        className="flex-1 text-left text-xs font-medium flex justify-between items-center cursor-pointer"
                      >
                        <span className="truncate">{f.name}</span>
                        <span className="tabular-nums ml-2">{formatNumber(count, lang)}</span>
                      </button>
                      {f.id !== 'favorites' && (
                        <button
                          onClick={() => {
                            deleteFolder(f.id);
                            if (selectedFolder === f.id) setSelectedFolder('all');
                          }}
                          className="ml-2 p-1 text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
                          aria-label={`Delete ${f.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newFolderName.trim()) return;
                  addFolder(newFolderName);
                  setNewFolderName('');
                  showToast(lang === 'bn' ? 'নতুন ফোল্ডার তৈরি হয়েছে' : 'Folder created');
                }}
                className="flex gap-2 pt-3 border-t border-[var(--qm-border)]"
              >
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder={lang === 'bn' ? 'নতুন ফোল্ডারের নাম…' : lang === 'ar' ? 'اسم مجلد جديد…' : 'New folder name…'}
                  className="flex-1 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs outline-none"
                />
                <button
                  type="submit"
                  className="p-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] cursor-pointer"
                  aria-label="Create folder"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>

            {/* Recently Read Surahs */}
            {progress.recentSurahs.length > 0 && (
              <div className="rounded-2xl qm-card p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[var(--qm-ink)] inline-flex items-center gap-1.5">
                  <History className="w-4 h-4 text-[var(--qm-primary)]" />{' '}
                  {lang === 'bn' ? 'সম্প্রতি পড়া হয়েছে' : lang === 'ar' ? 'قرأت مؤخراً' : 'Recently Read'}
                </h2>
                <div className="space-y-1.5">
                  {progress.recentSurahs.slice(0, 6).map((r) => {
                    const s = surahs.find((x) => x.id === r.surahId);
                    return (
                      <button
                        key={r.surahId}
                        onClick={() => openSurah(r.surahId, r.ayahNumber)}
                        className="w-full py-1.5 px-2 rounded-lg hover:bg-[var(--qm-surface-alt)] flex justify-between items-center text-xs cursor-pointer"
                      >
                        <span className="font-medium text-[var(--qm-ink)]">
                          {s
                            ? lang === 'bn'
                              ? s.nameBengali
                              : s.nameSimple
                            : `${lang === 'bn' ? 'সূরা' : 'Surah'} ${formatNumber(r.surahId, lang)}`}
                        </span>
                        <span className="text-[var(--qm-ink-muted)] tabular-nums">
                          {(() => {
                            const rInfo = getDisplayAyahInfo(r.surahId, r.ayahNumber);
                            return rInfo.isOpeningBismillah
                              ? tr.bismillahLabel
                              : `${lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'آية' : 'Ayah'} ${formatNumber(rInfo.label, lang)}`;
                          })()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>

          {/* Bookmarks List */}
          <div className="lg:col-span-8 space-y-4">
            {filteredBookmarks.length === 0 ? (
              <div className="rounded-2xl qm-card p-10 text-center space-y-2">
                <Bookmark className="w-7 h-7 text-[var(--qm-gold)] mx-auto" />
                <p className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                  {lang === 'bn' ? 'এখনও কোনো বুকমার্ক নেই' : lang === 'ar' ? 'لا توجد مرجعيات بعد' : 'No Bookmarks Here Yet'}
                </p>
                <p className="text-sm text-[var(--qm-ink-muted)]">
                  {lang === 'bn'
                    ? 'পড়ার সময় যেকোনো আয়াতের বুকমার্ক আইকনে ট্যাপ করে সংরক্ষণ করুন।'
                    : lang === 'ar'
                    ? 'اضغط على أيقونة المرجعية بجانب أي آية لحفظها.'
                    : 'Tap the bookmark icon on any Ayah while reading to save it for quick return.'}
                </p>
              </div>
            ) : (
              filteredBookmarks.map((bm) => {
                const s = surahs.find((x) => x.id === bm.surahId);
                return (
                  <div key={bm.id} className="rounded-xl qm-card qm-card-interactive p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => openSurah(bm.surahId, bm.ayahNumber)}
                        className="text-sm font-semibold text-[var(--qm-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer tabular-nums"
                      >
                        {s ? (lang === 'bn' ? s.nameBengali : lang === 'ar' ? s.nameArabic : s.nameSimple) : `${lang === 'bn' ? 'সূরা' : lang === 'ar' ? 'سورة' : 'Surah'} ${formatNumber(bm.surahId, lang)}`} ({formatNumber(getDisplayAyahInfo(bm.surahId, bm.ayahNumber).verseKeyLabel, lang)})
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <select
                        value={bm.folderId}
                        onChange={(e) => moveBookmarkFolder(bm.verseKey, e.target.value)}
                        className="rounded-lg border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1 text-[11px]"
                      >
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p
                      className={`arabic-text ${getArabicFontClass(settings.arabicFont)} text-2xl text-right text-[var(--qm-ink)] leading-relaxed`}
                      lang="ar"
                    >
                      {bm.snippetAr}
                    </p>
                    <p className="font-bengali text-sm text-[var(--qm-ink-muted)] leading-relaxed">
                      {bm.snippetTr}
                    </p>
                  </div>
                );
              })
            )}

            {/* Highlighted Ayahs */}
            {highlightsList.length > 0 && (
              <div className="pt-4 space-y-3">
                <h3 className="text-sm font-semibold text-[var(--qm-ink)]">
                  {lang === 'bn'
                    ? `হাইলাইট করা আয়াতসমূহ (${formatNumber(highlightsList.length, lang)})`
                    : lang === 'ar'
                    ? `الآيات المميزة (${formatNumber(highlightsList.length, lang)})`
                    : `Highlighted Verses (${highlightsList.length})`}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {highlightsList.map((hl) => (
                    <button
                      key={hl.verseKey}
                      onClick={() => openSurah(hl.surahId, hl.ayahNumber)}
                      className="px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] text-xs tabular-nums cursor-pointer hover:opacity-85"
                      style={{
                        backgroundColor:
                          hl.color === 'emerald'
                            ? 'var(--qm-hl-emerald)'
                            : hl.color === 'gold'
                            ? 'var(--qm-hl-gold)'
                            : 'var(--qm-hl-teal)',
                      }}
                    >
                      {getDisplayAyahInfo(hl.surahId, hl.ayahNumber).verseKeyLabel}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* NOTES TAB */}
      {tab === 'notes' && (
        <div className="space-y-3">
          {notesList.length === 0 ? (
            <div className="rounded-2xl qm-card p-10 text-center space-y-2">
              <StickyNote className="w-7 h-7 text-[var(--qm-gold)] mx-auto" />
              <p className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                {lang === 'bn' ? 'এখনও কোনো ব্যক্তিগত নোট নেই' : lang === 'ar' ? 'لا توجد ملاحظات بعد' : 'No Personal Notes Yet'}
              </p>
              <p className="text-sm text-[var(--qm-ink-muted)]">
                {lang === 'bn'
                  ? 'রিডারে যেকোনো আয়াতের মেনু (···) থেকে ব্যক্তিগত নোট যোগ করুন।'
                  : lang === 'ar'
                  ? 'افتح قائمة الخيارات (···) بجانب أي آية لإضافة ملاحظة.'
                  : 'Open the action menu (···) on any verse inside the reader to add a personal study note.'}
              </p>
            </div>
          ) : (
            notesList.map((n) => {
              const s = surahs.find((x) => x.id === n.surahId);
              return (
                <div key={n.verseKey} className="rounded-xl qm-card p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => openSurah(n.surahId, n.ayahNumber)}
                      className="text-sm font-semibold text-[var(--qm-primary)] hover:underline tabular-nums cursor-pointer"
                    >
                      {s ? (lang === 'bn' ? s.nameBengali : s.nameSimple) : `${lang === 'bn' ? 'সূরা' : 'Surah'} ${formatNumber(n.surahId, lang)}`} ·{' '}
                      {formatNumber(getDisplayAyahInfo(n.surahId, n.ayahNumber).verseKeyLabel, lang)}
                    </button>
                    <button
                      onClick={() => deleteNote(n.verseKey)}
                      className="p-1.5 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                      aria-label="Delete note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-sm text-[var(--qm-ink)] leading-relaxed whitespace-pre-line">
                    {n.content}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* DAILY ROUTINE, RAMADAN & KHATAM PLANNER */}
      {tab === 'routine' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Goal & 7-Day Activity */}
            <div className="rounded-2xl qm-card p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <CircularProgressRing
                    percent={Math.min(100, Math.round((progress.todayAyahsRead / Math.max(1, progress.dailyGoalAyahs)) * 100))}
                    size={54}
                    strokeWidth={4.5}
                    label={`${formatNumber(Math.min(100, Math.round((progress.todayAyahsRead / Math.max(1, progress.dailyGoalAyahs)) * 100)), lang)}%`}
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                      {lang === 'bn' ? 'দৈনিক পাঠের লক্ষ্য' : lang === 'ar' ? 'هدف القراءة اليومي' : 'Daily Reading Goal'}
                    </h2>
                    <p className="text-xs text-[var(--qm-ink-muted)] tabular-nums">
                      {lang === 'bn'
                        ? `আজ: ${formatNumber(progress.todayAyahsRead, 'bn')} / ${formatNumber(progress.dailyGoalAyahs, 'bn')} আয়াত · ধারাবাহিকতা: ${formatNumber(progress.streakDays, 'bn')} দিন`
                        : lang === 'ar'
                        ? `اليوم: ${formatNumber(progress.todayAyahsRead, 'ar')} / ${formatNumber(progress.dailyGoalAyahs, 'ar')} آية · المواظبة: ${formatNumber(progress.streakDays, 'ar')} يوم`
                        : `Today: ${progress.todayAyahsRead} / ${progress.dailyGoalAyahs} ayahs · Streak: ${progress.streakDays}d`}
                    </p>
                  </div>
                </div>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={goalDraft ?? String(progress.dailyGoalAyahs)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setGoalDraft(val);
                    const parsed = Number(val);
                    if (val !== '' && Number.isFinite(parsed) && parsed >= 1) {
                      updateDailyGoal(Math.min(500, Math.round(parsed)));
                    }
                  }}
                  onBlur={() => {
                    const parsed = Number(goalDraft);
                    if (goalDraft !== null) {
                      updateDailyGoal(
                        Number.isFinite(parsed) && parsed >= 1
                          ? Math.min(500, Math.round(parsed))
                          : progress.dailyGoalAyahs
                      );
                    }
                    setGoalDraft(null);
                  }}
                  className="w-20 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-sm tabular-nums text-center shrink-0"
                  aria-label="Daily ayah target"
                />
              </div>

              <div className="grid grid-cols-7 gap-2 items-end h-32 pt-2">
                {last7Days.map((d) => {
                  const pct = Math.max(6, Math.round((d.count / maxDayCount) * 100));
                  const hit = d.count >= progress.dailyGoalAyahs;
                  return (
                    <div key={d.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[10px] text-[var(--qm-ink-muted)] tabular-nums">
                        {formatNumber(d.count, lang)}
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-md transition-all ${
                            hit
                              ? 'bg-gradient-to-t from-[var(--qm-primary)] to-[var(--qm-gold)]'
                              : 'bg-[var(--qm-primary)]/30'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-[var(--qm-ink-muted)]">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Khatam Quran & Ramadan Planner */}
            <div className="rounded-2xl qm-card p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                  {lang === 'bn' ? 'খতম ও রমজান প্ল্যানার' : lang === 'ar' ? 'خطة الختم ورمضان' : 'Khatam & Ramadan Planner'}
                </h2>
                <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
                  {lang === 'bn'
                    ? 'কত দিনে পবিত্র কুরআনের সব ৬০৪ পৃষ্ঠা সম্পন্ন করতে চান তা নির্বাচন করুন।'
                    : lang === 'ar'
                    ? 'اختر عدد الأيام لختم جميع صفحات المصحف (٦٠٤ صفحة).'
                    : 'Choose how many days you want to complete all 604 pages of the Holy Quran.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[15, 30, 60, 90].map((days) => (
                  <button
                    key={days}
                    onClick={() => updateKhatamPlan(days, true)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer tabular-nums ${
                      progress.khatamPlan.targetDays === days
                        ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                        : 'border-[var(--qm-border)] hover:bg-[var(--qm-surface-alt)]'
                    }`}
                  >
                    {formatNumber(days, lang)} {tr.daysUnit}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[var(--qm-border)] text-center">
                <div>
                  <p className="text-xl font-semibold text-[var(--qm-primary)] tabular-nums">
                    {formatNumber(dailyPagesKhatam, lang)}
                  </p>
                  <p className="text-[11px] text-[var(--qm-ink-muted)]">
                    {lang === 'bn' ? 'পৃষ্ঠা / দিন' : lang === 'ar' ? 'صفحة / يوم' : 'Pages / day'}
                  </p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[var(--qm-ink)] tabular-nums">
                    {formatNumber(dailyAyahsKhatam, lang)}
                  </p>
                  <p className="text-[11px] text-[var(--qm-ink-muted)]">
                    {lang === 'bn' ? 'আয়াত / দিন' : lang === 'ar' ? 'آية / يوم' : 'Ayahs / day'}
                  </p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[var(--qm-gold)] tabular-nums">
                    {formatNumber((30 / Math.max(1, progress.khatamPlan.targetDays)).toFixed(1), lang)}
                  </p>
                  <p className="text-[11px] text-[var(--qm-ink-muted)]">
                    {lang === 'bn' ? 'পারা / দিন' : lang === 'ar' ? 'جزء / يوم' : 'Juz / day'}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[var(--qm-ink-muted)]">
                {lang === 'bn' ? (
                  <>
                    পরামর্শ: প্রতিদিন {formatNumber(dailyPagesKhatam, 'bn')} পৃষ্ঠা ৫ ওয়াক্ত নামাজে ভাগ করলে প্রতি ওয়াক্তে প্রায়{' '}
                    <strong className="text-[var(--qm-ink)]">
                      {formatNumber(Math.max(1, Math.ceil(dailyPagesKhatam / 5)), 'bn')} পৃষ্ঠা
                    </strong>{' '}
                    পড়লেই যথেষ্ট।
                  </>
                ) : (
                  <>
                    Tip: Dividing {dailyPagesKhatam} pages across 5 daily prayers equals roughly{' '}
                    <strong className="text-[var(--qm-ink)]">
                      {Math.max(1, Math.ceil(dailyPagesKhatam / 5))} pages per Salah
                    </strong>
                    .
                  </>
                )}
              </p>
            </div>
          </div>

          {/* 30-Juz Completion Tracker */}
          <div className="rounded-2xl qm-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                  {lang === 'bn' ? '৩০ পারা খতম ট্র্যাকার' : lang === 'ar' ? 'متابع إتمام ٣٠ جزءاً' : '30-Juz Completion Tracker'}
                </h2>
                <p className="text-xs text-[var(--qm-ink-muted)] tabular-nums">
                  {lang === 'bn'
                    ? `৩০ পারার মধ্যে ${formatNumber(progress.completedJuz.length, 'bn')}টি সম্পন্ন (${formatNumber(Math.round((progress.completedJuz.length / 30) * 100), 'bn')}%)`
                    : `${progress.completedJuz.length} of 30 Juz completed (${Math.round((progress.completedJuz.length / 30) * 100)}%)`}
                </p>
              </div>
              <CircularProgressRing
                percent={Math.round((progress.completedJuz.length / 30) * 100)}
                size={56}
                strokeWidth={4.5}
                label={`${formatNumber(progress.completedJuz.length, lang)}/${formatNumber(30, lang)}`}
              />
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2.5">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((num) => {
                const done = progress.completedJuz.includes(num);
                return (
                  <button
                    key={num}
                    onClick={() => toggleCompletedJuz(num)}
                    className={`h-12 rounded-xl border text-xs font-semibold tabular-nums flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      done
                        ? 'border-[var(--qm-primary)] bg-[var(--qm-primary)] text-[var(--qm-primary-ink)]'
                        : 'border-[var(--qm-border)] bg-[var(--qm-bg)] text-[var(--qm-ink)] hover:border-[var(--qm-primary)]/50'
                    }`}
                  >
                    <span>
                      {tr.juz} {formatNumber(num, lang)}
                    </span>
                    {done && <Check className="w-3 h-3 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* HIFZ MEMORIZATION & REVISION TRACKER */}
      {tab === 'hifz' && <HifzTracker />}
    </div>
  );
};
