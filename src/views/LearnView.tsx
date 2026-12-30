import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Heart,
  Loader2,
  ScrollText,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  TAFSIR_EDITIONS,
  formatNumber,
  getArabicFontClass,
  getDisplayArabicText,
  getDisplayAyahInfo,
} from '../lib/catalog';
import { t } from '../lib/i18n';
import { getBengaliPronunciation, latinTranslitToBengali } from '../lib/bnTranslit';
import {
  fetchSurahAyahs,
  fetchSurahTafsir,
  fetchSurahWords,
} from '../lib/quranApi';
import type { AyahData, AyahWord, TafsirEntry } from '../types/quran';
import { CornerArabesque, IslamicDivider } from '../components/Ornaments';
import { VocabPractice, type PracticeWord } from '../components/VocabPractice';

export const LearnView: React.FC = () => {
  const {
    surahs,
    learnTarget,
    settings,
    updateSettings,
    bnTranslitMap,
    favoriteWords,
    toggleFavoriteWord,
    isFavoriteWord,
    playWordAudio,
    playAyah,
    openSurah,
  } = useApp();

  const lang = settings.uiLanguage;
  const tr = t(lang);
  const [subTab, setSubTab] = useState<'wbw' | 'tafsir' | 'vocab' | 'practice'>(learnTarget.mode || 'wbw');
  const [practiceSource, setPracticeSource] = useState<'saved' | 'surah'>('saved');
  const [surahId, setSurahId] = useState<number>(learnTarget.surahId || 1);
  const [ayahNum, setAyahNum] = useState<number>(learnTarget.ayahNumber || 1);

  const [ayahs, setAyahs] = useState<AyahData[]>([]);
  const [wordsByKey, setWordsByKey] = useState<Record<string, AyahWord[]>>({});
  const [tafsirEntries, setTafsirEntries] = useState<TafsirEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (learnTarget.ts > 0) {
      setSubTab(learnTarget.mode);
      setSurahId(learnTarget.surahId);
      setAyahNum(learnTarget.ayahNumber || 1);
    }
  }, [learnTarget.ts, learnTarget.mode, learnTarget.surahId, learnTarget.ayahNumber]);

  const activeSurah = useMemo(() => surahs.find((s) => s.id === surahId), [surahs, surahId]);
  const activeTafsir = useMemo(
    () => TAFSIR_EDITIONS.find((e) => e.slug === settings.tafsirSlug) || TAFSIR_EDITIONS[0],
    [settings.tafsirSlug]
  );

  // Load verses + word-by-word or Tafsir depending on active tab
  useEffect(() => {
    if (subTab === 'vocab') return;
    let alive = true;
    setLoading(true);
    setError(null);

    const load = async () => {
      try {
        const ayahList = await fetchSurahAyahs(surahId, settings.bnEditionId, settings.enEditionId);
        if (!alive) return;
        setAyahs(ayahList);
        if (ayahNum > ayahList.length) setAyahNum(1);

        if (subTab === 'wbw' || (subTab === 'practice' && practiceSource === 'surah')) {
          const wm = await fetchSurahWords(surahId);
          if (alive) setWordsByKey(wm);
        } else if (subTab === 'tafsir') {
          const entries = await fetchSurahTafsir(settings.tafsirSlug, surahId);
          if (alive) setTafsirEntries(entries);
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'Unable to load study data.');
      } finally {
        if (alive) setLoading(false);
      }
    };

    load();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab, practiceSource, surahId, settings.bnEditionId, settings.enEditionId, settings.tafsirSlug]);

  const currentAyah = ayahs.find((a) => a.ayahNumber === ayahNum) || ayahs[0];
  const currentWords = currentAyah ? (wordsByKey[currentAyah.verseKey] || []).filter((w) => w.charType === 'word') : [];
  const currentTafsir = tafsirEntries.find((t) => t.ayah === ayahNum);
  const arabicFontClass = getArabicFontClass(settings.arabicFont);

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--qm-primary)]">
            {lang === 'bn' ? 'অধ্যয়ন ও অনুধাবন' : lang === 'ar' ? 'الدراسة والتدبر' : 'Study & Understanding'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--qm-ink)] mt-0.5">
            {lang === 'bn'
              ? 'শব্দে শব্দে অর্থ ও তাফসীর'
              : lang === 'ar'
              ? 'معاني الكلمات والتفسير'
              : 'Word-by-Word & Tafsir'}
          </h1>
          <p className="text-xs text-[var(--qm-ink-muted)] mt-1">
            {lang === 'bn'
              ? 'যাচাইকৃত শব্দার্থ ও নির্ভরযোগ্য তাফসীর — মূল কুরআনের পাঠ থেকে আলাদাভাবে প্রদর্শিত।'
              : lang === 'ar'
              ? 'معاني كلمات موثقة وتفسير معتمد مفصول بوضوح عن نص القرآن.'
              : 'Verified Quran.com word meanings & classical scholarly Tafsir — clearly separated from Quran text.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg w-fit">
          {(
            [
              ['wbw', tr.wordByWord],
              ['tafsir', lang === 'bn' ? 'তাফসীর অধ্যয়ন' : lang === 'ar' ? 'التفسير' : 'Tafsir Study'],
              ['vocab', `${lang === 'bn' ? 'সংরক্ষিত শব্দ' : lang === 'ar' ? 'كلمات محفوظة' : 'Saved Words'} (${formatNumber(favoriteWords.length, lang)})`],
              ['practice', lang === 'bn' ? 'ফ্ল্যাশকার্ড ও কুইজ' : lang === 'ar' ? 'اختبار وبطاقات' : 'Flashcards & Quiz'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                setSubTab(id);
                if (id === 'practice' && favoriteWords.length < 4) setPracticeSource('surah');
              }}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                subTab === id
                  ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                  : 'text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Surah / Ayah Selector (for WBW, Tafsir & Surah Quiz) */}
      {subTab !== 'vocab' && (subTab !== 'practice' || practiceSource === 'surah') && (
        <div className="rounded-xl qm-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label className="text-[11px] font-medium text-[var(--qm-ink-muted)] block mb-1">
              {lang === 'bn' ? 'সূরা নির্বাচন করুন' : lang === 'ar' ? 'اختر السورة' : 'Select Surah'}
            </label>
            <select
              value={surahId}
              onChange={(e) => {
                setSurahId(Number(e.target.value));
                setAyahNum(1);
              }}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-sm text-[var(--qm-ink)]"
            >
              {surahs.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatNumber(s.id, lang)}. {lang === 'bn' ? `${s.nameBengali} (${s.nameSimple})` : `${s.nameSimple} (${s.nameBengali})`}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-32">
            <label className="text-[11px] font-medium text-[var(--qm-ink-muted)] block mb-1">
              {lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'الآية' : 'Ayah'}
            </label>
            <select
              value={ayahNum}
              onChange={(e) => setAyahNum(Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-sm tabular-nums text-[var(--qm-ink)]"
            >
              {Array.from({ length: activeSurah?.versesCount || 7 }, (_, i) => i + 1).map((n) => {
                const info = getDisplayAyahInfo(surahId, n);
                return (
                  <option key={n} value={n}>
                    {info.isOpeningBismillah
                      ? tr.bismillahLabel
                      : `${lang === 'bn' ? 'আয়াত' : lang === 'ar' ? 'الآية' : 'Ayah'} ${formatNumber(info.label, lang)}`}
                  </option>
                );
              })}
            </select>
          </div>

          {subTab === 'tafsir' && (
            <div className="flex-1">
              <label className="text-[11px] font-medium text-[var(--qm-ink-muted)] block mb-1">
                {lang === 'bn' ? 'তাফসীর সংস্করণ ও লেখক' : lang === 'ar' ? 'طبعة التفسير والمؤلف' : 'Tafsir Edition & Author'}
              </label>
              <select
                value={settings.tafsirSlug}
                onChange={(e) => updateSettings({ tafsirSlug: e.target.value })}
                className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-2 text-sm text-[var(--qm-ink)]"
              >
                <optgroup label="Bengali Tafsir (বাংলা)">
                  {TAFSIR_EDITIONS.filter((t) => t.language === 'bn').map((ed) => (
                    <option key={ed.slug} value={ed.slug}>
                      {ed.nameLocal} — {ed.author}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="English Tafsir & Revelation Context">
                  {TAFSIR_EDITIONS.filter((t) => t.language === 'en').map((ed) => (
                    <option key={ed.slug} value={ed.slug}>
                      {ed.name} — {ed.author}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          )}
        </div>
      )}

      {/* Loading & Error */}
      {loading && subTab !== 'vocab' && (
        <div className="py-16 flex flex-col items-center gap-2 text-sm text-[var(--qm-ink-muted)]">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--qm-primary)]" />
          {lang === 'bn'
            ? subTab === 'wbw'
              ? 'যাচাইকৃত শব্দে শব্দে অর্থ লোড হচ্ছে…'
              : 'যাচাইকৃত তাফসীর লোড হচ্ছে…'
            : lang === 'ar'
            ? subTab === 'wbw'
              ? 'جارٍ تحميل معاني الكلمات…'
              : 'جارٍ تحميل التفسير…'
            : `Loading verified ${subTab === 'wbw' ? 'word-by-word meanings' : 'Tafsir commentary'}…`}
        </div>
      )}

      {error && !loading && subTab !== 'vocab' && (
        <div className="rounded-xl qm-card p-6 text-center text-sm text-[var(--qm-ink-muted)]">
          {error}
        </div>
      )}

      {/* WORD-BY-WORD TAB */}
      {subTab === 'wbw' && !loading && !error && currentAyah && (
        <div className="space-y-6">
          {/* Full Ayah Context — Illuminated Folio Frame */}
          <div className="rounded-2xl qm-folio-frame qm-pattern-subtle p-6 sm:p-8 space-y-4">
            <CornerArabesque position="tl" />
            <CornerArabesque position="tr" />
            <CornerArabesque position="bl" />
            <CornerArabesque position="br" />
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[var(--qm-gold)] tabular-nums">
                  {lang === 'bn' ? activeSurah?.nameBengali : lang === 'ar' ? activeSurah?.nameArabic : activeSurah?.nameSimple} · {formatNumber(getDisplayAyahInfo(currentAyah.surahId, currentAyah.ayahNumber).verseKeyLabel, lang)}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => playAyah(currentAyah.surahId, currentAyah.ayahNumber)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-medium cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />{' '}
                    {lang === 'bn' ? 'আয়াত শুনুন' : lang === 'ar' ? 'استماع للآية' : 'Play Ayah'}
                  </button>
                  <button
                    onClick={() => openSurah(currentAyah.surahId, currentAyah.ayahNumber)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-surface)] text-xs text-[var(--qm-ink)] hover:border-[var(--qm-gold-line)] cursor-pointer"
                  >
                    {lang === 'bn' ? 'রিডার' : lang === 'ar' ? 'المصحف' : 'Reader'} <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <p className={`arabic-text ${arabicFontClass} text-3xl sm:text-4xl text-right leading-[2.35] text-[var(--qm-ink)]`} lang="ar">
                {getDisplayArabicText(currentAyah, settings.arabicFont)}
              </p>
              {settings.showTransliteration && (
                <p className="font-bengali text-sm text-[var(--qm-primary)] leading-relaxed">
                  উচ্চারণ:{' '}
                  {getBengaliPronunciation(
                    currentAyah.verseKey,
                    getDisplayArabicText(currentAyah, settings.arabicFont),
                    bnTranslitMap
                  ).text}
                </p>
              )}
              <IslamicDivider />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <p className="font-bengali text-[var(--qm-ink)] leading-relaxed">{currentAyah.translationBn}</p>
                <p className="text-[var(--qm-ink-muted)] leading-relaxed">{currentAyah.translationEn}</p>
              </div>
            </div>
          </div>

          {/* Interactive Word Grid (RTL flow matching Arabic reading order) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[var(--qm-ink)]">
                {lang === 'bn'
                  ? `শব্দে শব্দে বিশ্লেষণ (${formatNumber(currentWords.length, lang)}টি শব্দ)`
                  : lang === 'ar'
                  ? `تحليل الكلمات (${formatNumber(currentWords.length, lang)} كلمة)`
                  : `Word-by-Word Breakdown (${currentWords.length} words)`}
              </h2>
              <p className="text-xs text-[var(--qm-ink-muted)]">
                {lang === 'bn'
                  ? 'শব্দ শুনতে স্পিকারে চাপুন · সংরক্ষণ করতে হার্ট আইকন'
                  : lang === 'ar'
                  ? 'اضغط للسماع · أو القلب للحفظ'
                  : 'Tap speaker to hear word · Heart to save'}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3" dir="rtl">
              {currentWords.map((w) => {
                const favId = `${currentAyah.verseKey}:${w.position}`;
                const saved = isFavoriteWord(favId);
                return (
                  <div
                    key={w.id}
                    className="rounded-xl qm-card qm-card-interactive p-4 flex flex-col items-center text-center justify-between gap-2"
                  >
                    <div className="w-full flex items-center justify-between" dir="ltr">
                      <button
                        onClick={() =>
                          toggleFavoriteWord({
                            id: favId,
                            verseKey: currentAyah.verseKey,
                            surahId: currentAyah.surahId,
                            ayahNumber: currentAyah.ayahNumber,
                            textUthmani: w.textUthmani,
                            meaningBn: w.meaningBn,
                            meaningEn: w.meaningEn,
                            transliteration: w.transliteration,
                            audioUrl: w.audioUrl,
                          })
                        }
                        className={`p-1 rounded hover:bg-[var(--qm-surface-alt)] cursor-pointer ${
                          saved ? 'text-[var(--qm-gold)]' : 'text-[var(--qm-ink-muted)]'
                        }`}
                        aria-label="Save word"
                      >
                        <Heart className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
                      </button>
                      {w.audioUrl && (
                        <button
                          onClick={() => playWordAudio(w.audioUrl)}
                          className="p-1 rounded text-[var(--qm-primary)] hover:bg-[var(--qm-primary-soft)] cursor-pointer"
                          aria-label={`Play pronunciation of ${w.transliteration}`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => playWordAudio(w.audioUrl)}
                      className={`arabic-text ${arabicFontClass} text-3xl text-[var(--qm-ink)] leading-relaxed cursor-pointer hover:text-[var(--qm-primary)] transition-colors`}
                      lang="ar"
                    >
                      {w.textUthmani}
                    </button>

                    <div className="space-y-0.5" dir="ltr">
                      {w.transliteration && (
                        <p className="font-bengali text-[11px] font-medium text-[var(--qm-primary)]">
                          {latinTranslitToBengali(w.transliteration)}
                        </p>
                      )}
                      {w.meaningBn && (
                        <p className="font-bengali text-xs font-medium text-[var(--qm-ink)]">
                          {w.meaningBn}
                        </p>
                      )}
                      {w.meaningEn && (
                        <p className="text-[11px] text-[var(--qm-ink-muted)]">{w.meaningEn}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAFSIR & ISLAMIC STUDY TAB */}
      {subTab === 'tafsir' && !loading && !error && currentAyah && (
        <div className="space-y-6">
          {/* Clearly Distinguished Verbatim Quranic Verse Panel */}
          <div className="rounded-2xl qm-folio-frame qm-pattern-subtle p-6 sm:p-8 space-y-4">
            <CornerArabesque position="tl" />
            <CornerArabesque position="tr" />
            <CornerArabesque position="bl" />
            <CornerArabesque position="br" />
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--qm-ink-muted)]">
                <span className="font-semibold text-[var(--qm-gold)] tabular-nums">
                  {lang === 'bn'
                    ? `কুরআন পাঠ · ${activeSurah?.nameBengali || ''}`
                    : lang === 'ar'
                    ? `النص القرآني · ${activeSurah?.nameArabic || ''}`
                    : `Quran Text · ${activeSurah?.nameSimple || ''}`}{' '}
                  ({formatNumber(getDisplayAyahInfo(currentAyah.surahId, currentAyah.ayahNumber).verseKeyLabel, lang)})
                </span>
                <button
                  onClick={() => openSurah(currentAyah.surahId, currentAyah.ayahNumber)}
                  className="inline-flex items-center gap-1 text-[var(--qm-primary)] hover:underline cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />{' '}
                  {lang === 'bn' ? 'রিডারে খুলুন' : lang === 'ar' ? 'فتح في المصحف' : 'Open in Reader'}
                </button>
              </div>
              <p className={`arabic-text ${arabicFontClass} text-3xl sm:text-4xl text-right leading-[2.35] text-[var(--qm-ink)]`} lang="ar">
                {getDisplayArabicText(currentAyah, settings.arabicFont)}
              </p>
              {settings.showTransliteration && (
                <div className="qm-pronunciation-box px-3.5 py-2.5">
                  <p className="font-bengali text-sm text-[var(--qm-primary)] leading-relaxed">
                    <span className="text-[11px] font-semibold tracking-wide text-[var(--qm-gold)] mr-1.5">
                      উচ্চারণ:
                    </span>
                    {getBengaliPronunciation(
                      currentAyah.verseKey,
                      getDisplayArabicText(currentAyah, settings.arabicFont),
                      bnTranslitMap
                    ).text}
                  </p>
                </div>
              )}
              <IslamicDivider />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-[11px] text-[var(--qm-gold)] font-medium mb-1">
                    {lang === 'bn' ? 'বাংলা অনুবাদ' : lang === 'ar' ? 'الترجمة البنغالية' : 'Bengali Translation'}
                  </p>
                  <p className="font-bengali text-[var(--qm-ink)] leading-relaxed">
                    {currentAyah.translationBn}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--qm-gold)] font-medium mb-1">
                    {lang === 'bn' ? 'ইংরেজি অনুবাদ' : lang === 'ar' ? 'الترجمة الإنجليزية' : 'English Translation'}
                  </p>
                  <p className="text-[var(--qm-ink-muted)] leading-relaxed">
                    {currentAyah.translationEn}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Scholarly Tafsir Commentary Panel */}
          <article className="rounded-2xl border border-[var(--qm-border-strong)] bg-[var(--qm-surface-alt)]/55 p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-[var(--qm-border)]">
              <div>
                <p className="text-xs font-medium text-[var(--qm-gold)] inline-flex items-center gap-1.5">
                  <ScrollText className="w-3.5 h-3.5" />
                  {activeTafsir.category === 'revelation'
                    ? lang === 'bn' ? 'শানে নুযুল (নাযিলের প্রেক্ষাপট)' : lang === 'ar' ? 'أسباب النزول' : 'Revelation Context (Asbab al-Nuzul)'
                    : lang === 'bn' ? 'প্রামাণিক তাফসীর ব্যাখ্যা' : lang === 'ar' ? 'تفسير علمي موثق' : 'Scholarly Tafsir Commentary'}
                </p>
                <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)] mt-0.5">
                  {activeTafsir.language === 'bn' ? activeTafsir.nameLocal : activeTafsir.name}
                </h2>
                <p className="text-xs text-[var(--qm-ink-muted)]">
                  {lang === 'bn' ? 'লেখক / প্রকাশক' : lang === 'ar' ? 'المؤلف / الناشر' : 'Author / Publisher'}: {activeTafsir.author} · {lang === 'bn' ? 'সূত্র' : 'Source'}: spa5k/tafsir_api
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={ayahNum <= 1}
                  onClick={() => setAyahNum((n) => Math.max(1, n - 1))}
                  className="px-3 py-1.5 rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-surface)] text-xs disabled:opacity-40 cursor-pointer"
                >
                  {lang === 'bn' ? 'পূর্ববর্তী আয়াত' : lang === 'ar' ? 'الآية السابقة' : 'Prev Ayah'}
                </button>
                <button
                  disabled={ayahNum >= (activeSurah?.versesCount || 1)}
                  onClick={() => setAyahNum((n) => n + 1)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs disabled:opacity-40 cursor-pointer"
                >
                  {lang === 'bn' ? 'পরবর্তী আয়াত' : lang === 'ar' ? 'الآية التالية' : 'Next Ayah'}
                </button>
              </div>
            </div>

            {currentTafsir ? (
              <div
                className={`whitespace-pre-line leading-relaxed max-w-prose text-[var(--qm-ink)] ${
                  activeTafsir.language === 'bn' ? 'font-bengali text-base' : 'text-[15px]'
                }`}
              >
                {currentTafsir.text}
              </div>
            ) : (
              <p className="text-sm text-[var(--qm-ink-muted)] leading-relaxed">
                {lang === 'bn'
                  ? `এই সংস্করণে আয়াত ${formatNumber(ayahNum, lang)}-এর জন্য আলাদা তাফসীর নেই (অনেক তাফসীরে পাশাপাশি কয়েকটি আয়াত একত্রে আলোচনা করা হয়)। পাশের আয়াত দেখুন অথবা অন্য তাফসীর নির্বাচন করুন।`
                  : lang === 'ar'
                  ? `لا يوجد تفسير منفصل للآية ${formatNumber(ayahNum, lang)} في هذه الطبعة. جرب آية مجاورة أو اختر تفسيرًا آخر.`
                  : `This edition does not contain a separate entry for Ayah ${ayahNum} (classical Tafsirs sometimes group commentary on consecutive verses). Check an adjacent Ayah or switch to another Tafsir edition above.`}
              </p>
            )}
          </article>
        </div>
      )}

      {/* SAVED VOCABULARY TAB */}
      {subTab === 'vocab' && (
        <div className="space-y-4">
          {favoriteWords.length === 0 ? (
            <div className="rounded-2xl qm-card p-10 text-center space-y-2">
              <p className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
                {lang === 'bn'
                  ? 'এখনও কোনো শব্দ সংরক্ষিত হয়নি'
                  : lang === 'ar'
                  ? 'لا توجد كلمات محفوظة بعد'
                  : 'No Saved Vocabulary Words Yet'}
              </p>
              <p className="text-sm text-[var(--qm-ink-muted)] max-w-md mx-auto">
                {lang === 'bn'
                  ? 'শব্দে শব্দে অর্থ মোডে গিয়ে যেকোনো আরবি শব্দের হার্ট আইকনে ট্যাপ করে আপনার নিজস্ব শব্দভাণ্ডার তৈরি করুন।'
                  : lang === 'ar'
                  ? 'افتح أي سورة في وضع كلمة بكلمة واضغط على أيقونة القلب لحفظ الكلمات.'
                  : 'Open any Surah in Word-by-Word mode and tap the heart icon on any Arabic word to build your personal Quranic vocabulary list.'}
              </p>
              <button
                onClick={() => setSubTab('wbw')}
                className="mt-3 px-4 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-sm font-medium cursor-pointer"
              >
                {lang === 'bn' ? 'শব্দে শব্দে অর্থ দেখুন' : lang === 'ar' ? 'استكشف كلمة بكلمة' : 'Explore Word-by-Word'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {favoriteWords.map((w) => (
                <div key={w.id} className="rounded-xl qm-card qm-card-interactive p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] font-semibold text-[var(--qm-primary)] tabular-nums">
                      {getDisplayAyahInfo(w.surahId, w.ayahNumber).verseKeyLabel}
                    </p>
                    <p className="font-bengali text-sm font-semibold text-[var(--qm-ink)] truncate">
                      {w.meaningBn}
                    </p>
                    <p className="text-xs text-[var(--qm-ink-muted)] truncate">{w.meaningEn}</p>
                    <p className="text-[11px] italic text-[var(--qm-ink-muted)]">{w.transliteration}</p>
                  </div>
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    <span className={`arabic-text ${arabicFontClass} text-3xl text-[var(--qm-ink)]`} lang="ar">
                      {w.textUthmani}
                    </span>
                    <div className="flex items-center gap-1">
                      {w.audioUrl && (
                        <button
                          onClick={() => playWordAudio(w.audioUrl)}
                          className="p-1.5 rounded-lg bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] cursor-pointer"
                          aria-label="Listen"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => toggleFavoriteWord(w)}
                        className="p-1.5 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
                        aria-label="Remove word"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* FLASHCARDS & QUIZ PRACTICE TAB */}
      {subTab === 'practice' && !loading && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setPracticeSource('saved')}
              className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                practiceSource === 'saved'
                  ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'border-[var(--qm-border-strong)] text-[var(--qm-ink)]'
              }`}
            >
              {lang === 'bn'
                ? `সংরক্ষিত শব্দ (${formatNumber(favoriteWords.length, lang)})`
                : `Saved Words (${favoriteWords.length})`}
            </button>
            <button
              onClick={() => setPracticeSource('surah')}
              className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                practiceSource === 'surah'
                  ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'border-[var(--qm-border-strong)] text-[var(--qm-ink)]'
              }`}
            >
              {lang === 'bn'
                ? `বর্তমান সূরা: ${activeSurah?.nameBengali || ''}`
                : `Active Surah: ${activeSurah?.nameSimple || ''}`}
            </button>
          </div>

          <VocabPractice
            words={
              (practiceSource === 'saved'
                ? favoriteWords.map((w) => ({
                    id: w.id,
                    textUthmani: w.textUthmani,
                    meaningBn: w.meaningBn,
                    meaningEn: w.meaningEn,
                    transliteration: w.transliteration,
                    verseKey: w.verseKey,
                    audioUrl: w.audioUrl,
                  }))
                : Object.entries(wordsByKey).flatMap(([vk, list]) =>
                    list
                      .filter((w) => w.charType === 'word')
                      .map((w) => ({
                        id: `${vk}:${w.position}`,
                        textUthmani: w.textUthmani,
                        meaningBn: w.meaningBn,
                        meaningEn: w.meaningEn,
                        transliteration: w.transliteration,
                        verseKey: vk,
                        audioUrl: w.audioUrl,
                      }))
                  )) as PracticeWord[]
            }
            sourceLabel={
              practiceSource === 'saved'
                ? lang === 'bn'
                  ? 'আপনার সংরক্ষিত শব্দভাণ্ডার'
                  : 'Your Saved Vocabulary'
                : lang === 'bn'
                ? activeSurah?.nameBengali || ''
                : activeSurah?.nameSimple || ''
            }
            arabicFont={settings.arabicFont}
            lang={lang}
            onPlayWord={playWordAudio}
          />
        </div>
      )}
    </div>
  );
};
