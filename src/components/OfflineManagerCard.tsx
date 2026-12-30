import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, HardDrive, Headphones, Loader2, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FEATURED_SURAH_IDS, RECITERS, formatNumber } from '../lib/catalog';
import { offlineDB } from '../lib/db';
import {
  cacheAudioForSurah,
  fetchSurahAyahs,
  getCachedAudioMap,
  getCachedAudioUrls,
  removeCachedAudioForSurah,
} from '../lib/quranApi';

interface OfflineManagerCardProps {
  onStatsChanged?: () => void;
}

export const OfflineManagerCard: React.FC<OfflineManagerCardProps> = ({ onStatsChanged }) => {
  const { surahs, settings, showToast } = useApp();
  const lang = settings.uiLanguage;
  const [query, setQuery] = useState('');
  const [cachedTextKeys, setCachedTextKeys] = useState<string[]>([]);
  const [cachedAudioUrls, setCachedAudioUrls] = useState<string[]>([]);
  const [cachedAudioMap, setCachedAudioMap] = useState<Record<string, string>>({});
  const [busySurah, setBusySurah] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);

  const refresh = useCallback(async () => {
    const [keys, urls] = await Promise.all([
      offlineDB.getCachedSurahKeys(),
      getCachedAudioUrls(),
    ]);
    setCachedTextKeys(keys.map(String));
    setCachedAudioUrls(urls);
    setCachedAudioMap(getCachedAudioMap());
    onStatsChanged?.();
  }, [onStatsChanged]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const currentEditionPrefix = `${settings.bnEditionId}:${settings.enEditionId}:`;
  const reciter = RECITERS.find((r) => r.id === settings.reciterId) || RECITERS[0];

  const isTextCached = (surahId: number) =>
    cachedTextKeys.some((k) => k === `${surahId}:${settings.bnEditionId}:${settings.enEditionId}` || k.startsWith(`${surahId}:`));

  const getMatchingTextKeys = (surahId: number) =>
    cachedTextKeys.filter((k) => k.startsWith(`${surahId}:`));

  const isAudioCached = (surahId: number) => {
    const url = cachedAudioMap[`${settings.reciterId}:${surahId}`];
    return Boolean(url && cachedAudioUrls.includes(url));
  };

  const handleDownloadText = async (surahId: number) => {
    setBusySurah(`t-${surahId}`);
    try {
      await fetchSurahAyahs(surahId, settings.bnEditionId, settings.enEditionId);
      await refresh();
      showToast(lang === 'bn' ? `সূরা ${formatNumber(surahId, 'bn')} অফলাইনে সংরক্ষিত` : `Cached Surah ${surahId} text`);
    } catch {
      showToast(lang === 'bn' ? 'সংরক্ষণ ব্যর্থ হয়েছে — ইন্টারনেট পরীক্ষা করুন' : 'Failed to cache Surah text');
    } finally {
      setBusySurah(null);
    }
  };

  const handleDeleteText = async (surahId: number) => {
    setBusySurah(`t-${surahId}`);
    const keys = getMatchingTextKeys(surahId);
    for (const k of keys) {
      await offlineDB.deleteSurahKey(k);
    }
    await refresh();
    setBusySurah(null);
    showToast(lang === 'bn' ? `সূরা ${formatNumber(surahId, 'bn')} ক্যাশ মুছে ফেলা হয়েছে` : `Removed cached Surah ${surahId}`);
  };

  const handleDownloadAudio = async (surahId: number) => {
    setBusySurah(`a-${surahId}`);
    const ok = await cacheAudioForSurah(surahId, settings.reciterId);
    await refresh();
    setBusySurah(null);
    showToast(
      ok
        ? lang === 'bn'
          ? `সূরা ${formatNumber(surahId, 'bn')} অডিও সংরক্ষিত`
          : `Cached Surah ${surahId} audio`
        : lang === 'bn'
        ? 'অডিও সংরক্ষণ করা যায়নি (CORS/নেটওয়ার্ক)'
        : 'Audio caching unavailable for this reciter'
    );
  };

  const handleDeleteAudio = async (surahId: number) => {
    setBusySurah(`a-${surahId}`);
    await removeCachedAudioForSurah(surahId, settings.reciterId);
    await refresh();
    setBusySurah(null);
    showToast(lang === 'bn' ? `সূরা ${formatNumber(surahId, 'bn')} অডিও মুছে ফেলা হয়েছে` : `Removed Surah ${surahId} audio`);
  };

  const cacheEssentialSurahs = async () => {
    setBatchBusy(true);
    let ok = 0;
    for (const sid of FEATURED_SURAH_IDS) {
      try {
        await fetchSurahAyahs(sid, settings.bnEditionId, settings.enEditionId);
        ok += 1;
      } catch {
        // continue
      }
    }
    await refresh();
    setBatchBusy(false);
    showToast(
      lang === 'bn'
        ? `${formatNumber(ok, 'bn')}টি নির্বাচিত সূরা সংরক্ষিত হয়েছে`
        : `Cached ${ok} essential Surahs`
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahs.filter((s) => {
      if (!q) return true;
      return (
        String(s.id) === q ||
        s.nameSimple.toLowerCase().includes(q) ||
        s.nameBengali.toLowerCase().includes(q) ||
        s.nameArabic.includes(query.trim())
      );
    });
  }, [surahs, query]);

  const cachedSurahCount = useMemo(
    () => surahs.filter((s) => isTextCached(s.id)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [surahs, cachedTextKeys, currentEditionPrefix]
  );

  const cachedAudioCount = useMemo(
    () => surahs.filter((s) => isAudioCached(s.id)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [surahs, cachedAudioMap, cachedAudioUrls, settings.reciterId]
  );

  return (
    <div className="space-y-3 pt-3 border-t border-[var(--qm-border)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-[var(--qm-ink-muted)] tabular-nums">
          <span className="font-semibold text-[var(--qm-ink)] inline-flex items-center gap-1.5 mr-2">
            <HardDrive className="w-3.5 h-3.5 text-[var(--qm-primary)]" />
            {lang === 'bn' ? 'সূরা ও অডিও ম্যানেজার' : 'Per-Surah Offline Manager'}
          </span>
          {lang === 'bn'
            ? `পাঠ: ${formatNumber(cachedSurahCount, 'bn')}/১১৪ · অডিও (${reciter.nameBn}): ${formatNumber(cachedAudioCount, 'bn')}/১১৪`
            : `Text: ${cachedSurahCount}/114 · Audio (${reciter.name}): ${cachedAudioCount}/114`}
        </div>
        <button
          type="button"
          disabled={batchBusy}
          onClick={cacheEssentialSurahs}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-primary)]/40 bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-medium disabled:opacity-50 cursor-pointer"
        >
          {batchBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          {lang === 'bn' ? 'প্রয়োজনীয় সূরাসমূহ' : 'Cache Essential Surahs'}
        </button>
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[var(--qm-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={lang === 'bn' ? 'সূরা খুঁজুন (নাম বা নম্বর)…' : 'Filter Surah by name or number…'}
          className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] text-xs outline-none focus:border-[var(--qm-primary)]"
        />
      </div>

      <div className="max-h-72 overflow-y-auto rounded-xl border border-[var(--qm-border)] divide-y divide-[var(--qm-border)] bg-[var(--qm-bg)]/40">
        {filtered.map((s) => {
          const textOk = isTextCached(s.id);
          const audioOk = isAudioCached(s.id);
          return (
            <div
              key={s.id}
              className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-medium text-[var(--qm-ink)] truncate">
                  {formatNumber(s.id, lang)}. {lang === 'bn' ? s.nameBengali : s.nameSimple}
                </p>
                <p className="text-[11px] text-[var(--qm-ink-muted)] tabular-nums">
                  {formatNumber(s.versesCount, lang)} {lang === 'bn' ? 'আয়াত' : 'ayahs'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Text cache toggle */}
                <button
                  type="button"
                  disabled={busySurah === `t-${s.id}`}
                  onClick={() => (textOk ? handleDeleteText(s.id) : handleDownloadText(s.id))}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] cursor-pointer ${
                    textOk
                      ? 'border-[var(--qm-primary)]/40 bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                      : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                  }`}
                  title={textOk ? 'Remove cached text' : 'Cache text offline'}
                >
                  {busySurah === `t-${s.id}` ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : textOk ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{lang === 'bn' ? 'পাঠ' : 'Text'}</span>
                      <Trash2 className="w-3 h-3 opacity-70" />
                    </>
                  ) : (
                    <>
                      <Download className="w-3 h-3" />
                      <span>{lang === 'bn' ? 'পাঠ' : 'Text'}</span>
                    </>
                  )}
                </button>

                {/* Audio cache toggle */}
                <button
                  type="button"
                  disabled={busySurah === `a-${s.id}`}
                  onClick={() => (audioOk ? handleDeleteAudio(s.id) : handleDownloadAudio(s.id))}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] cursor-pointer ${
                    audioOk
                      ? 'border-[var(--qm-gold)]/50 bg-[var(--qm-gold-soft)] text-[var(--qm-gold)]'
                      : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
                  }`}
                  title={audioOk ? 'Remove cached audio' : 'Cache audio offline'}
                >
                  {busySurah === `a-${s.id}` ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : audioOk ? (
                    <>
                      <Headphones className="w-3 h-3" />
                      <span>{lang === 'bn' ? 'অডিও' : 'Audio'}</span>
                      <Trash2 className="w-3 h-3 opacity-70" />
                    </>
                  ) : (
                    <>
                      <Headphones className="w-3 h-3" />
                      <span>{lang === 'bn' ? 'অডিও' : 'Audio'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
