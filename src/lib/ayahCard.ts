export type AyahCardTheme = 'emerald' | 'cream' | 'midnight';
export type AyahCardAspect = 'square' | 'portrait';

export interface AyahCardOptions {
  arabicText: string;
  translationBn: string;
  translationEn: string;
  reference: string;
  includeBn: boolean;
  includeEn: boolean;
  theme: AyahCardTheme;
  aspect: AyahCardAspect;
  arabicFontFamily: string;
}

const PALETTES: Record<
  AyahCardTheme,
  {
    bg1: string;
    bg2: string;
    border: string;
    accent: string;
    arabicInk: string;
    textInk: string;
    mutedInk: string;
  }
> = {
  emerald: {
    bg1: '#0b5441',
    bg2: '#04261e',
    border: 'rgba(229, 201, 127, 0.55)',
    accent: '#e5c97f',
    arabicInk: '#faf7f0',
    textInk: '#ece8dc',
    mutedInk: 'rgba(232, 227, 214, 0.72)',
  },
  cream: {
    bg1: '#fbf8f1',
    bg2: '#efe8d8',
    border: 'rgba(169, 130, 46, 0.55)',
    accent: '#094f3c',
    arabicInk: '#161b18',
    textInk: '#2a332e',
    mutedInk: '#647069',
  },
  midnight: {
    bg1: '#15201c',
    bg2: '#0b100e',
    border: 'rgba(216, 182, 99, 0.55)',
    accent: '#d8b663',
    arabicInk: '#f4f1e8',
    textInk: '#d7ded9',
    mutedInk: 'rgba(216, 224, 219, 0.65)',
  },
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) {
        // pack remaining into final line with ellipsis if needed
        const rest = words.slice(i).join(' ');
        if (ctx.measureText(rest).width <= maxWidth) {
          lines.push(rest);
        } else {
          let clipped = rest;
          while (clipped.length > 0 && ctx.measureText(`${clipped}…`).width > maxWidth) {
            clipped = clipped.slice(0, -1).trim();
          }
          lines.push(`${clipped}…`);
        }
        return lines;
      }
    }
  }
  lines.push(line);
  return lines;
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + dx * 34, y);
  ctx.lineTo(x, y);
  ctx.lineTo(x, y + dy * 34);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x + dx * 12, y + dy * 12, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export async function renderAyahCardCanvas(opts: AyahCardOptions): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue even if font API fails
    }
  }

  const width = 1080;
  const height = opts.aspect === 'portrait' ? 1350 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const pal = PALETTES[opts.theme];

  // Rich radial + linear background
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, pal.bg1);
  grad.addColorStop(1, pal.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient glow
  const glow = ctx.createRadialGradient(width / 2, height * 0.25, 40, width / 2, height * 0.25, width * 0.65);
  glow.addColorStop(0, opts.theme === 'cream' ? 'rgba(169, 130, 46, 0.14)' : 'rgba(229, 201, 127, 0.12)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer & inner bookplate frames
  const pad = 48;
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.25;
  ctx.strokeRect(pad + 14, pad + 14, width - (pad + 14) * 2, height - (pad + 14) * 2);
  ctx.restore();

  // Four corners
  drawCornerOrnament(ctx, pad + 14, pad + 14, 1, 1, pal.accent);
  drawCornerOrnament(ctx, width - pad - 14, pad + 14, -1, 1, pal.accent);
  drawCornerOrnament(ctx, pad + 14, height - pad - 14, 1, -1, pal.accent);
  drawCornerOrnament(ctx, width - pad - 14, height - pad - 14, -1, -1, pal.accent);

  const innerW = width - 200;

  // Dynamic font sizes depending on verse length
  const arLen = opts.arabicText.length;
  const arFontSize =
    arLen > 240 ? 40 : arLen > 160 ? 46 : arLen > 100 ? 54 : 62;
  const bnFontSize = arLen > 200 ? 28 : 32;
  const enFontSize = arLen > 200 ? 24 : 26;

  // Measure lines first to vertically center content block nicely
  ctx.direction = 'rtl';
  ctx.font = `400 ${arFontSize}px ${opts.arabicFontFamily}, "Amiri Quran", "Amiri", serif`;
  const arLineH = arFontSize * 1.95;
  const arLines = wrapText(ctx, opts.arabicText, innerW, opts.aspect === 'portrait' ? 8 : 6);

  ctx.direction = 'ltr';
  ctx.font = `400 ${bnFontSize}px "Noto Sans Bengali", "Cambria", Georgia, serif`;
  const bnLines =
    opts.includeBn && opts.translationBn
      ? wrapText(ctx, opts.translationBn, innerW, opts.aspect === 'portrait' ? 5 : 4)
      : [];
  const bnLineH = bnFontSize * 1.62;

  ctx.font = `400 ${enFontSize}px "Cambria", Georgia, serif`;
  const enLines =
    opts.includeEn && opts.translationEn
      ? wrapText(ctx, opts.translationEn, innerW, opts.aspect === 'portrait' ? 4 : 3)
      : [];
  const enLineH = enFontSize * 1.5;

  const dividerGap = bnLines.length > 0 || enLines.length > 0 ? 58 : 0;
  const contentH =
    arLines.length * arLineH +
    dividerGap +
    bnLines.length * bnLineH +
    (bnLines.length > 0 && enLines.length > 0 ? 26 : 0) +
    enLines.length * enLineH;

  let cursorY = Math.max(185, (height - contentH) / 2 - 12);

  // Header reference eyebrow
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'ltr';
  ctx.fillStyle = pal.accent;
  ctx.font = '600 24px "Cambria", "Noto Sans Bengali", Georgia, serif';
  ctx.fillText(`✦  ${opts.reference}  ✦`, width / 2, 126);
  ctx.restore();

  // Draw Arabic text (RTL centered)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = pal.arabicInk;
  ctx.font = `400 ${arFontSize}px ${opts.arabicFontFamily}, "Amiri Quran", "Amiri", serif`;
  for (const l of arLines) {
    ctx.fillText(l, width / 2, cursorY);
    cursorY += arLineH;
  }
  ctx.restore();

  // Subtle gold hairline divider with diamond
  if (dividerGap > 0) {
    const divY = cursorY - arLineH * 0.35 + 24;
    ctx.save();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 140, divY);
    ctx.lineTo(width / 2 - 16, divY);
    ctx.moveTo(width / 2 + 16, divY);
    ctx.lineTo(width / 2 + 140, divY);
    ctx.stroke();

    ctx.translate(width / 2, divY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(-5.5, -5.5, 11, 11);
    ctx.restore();

    cursorY = divY + 54;
  }

  // Draw Bengali translation
  if (bnLines.length > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.direction = 'ltr';
    ctx.fillStyle = pal.textInk;
    ctx.font = `400 ${bnFontSize}px "Noto Sans Bengali", "Cambria", Georgia, serif`;
    for (const l of bnLines) {
      ctx.fillText(l, width / 2, cursorY);
      cursorY += bnLineH;
    }
    ctx.restore();
    if (enLines.length > 0) cursorY += 18;
  }

  // Draw English translation
  if (enLines.length > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.direction = 'ltr';
    ctx.fillStyle = pal.mutedInk;
    ctx.font = `italic 400 ${enFontSize}px "Cambria", Georgia, serif`;
    for (const l of enLines) {
      ctx.fillText(l, width / 2, cursorY);
      cursorY += enLineH;
    }
    ctx.restore();
  }

  // Footer Brand Watermark
  ctx.save();
  ctx.textAlign = 'center';
  ctx.direction = 'ltr';
  ctx.fillStyle = pal.mutedInk;
  ctx.font = '600 20px "Cambria", Georgia, serif';
  ctx.fillText('QURAN MAJID', width / 2, height - 92);
  ctx.restore();

  return canvas;
}
