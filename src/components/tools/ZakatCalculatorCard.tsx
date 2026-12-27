import React, { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../lib/catalog';

type Currency = 'BDT' | 'USD' | 'SAR';
type NisabBasis = 'silver' | 'gold';

const DEFAULT_RATES: Record<Currency, { symbol: string; silverPerGram: number; goldPerGram: number }> = {
  BDT: { symbol: '৳', silverPerGram: 210, goldPerGram: 13500 },
  USD: { symbol: '$', silverPerGram: 1.05, goldPerGram: 86 },
  SAR: { symbol: '﷼', silverPerGram: 3.9, goldPerGram: 323 },
};

// Standard Hanafi / classical Nisab weights
const SILVER_GRAMS = 612.36; // 52.5 tola
const GOLD_GRAMS = 87.48; // 7.5 tola

export const ZakatCalculatorCard: React.FC = () => {
  const { settings } = useApp();
  const lang = settings.uiLanguage;

  const [currency, setCurrency] = useState<Currency>('BDT');
  const [basis, setBasis] = useState<NisabBasis>('silver');
  const [metalPricePerGram, setMetalPricePerGram] = useState<number>(DEFAULT_RATES.BDT.silverPerGram);

  const [cash, setCash] = useState('');
  const [bank, setBank] = useState('');
  const [goldVal, setGoldVal] = useState('');
  const [silverVal, setSilverVal] = useState('');
  const [investments, setInvestments] = useState('');
  const [businessGoods, setBusinessGoods] = useState('');
  const [receivables, setReceivables] = useState('');
  const [debts, setDebts] = useState('');

  const switchCurrency = (next: Currency) => {
    setCurrency(next);
    setMetalPricePerGram(
      basis === 'silver' ? DEFAULT_RATES[next].silverPerGram : DEFAULT_RATES[next].goldPerGram
    );
  };

  const switchBasis = (next: NisabBasis) => {
    setBasis(next);
    setMetalPricePerGram(
      next === 'silver' ? DEFAULT_RATES[currency].silverPerGram : DEFAULT_RATES[currency].goldPerGram
    );
  };

  const num = (v: string) => Math.max(0, Number(v) || 0);

  const result = useMemo(() => {
    const totalAssets =
      num(cash) +
      num(bank) +
      num(goldVal) +
      num(silverVal) +
      num(investments) +
      num(businessGoods) +
      num(receivables);
    const netZakatable = Math.max(0, totalAssets - num(debts));
    const nisabGrams = basis === 'silver' ? SILVER_GRAMS : GOLD_GRAMS;
    const nisabValue = nisabGrams * Math.max(0, metalPricePerGram);
    const eligible = netZakatable >= nisabValue && nisabValue > 0;
    const zakatDue = eligible ? netZakatable * 0.025 : 0;
    return { totalAssets, netZakatable, nisabValue, eligible, zakatDue, nisabGrams };
  }, [cash, bank, goldVal, silverVal, investments, businessGoods, receivables, debts, basis, metalPricePerGram]);

  const sym = DEFAULT_RATES[currency].symbol;
  const fmtMoney = (val: number) =>
    `${sym}${formatNumber(Math.round(val).toLocaleString('en-US'), lang)}`;

  const fields = [
    { labelBn: 'নগদ অর্থ (হাতে)', labelEn: 'Cash on Hand', labelAr: 'النقد المتوفر', val: cash, set: setCash },
    { labelBn: 'ব্যাংক / সঞ্চয় ব্যালেন্স', labelEn: 'Bank & Savings', labelAr: 'الأرصدة البنكية', val: bank, set: setBank },
    { labelBn: 'স্বর্ণের বর্তমান মূল্য', labelEn: 'Gold Value', labelAr: 'قيمة الذهب', val: goldVal, set: setGoldVal },
    { labelBn: 'রুপার বর্তমান মূল্য', labelEn: 'Silver Value', labelAr: 'قيمة الفضة', val: silverVal, set: setSilverVal },
    { labelBn: 'বিনিয়োগ / শেয়ার / DPS', labelEn: 'Investments / Shares', labelAr: 'الاستثمارات والأسهم', val: investments, set: setInvestments },
    { labelBn: 'ব্যবসায়িক পণ্য / স্টক', labelEn: 'Business Inventory', labelAr: 'عروض التجارة', val: businessGoods, set: setBusinessGoods },
    { labelBn: 'প্রাপ্য পাওনা (নিশ্চিত)', labelEn: 'Money Owed to You', labelAr: 'الديون المرجوة لك', val: receivables, set: setReceivables },
    { labelBn: 'তাৎক্ষণিক ঋণ / দেনা (বাদ যাবে)', labelEn: 'Immediate Debts (Deducted)', labelAr: 'الديون المستحقة عليك', val: debts, set: setDebts },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 rounded-2xl qm-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--qm-ink)] inline-flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[var(--qm-primary)]" />
              {lang === 'bn' ? 'যাকাত ক্যালকুলেটর' : lang === 'ar' ? 'حاسبة الزكاة' : 'Zakat Calculator'}
            </h2>
            <p className="text-xs text-[var(--qm-ink-muted)] mt-0.5">
              {lang === 'bn'
                ? 'নিসাবের পরিমাণ ও ২.৫% যাকাত আপনার ডিভাইসেই হিসাব করা হয়।'
                : lang === 'ar'
                ? 'تُحسب قيمة النصاب والزكاة (٢.٥٪) محليًا على جهازك.'
                : 'Calculate Nisab threshold and 2.5% annual Zakat privately on your device.'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[var(--qm-surface-alt)] rounded-lg">
            {(['BDT', 'USD', 'SAR'] as Currency[]).map((c) => (
              <button
                key={c}
                onClick={() => switchCurrency(c)}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  currency === c
                    ? 'bg-[var(--qm-surface)] text-[var(--qm-primary)] shadow-sm'
                    : 'text-[var(--qm-ink-muted)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Nisab Configuration */}
        <div className="rounded-xl bg-[var(--qm-surface-alt)]/70 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[11px] font-medium text-[var(--qm-ink-muted)] block mb-1.5">
              {lang === 'bn' ? 'নিসাবের মানদণ্ড' : lang === 'ar' ? 'معيار النصاب' : 'Nisab Standard'}
            </label>
            <div className="flex gap-1.5">
              <button
                onClick={() => switchBasis('silver')}
                className={`flex-1 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  basis === 'silver'
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-surface)] text-[var(--qm-primary)]'
                    : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)]'
                }`}
              >
                {lang === 'bn' ? 'রুপা (৫২.৫ তোলা)' : lang === 'ar' ? 'فضة (٦١٢.٣٦ غ)' : 'Silver (612.36g)'}
              </button>
              <button
                onClick={() => switchBasis('gold')}
                className={`flex-1 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  basis === 'gold'
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-surface)] text-[var(--qm-primary)]'
                    : 'border-[var(--qm-border)] text-[var(--qm-ink-muted)]'
                }`}
              >
                {lang === 'bn' ? 'স্বর্ণ (৭.৫ তোলা)' : lang === 'ar' ? 'ذهب (٨٧.٤٨ غ)' : 'Gold (87.48g)'}
              </button>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium text-[var(--qm-ink-muted)] block mb-1.5">
              {lang === 'bn'
                ? `প্রতি গ্রাম ${basis === 'silver' ? 'রুপার' : 'স্বর্ণের'} বাজারদর (${sym})`
                : lang === 'ar'
                ? `سعر غرام ${basis === 'silver' ? 'الفضة' : 'الذهب'} (${sym})`
                : `Current ${basis} price per gram (${sym})`}
            </label>
            <input
              type="number"
              min={0}
              value={metalPricePerGram}
              onChange={(e) => setMetalPricePerGram(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] px-3 py-1.5 text-sm tabular-nums text-[var(--qm-ink)]"
            />
          </div>
        </div>

        {/* Asset Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.labelEn}>
              <label className="text-xs text-[var(--qm-ink-muted)] block mb-1">
                {lang === 'bn' ? f.labelBn : lang === 'ar' ? f.labelAr : f.labelEn}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[var(--qm-ink-muted)]">
                  {sym}
                </span>
                <input
                  type="number"
                  min={0}
                  inputMode="decimal"
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-lg border border-[var(--qm-border-strong)] bg-[var(--qm-bg)] pl-7 pr-3 py-2 text-sm tabular-nums text-[var(--qm-ink)]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Result Panel */}
      <div className="lg:col-span-4 rounded-2xl qm-sanctuary p-6 space-y-4">
        <p className="text-xs font-medium text-[#e5c97f]">
          {lang === 'bn' ? 'যাকাতের হিসাব (২.৫%)' : lang === 'ar' ? 'نتيجة الزكاة (٢.٥٪)' : 'Zakat Summary (2.5%)'}
        </p>
        <div>
          <p className="text-xs text-[#e8e3d6]/75">
            {lang === 'bn' ? 'প্রদেয় যাকাত' : lang === 'ar' ? 'الزكاة الواجبة' : 'Zakat Payable'}
          </p>
          <p className="font-display text-4xl font-bold text-white tabular-nums mt-0.5">
            {fmtMoney(result.zakatDue)}
          </p>
        </div>
        <div className="space-y-2 pt-3 border-t border-white/15 text-xs tabular-nums">
          <div className="flex justify-between">
            <span className="text-[#e8e3d6]/75">{lang === 'bn' ? 'মোট সম্পদ' : lang === 'ar' ? 'إجمالي الأصول' : 'Total Assets'}</span>
            <span className="text-white font-medium">{fmtMoney(result.totalAssets)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#e8e3d6]/75">{lang === 'bn' ? 'নিট যাকাতযোগ্য সম্পদ' : lang === 'ar' ? 'صافي المال' : 'Net Zakatable'}</span>
            <span className="text-white font-medium">{fmtMoney(result.netZakatable)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#e8e3d6]/75">
              {lang === 'bn' ? 'নিসাব সীমা' : lang === 'ar' ? 'قيمة النصاب' : 'Nisab Threshold'}
            </span>
            <span className="text-[#e5c97f] font-medium">{fmtMoney(result.nisabValue)}</span>
          </div>
        </div>
        <p className="rounded-lg bg-white/10 px-3 py-2 text-xs leading-relaxed text-[#f3efe6]">
          {result.eligible
            ? lang === 'bn'
              ? 'আপনার সম্পদ নিসাব পরিমাণ অতিক্রম করেছে। এক চান্দ্র বছর পূর্ণ হলে ২.৫% যাকাত আদায় ফরজ।'
              : lang === 'ar'
              ? 'بلغ مالك النصاب. تجب زكاة ٢.٥٪ بعد حولان الحول الهجري.'
              : 'Your net assets meet the Nisab threshold. Zakat of 2.5% is obligatory once held for one lunar year.'
            : lang === 'bn'
            ? 'বর্তমানে আপনার নিট সম্পদ নিসাব সীমার নিচে রয়েছে; যাকাত ফরজ হয়নি।'
            : lang === 'ar'
            ? 'صافي مالك دون النصاب حالياً.'
            : 'Your net assets are currently below the Nisab threshold.'}
        </p>
      </div>
    </div>
  );
};
