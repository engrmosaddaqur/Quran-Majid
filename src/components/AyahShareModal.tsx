import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Share2, X } from 'lucide-react';
import { renderAyahCardCanvas, type AyahCardAspect, type AyahCardTheme } from '../lib/ayahCard';
import { formatNumber, getDisplayArabicText, getDisplayAyahInfo } from '../lib/catalog';
import type { ArabicFont, AyahData, UILanguage } from '../types/quran';

interface AyahShareModalProps {
  ayah: AyahData;
  surahName: string;
  arabicFont: ArabicFont;
  lang: UILanguage;
  onClose: () => void;
  onToast: (msg: string) => void;
}

function fontFamilyFor(font: ArabicFont): string {
  if (font === 'indopak') return '"IndoPak Quran"';
  if (font === 'amiri') return '"Amiri"';
  if (font === 'scheherazade') return '"Scheherazade New"';
  return '"Amiri Quran"';
}

export const AyahShareModal: React.FC<AyahShareModalProps> = ({
  ayah,
  surahName,
  arabicFont,
  lang,
  onClose,
  onToast,
}) => {
  const [theme, setTheme] = useState<AyahCardTheme>('emerald');
  const [aspect, setAspect] = useState<AyahCardAspect>('square');
  const [includeBn, setIncludeBn] = useState(true);
  const [includeEn, setIncludeEn] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const disp = getDisplayAyahInfo(ayah.surahId, ayah.ayahNumber);
  const arabicText = getDisplayArabicText(ayah, arabicFont);
  const reference = disp.isOpeningBismillah
    ? `${surahName} · ${lang === 'bn' ? 'বিসমিল্লাহ' : 'Bismillah'}`
    : `${surahName} · ${formatNumber(disp.verseKeyLabel, lang)}`;

  useEffect(() => {
    let alive = true;
    setRendering(true);
    renderAyahCardCanvas({
      arabicText,
      translationBn: ayah.translationBn || '',
      translationEn: ayah.translationEn || '',
      reference,
      includeBn,
      includeEn,
      theme,
      aspect,
      arabicFontFamily: fontFamilyFor(arabicFont),
    })
      .then((canvas) => {
        if (!alive) return;
        canvasRef.current = canvas;
        setPreviewUrl(canvas.toDataURL('image/png'));
      })
      .finally(() => {
        if (alive) setRendering(false);
      });
    return () => {
      alive = false;
    };
  }, [arabicText, ayah.translationBn, ayah.translationEn, reference, includeBn, includeEn, theme, aspect, arabicFont]);

  const handleDownload = () => {
    const url = previewUrl;
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `quran-majid-${ayah.surahId}-${ayah.ayahNumber}-${theme}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onToast(lang === 'bn' ? 'আয়াত কার্ড ডাউনলোড হয়েছে' : 'Ayah card saved as PNG');
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return handleDownload();
      const file = new File([blob], `quran-majid-${ayah.surahId}-${ayah.ayahNumber}.png`, {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: reference, files: [file] });
        return;
      }
      handleDownload();
    } catch {
      // cancelled
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl qm-card p-5 sm:p-6 space-y-4 my-auto">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-semibold text-[var(--qm-ink)]">
              {lang === 'bn'
                ? 'আয়াত শেয়ার কার্ড'
                : lang === 'ar'
                ? 'بطاقة مشاركة الآية'
                : 'Shareable Ayah Card'}
            </h3>
            <p className="text-xs text-[var(--qm-ink-muted)]">{reference}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--qm-ink-muted)] hover:bg-[var(--qm-surface-alt)] hover:text-[var(--qm-ink)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Preview */}
        <div className="rounded-xl bg-[var(--qm-surface-alt)]/70 p-3 flex items-center justify-center min-h-[260px] max-h-[52vh] overflow-hidden">
          {rendering || !previewUrl ? (
            <div className="flex items-center gap-2 text-xs text-[var(--qm-ink-muted)]">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--qm-primary)]" />
              {lang === 'bn' ? 'কার্ড তৈরি হচ্ছে…' : 'Rendering card…'}
            </div>
          ) : (
            <img
              src={previewUrl}
              alt={reference}
              className="max-h-[48vh] w-auto rounded-lg shadow-lg object-contain"
            />
          )}
        </div>

        {/* Theme & Format Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            {(
              [
                ['emerald', lang === 'bn' ? 'পান্না' : lang === 'ar' ? 'زمردي' : 'Emerald'],
                ['cream', lang === 'bn' ? 'ক্রিম' : lang === 'ar' ? 'ورقي' : 'Manuscript'],
                ['midnight', lang === 'bn' ? 'রাত্রি' : lang === 'ar' ? 'ليلي' : 'Midnight'],
              ] as Array<[AyahCardTheme, string]>
            ).map(([tId, lbl]) => (
              <button
                key={tId}
                onClick={() => setTheme(tId)}
                className={`flex-1 py-1.5 px-2.5 rounded-lg border font-medium cursor-pointer ${
                  theme === tId
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                    : 'border-[var(--qm-border-strong)] text-[var(--qm-ink)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                ['square', lang === 'bn' ? 'বর্গাকার (১:১)' : 'Square (1:1)'],
                ['portrait', lang === 'bn' ? 'লম্বা (৪:৫)' : 'Portrait (4:5)'],
              ] as Array<[AyahCardAspect, string]>
            ).map(([aId, lbl]) => (
              <button
                key={aId}
                onClick={() => setAspect(aId)}
                className={`flex-1 py-1.5 px-2.5 rounded-lg border font-medium cursor-pointer ${
                  aspect === aId
                    ? 'border-[var(--qm-primary)] bg-[var(--qm-primary-soft)] text-[var(--qm-primary)]'
                    : 'border-[var(--qm-border-strong)] text-[var(--qm-ink)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--qm-border)]">
          <div className="flex items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeBn}
                onChange={(e) => setIncludeBn(e.target.checked)}
                className="accent-[var(--qm-primary)] w-4 h-4"
              />
              <span>{lang === 'bn' ? 'বাংলা অর্থ' : 'Bengali'}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeEn}
                onChange={(e) => setIncludeEn(e.target.checked)}
                className="accent-[var(--qm-primary)] w-4 h-4"
              />
              <span>{lang === 'bn' ? 'ইংরেজি অর্থ' : 'English'}</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={!previewUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--qm-border-strong)] text-xs font-medium text-[var(--qm-ink)] hover:bg-[var(--qm-surface-alt)] disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ডাউনলোড PNG' : lang === 'ar' ? 'حفظ الصورة' : 'Download PNG'}
            </button>
            <button
              onClick={handleNativeShare}
              disabled={!previewUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--qm-primary)] text-[var(--qm-primary-ink)] text-xs font-medium hover:bg-[var(--qm-primary-hover)] disabled:opacity-40 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'শেয়ার করুন' : lang === 'ar' ? 'مشاركة' : 'Share Image'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
