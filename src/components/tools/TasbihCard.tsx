import React, { useEffect, useState } from 'react';
import { RotateCcw, Vibrate } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../lib/catalog';
import { DHIKR_PRESETS } from '../../lib/duasData';

const TASBIH_STORAGE_KEY = 'qm_tasbih_state_v1';

interface TasbihState {
  presetId: string;
  count: number;
  target: number; // 0 = infinite
  totalLifetime: number;
  haptic: boolean;
}

const DEFAULT_TASBIH: TasbihState = {
  presetId: 'subhanallah',
  count: 0,
  target: 33,
  totalLifetime: 0,
  haptic: true,
};

export const TasbihCard: React.FC = () => {
  const { settings } = useApp();
  const lang = settings.uiLanguage;

  const [state, setState] = useState<TasbihState>(() => {
    try {
      const raw = localStorage.getItem(TASBIH_STORAGE_KEY);
      return raw ? { ...DEFAULT_TASBIH, ...(JSON.parse(raw) as Partial<TasbihState>) } : DEFAULT_TASBIH;
    } catch {
      return DEFAULT_TASBIH;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(TASBIH_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const preset = DHIKR_PRESETS.find((p) => p.id === state.presetId) || DHIKR_PRESETS[0];
  const progress = state.target > 0 ? Math.min(100, (state.count / state.target) * 100) : 0;
  const reachedTarget = state.target > 0 && state.count >= state.target;

  const increment = () => {
    if (state.haptic && typeof navigator !== 'undefined' && navigator.vibrate) {
      const hit = state.target > 0 && state.count + 1 === state.target;
      navigator.vibrate(hit ? [40, 30, 60] : 18);
    }
    setState((prev) => ({
      ...prev,
      count: prev.target > 0 && prev.count >= prev.target ? 1 : prev.count + 1,
      totalLifetime: prev.totalLifetime + 1,
    }));
  };

  const resetCurrent = () => {
    setState((prev) => ({ ...prev, count: 0 }));
  };

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Counter */}
      <div className="lg:col-span-7 rounded-2xl qm-folio-frame qm-pattern-subtle p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
        <div className="relative z-10 space-y-1 max-w-lg">
          <p className="arabic-text font-quran-amiri text-3xl sm:text-4xl text-[var(--qm-ink)] leading-relaxed" lang="ar">
            {preset.arabic}
          </p>
          <p className="font-bengali text-sm font-medium text-[var(--qm-primary)]">
            {preset.pronBn}
          </p>
          <p className="text-xs text-[var(--qm-ink-muted)]">
            {lang === 'bn' ? preset.meaningBn : preset.meaningEn}
          </p>
        </div>

        {/* Interactive Circular Ring Counter */}
        <button
          onClick={increment}
          className="relative z-10 w-56 h-56 rounded-full flex items-center justify-center cursor-pointer active:scale-[0.97] transition-transform select-none focus-visible:outline-2 focus-visible:outline-[var(--qm-primary)]"
          aria-label="Increment Tasbih counter"
        >
          <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full -rotate-90">
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="var(--qm-surface)"
              stroke="var(--qm-border-strong)"
              strokeWidth="8"
            />
            {state.target > 0 && (
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={reachedTarget ? 'var(--qm-gold)' : 'var(--qm-primary)'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 180ms ease' }}
              />
            )}
          </svg>
          <div className="relative z-10 flex flex-col items-center">
            <span className="font-display text-6xl font-bold tabular-nums text-[var(--qm-ink)] leading-none">
              {formatNumber(state.count, lang)}
            </span>
            <span className="text-xs text-[var(--qm-ink-muted)] mt-2 tabular-nums">
              {state.target > 0
                ? `${lang === 'bn' ? 'লক্ষ্য' : lang === 'ar' ? 'الهدف' : 'Target'}: ${formatNumber(state.target, lang)}`
                : lang === 'bn'
                ? 'ট্যাপ করে গণনা করুন'
                : lang === 'ar'
                ? 'اضغط للعد'
                : 'Tap to count'}
            </span>
            {reachedTarget && (
              <span className="text-[11px] font-semibold text-[var(--qm-gold)] mt-1">
                {lang === 'bn' ? 'মাশাআল্লাহ! সম্পন্ন' : lang === 'ar' ? 'ما شاء الله! تم' : 'Completed!'}
              </span>
            )}
          </div>
        </button>

        {/* Controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
          {[33, 34, 99, 100, 0].map((tgt) => (
            <button
              key={tgt}
              onClick={() => setState((prev) => ({ ...prev, target: tgt, count: 0 }))}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium tabular-nums cursor-pointer ${
                state.target === tgt
                  ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                  : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)]'
              }`}
            >
              {tgt === 0 ? (lang === 'bn' ? 'অসীম' : '∞') : formatNumber(tgt, lang)}
            </button>
          ))}
          <button
            onClick={() => setState((prev) => ({ ...prev, haptic: !prev.haptic }))}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
              state.haptic
                ? 'border-[var(--qm-gold-line)] bg-[var(--qm-gold-soft)] text-[var(--qm-gold)]'
                : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)]'
            }`}
            title="Vibration feedback"
          >
            <Vibrate className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={resetCurrent}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--qm-border)] text-xs text-[var(--qm-ink-muted)] hover:text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'রিসেট' : lang === 'ar' ? 'إعادة' : 'Reset'}
          </button>
        </div>

        <p className="relative z-10 text-xs text-[var(--qm-ink-muted)] tabular-nums">
          {lang === 'bn'
            ? `সর্বমোট জিকির: ${formatNumber(state.totalLifetime, lang)}`
            : lang === 'ar'
            ? `الإجمالي: ${formatNumber(state.totalLifetime, lang)}`
            : `Lifetime Dhikr count: ${state.totalLifetime.toLocaleString()}`}
        </p>
      </div>

      {/* Dhikr Presets */}
      <div className="lg:col-span-5 rounded-2xl qm-card p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[var(--qm-ink)]">
          {lang === 'bn' ? 'জিকির নির্বাচন করুন' : lang === 'ar' ? 'اختر الذكر' : 'Select Dhikr'}
        </h3>
        <div className="space-y-2">
          {DHIKR_PRESETS.map((p) => {
            const active = p.id === preset.id;
            return (
              <button
                key={p.id}
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    presetId: p.id,
                    target: p.defaultTarget,
                    count: 0,
                  }))
                }
                className={`w-full rounded-xl p-3.5 text-left border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)]'
                    : 'border-[var(--qm-border)] hover:bg-[var(--qm-surface-alt)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bengali text-xs font-semibold text-[var(--qm-ink)]">
                      {p.pronBn}
                    </p>
                    <p className="text-[11px] text-[var(--qm-ink-muted)] mt-0.5 line-clamp-1">
                      {lang === 'bn' ? p.meaningBn : p.meaningEn}
                    </p>
                  </div>
                  <span className="arabic-text font-quran-amiri text-xl text-[var(--qm-ink)] shrink-0" lang="ar">
                    {p.arabic.split('،')[0]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
