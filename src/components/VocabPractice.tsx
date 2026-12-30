import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  RotateCcw,
  Shuffle,
  Volume2,
  XCircle,
} from 'lucide-react';
import { formatNumber, getArabicFontClass } from '../lib/catalog';
import { latinTranslitToBengali } from '../lib/bnTranslit';
import type { ArabicFont, UILanguage } from '../types/quran';

export interface PracticeWord {
  id: string;
  textUthmani: string;
  meaningBn: string;
  meaningEn: string;
  transliteration: string;
  verseKey: string;
  audioUrl: string | null;
}

interface VocabPracticeProps {
  words: PracticeWord[];
  sourceLabel: string;
  arabicFont: ArabicFont;
  lang: UILanguage;
  onPlayWord: (url: string | null) => void;
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const VocabPractice: React.FC<VocabPracticeProps> = ({
  words,
  sourceLabel,
  arabicFont,
  lang,
  onPlayWord,
}) => {
  const [practiceMode, setPracticeMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [orderSeed, setOrderSeed] = useState(0);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);

  const deck = useMemo(() => {
    const valid = words.filter((w) => w.textUthmani && (w.meaningBn || w.meaningEn));
    // Deduplicate by Arabic word text for cleaner quizzes
    const seen = new Set<string>();
    const unique: PracticeWord[] = [];
    for (const w of valid) {
      if (!seen.has(w.textUthmani)) {
        seen.add(w.textUthmani);
        unique.push(w);
      }
    }
    return orderSeed === 0 ? unique : shuffleArr(unique);
  }, [words, orderSeed]);

  const arabicFontClass = getArabicFontClass(arabicFont);

  const getMeaning = (w: PracticeWord) =>
    lang === 'bn' ? w.meaningBn || w.meaningEn : w.meaningEn || w.meaningBn;

  const activeCard = deck[cardIdx % Math.max(1, deck.length)];
  const activeQuizWord = deck[quizIdx % Math.max(1, deck.length)];

  const quizOptions = useMemo(() => {
    if (!activeQuizWord || deck.length < 2) return [];
    const correct = getMeaning(activeQuizWord);
    const distractors = shuffleArr(
      deck
        .filter((w) => w.id !== activeQuizWord.id && getMeaning(w) !== correct)
        .map((w) => getMeaning(w))
    )
      .filter((m, idx, arr) => m && arr.indexOf(m) === idx)
      .slice(0, 3);
    return shuffleArr([correct, ...distractors]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuizWord?.id, orderSeed, deck.length, lang]);

  const reshuffle = () => {
    setOrderSeed((s) => s + 1);
    setCardIdx(0);
    setFlipped(false);
    setQuizIdx(0);
    setSelectedChoice(null);
    setScore(0);
    setAnsweredCount(0);
  };

  if (deck.length === 0) {
    return (
      <div className="rounded-2xl qm-card p-8 text-center text-sm text-[var(--qm-ink-muted)]">
        {lang === 'bn'
          ? 'অনুশীলনের জন্য কমপক্ষে একটি সূরার শব্দ লোড করুন অথবা শব্দ সংরক্ষণ করুন।'
          : 'Save words or open a Surah in Word-by-Word mode to start practicing.'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--qm-primary)]">{sourceLabel}</p>
          <p className="text-xs text-[var(--qm-ink-muted)] tabular-nums">
            {lang === 'bn'
              ? `মোট ${formatNumber(deck.length, lang)}টি অনন্য শব্দ`
              : `${deck.length} unique words ready`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg">
            <button
              onClick={() => setPracticeMode('flashcards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                practiceMode === 'flashcards'
                  ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                  : 'text-[var(--qm-ink-muted)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ফ্ল্যাশকার্ড' : lang === 'ar' ? 'بطاقات' : 'Flashcards'}
            </button>
            <button
              onClick={() => setPracticeMode('quiz')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                practiceMode === 'quiz'
                  ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                  : 'text-[var(--qm-ink-muted)]'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'কুইজ' : lang === 'ar' ? 'اختبار' : 'Quiz'}
            </button>
          </div>
          <button
            onClick={reshuffle}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
            title={lang === 'bn' ? 'এলোমেলো করুন' : 'Shuffle'}
          >
            <Shuffle className="w-3.5 h-3.5 text-[var(--qm-gold)]" />
            {lang === 'bn' ? 'শাফল' : 'Shuffle'}
          </button>
        </div>
      </div>

      {/* FLASHCARDS */}
      {practiceMode === 'flashcards' && activeCard && (
        <div className="max-w-lg mx-auto space-y-4">
          <div className="text-center text-xs text-[var(--qm-ink-muted)] tabular-nums">
            {formatNumber(cardIdx + 1, lang)} / {formatNumber(deck.length, lang)} ·{' '}
            {lang === 'bn' ? 'অর্থ দেখতে কার্ডে ট্যাপ করুন' : 'Tap card to flip'}
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="w-full min-h-[250px] rounded-2xl qm-folio-frame qm-pattern-subtle p-8 flex flex-col items-center justify-center text-center gap-4 cursor-pointer transition-transform active:scale-[0.99]"
          >
            {!flipped ? (
              <div className="space-y-3 relative z-10">
                <p
                  className={`arabic-text ${arabicFontClass} text-5xl sm:text-6xl text-[var(--qm-ink)] leading-relaxed`}
                  lang="ar"
                >
                  {activeCard.textUthmani}
                </p>
                <p className="text-[11px] font-medium text-[var(--qm-gold)]">
                  {activeCard.verseKey}
                </p>
                <p className="text-xs text-[var(--qm-ink-muted)]">
                  {lang === 'bn' ? 'অর্থ ও উচ্চারণ দেখতে ট্যাপ করুন' : 'Tap to reveal meaning'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 relative z-10">
                <p
                  className={`arabic-text ${arabicFontClass} text-3xl text-[var(--qm-ink-muted)]`}
                  lang="ar"
                >
                  {activeCard.textUthmani}
                </p>
                {activeCard.transliteration && (
                  <p className="font-bengali text-sm font-medium text-[var(--qm-primary)]">
                    {latinTranslitToBengali(activeCard.transliteration)} ({activeCard.transliteration})
                  </p>
                )}
                {activeCard.meaningBn && (
                  <p className="font-bengali text-2xl font-semibold text-[var(--qm-ink)]">
                    {activeCard.meaningBn}
                  </p>
                )}
                {activeCard.meaningEn && (
                  <p className="text-base text-[var(--qm-ink-muted)]">{activeCard.meaningEn}</p>
                )}
              </div>
            )}
          </button>

          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => {
                setCardIdx((i) => (i - 1 + deck.length) % deck.length);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl qm-card text-xs font-medium cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              {lang === 'bn' ? 'পূর্ববর্তী' : 'Prev'}
            </button>

            {activeCard.audioUrl && (
              <button
                onClick={() => onPlayWord(activeCard.audioUrl)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--qm-primary-soft)] text-[var(--qm-primary)] text-xs font-medium cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                {lang === 'bn' ? 'উচ্চারণ শুনুন' : 'Listen'}
              </button>
            )}

            <button
              onClick={() => {
                setCardIdx((i) => (i + 1) % deck.length);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium cursor-pointer"
            >
              {lang === 'bn' ? 'পরবর্তী' : 'Next'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MULTIPLE-CHOICE QUIZ */}
      {practiceMode === 'quiz' && activeQuizWord && (
        <div className="max-w-xl mx-auto space-y-4">
          {deck.length < 4 ? (
            <div className="rounded-2xl qm-card p-6 text-center text-sm text-[var(--qm-ink-muted)]">
              {lang === 'bn'
                ? 'কুইজ শুরু করতে কমপক্ষে ৪টি শব্দ প্রয়োজন।'
                : 'At least 4 unique words are needed for the multiple-choice quiz.'}
            </div>
          ) : (
            <div className="rounded-2xl qm-card p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between text-xs text-[var(--qm-ink-muted)] tabular-nums">
                <span>
                  {lang === 'bn' ? 'প্রশ্ন' : 'Question'} {formatNumber(quizIdx + 1, lang)} /{' '}
                  {formatNumber(deck.length, lang)}
                </span>
                <span className="font-semibold text-[var(--qm-primary)]">
                  {lang === 'bn' ? 'স্কোর:' : 'Score:'} {formatNumber(score, lang)} /{' '}
                  {formatNumber(answeredCount, lang)}
                </span>
              </div>

              <div className="text-center py-3 space-y-2">
                <p
                  className={`arabic-text ${arabicFontClass} text-5xl text-[var(--qm-ink)] leading-relaxed`}
                  lang="ar"
                >
                  {activeQuizWord.textUthmani}
                </p>
                {activeQuizWord.audioUrl && (
                  <button
                    onClick={() => onPlayWord(activeQuizWord.audioUrl)}
                    className="inline-flex items-center gap-1 text-xs text-[var(--qm-primary)] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'শব্দ শুনুন' : 'Listen'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quizOptions.map((opt) => {
                  const correctAns = getMeaning(activeQuizWord);
                  const isPicked = selectedChoice === opt;
                  const isCorrect = opt === correctAns;
                  let cls =
                    'border-[var(--qm-border-strong)] bg-[var(--qm-bg)]/60 text-[var(--qm-ink)] hover:border-[var(--qm-gold-line)]';
                  if (selectedChoice) {
                    if (isCorrect) {
                      cls = 'border-emerald-600 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-semibold';
                    } else if (isPicked) {
                      cls = 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300';
                    } else {
                      cls = 'border-[var(--qm-border)] opacity-60 text-[var(--qm-ink-muted)]';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      disabled={Boolean(selectedChoice)}
                      onClick={() => {
                        setSelectedChoice(opt);
                        setAnsweredCount((c) => c + 1);
                        if (opt === correctAns) setScore((s) => s + 1);
                      }}
                      className={`p-3.5 rounded-xl border text-sm font-bengali text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span>{opt}</span>
                      {selectedChoice && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      )}
                      {selectedChoice && isPicked && !isCorrect && (
                        <XCircle className="w-4 h-4 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--qm-border)]">
                <button
                  onClick={reshuffle}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'আবার শুরু করুন' : 'Reset Quiz'}
                </button>
                <button
                  disabled={!selectedChoice}
                  onClick={() => {
                    setQuizIdx((i) => (i + 1) % deck.length);
                    setSelectedChoice(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium disabled:opacity-40 cursor-pointer"
                >
                  {lang === 'bn' ? 'পরবর্তী প্রশ্ন' : 'Next Question'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
