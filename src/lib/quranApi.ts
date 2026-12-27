import {
  BN_TRANSLATIONS,
  EN_TRANSLATIONS,
  RECITERS,
  TOTAL_QURAN_AYAHS,
  TOTAL_QURAN_JUZ,
  TOTAL_QURAN_SURAHS,
  pad3,
} from './catalog';
import { offlineDB } from './db';
import { cleanIndoPakArabic } from './bnTranslit';
import type {
  AyahData,
  AyahWord,
  IntegrityReport,
  JuzSummary,
  SurahSummary,
  TafsirEntry,
} from '../types/quran';

const QCOM_BASE = 'https://api.quran.com/api/v4';
const ALQURAN_BASE = 'https://api.alquran.cloud/v1';
const TAFSIR_BASE = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir';
const WBW_AUDIO_BASE = 'https://audio.qurancdn.com/';

function stripHtmlTags(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<sup[^>]*>.*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeQuranAudioUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) return rawUrl;
  if (rawUrl.startsWith('//')) return `https:${rawUrl}`;
  return `https://verses.quran.com/${rawUrl.replace(/^\/+/, '')}`;
}

export async function fetchAllSurahs(forceRefresh = false): Promise<SurahSummary[]> {
  if (!forceRefresh) {
    const cached = await offlineDB.getSurahIndex();
    if (cached && cached.length === TOTAL_QURAN_SURAHS) return cached;
  }

  const [bnRes, enRes] = await Promise.all([
    fetch(`${QCOM_BASE}/chapters?language=bn`),
    fetch(`${QCOM_BASE}/chapters?language=en`),
  ]);

  if (!bnRes.ok) throw new Error('Unable to load Surah index from Quran.com API.');
  const bnData = await bnRes.json();
  const enData = enRes.ok ? await enRes.json() : { chapters: [] };

  const enNameMap = new Map<number, string>();
  for (const ch of enData.chapters || []) {
    enNameMap.set(ch.id, ch.translated_name?.name || ch.name_simple);
  }

  const list: SurahSummary[] = (bnData.chapters || []).map((ch: Record<string, unknown>) => {
    const id = Number(ch.id);
    const tName = ch.translated_name as { name?: string } | undefined;
    return {
      id,
      nameArabic: String(ch.name_arabic || ''),
      nameSimple: String(ch.name_simple || ''),
      nameComplex: String(ch.name_complex || ''),
      nameEnglishMeaning: enNameMap.get(id) || String(ch.name_simple || ''),
      nameBengali: tName?.name || String(ch.name_simple || ''),
      revelationPlace: ch.revelation_place === 'madinah' ? 'madinah' : 'makkah',
      revelationOrder: Number(ch.revelation_order || 0),
      bismillahPre: Boolean(ch.bismillah_pre),
      versesCount: Number(ch.verses_count || 0),
      pages: Array.isArray(ch.pages)
        ? [Number(ch.pages[0] || 1), Number(ch.pages[1] || 1)]
        : [1, 1],
    };
  });

  if (list.length === TOTAL_QURAN_SURAHS) {
    await offlineDB.saveSurahIndex(list);
  }
  return list;
}

export async function fetchAllJuzs(forceRefresh = false): Promise<JuzSummary[]> {
  if (!forceRefresh) {
    const cached = await offlineDB.getJuzIndex();
    if (cached && cached.length === TOTAL_QURAN_JUZ) return cached;
  }

  const res = await fetch(`${QCOM_BASE}/juzs`);
  if (!res.ok) throw new Error('Unable to load Juz mappings from Quran.com API.');
  const data = await res.json();

  // Deduplicate by juz_number (Quran.com API sometimes repeats entries)
  const byNum = new Map<number, JuzSummary>();
  for (const j of data.juzs || []) {
    const num = Number(j.juz_number);
    if (num >= 1 && num <= 30 && !byNum.has(num)) {
      byNum.set(num, {
        id: num,
        juzNumber: num,
        verseMapping: (j.verse_mapping || {}) as Record<string, string>,
        firstVerseId: Number(j.first_verse_id || 1),
        lastVerseId: Number(j.last_verse_id || 1),
        versesCount: Number(j.verses_count || 0),
      });
    }
  }

  const list = Array.from(byNum.values()).sort((a, b) => a.juzNumber - b.juzNumber);
  if (list.length === TOTAL_QURAN_JUZ) {
    await offlineDB.saveJuzIndex(list);
  }
  return list;
}

async function fetchAlQuranCloudSurahText(
  surahId: number,
  edition: string
): Promise<Map<number, { text: string; globalId: number }>> {
  const res = await fetch(`${ALQURAN_BASE}/surah/${surahId}/${edition}`);
  if (!res.ok) return new Map();
  const data = await res.json();
  const map = new Map<number, { text: string; globalId: number }>();
  for (const a of data.data?.ayahs || []) {
    map.set(Number(a.numberInSurah), {
      text: String(a.text || ''),
      globalId: Number(a.number || 0),
    });
  }
  return map;
}

export async function fetchSurahAyahs(
  surahId: number,
  bnEditionId: string,
  enEditionId: string,
  forceRefresh = false
): Promise<AyahData[]> {
  const cacheKey = `${surahId}:${bnEditionId}:${enEditionId}`;
  if (!forceRefresh) {
    const cached = await offlineDB.getSurah(cacheKey);
    const hasIndopak = Boolean(cached?.ayahs[0]?.textIndopak);
    if (cached && cached.ayahs.length > 0 && (hasIndopak || !navigator.onLine)) {
      return cached.ayahs;
    }
  }

  const bnMeta = BN_TRANSLATIONS.find((e) => e.id === bnEditionId) || BN_TRANSLATIONS[0];
  const enMeta = EN_TRANSLATIONS.find((e) => e.id === enEditionId) || EN_TRANSLATIONS[0];

  const qcomTranslationIds: number[] = [];
  if (bnMeta.source === 'qurancom') qcomTranslationIds.push(Number(bnMeta.code));
  if (enMeta.source === 'qurancom') qcomTranslationIds.push(Number(enMeta.code));

  const qcomUrl = `${QCOM_BASE}/verses/by_chapter/${surahId}?fields=text_uthmani,text_uthmani_tajweed,text_indopak_nastaleeq,text_indopak,juz_number,hizb_number,ruku_number,page_number,sajdah_number&translations=${qcomTranslationIds.join(',')}&per_page=300`;

  const promises: [
    Promise<Response>,
    Promise<Map<number, { text: string; globalId: number }>>,
    Promise<Map<number, { text: string; globalId: number }>>,
    Promise<Map<number, { text: string; globalId: number }>>
  ] = [
    fetch(qcomUrl),
    fetchAlQuranCloudSurahText(surahId, 'en.transliteration'),
    bnMeta.source === 'alqurancloud'
      ? fetchAlQuranCloudSurahText(surahId, String(bnMeta.code))
      : Promise.resolve(new Map()),
    enMeta.source === 'alqurancloud'
      ? fetchAlQuranCloudSurahText(surahId, String(enMeta.code))
      : Promise.resolve(new Map()),
  ];

  const [qcomRes, translitMap, bnAlqMap, enAlqMap] = await Promise.all(promises);
  if (!qcomRes.ok) {
    // Fallback: try any cached edition of this Surah for offline continuity
    const allCached = await offlineDB.getAllCachedSurahs();
    const fallback = allCached.find((c) => c.surahId === surahId);
    if (fallback) return fallback.ayahs;
    throw new Error(`Unable to fetch Surah ${surahId}. Check your internet connection.`);
  }

  const qcomData = await qcomRes.json();
  const ayahs: AyahData[] = (qcomData.verses || []).map((v: Record<string, unknown>) => {
    const ayahNumber = Number(v.verse_number);
    const translations = (v.translations || []) as Array<{ resource_id: number; text: string }>;

    let translationBn = '';
    if (bnMeta.source === 'qurancom') {
      const hit = translations.find((tr) => Number(tr.resource_id) === Number(bnMeta.code));
      translationBn = stripHtmlTags(hit?.text || '');
    } else {
      translationBn = bnAlqMap.get(ayahNumber)?.text || '';
    }

    let translationEn = '';
    if (enMeta.source === 'qurancom') {
      const hit = translations.find((tr) => Number(tr.resource_id) === Number(enMeta.code));
      translationEn = stripHtmlTags(hit?.text || '');
    } else {
      translationEn = enAlqMap.get(ayahNumber)?.text || '';
    }

    const tr = translitMap.get(ayahNumber);

    return {
      surahId,
      ayahNumber,
      globalAyahId: Number(v.id || tr?.globalId || 0),
      verseKey: String(v.verse_key || `${surahId}:${ayahNumber}`),
      textUthmani: String(v.text_uthmani || ''),
      textIndopak: cleanIndoPakArabic(String(v.text_indopak_nastaleeq || v.text_indopak || v.text_uthmani || '')),
      textTajweed: v.text_uthmani_tajweed ? String(v.text_uthmani_tajweed) : undefined,
      translationBn,
      translationEn,
      transliterationEn: stripHtmlTags(tr?.text || ''),
      juzNumber: Number(v.juz_number || 1),
      hizbNumber: Number(v.hizb_number || 1),
      rukuNumber: Number(v.ruku_number || 1),
      pageNumber: Number(v.page_number || 1),
      sajdahNumber: v.sajdah_number != null ? Number(v.sajdah_number) : null,
      bnEditionId: bnMeta.id,
      enEditionId: enMeta.id,
    };
  });

  await offlineDB.saveSurah(cacheKey, {
    surahId,
    bnEditionId: bnMeta.id,
    enEditionId: enMeta.id,
    fetchedAt: Date.now(),
    ayahs,
  });

  return ayahs;
}

export async function fetchSurahAudioMap(
  surahId: number,
  reciterId: number
): Promise<Map<number, string>> {
  const res = await fetch(`${QCOM_BASE}/verses/by_chapter/${surahId}?audio=${reciterId}&per_page=300`);
  const map = new Map<number, string>();
  if (!res.ok) return map;
  const data = await res.json();
  for (const v of data.verses || []) {
    const url = v.audio?.url ? normalizeQuranAudioUrl(String(v.audio.url)) : '';
    if (url) map.set(Number(v.verse_number), url);
  }
  return map;
}

export async function fetchFullSurahAudioUrl(
  surahId: number,
  reciterId: number
): Promise<string | null> {
  try {
    const res = await fetch(`${QCOM_BASE}/chapter_recitations/${reciterId}/${surahId}`);
    if (res.ok) {
      const data = await res.json();
      if (data.audio_file?.audio_url) return String(data.audio_file.audio_url);
    }
  } catch {
    // fallback below
  }
  // Fallback for Alafasy on Islamic Network CDN
  if (reciterId === 7) {
    return `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${surahId}.mp3`;
  }
  return null;
}

export async function fetchSurahWords(
  surahId: number,
  forceRefresh = false
): Promise<Record<string, AyahWord[]>> {
  if (!forceRefresh) {
    const cached = await offlineDB.getWords(surahId);
    if (cached && Object.keys(cached.byVerseKey).length > 0) return cached.byVerseKey;
  }

  const [bnRes, enRes] = await Promise.all([
    fetch(
      `${QCOM_BASE}/verses/by_chapter/${surahId}?words=true&word_fields=text_uthmani,transliteration&language=bn&per_page=300`
    ),
    fetch(
      `${QCOM_BASE}/verses/by_chapter/${surahId}?words=true&word_fields=text_uthmani&language=en&per_page=300`
    ),
  ]);

  if (!bnRes.ok) {
    throw new Error(`Unable to load word-by-word data for Surah ${surahId}.`);
  }

  const bnJson = await bnRes.json();
  const enJson = enRes.ok ? await enRes.json() : { verses: [] };

  const enLookup = new Map<string, string>();
  for (const v of enJson.verses || []) {
    for (const w of v.words || []) {
      enLookup.set(`${v.verse_key}:${w.position}`, String(w.translation?.text || ''));
    }
  }

  const byVerseKey: Record<string, AyahWord[]> = {};
  for (const v of bnJson.verses || []) {
    const verseKey = String(v.verse_key);
    byVerseKey[verseKey] = (v.words || []).map((w: Record<string, unknown>) => {
      const pos = Number(w.position || 0);
      const audioRaw = w.audio_url ? String(w.audio_url) : '';
      const translation = w.translation as { text?: string } | undefined;
      const translit = w.transliteration as { text?: string } | undefined;
      return {
        id: Number(w.id || pos),
        position: pos,
        textUthmani: String(w.text_uthmani || w.text || ''),
        charType: w.char_type_name === 'end' ? 'end' : 'word',
        meaningBn: String(translation?.text || ''),
        meaningEn: enLookup.get(`${verseKey}:${pos}`) || '',
        transliteration: String(translit?.text || ''),
        audioUrl: audioRaw ? `${WBW_AUDIO_BASE}${audioRaw.replace(/^\/+/, '')}` : null,
      };
    });
  }

  await offlineDB.saveWords({
    surahId,
    fetchedAt: Date.now(),
    byVerseKey,
  });

  return byVerseKey;
}

export async function fetchSurahTafsir(
  slug: string,
  surahId: number,
  forceRefresh = false
): Promise<TafsirEntry[]> {
  const key = `${slug}:${surahId}`;
  if (!forceRefresh) {
    const cached = await offlineDB.getTafsir(key);
    if (cached && cached.entries.length > 0) return cached.entries;
  }

  const res = await fetch(`${TAFSIR_BASE}/${slug}/${surahId}.json`);
  if (!res.ok) {
    throw new Error('This Tafsir is unavailable for the selected Surah right now.');
  }
  const raw = await res.json();
  const list = Array.isArray(raw) ? raw : Array.isArray(raw.ayahs) ? raw.ayahs : [];
  const entries: TafsirEntry[] = list
    .map((item: Record<string, unknown>) => ({
      ayah: Number(item.ayah || 0),
      surah: Number(item.surah || surahId),
      text: String(item.text || '').trim(),
    }))
    .filter((e: TafsirEntry) => e.ayah > 0 && e.text.length > 0)
    .sort((a: TafsirEntry, b: TafsirEntry) => a.ayah - b.ayah);

  await offlineDB.saveTafsir({
    key,
    slug,
    surahId,
    fetchedAt: Date.now(),
    entries,
  });

  return entries;
}

async function fetchAlQuranCloudPageText(
  pageNumber: number,
  edition: string
): Promise<Map<string, string>> {
  try {
    const res = await fetch(`${ALQURAN_BASE}/page/${pageNumber}/${edition}`);
    if (!res.ok) return new Map();
    const data = await res.json();
    const map = new Map<string, string>();
    for (const a of data.data?.ayahs || []) {
      const key = `${a.surah?.number}:${a.numberInSurah}`;
      map.set(key, String(a.text || ''));
    }
    return map;
  } catch {
    return new Map();
  }
}

export async function fetchMushafPage(
  pageNumber: number,
  bnEditionId: string,
  enEditionId: string
): Promise<AyahData[]> {
  const bnMeta = BN_TRANSLATIONS.find((e) => e.id === bnEditionId) || BN_TRANSLATIONS[0];
  const enMeta = EN_TRANSLATIONS.find((e) => e.id === enEditionId) || EN_TRANSLATIONS[0];
  const ids: number[] = [];
  if (bnMeta.source === 'qurancom') ids.push(Number(bnMeta.code));
  if (enMeta.source === 'qurancom') ids.push(Number(enMeta.code));

  const [res, bnAlqMap, enAlqMap, translitMap] = await Promise.all([
    fetch(
      `${QCOM_BASE}/verses/by_page/${pageNumber}?fields=text_uthmani,text_indopak_nastaleeq,text_indopak,juz_number,hizb_number,ruku_number,page_number,sajdah_number&translations=${ids.join(',')}&per_page=100`
    ),
    bnMeta.source === 'alqurancloud'
      ? fetchAlQuranCloudPageText(pageNumber, String(bnMeta.code))
      : Promise.resolve(new Map<string, string>()),
    enMeta.source === 'alqurancloud'
      ? fetchAlQuranCloudPageText(pageNumber, String(enMeta.code))
      : Promise.resolve(new Map<string, string>()),
    fetchAlQuranCloudPageText(pageNumber, 'en.transliteration'),
  ]);
  if (!res.ok) throw new Error(`Unable to load Mushaf page ${pageNumber}.`);
  const data = await res.json();

  return (data.verses || []).map((v: Record<string, unknown>) => {
    const verseKey = String(v.verse_key || '1:1');
    const [s, a] = verseKey.split(':').map(Number);
    const translations = (v.translations || []) as Array<{ resource_id: number; text: string }>;
    const bnText =
      bnMeta.source === 'qurancom'
        ? stripHtmlTags(translations.find((tr) => Number(tr.resource_id) === Number(bnMeta.code))?.text || '')
        : bnAlqMap.get(verseKey) || '';
    const enText =
      enMeta.source === 'qurancom'
        ? stripHtmlTags(translations.find((tr) => Number(tr.resource_id) === Number(enMeta.code))?.text || '')
        : enAlqMap.get(verseKey) || '';

    return {
      surahId: s,
      ayahNumber: a,
      globalAyahId: Number(v.id || 0),
      verseKey,
      textUthmani: String(v.text_uthmani || ''),
      textIndopak: cleanIndoPakArabic(String(v.text_indopak_nastaleeq || v.text_indopak || v.text_uthmani || '')),
      translationBn: bnText,
      translationEn: enText,
      transliterationEn: stripHtmlTags(translitMap.get(verseKey) || ''),
      juzNumber: Number(v.juz_number || 1),
      hizbNumber: Number(v.hizb_number || 1),
      rukuNumber: Number(v.ruku_number || 1),
      pageNumber: Number(v.page_number || pageNumber),
      sajdahNumber: v.sajdah_number != null ? Number(v.sajdah_number) : null,
      bnEditionId: bnMeta.id,
      enEditionId: enMeta.id,
    };
  });
}

export interface SearchMatch {
  verseKey: string;
  surahId: number;
  ayahNumber: number;
  text: string;
  edition: string;
  source: 'online' | 'offline';
}

export async function searchQuranVerses(
  query: string,
  scope: 'all' | 'bn' | 'en' | 'ar'
): Promise<SearchMatch[]> {
  const q = query.trim();
  if (!q) return [];

  const editions =
    scope === 'bn'
      ? ['bn.bengali']
      : scope === 'en'
      ? ['en.sahih']
      : scope === 'ar'
      ? ['quran-simple-clean']
      : ['bn.bengali', 'en.sahih'];

  try {
    const results = await Promise.all(
      editions.map(async (ed) => {
        const res = await fetch(`${ALQURAN_BASE}/search/${encodeURIComponent(q)}/all/${ed}`);
        if (!res.ok) return [] as SearchMatch[];
        const data = await res.json();
        const matches = (data.data?.matches || []) as Array<{
          numberInSurah: number;
          text: string;
          surah?: { number: number };
        }>;
        return matches.slice(0, 30).map((m) => ({
          verseKey: `${m.surah?.number || 1}:${m.numberInSurah}`,
          surahId: Number(m.surah?.number || 1),
          ayahNumber: Number(m.numberInSurah || 1),
          text: String(m.text || ''),
          edition: ed,
          source: 'online' as const,
        }));
      })
    );
    const merged = results.flat();
    // Deduplicate by verseKey
    const seen = new Set<string>();
    return merged.filter((m) => {
      if (seen.has(m.verseKey)) return false;
      seen.add(m.verseKey);
      return true;
    });
  } catch {
    // Offline search across cached Surahs in IndexedDB
    const cached = await offlineDB.getAllCachedSurahs();
    const ql = q.toLowerCase();
    const hits: SearchMatch[] = [];
    for (const rec of cached) {
      for (const a of rec.ayahs) {
        const hitAr =
          (scope === 'ar' || scope === 'all') &&
          (a.textUthmani.includes(q) || (a.textIndopak || '').includes(q));
        const hitBn = (scope === 'bn' || scope === 'all') && a.translationBn.toLowerCase().includes(ql);
        const hitEn = (scope === 'en' || scope === 'all') && a.translationEn.toLowerCase().includes(ql);
        if (hitAr || hitBn || hitEn) {
          const hitIndoPak = hitAr && !a.textUthmani.includes(q) && Boolean(a.textIndopak);
          hits.push({
            verseKey: a.verseKey,
            surahId: a.surahId,
            ayahNumber: a.ayahNumber,
            text: hitBn
              ? a.translationBn
              : hitEn
              ? a.translationEn
              : hitIndoPak
              ? a.textIndopak || a.textUthmani
              : a.textUthmani,
            edition: hitBn ? a.bnEditionId : hitEn ? a.enEditionId : 'quran-uthmani',
            source: 'offline',
          });
        }
        if (hits.length >= 40) return hits;
      }
    }
    return hits;
  }
}

export async function runIntegrityVerification(
  surahs: SurahSummary[],
  juzs: JuzSummary[]
): Promise<IntegrityReport> {
  const seen = new Set<number>();
  const duplicates: number[] = [];
  let sum = 0;

  for (const s of surahs) {
    if (seen.has(s.id)) duplicates.push(s.id);
    seen.add(s.id);
    sum += s.versesCount;
  }

  const missing: number[] = [];
  for (let i = 1; i <= TOTAL_QURAN_SURAHS; i++) {
    if (!seen.has(i)) missing.push(i);
  }

  const cachedSurahs = await offlineDB.getAllCachedSurahs();
  const alignmentErrors: string[] = [];
  const surahMap = new Map(surahs.map((s) => [s.id, s]));

  for (const s of surahs) {
    if (s.id === 9 && s.bismillahPre) {
      alignmentErrors.push('Surah 9 (At-Tawbah) should not have bismillahPre=true');
    }
    if (s.id !== 9 && !s.bismillahPre) {
      alignmentErrors.push(`Surah ${s.id} is missing bismillahPre=true`);
    }
    if (s.id === 1 && s.versesCount !== 7) {
      alignmentErrors.push(`Surah 1 (Al-Fatihah): expected 7 verses, found ${s.versesCount}`);
    }
  }

  for (const rec of cachedSurahs) {
    const meta = surahMap.get(rec.surahId);
    if (meta && rec.ayahs.length !== meta.versesCount) {
      alignmentErrors.push(
        `Surah ${rec.surahId}: cached ${rec.ayahs.length} ayahs, expected ${meta.versesCount}`
      );
    }
    const verseNums = new Set<number>();
    for (const a of rec.ayahs) {
      if (verseNums.has(a.ayahNumber)) {
        alignmentErrors.push(`Surah ${rec.surahId}: duplicate ayah ${a.ayahNumber}`);
      }
      verseNums.add(a.ayahNumber);
      if (!a.textUthmani.trim()) {
        alignmentErrors.push(`Surah ${rec.surahId}:${a.ayahNumber}: empty Arabic text`);
      }
    }
  }

  const passed =
    surahs.length === TOTAL_QURAN_SURAHS &&
    juzs.length === TOTAL_QURAN_JUZ &&
    sum === TOTAL_QURAN_AYAHS &&
    missing.length === 0 &&
    duplicates.length === 0 &&
    alignmentErrors.length === 0;

  return {
    checkedAt: Date.now(),
    surahCount: surahs.length,
    juzCount: juzs.length,
    totalAyahsSum: sum,
    expectedAyahs: TOTAL_QURAN_AYAHS,
    missingSurahIds: missing,
    duplicateSurahIds: duplicates,
    cachedSurahsCount: cachedSurahs.length,
    alignmentErrors,
    passed,
  };
}

const AUDIO_CACHE_MAP_KEY = 'qm_cached_audio_map_v1';

export function getCachedAudioMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(AUDIO_CACHE_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export async function cacheAudioForSurah(surahId: number, reciterId: number): Promise<boolean> {
  const url = await fetchFullSurahAudioUrl(surahId, reciterId);
  if (!url) return false;
  try {
    const cache = await caches.open('quran-majid-audio-v1');
    const res = await fetch(url);
    if (!res.ok) return false;
    await cache.put(url, res);
    try {
      const map = getCachedAudioMap();
      map[`${reciterId}:${surahId}`] = url;
      localStorage.setItem(AUDIO_CACHE_MAP_KEY, JSON.stringify(map));
    } catch {
      // ignore quota/private-mode storage failure
    }
    return true;
  } catch {
    return false;
  }
}

export async function getCachedAudioUrls(): Promise<string[]> {
  try {
    const cache = await caches.open('quran-majid-audio-v1');
    const keys = await cache.keys();
    return keys.map((k) => k.url);
  } catch {
    return [];
  }
}

export async function removeCachedAudioForSurah(
  surahId: number,
  reciterId: number
): Promise<boolean> {
  try {
    const map = getCachedAudioMap();
    const key = `${reciterId}:${surahId}`;
    const url = map[key];
    const cache = await caches.open('quran-majid-audio-v1');
    if (url) await cache.delete(url);
    delete map[key];
    localStorage.setItem(AUDIO_CACHE_MAP_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export async function clearAllCachedAudio(): Promise<void> {
  try {
    await caches.delete('quran-majid-audio-v1');
    localStorage.removeItem(AUDIO_CACHE_MAP_KEY);
  } catch {
    // ignore
  }
}

export async function estimateCachedAudioMB(): Promise<number> {
  try {
    const cache = await caches.open('quran-majid-audio-v1');
    const keys = await cache.keys();
    let bytes = 0;
    for (const req of keys) {
      const res = await cache.match(req);
      if (res) {
        const len = res.headers.get('content-length');
        if (len) bytes += Number(len);
        else {
          const buf = await res.clone().arrayBuffer();
          bytes += buf.byteLength;
        }
      }
    }
    return Math.round((bytes / (1024 * 1024)) * 100) / 100;
  } catch {
    return 0;
  }
}

export function buildDirectAyahAudioFallback(
  surahId: number,
  ayahNumber: number,
  reciterId = 7
): string {
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  const file = `${pad3(surahId)}${pad3(ayahNumber)}.mp3`;
  if (reciter.id === 6) {
    return `https://mirrors.quranicaudio.com/everyayah/${reciter.audioBaseHint}/${file}`;
  }
  return `https://verses.quran.com/${reciter.audioBaseHint}/${file}`;
}
