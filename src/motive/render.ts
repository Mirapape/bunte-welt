import { linienBereit, zeichneGetoent } from './linien';
import type { Detail, Motiv } from './types';

/** Konturbreite im Motiv-Raster (bei 1000 Einheiten Breite). */
export const KONTUR_BREITE = 10;
export const KONTUR_FARBE = '#2b2340';
export const GUIDE_FARBE = '#d3cfd9';

function detailSvg(d: Detail): string {
  const fill = d.fill ?? 'none';
  const stroke = d.stroke ? ` stroke="${d.stroke}" stroke-width="${d.width ?? 6}" stroke-linecap="round" stroke-linejoin="round"` : '';
  return `<path d="${d.d}" fill="${fill}"${stroke}/>`;
}

export function detailsSvg(m: Motiv): string {
  return m.details.map(detailSvg).join('');
}

/** Ausmalvorlage als SVG (weiße Flächen, dunkle Konturen) – für Kacheln und Vorschauen. */
export function motivSvg(m: Motiv, opts: { fill?: string; kontur?: string; width?: number } = {}): string {
  const fill = opts.fill ?? '#fff';
  const kontur = opts.kontur ?? KONTUR_FARBE;
  const width = opts.width ?? KONTUR_BREITE;
  const shapes = m.formen
    .map(
      (f) =>
        `<path d="${f.d}" fill="${fill}"${f.evenodd ? ' fill-rule="evenodd"' : ''} stroke="${kontur}" stroke-width="${width}" stroke-linejoin="round"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}">${shapes}${detailsSvg(m)}</svg>`;
}

/** Zeichnet feste Details mit Path2D (für Vorschaubild und Export). */
export function drawDetails(ctx: CanvasRenderingContext2D, m: Motiv, k: number, only?: Detail[]) {
  if (m.linien) {
    zeichneGetoent(ctx, linienBereit(m).detail, KONTUR_FARBE, m.w * k, m.h * k);
    return;
  }
  ctx.save();
  ctx.scale(k, k);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const d of only ?? m.details) {
    const p = new Path2D(d.d);
    if (d.fill) {
      ctx.fillStyle = d.fill;
      ctx.fill(p);
    }
    if (d.stroke) {
      ctx.strokeStyle = d.stroke;
      ctx.lineWidth = d.width ?? 6;
      ctx.stroke(p);
    }
  }
  ctx.restore();
}

/** Zeichnet alle Konturen in einer Farbe (direktes Ausmalen: schwarze Konturen). */
export function drawKonturen(ctx: CanvasRenderingContext2D, m: Motiv, k: number, color = KONTUR_FARBE) {
  ctx.save();
  ctx.scale(k, k);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = KONTUR_BREITE;
  for (const f of m.formen) ctx.stroke(new Path2D(f.d));
  ctx.restore();
}

/**
 * Zeichnet nur die sichtbaren Konturen: spätere Formen verdecken frühere.
 * k = Zielpixel je Motiv-Einheit.
 */
export function drawVisibleKonturen(ctx: CanvasRenderingContext2D, m: Motiv, k: number, color = KONTUR_FARBE, width = KONTUR_BREITE) {
  if (m.linien) {
    zeichneGetoent(ctx, linienBereit(m).kontur, color, m.w * k, m.h * k);
    return;
  }
  const w = Math.ceil(ctx.canvas.width);
  const h = Math.ceil(ctx.canvas.height);
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const t = tmp.getContext('2d')!;
  t.setTransform(k, 0, 0, k, 0, 0);
  t.lineJoin = 'round';
  t.lineCap = 'round';
  t.strokeStyle = color;
  t.lineWidth = width;
  for (const f of m.formen) {
    const p = new Path2D(f.d);
    t.globalCompositeOperation = 'destination-out';
    t.fill(p, f.evenodd ? 'evenodd' : 'nonzero');
    t.globalCompositeOperation = 'source-over';
    t.stroke(p);
  }
  ctx.drawImage(tmp, 0, 0);
  tmp.width = tmp.height = 1;
}
