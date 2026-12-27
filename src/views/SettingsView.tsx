import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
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
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BN_TRANSLATIONS, EN_TRANSLATIONS, RECITERS, formatNumber } from '../lib/catalog';
import { t } from '../lib/i18n';
import { offlineDB } from '../lib/db';
import {
  clearAllCachedAudio,
  estimateCachedAudioMB,
  fetchSurahAyahs,
  getCachedAudioUrls,
  runIntegrityVerification,
} from '../lib/quranApi';
import {
  fireNotification,
  getNotificationPermission,
  requestNotificationPermission,
  type AlertPermissionState,
} from '../lib/prayerAlerts';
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

  const lang = settings.uiLanguage;
  const tr = t(lang);
  const [storageMB, setStorageMB] = useState(0);
  const [cachedCount, setCachedCount] = useState(0);
  const [audioMB, setAudioMB] = useState(0);
  const [audioCount, setAudioCount] = useState(0);
  const [notifPerm, setNotifPerm] = useState<AlertPermissionState>(() => getNotificationPermission());
  const [batchDownloading, setBatchDownloading] = useState(false);
  const [batchProgress, setBatchProgress] = useState('');
  const [integrity, setIntegrity] = useState<IntegrityReport | null>(null);
  const [checkingIntegrity, setCheckingIntegrity] = useState(false);

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const translitInputRef = useRef<HTMLInputElement | null>(null);

  const refreshStorageStats = async () => {
    const [mb, keys, aMB, aUrls] = await Promise.all([
      offlineDB.estimateStorageMB(),
      offlineDB.getCachedSurahKeys(),
      estimateCachedAudioMB(),
      getCachedAudioUrls(),
    ]);
    setStorageMB(mb);
    setCachedCount(keys.length);
    setAudioMB(aMB);
    setAudioCount(aUrls.length);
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
        setBatchProgress(
          lang === 'bn'
            ? `${label} সংরক্ষণ হচ্ছে: ${formatNumber(done + 1, 'bn')} / ${formatNumber(total, 'bn')} (সূরা ${formatNumber(s, 'bn')})…`
            : lang === 'ar'
            ? `جارٍ حفظ ${label}: ${formatNumber(done + 1, 'ar')} / ${formatNumber(total, 'ar')} (سورة ${formatNumber(s, 'ar')})…`
            : `Caching ${label}: ${done + 1} / ${total} (Surah ${s})…`
        );
        try {
          await fetchSurahAyahs(s, settings.bnEditionId, settings.enEditionId);
        } catch {
          failed += 1;
        }
        done += 1;
      }
      await refreshStorageStats();
      if (failed === 0) {
        showToast(
          lang === 'bn'
            ? `${label} অফলাইনের জন্য সংরক্ষিত হয়েছে!`
            : lang === 'ar'
            ? `تم حفظ ${label} للقراءة دون اتصال!`
            : `Cached ${label} for offline reading!`
        );
      } else {
        showToast(
          lang === 'bn'
            ? `${formatNumber(total - failed, 'bn')}/${formatNumber(total, 'bn')}টি সূরা সংরক্ষিত (${formatNumber(failed, 'bn')}টি ব্যর্থ — অনলাইনে পুনরায় চেষ্টা করুন)।`
            : `Cached ${total - failed}/${total} Surahs (${failed} failed — retry when online).`
        );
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
    showToast(lang === 'bn' ? 'ব্যাকআপ JSON ফাইল হিসেবে সংরক্ষিত হয়েছে' : lang === 'ar' ? 'تم تصدير النسخة الاحتياطية' : 'Backup exported as JSON');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = localStore.importBackup(text);
    if (ok) {
      replaceAllUserData();
      showToast(lang === 'bn' ? 'ব্যাকআপ সফলভাবে পুনরুদ্ধার করা হয়েছে' : lang === 'ar' ? 'تم استعادة النسخة الاحتياطية' : 'Backup restored successfully');
    } else {
      showToast(lang === 'bn' ? 'অকার্যকর ব্যাকআপ JSON ফাইল' : lang === 'ar' ? 'ملف نسخة احتياطية غير صالح' : 'Invalid backup JSON file');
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
          <p className="text-xs font-medium text-[var(--qm-primary)]">
            {lang === 'bn' ? 'পছন্দ ও নির্ভরযোগ্যতা' : lang === 'ar' ? 'التفضيلات والموثوقية' : 'Preferences & Trust'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
            {lang === 'bn'
              ? 'সেটিংস, অফলাইন ও তথ্য যাচাইকরণ'
              : lang === 'ar'
              ? 'الإعدادات والتخزين المحلي والتحقق'
              : 'Settings, Offline & Data Integrity'}
          </h1>
        </div>
        <PWAInstallButton />
      </div>

      {/* Appearance & Interface */}
      <section className="rounded-2xl qm-card p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[var(--qm-ink)]">
          {lang === 'bn' ? 'চেহারা ও ভাষা' : lang === 'ar' ? 'المظهر واللغة' : 'Appearance & Language'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-2">
              {lang === 'bn' ? 'অ্যাপের ভাষা' : lang === 'ar' ? 'لغة الواجهة' : 'Interface Language'}
            </label>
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
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-2">
              {lang === 'bn' ? 'পাঠের থিম' : lang === 'ar' ? 'سمة القراءة' : 'Reading Theme'}
            </label>
            <div className="flex items-center gap-2">
              {(
                [
                  ['light', lang === 'bn' ? 'আলো' : lang === 'ar' ? 'فاتح' : 'Light', Sun],
                  ['sepia', lang === 'bn' ? 'সেপিয়া' : lang === 'ar' ? 'سيبيا' : 'Sepia', BookOpen],
                  ['dark', lang === 'bn' ? 'অন্ধকার' : lang === 'ar' ? 'داكن' : 'Dark', Moon],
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
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">
              {lang === 'bn' ? 'আরবি লিপির ধরন' : lang === 'ar' ? 'خط المصحف' : 'Arabic Script Font'}
            </label>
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
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">
              {lang === 'bn' ? 'ডিফল্ট বাংলা অনুবাদ' : lang === 'ar' ? 'الترجمة البنغالية الافتراضية' : 'Default Bengali Translation'}
            </label>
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
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">
              {lang === 'bn' ? 'ডিফল্ট ইংরেজি অনুবাদ' : lang === 'ar' ? 'الترجمة الإنجليزية الافتراضية' : 'Default English Translation'}
            </label>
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
            <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">
              {lang === 'bn' ? 'ডিফল্ট কারী' : lang === 'ar' ? 'القارئ الافتراضي' : 'Default Reciter'}
            </label>
            <select
              value={settings.reciterId}
              onChange={(e) => updateSettings({ reciterId: Number(e.target.value) })}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-xs"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {lang === 'bn' ? `${r.nameBn} (মুরাত্তাল)` : `${r.name} (${r.style})`}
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
              <span>
                {lang === 'bn'
                  ? 'পড়ার সময় স্ক্রিন চালু রাখুন'
                  : lang === 'ar'
                  ? 'إبقاء الشاشة مضاءة أثناء القراءة'
                  : 'Screen wake lock while reading'}
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* Prayer, Sehri/Iftar & Daily Reading Alerts */}
      <section className="rounded-2xl qm-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--qm-primary)]" />
              {lang === 'bn'
                ? 'নামাজ, সাহরি-ইফতার ও পাঠের নোটিফিকেশন'
                : lang === 'ar'
                ? 'تنبيهات الصلاة والسحور والإفطار والقراءة'
                : 'Prayer, Sehri/Iftar & Reading Alerts'}
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
              {notifPerm === 'granted'
                ? lang === 'bn'
                  ? 'ব্রাউজার নোটিফিকেশন অনুমতি: চালু'
                  : lang === 'ar'
                  ? 'حالة الإشعارات: مفعلة'
                  : 'Notification permission: Granted'
                : notifPerm === 'denied'
                ? lang === 'bn'
                  ? 'অনুমতি বন্ধ আছে — ব্রাউজার সেটিংস থেকে চালু করুন।'
                  : lang === 'ar'
                  ? 'الإشعارات محظورة — يرجى السماح بها من إعدادات المتصفح.'
                  : 'Permission blocked — enable notifications in browser settings.'
                : notifPerm === 'unsupported'
                ? lang === 'bn'
                  ? 'এই ব্রাউজারে নোটিফিকেশন সমর্থিত নয়।'
                  : 'Browser notifications are not supported here.'
                : lang === 'bn'
                ? 'অ্যালার্ট চালু করতে অনুমতি প্রদান করুন।'
                : 'Grant permission to receive local alerts while the app is open.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
              <button
                onClick={async () => {
                  const res = await requestNotificationPermission();
                  setNotifPerm(res);
                  showToast(
                    res === 'granted'
                      ? lang === 'bn'
                        ? 'নোটিফিকেশন অনুমতি চালু হয়েছে'
                        : 'Notifications enabled'
                      : lang === 'bn'
                      ? 'নোটিফিকেশন অনুমতি পাওয়া যায়নি'
                      : 'Notification permission not granted'
                  );
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium cursor-pointer"
              >
                {lang === 'bn' ? 'অনুমতি দিন' : lang === 'ar' ? 'السماح بالإشعارات' : 'Enable Alerts'}
              </button>
            )}
            {notifPerm === 'granted' && (
              <button
                onClick={() => {
                  const ok = fireNotification(
                    lang === 'bn' ? 'কুরআন মাজীদ — টেস্ট অ্যালার্ট' : 'QURAN MAJID — Test Alert',
                    lang === 'bn'
                      ? 'নামাজ, সাহরি ও ইফতারের নোটিফিকেশন সঠিকভাবে কাজ করছে।'
                      : 'Prayer, Sehri/Iftar & reading alerts are working properly.'
                  );
                  if (ok) showToast(lang === 'bn' ? 'টেস্ট নোটিফিকেশন পাঠানো হয়েছে' : 'Test notification sent');
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] cursor-pointer"
              >
                {lang === 'bn' ? 'টেস্ট অ্যালার্ট' : lang === 'ar' ? 'اختبار التنبيه' : 'Send Test Alert'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-[var(--qm-border)]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.prayerAlertsEnabled}
              onChange={(e) => updateSettings({ prayerAlertsEnabled: e.target.checked })}
              className="accent-[var(--qm-primary)] w-4 h-4"
            />
            <span>
              {lang === 'bn'
                ? '৫ ওয়াক্ত নামাজের অ্যালার্ট'
                : lang === 'ar'
                ? 'تنبيهات الصلوات الخمس'
                : '5 Daily Prayer Alerts'}
            </span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.sehriIftarAlertsEnabled}
              onChange={(e) => updateSettings({ sehriIftarAlertsEnabled: e.target.checked })}
              className="accent-[var(--qm-primary)] w-4 h-4"
            />
            <span>
              {lang === 'bn'
                ? 'সাহরি (১০মি. আগে) ও ইফতার'
                : lang === 'ar'
                ? 'تنبيه السحور والإفطار'
                : 'Sehri (-10m) & Iftar Alerts'}
            </span>
          </label>
          <div className="inline-flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.remindersEnabled}
                onChange={(e) => updateSettings({ remindersEnabled: e.target.checked })}
                className="accent-[var(--qm-primary)] w-4 h-4"
              />
              <span>
                {lang === 'bn' ? 'দৈনিক তিলাওয়াত' : lang === 'ar' ? 'تذكير التلاوة' : 'Daily Quran Alert'}
              </span>
            </label>
            {settings.remindersEnabled && (
              <input
                type="time"
                value={settings.reminderTime}
                onChange={(e) => updateSettings({ reminderTime: e.target.value })}
                className="rounded border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-2 py-0.5 text-xs tabular-nums"
                aria-label="Daily reminder time"
              />
            )}
          </div>
        </div>
      </section>

      {/* Offline Download Manager */}
      <section className="rounded-2xl qm-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[var(--qm-primary)]" />
              {lang === 'bn' ? 'অফলাইন ডাউনলোড ম্যানেজার' : lang === 'ar' ? 'مدير التنزيل دون اتصال' : 'Offline Download Manager'}
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5 tabular-nums">
              {lang === 'bn'
                ? `${formatNumber(cachedCount, 'bn')}টি সূরা ডিভাইসে সংরক্ষিত · আনুমানিক ${formatNumber(storageMB, 'bn')} মেগাবাইট ব্যবহৃত`
                : `${cachedCount} Surah editions cached locally · ~${storageMB} MB browser storage used`}
            </p>
          </div>
          <button
            onClick={async () => {
              await offlineDB.clearContentCache();
              await refreshStorageStats();
              showToast(lang === 'bn' ? 'সংরক্ষিত সূরা ক্যাশ মুছে ফেলা হয়েছে' : 'Cleared cached Surah text data');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> {lang === 'bn' ? 'ক্যাশ মুছুন' : 'Clear Cache'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            disabled={batchDownloading}
            onClick={() => cacheJuzRange(78, 114, lang === 'bn' ? 'আমপারা (সূরা ৭৮–১১৪)' : 'Juz Amma (Surah 78–114)')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />{' '}
            {lang === 'bn' ? 'আমপারা সংরক্ষণ (৭৮–১১৪)' : 'Cache Juz Amma (78–114)'}
          </button>
          <button
            disabled={batchDownloading}
            onClick={() => cacheJuzRange(1, 10, lang === 'bn' ? 'সূরা ১–১০' : 'Surah 1–10')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] disabled:opacity-50 cursor-pointer"
          >
            {lang === 'bn' ? 'সূরা ১–১০ সংরক্ষণ' : 'Cache Surahs 1–10'}
          </button>
          <button
            disabled={batchDownloading}
            onClick={() => cacheJuzRange(1, 114, lang === 'bn' ? 'পূর্ণ কুরআন (১১৪ সূরা)' : 'Full Quran (114 Surahs)')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] disabled:opacity-50 cursor-pointer"
          >
            {lang === 'bn' ? 'সম্পূর্ণ ১১৪ সূরা সংরক্ষণ' : 'Cache Complete 114 Surahs'}
          </button>
        </div>

        {batchDownloading && (
          <p className="text-xs text-[var(--qm-primary)] inline-flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {batchProgress}
          </p>
        )}

        <p className="text-[11px] text-[var(--qm-ink-muted)]">
          {lang === 'bn'
            ? 'সম্পূর্ণ ১১৪টি সূরা সংরক্ষণ করলে ইন্টারনেট ছাড়াই বাংলা, ইংরেজি ও আরবি অনুসন্ধান কাজ করবে।'
            : lang === 'ar'
            ? 'حفظ السور الـ ١١٤ يمكّن البحث الكامل دون اتصال بالإنترنت.'
            : 'Downloading all 114 Surahs also builds your complete offline Bengali/English/Arabic search index.'}
        </p>

        <div className="pt-3 border-t border-[var(--qm-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[var(--qm-ink-muted)] tabular-nums">
            <span className="font-semibold text-[var(--qm-ink)]">
              {lang === 'bn' ? 'অফলাইন অডিও স্টোরেজ:' : lang === 'ar' ? 'تخزين الصوت المحلي:' : 'Offline Audio Cache:'}
            </span>{' '}
            {lang === 'bn'
              ? `${formatNumber(audioCount, 'bn')}টি সূরা অডিও · ~${formatNumber(audioMB, 'bn')} মেগাবাইট`
              : lang === 'ar'
              ? `${formatNumber(audioCount, 'ar')} ملف صوتي · ~${formatNumber(audioMB, 'ar')} ميجابايت`
              : `${audioCount} cached Surah MP3s · ~${audioMB} MB`}
          </div>
          <button
            onClick={async () => {
              await clearAllCachedAudio();
              await refreshStorageStats();
              showToast(
                lang === 'bn'
                  ? 'সংরক্ষিত সব অডিও মুছে ফেলা হয়েছে'
                  : lang === 'ar'
                  ? 'تم مسح جميع الملفات الصوتية'
                  : 'Cleared all cached offline audio'
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />{' '}
            {lang === 'bn' ? 'অডিও ক্যাশ মুছুন' : lang === 'ar' ? 'مسح الصوت' : 'Clear Audio Cache'}
          </button>
        </div>
      </section>

      {/* Bengali Transliteration Dataset Import (Zero AI Fabrication) */}
      <section className="rounded-2xl qm-card p-6 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--qm-ink)]">
          {lang === 'bn'
            ? 'যাচাইকৃত বাংলা উচ্চারণ ডেটাসেট (ঐচ্ছিক ইমপোর্ট)'
            : 'Verified Bengali Transliteration Dataset (Optional Import)'}
        </h2>
        <p className="text-xs text-[var(--qm-ink-muted)] leading-relaxed">
          {lang === 'bn' ? (
            <>
              আরবি হরকত থেকে নির্ধারিত নিয়মভিত্তিক পদ্ধতিতে বাংলা উচ্চারণ প্রদর্শিত হয় (AI দ্বারা তৈরি নয়)। আপনার কাছে আলেম-পর্যালোচিত JSON ফাইল থাকলে (ফরম্যাট:{' '}
              <code className="text-[var(--qm-ink)]">{`{"1:1": "বিসমিল্লাহির..."}`}</code>) এখানে ইমপোর্ট করতে পারেন।
            </>
          ) : (
            <>
              Bengali pronunciation (বাংলা উচ্চারণ) is displayed by default using a deterministic,
              rule-based phonetic mapping from verified Arabic diacritics (never AI-generated). If you
              possess a scholar-reviewed Bengali-script transliteration JSON (formatted as{' '}
              <code className="text-[var(--qm-ink)]">{`{"1:1": "বিসমিল্লাহির..."}`}</code>), import it
              here to override the built-in guide offline.
            </>
          )}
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
            <Upload className="w-3.5 h-3.5" /> {lang === 'bn' ? 'বাংলা JSON ইমপোর্ট করুন' : 'Import Bengali JSON'}
          </button>
          {Object.keys(bnTranslitMap).length > 0 && (
            <>
              <span className="text-xs text-[var(--qm-primary)] font-medium tabular-nums">
                {lang === 'bn'
                  ? `সক্রিয়: ${formatNumber(Object.keys(bnTranslitMap).length, 'bn')} আয়াত (${settings.bnTranslitSourceName})`
                  : `Active: ${Object.keys(bnTranslitMap).length} verses (${settings.bnTranslitSourceName})`}
              </span>
              <button
                onClick={clearBnTranslit}
                className="text-xs text-[var(--qm-ink-muted)] hover:underline cursor-pointer"
              >
                {lang === 'bn' ? 'মুছুন' : 'Remove'}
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
              {lang === 'bn' ? 'কুরআনের তথ্য যাচাইকরণ' : 'Content Integrity Verification'}
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
              {lang === 'bn'
                ? '১১৪ সূরা, ৩০ পারা, ৬,২৩৬ আয়াত ও সংরক্ষিত সূরার অখণ্ডতা যাচাই করে।'
                : 'Validates 114 Surahs, 30 Juz, 6,236 Ayah total, no duplicates/gaps, and cached verse alignment.'}
            </p>
          </div>
          <button
            onClick={handleRunIntegrity}
            disabled={checkingIntegrity}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-medium cursor-pointer"
          >
            {checkingIntegrity ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            {lang === 'bn' ? 'যাচাই করুন' : 'Run Check'}
          </button>
        </div>

        {integrity && (
          <div className="rounded-xl border border-[var(--qm-border)] bg-[var(--qm-bg)] p-4 text-xs space-y-1.5 tabular-nums">
            <p className={`font-semibold ${integrity.passed ? 'text-[var(--qm-primary)]' : 'text-[var(--qm-gold)]'}`}>
              {integrity.passed
                ? lang === 'bn'
                  ? 'সব কাঠামোগত যাচাই সফলভাবে সম্পন্ন হয়েছে।'
                  : 'All structural integrity checks passed.'
                : lang === 'bn'
                ? 'যাচাইকরণে কিছু অসঙ্গতি পাওয়া গেছে।'
                : 'Integrity check reported discrepancies.'}
            </p>
            <p className="text-[var(--qm-ink-muted)]">
              {tr.surahs}: {formatNumber(integrity.surahCount, lang)} / {formatNumber(114, lang)} ·{' '}
              {tr.juz}: {formatNumber(integrity.juzCount, lang)} / {formatNumber(30, lang)} ·{' '}
              {tr.ayahs}: {formatNumber(integrity.totalAyahsSum, lang)} / {formatNumber(integrity.expectedAyahs, lang)}
            </p>
            <p className="text-[var(--qm-ink-muted)]">
              {lang === 'bn'
                ? 'বিসমিল্লাহ সূচক (সূরা ৯ ছাড়া) ও সূরা আল-ফাতিহা (৭ আয়াত) যাচাইকৃত।'
                : lang === 'ar'
                ? 'تم التحقق من البسملة (عدا سورة التوبة) وسورة الفاتحة (٧ آيات).'
                : 'Verified Bismillah flags (except Surah 9) & Al-Fatihah 7-verse structure.'}
            </p>
            {integrity.alignmentErrors.length > 0 && (
              <p className="text-[var(--qm-gold)]">{integrity.alignmentErrors.join(' · ')}</p>
            )}
          </div>
        )}
      </section>

      {/* Personal Data Backup & Restore */}
      <section className="rounded-2xl qm-card p-6 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--qm-ink)]">
          {lang === 'bn' ? 'ব্যক্তিগত তথ্যের ব্যাকআপ ও পুনরুদ্ধার' : 'Backup & Restore Personal Data'}
        </h2>
        <p className="text-xs text-[var(--qm-ink-muted)]">
          {lang === 'bn'
            ? 'বুকমার্ক, ফোল্ডার, নোট, হাইলাইট, ধারাবাহিকতা এবং সেটিংস JSON ফাইল হিসেবে সংরক্ষণ করুন।'
            : 'Export bookmarks, folders, notes, highlights, reading streaks, and preferences to a local JSON file.'}
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium hover:bg-[var(--qm-surface-alt)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {lang === 'bn' ? 'ব্যাকআপ এক্সপোর্ট করুন' : 'Export Backup JSON'}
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
            <Upload className="w-3.5 h-3.5" /> {lang === 'bn' ? 'ব্যাকআপ পুনরুদ্ধার করুন' : 'Restore Backup JSON'}
          </button>
        </div>
      </section>

      {/* Sources, Privacy & About */}
      <section className="rounded-2xl qm-card p-6 space-y-4 text-xs text-[var(--qm-ink-muted)] leading-relaxed">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--qm-ink)]">
          <ShieldCheck className="w-4 h-4 text-[var(--qm-primary)]" />
          {tr.sourcesAndPrivacy}
        </div>
        <p>
          <strong className="text-[var(--qm-ink)]">{tr.appName}</strong> · {tr.versionLabel} ·{' '}
          <strong className="text-[var(--qm-ink)]">{tr.developerLabel}</strong>
        </p>
        <p>
          {lang === 'bn' ? (
            <>
              <strong className="text-[var(--qm-ink)]">গোপনীয়তা:</strong> আপনার বুকমার্ক, নোট, হাইলাইট ও পাঠের ইতিহাস সম্পূর্ণ আপনার ডিভাইসেই সংরক্ষিত থাকে। কুরআন রিডারে কোনো বিজ্ঞাপন দেখানো হয় না।
            </>
          ) : (
            <>
              <strong className="text-[var(--qm-ink)]">Privacy:</strong> Your bookmarks, notes, highlights,
              and reading history stay strictly on your device. No advertisements are displayed inside the
              Quran reader. Location and compass permissions are requested only when you tap GPS or Live Sensor.
            </>
          )}
        </p>
        <p>
          {lang === 'bn' ? (
            <>
              <strong className="text-[var(--qm-ink)]">যাচাইকৃত উৎস:</strong> ইন্দো-পাক (হানাফি নাস্তালিক) ও উসমানী আরবি পাঠ, পারা/পৃষ্ঠা বিন্যাস, শব্দার্থ (বাংলা/ইংরেজি) ও অনুবাদ <span className="text-[var(--qm-ink)]">Quran.com API v4</span> এবং <span className="text-[var(--qm-ink)]">AlQuran.cloud</span> থেকে। ইন্দো-পাক ফন্ট <span className="text-[var(--qm-ink)]">Tarteel / QUL</span>, তাফসীর <span className="text-[var(--qm-ink)]">spa5k/tafsir_api</span> এবং অডিও <span className="text-[var(--qm-ink)]">QuranCDN / QuranicAudio</span> থেকে সংগৃহীত।
            </>
          ) : (
            <>
              <strong className="text-[var(--qm-ink)]">Verified Content Sources:</strong> Indo-Pak
              (Hanafi Nastaleeq) &amp; Uthmani Arabic, Juz/Page mappings, word-by-word meanings (BN/EN),
              and Bengali/English translations via{' '}
              <span className="text-[var(--qm-ink)]">Quran.com API v4</span> and{' '}
              <span className="text-[var(--qm-ink)]">AlQuran.cloud API (Tanzil standard)</span>.
              Indo-Pak font hosted by <span className="text-[var(--qm-ink)]">Tarteel / QUL</span>. Tafsir
              and Asbab al-Nuzul via <span className="text-[var(--qm-ink)]">spa5k/tafsir_api</span>. Audio
              streams via <span className="text-[var(--qm-ink)]">QuranCDN / QuranicAudio</span>.
            </>
          )}
        </p>
      </section>
    </div>
  );
};
