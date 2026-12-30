import React, { useEffect, useMemo, useState } from 'react';
import { Check, Flame, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../lib/catalog';

export const HABITS_STORAGE_KEY = 'qm_habits_v1';

interface HabitItem {
  id: string;
  labelEn: string;
  labelBn: string;
  fridayOnly?: boolean;
}

const DAILY_HABITS: HabitItem[] = [
  { id: 'fajr', labelEn: 'Fajr Prayer', labelBn: 'ফজর নামাজ' },
  { id: 'dhuhr', labelEn: 'Dhuhr Prayer', labelBn: 'যোহর নামাজ' },
  { id: 'asr', labelEn: 'Asr Prayer', labelBn: 'আসর নামাজ' },
  { id: 'maghrib', labelEn: 'Maghrib Prayer', labelBn: 'মাগরিব নামাজ' },
  { id: 'isha', labelEn: 'Isha & Witr', labelBn: 'ইশা ও বিতর' },
  { id: 'sunnah', labelEn: 'Rawatib Sunnah Prayers', labelBn: 'সুন্নাত নামাজসমূহ' },
  { id: 'morning_adhkar', labelEn: 'Morning Adhkar', labelBn: 'সকালের আযকার' },
  { id: 'evening_adhkar', labelEn: 'Evening Adhkar', labelBn: 'সন্ধ্যার আযকার' },
  { id: 'mulk', labelEn: 'Surah Al-Mulk (Night)', labelBn: 'সূরা মুলক (রাত)' },
  { id: 'kahf', labelEn: 'Surah Al-Kahf (Friday)', labelBn: 'সূরা কাহফ (জুমা)', fridayOnly: true },
  { id: 'fasting', labelEn: 'Fasting (Obligatory / Sunnah)', labelBn: 'রোজা (ফরজ / সুন্নাত)' },
];

type HabitLog = Record<string, string[]>; // YYYY-MM-DD -> completed habit IDs

function getDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function loadHabitLog(): HabitLog {
  try {
    const raw = localStorage.getItem(HABITS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as HabitLog;
    }
  } catch {
    // ignore corrupt storage
  }
  return {};
}

export const HabitTrackerCard: React.FC = () => {
  const { settings, openSurah, showToast } = useApp();
  const lang = settings.uiLanguage;
  const [log, setLog] = useState<HabitLog>(() => loadHabitLog());

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getDateKey(today), [today]);
  const isFriday = today.getDay() === 5;

  useEffect(() => {
    try {
      localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(log));
    } catch {
      // ignore quota errors
    }
  }, [log]);

  const visibleHabits = useMemo(
    () => DAILY_HABITS.filter((h) => !h.fridayOnly || isFriday),
    [isFriday]
  );

  const todayDone = log[todayKey] || [];
  const pct =
    visibleHabits.length > 0
      ? Math.round(
          (visibleHabits.filter((h) => todayDone.includes(h.id)).length / visibleHabits.length) * 100
        )
      : 0;

  const toggleHabit = (id: string) => {
    setLog((prev) => {
      const cur = prev[todayKey] || [];
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      return { ...prev, [todayKey]: next };
    });
  };

  const resetToday = () => {
    setLog((prev) => {
      const next = { ...prev };
      delete next[todayKey];
      return next;
    });
    showToast(lang === 'bn' ? 'আজকের তালিকা রিসেট হয়েছে' : 'Today’s checklist reset');
  };

  // Streak: consecutive days with all 5 obligatory prayers completed
  const prayerStreak = useMemo(() => {
    const fard = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    let streak = 0;
    const cursor = new Date();
    const curDone = log[getDateKey(cursor)] || [];
    if (!fard.every((id) => curDone.includes(id))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    for (let i = 0; i < 365; i++) {
      const done = log[getDateKey(cursor)] || [];
      if (fard.every((id) => done.includes(id))) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [log]);

  // Last 14 days mini completion strip
  const last14 = useMemo(() => {
    const out: Array<{ key: string; label: string; fardCount: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = getDateKey(d);
      const done = log[k] || [];
      const fardCount = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].filter((id) =>
        done.includes(id)
      ).length;
      out.push({ key: k, label: String(d.getDate()), fardCount });
    }
    return out;
  }, [log]);

  return (
    <section className="rounded-2xl qm-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)]">
            {lang === 'bn'
              ? 'দৈনিক নামাজ ও সুন্নাত আমল ট্র্যাকার'
              : lang === 'ar'
              ? 'متابعة الصلوات والسنن اليومية'
              : 'Daily Prayer & Sunnah Habit Tracker'}
          </h2>
          <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5 tabular-nums">
            {lang === 'bn'
              ? `আজ সম্পন্ন: ${formatNumber(pct, 'bn')}% · সম্পূর্ণভাবে ডিভাইসে সংরক্ষিত`
              : `${pct}% completed today · Saved privately on your device`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--qm-gold-soft)] text-[var(--qm-gold)] text-xs font-semibold tabular-nums">
            <Flame className="w-3.5 h-3.5" />
            {lang === 'bn'
              ? `৫ ওয়াক্ত স্ট্রিক: ${formatNumber(prayerStreak, 'bn')} দিন`
              : `5-Salah Streak: ${prayerStreak}d`}
          </span>
          <button
            type="button"
            onClick={resetToday}
            className="p-2 rounded-lg border border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] cursor-pointer"
            title={lang === 'bn' ? 'আজ রিসেট করুন' : 'Reset today'}
            aria-label="Reset today habits"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 rounded-full bg-[var(--qm-surface-alt)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(90deg, var(--qm-primary), var(--qm-gold))',
          }}
        />
      </div>

      {/* Checkboxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {visibleHabits.map((h) => {
          const checked = todayDone.includes(h.id);
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => toggleHabit(h.id)}
              className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                checked
                  ? 'border-[var(--qm-primary)]/45 bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'border-[var(--qm-border)] bg-[var(--qm-bg)]/50 text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)]'
              }`}
            >
              <span className="text-xs font-medium">{lang === 'bn' ? h.labelBn : h.labelEn}</span>
              <span
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                  checked
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-primary)] text-[var(--qm-primary-ink)]'
                    : 'border-[var(--qm-border-strong)] bg-[var(--qm-surface)]'
                }`}
              >
                {checked && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick jump shortcuts for Mulk & Kahf */}
      <div className="flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          onClick={() => openSurah(67, 1)}
          className="px-3 py-1.5 rounded-lg border border-[var(--qm-border)] hover:bg-[var(--qm-surface-alt)] text-[var(--qm-primary)] font-medium cursor-pointer"
        >
          {lang === 'bn' ? 'সূরা আল-মুলক পড়ুন' : 'Read Surah Al-Mulk'}
        </button>
        {isFriday && (
          <button
            type="button"
            onClick={() => openSurah(18, 1)}
            className="px-3 py-1.5 rounded-lg border border-[var(--qm-gold)]/50 bg-[var(--qm-gold-soft)] text-[var(--qm-ink)] font-medium cursor-pointer"
          >
            {lang === 'bn' ? 'জুমার সুন্নাত: সূরা আল-কাহফ' : 'Friday Sunnah: Surah Al-Kahf'}
          </button>
        )}
      </div>

      {/* 14-day Fard Salah strip */}
      <div className="pt-3 border-t border-[var(--qm-border)] space-y-2">
        <p className="text-[11px] font-medium text-[var(--qm-ink-muted)]">
          {lang === 'bn' ? 'গত ১৪ দিনের ৫ ওয়াক্ত নামাজ' : 'Last 14 Days (5 Daily Prayers)'}
        </p>
        <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
          {last14.map((d) => {
            const full = d.fardCount === 5;
            const partial = d.fardCount > 0 && d.fardCount < 5;
            return (
              <div
                key={d.key}
                className={`rounded-lg py-1.5 text-center border text-[10px] tabular-nums ${
                  full
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] font-semibold'
                    : partial
                    ? 'border-[var(--qm-gold)] bg-[var(--qm-gold-soft)] text-[var(--qm-ink)]'
                    : 'border-[var(--qm-border)] bg-[var(--qm-bg)]/50 text-[var(--qm-ink-muted)]'
                }`}
                title={`${d.key}: ${d.fardCount}/5`}
              >
                <div>{formatNumber(d.label, lang)}</div>
                <div className="opacity-80">{formatNumber(d.fardCount, lang)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
