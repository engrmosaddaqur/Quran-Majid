import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BN_TRANSLATIONS, EN_TRANSLATIONS, RECITERS } from '../lib/catalog';
import { offlineDB } from '../lib/db';
import {
  fetchSurahAyahs,
  runIntegrityVerification,
} from '../lib/quranApi';
import { localStore } from '../lib/storage';
import type {
  ArabicFont,
  IntegrityReport,
  ReadingTheme,
  UILanguage,
} from '../types/quran';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const SettingsView: React.FC = () => {
  const {
    surahs,
    juzs,
    settings,
    updateSettings,
    importBnTranslit,
    clearBnTranslit,
    bnTranslitMap,
    showToast,
    replaceAllUserData,
  } = useApp();

  const [storageMB, setStorageMB] = useState(0);
  const [cachedCount, setCachedCount] = useState(0);
  const [batchDownloading, setBatchDownloading] = useState(false);
  const [batchProgress, setBatchProgress] = useState('');
  const [integrity, setIntegrity] = useState<IntegrityReport | null>(null);
  const [checkingIntegrity, setCheckingIntegrity] = useState(false);

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const translitInputRef = useRef<HTMLInputElement | null>(null);

  const refreshStorageStats = async () => {
    const [mb, keys] = await Promise.all([
      offlineDB.estimateStorageMB(),
      offlineDB.getCachedSurahKeys(),
    ]);
    setStorageMB(mb);
    setCachedCount(keys.length);
  };

  useEffect(() => {
    refreshStorageStats();
  }, []);

  const cacheJuzRange = async (fromSurah: number, toSurah: number, label: string) => {
    setBatchDownloading(true);
    const total = toSurah - fromSurah + 1;
    let done = 0;
    let failed = 0;
    try {
      for (let s = fromSurah; s <= toSurah; s++) {
        setBatchProgress(`Caching ${label}: ${done + 1} / ${total} (Surah ${s})…`);
        try {
          await fetchSurahAyahs(s, settings.bnEditionId, settings.enEditionId);
        } catch {
          failed += 1;
        }
        done += 1;
      }
      await refreshStorageStats();
      if (failed === 0) {
        showToast(`Cached ${label} for offline reading!`);
      } else {
        showToast(`Cached ${total - failed}/${total} Surahs (${failed} failed — retry when online).`);
      }
    } finally {
      setBatchDownloading(false);
      setBatchProgress('');
    }
  };

  const handleRunIntegrity = async () => {
    setCheckingIntegrity(true);
    try {
      const report = await runIntegrityVerification(surahs, juzs);
      setIntegrity(report);
    } finally {
      setCheckingIntegrity(false);
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([localStore.exportBackup()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quran-majid-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported as JSON');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = localStore.importBackup(text);
    if (ok) {
      replaceAllUserData();
      showToast('Backup restored successfully');
    } else {
      showToast('Invalid backup JSON file');
    }
    e.target.value = '';
  };

  const handleImportTranslit = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const cleaned: Record<string, string> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (/^\d{1,3}:\d{1,3}$/.test(k) && typeof v === 'string' && v.trim()) {
            cleaned[k] = v.trim();
          }
        }
        if (Object.keys(cleaned).length === 0) {
          showToast('Expected JSON mapping like {"1:1": "বিসমিল্লাহির..."}');
        } else {
          await importBnTranslit(cleaned, file.name);
        }
      }
    } catch {
      showToast('Could not parse Bengali transliteration JSON.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--qm-primary)]">Preferences & Trust</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
            Settings, Offline & Data Integrity
          </h1>
        </div>
        <PWAInstallButton />
      </div>

      {/* Appearance & Interface */}
      <section className="rounded-2xl qm-card p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[var(--qm-ink)]">Appearance & Language</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-2">Interface Language</label>
            <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg">
              {(
                [
                  ['en', 'English'],
                  ['bn', 'বাংলা'],
                  ['ar', 'العربية'],
                ] as Array<[UILanguage, string]>
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => updateSettings({ uiLanguage: val })}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    settings.uiLanguage === val
                      ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                      : 'text-[var(--qm-ink-muted)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-2">Reading Theme</label>
            <div className="flex items-center gap-2">
              {(
                [
                  ['light', 'Light', Sun],
                  ['sepia', 'Sepia', BookOpen],
                  ['dark', 'Dark', Moon],
                ] as Array<[ReadingTheme, string, React.ComponentType<{ className?: string }>]>
              ).map(([val, lbl, Icon]) => (
                <button
                  key={val}
                  onClick={() => updateSettings({ theme: val })}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                    settings.theme === val
                      ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                      : 'border-[var(--qm-border)] text-[var(--qm-ink)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[var(--qm-border)]">
          <div>
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">Arabic Script Font</label>
            <select
              value={settings.arabicFont}
              onChange={(e) => updateSettings({ arabicFont: e.target.value as ArabicFont })}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs"
            >
              <option value="indopak">Indo-Pak / Hafezi (হাতে লেখা নাস্তালিক-নাসখ)</option>
              <option value="uthmani">Amiri Quran (Uthmani)</option>
              <option value="amiri">Amiri Classical</option>
              <option value="scheherazade">Scheherazade New</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">Default Bengali Translation</label>
            <select
              value={settings.bnEditionId}
              onChange={(e) => updateSettings({ bnEditionId: e.target.value })}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs"
            >
              {BN_TRANSLATIONS.map((ed) => (
                <option key={ed.id} value={ed.id}>
                  {ed.nameBn} — {ed.author}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">Default English Translation</label>
            <select
              value={settings.enEditionId}
              onChange={(e) => updateSettings({ enEditionId: e.target.value })}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs"
            >
              {EN_TRANSLATIONS.map((ed) => (
                <option key={ed.id} value={ed.id}>
                  {ed.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">Default Reciter</label>
            <select
              value={settings.reciterId}
              onChange={(e) => updateSettings({ reciterId: Number(e.target.value) })}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.style})
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-4 pb-1.5">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={settings.wakeLockEnabled}
                onChange={(e) => updateSettings({ wakeLockEnabled: e.target.checked })}
                className="accent-[var(--qm-primary)] w-4 h-4"
              />
              <span>Screen wake lock while reading</span>
            </label>
            <div className="inline-flex items-center gap-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.remindersEnabled}
                  onChange={(e) => updateSettings({ remindersEnabled: e.target.checked })}
                  className="accent-[var(--qm-primary)] w-4 h-4"
                />
                <span>Daily reminder</span>
              </label>
              {settings.remindersEnabled && (
                <>
                  <input
                    type="time"
                    value={settings.reminderTime}
                    onChange={(e) => updateSettings({ reminderTime: e.target.value })}
                    className="rounded border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2 py-0.5 text-xs tabular-nums"
                    aria-label="Daily reminder time"
                  />
                  <span className="text-[11px] text-[var(--qm-ink-muted)]">(saved preference)</span>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Offline Download Manager */}
      <section className="rounded-2xl qm-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[var(--qm-primary)]" />
              Offline Download Manager
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5 tabular-nums">
              {cachedCount} Surah editions cached locally · ~{storageMB} MB browser storage used
            </p>
          </div>
          <button
            onClick={async () => {
              await offlineDB.clearContentCache();
              await refreshStorageStats();
              showToast('Cleared cached Surah text data');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Cache
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            disabled={batchDownloading}
            onClick={() => cacheJuzRange(78, 114, 'Juz Amma (Surah 78–114)')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Cache Juz Amma (78–114)
          </button>
          <button
            disabled={batchDownloading}
            onClick={() => cacheJuzRange(1, 10, 'Surah 1–10')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] disabled:opacity-50 cursor-pointer"
          >
            Cache Surahs 1–10
          </button>
          <button
            disabled={batchDownloading}
            onClick={() => cacheJuzRange(1, 114, 'Full Quran (114 Surahs)')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] disabled:opacity-50 cursor-pointer"
          >
            Cache Complete 114 Surahs
          </button>
        </div>

        {batchDownloading && (
          <p className="text-xs text-[var(--qm-primary)] inline-flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {batchProgress}
          </p>
        )}
      </section>

      {/* Bengali Transliteration Dataset Import (Zero AI Fabrication) */}
      <section className="rounded-2xl qm-card p-6 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--qm-ink)]">
          Verified Bengali Transliteration Dataset (Optional Import)
        </h2>
        <p className="text-xs text-[var(--qm-ink-muted)] leading-relaxed">
          Bengali pronunciation (বাংলা উচ্চারণ) is displayed by default using a deterministic,
          rule-based phonetic mapping from verified Arabic diacritics (never AI-generated). If you
          possess a scholar-reviewed Bengali-script transliteration JSON (formatted as{' '}
          <code className="text-[var(--qm-ink)]">{`{"1:1": "বিসমিল্লাহির..."}`}</code>), import it
          here to override the built-in guide offline.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <input
            ref={translitInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportTranslit}
            className="hidden"
          />
          <button
            onClick={() => translitInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Import Bengali JSON
          </button>
          {Object.keys(bnTranslitMap).length > 0 && (
            <>
              <span className="text-xs text-[var(--qm-primary)] font-medium tabular-nums">
                Active: {Object.keys(bnTranslitMap).length} verses ({settings.bnTranslitSourceName})
              </span>
              <button
                onClick={clearBnTranslit}
                className="text-xs text-[var(--qm-ink-muted)] hover:underline cursor-pointer"
              >
                Remove
              </button>
            </>
          )}
        </div>
      </section>

      {/* Automated Content Integrity Check */}
      <section className="rounded-2xl qm-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
              <Database className="w-4 h-4 text-[var(--qm-primary)]" />
              Content Integrity Verification
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
              Validates 114 Surahs, 30 Juz, 6,236 Ayah total, no duplicates/gaps, and cached verse alignment.
            </p>
          </div>
          <button
            onClick={handleRunIntegrity}
            disabled={checkingIntegrity}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-medium cursor-pointer"
          >
            {checkingIntegrity ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            Run Check
          </button>
        </div>

        {integrity && (
          <div className="rounded-xl border border-[var(--qm-border)] bg-[var(--qm-bg)] p-4 text-xs space-y-1.5 tabular-nums">
            <p className={`font-semibold ${integrity.passed ? 'text-[var(--qm-primary)]' : 'text-[var(--qm-gold)]'}`}>
              {integrity.passed
                ? 'All structural integrity checks passed.'
                : 'Integrity check reported discrepancies.'}
            </p>
            <p className="text-[var(--qm-ink-muted)]">
              Surahs: {integrity.surahCount} / 114 · Juz: {integrity.juzCount} / 30 · Total Ayahs:{' '}
              {integrity.totalAyahsSum} / {integrity.expectedAyahs} · Cached Surahs checked:{' '}
              {integrity.cachedSurahsCount}
            </p>
            {integrity.alignmentErrors.length > 0 && (
              <p className="text-[var(--qm-gold)]">{integrity.alignmentErrors.join(' · ')}</p>
            )}
          </div>
        )}
      </section>

      {/* Personal Data Backup & Restore */}
      <section className="rounded-2xl qm-card p-6 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--qm-ink)]">Backup & Restore Personal Data</h2>
        <p className="text-xs text-[var(--qm-ink-muted)]">
          Export bookmarks, folders, notes, highlights, reading streaks, and preferences to a local JSON file.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Backup JSON
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportBackup}
            className="hidden"
          />
          <button
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Restore Backup JSON
          </button>
        </div>
      </section>

      {/* Sources, Privacy & About */}
      <section className="rounded-2xl qm-card p-6 space-y-4 text-xs text-[var(--qm-ink-muted)] leading-relaxed">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--qm-ink)]">
          <ShieldCheck className="w-4 h-4 text-[var(--qm-primary)]" />
          Sources, Privacy & About
        </div>
        <p>
          <strong className="text-[var(--qm-ink)]">QURAN MAJID</strong> · Version 1.0.0 · Developer:{' '}
          <strong className="text-[var(--qm-ink)]">Mosaddaq</strong>
        </p>
        <p>
          <strong className="text-[var(--qm-ink)]">Privacy:</strong> Your bookmarks, notes, highlights,
          and reading history stay strictly on your device. No advertisements are displayed inside the
          Quran reader. Location and compass permissions are requested only when you tap GPS or Live Sensor.
        </p>
        <p>
          <strong className="text-[var(--qm-ink)]">Verified Content Sources:</strong> Indo-Pak
          (Hanafi Nastaleeq) &amp; Uthmani Arabic, Juz/Page mappings, word-by-word meanings (BN/EN),
          and Bengali/English translations via{' '}
          <span className="text-[var(--qm-ink)]">Quran.com API v4</span> and{' '}
          <span className="text-[var(--qm-ink)]">AlQuran.cloud API (Tanzil standard)</span>.
          Indo-Pak font hosted by <span className="text-[var(--qm-ink)]">Tarteel / QUL</span>. Tafsir
          and Asbab al-Nuzul via <span className="text-[var(--qm-ink)]">spa5k/tafsir_api</span>. Audio
          streams via <span className="text-[var(--qm-ink)]">QuranCDN / QuranicAudio</span>.
        </p>
      </section>
    </div>
  );
};
