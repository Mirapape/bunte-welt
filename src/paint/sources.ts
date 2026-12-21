import type { Farbe } from './colors';
import { drawPatternTile, seeded } from './patterns';

/** Kachelgröße in CSS-Pixeln; wird mit der Blattauflösung skaliert. */
const TILE_CSS: Record<Farbe['kind'], number> = {
  solid: 0,
  metallic: 90,
  glitter: 70,
  along: 0,
  pattern: 64,
};

const tileCache = new Map<string, HTMLCanvasElement>();

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function mix(hex: string, other: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex);
  const b = p(other);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
}

export { mix };

/** Liefert eine nahtlose Kachel für Farben mit Struktur (Metallic, Glitzer, Muster). */
export function tileFor(f: Farbe, scale: number): HTMLCanvasElement | null {
  if (f.kind === 'solid' || f.kind === 'along') return null;
  const key = `${f.id}@${scale.toFixed(2)}`;
  const hit = tileCache.get(key);
  if (hit) return hit;
  const s = Math.round(TILE_CSS[f.kind] * scale);
  const c = canvas(s, s);
  const ctx = c.getContext('2d')!;
  if (f.kind === 'pattern') {
    drawPatternTile(ctx, f.pattern, s, f.bg, f.fg);
  } else if (f.kind === 'metallic') {
    // Diagonale Glanzbänder. Der Verlauf wiederholt sich mit Periode 0,5,
    // dadurch passen gegenüberliegende Kachelränder exakt zusammen.
    const g = ctx.createLinearGradient(0, 0, s, s);
    const half: [number, string][] = [
      [0, f.dark],
      [0.12, f.base],
      [0.22, f.light],
      [0.32, f.base],
    ];
    for (const [o, col] of half) {
      g.addColorStop(o, col);
      g.addColorStop(o + 0.5, col);
    }
    g.addColorStop(1, f.dark);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    const rnd = seeded(s);
    for (let i = 0; i < s * 0.6; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.15 + rnd() * 0.25})`;
      ctx.fillRect(rnd() * s, rnd() * s, scale, scale);
    }
  } else if (f.kind === 'glitter') {
    ctx.fillStyle = f.color;
    ctx.fillRect(0, 0, s, s);
    const rnd = seeded(s * 31 + f.color.length);
    const n = Math.round((s * s) / (6 * scale * scale));
    for (let i = 0; i < n; i++) {
      const t = rnd();
      ctx.fillStyle =
        t < 0.42 ? mix(f.color, '#ffffff', 0.55) : t < 0.8 ? mix(f.color, '#000000', 0.28) : t < 0.93 ? '#ffffff' : mix(f.color, '#ffffff', 0.25);
      const r = (0.6 + rnd() * 1.1) * scale;
      const x = rnd() * s;
      const y = rnd() * s;
      for (const dx of [-s, 0, s])
        for (const dy of [-s, 0, s]) {
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
    }
  }
  tileCache.set(key, c);
  return c;
}

/** Füllstil für Striche und Flächen (außer Regenbogen/Verlauf, die entlang des Strichs gefärbt werden). */
export function fillStyleFor(
  ctx: CanvasRenderingContext2D,
  f: Farbe,
  scale: number,
): string | CanvasPattern {
  if (f.kind === 'solid') return f.color;
  if (f.kind === 'along') return f.stops[0];
  const tile = tileFor(f, scale)!;
  return ctx.createPattern(tile, 'repeat')!;
}

/** Farbe an einer Position entlang des Strichs (Regenbogen, Verlauf), hin und zurück. */
export function alongColor(f: Extract<Farbe, { kind: 'along' }>, distance: number, period: number): string {
  const stops = f.stops;
  if (stops.length === 1) return stops[0];
  // Regenbogen läuft im Kreis, Verlauf pendelt hin und her
  const cyclic = f.id.includes('regenbogen');
  let t = (distance / period) % 1;
  if (!cyclic) t = t < 0.5 ? t * 2 : 2 - t * 2;
  const pos = t * (cyclic ? stops.length : stops.length - 1);
  const i = Math.floor(pos) % stops.length;
  const j = cyclic ? (i + 1) % stops.length : Math.min(i + 1, stops.length - 1);
  return mix(stops[i], stops[j], pos - Math.floor(pos));
}

/** Weiß-silberne Glitzerkörnchen, die über Regenbogen-Glitzer gelegt werden (deckend, daher wiederholbar). */
export function speckleTile(scale: number): HTMLCanvasElement {
  const key = `speckle@${scale.toFixed(2)}`;
  const hit = tileCache.get(key);
  if (hit) return hit;
  const s = Math.round(70 * scale);
  const c = canvas(s, s);
  const ctx = c.getContext('2d')!;
  const rnd = seeded(4242);
  const n = Math.round((s * s) / (18 * scale * scale));
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = rnd() < 0.7 ? '#ffffff' : '#fff6c9';
    const r = (0.5 + rnd() * 0.9) * scale;
    const x = rnd() * s;
    const y = rnd() * s;
    for (const dx of [-s, 0, s])
      for (const dy of [-s, 0, s]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  tileCache.set(key, c);
  return c;
}

/** Wachsige Körnung für den Buntstift (Alpha-Maske). */
export function grainTile(scale: number): HTMLCanvasElement {
  const key = `grain@${scale.toFixed(2)}`;
  const hit = tileCache.get(key);
  if (hit) return hit;
  const s = Math.round(48 * scale);
  const c = canvas(s, s);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(s, s);
  const rnd = seeded(77);
  for (let i = 0; i < s * s; i++) {
    const r = rnd();
    img.data[i * 4 + 3] = r < 0.12 ? 60 + r * 400 : 215 + rnd() * 40;
  }
  ctx.putImageData(img, 0, 0);
  tileCache.set(key, c);
  return c;
}

let grainUrl: string | null = null;
/** Dieselbe Körnung als CSS-Maske für die Live-Vorschau des Strichs. */
export function grainMaskUrl(): string {
  grainUrl ??= grainTile(1).toDataURL();
  return grainUrl;
}

const previewCache = new Map<string, string>();

/** Kleines Vorschaubild einer Farbe (für Palette, Farbkachel und eingefärbte Werkzeuge). */
export function previewUrl(f: Farbe, size = 64): string {
  const key = `${f.id}#${size}`;
  const hit = previewCache.get(key);
  if (hit) return hit;
  const c = canvas(size, size);
  const ctx = c.getContext('2d')!;
  if (f.kind === 'along') {
    const g = ctx.createLinearGradient(0, size, size, 0);
    const n = f.stops.length;
    f.stops.forEach((col, i) => g.addColorStop(n === 1 ? 0 : i / (n - 1), col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    if (f.glitter) {
      ctx.fillStyle = ctx.createPattern(speckleTile(0.6), 'repeat')!;
      ctx.fillRect(0, 0, size, size);
    }
  } else {
    const scale = f.kind === 'pattern' ? size / 64 : size / 80;
    ctx.fillStyle = fillStyleFor(ctx, f, scale);
    ctx.fillRect(0, 0, size, size);
  }
  const url = c.toDataURL();
  previewCache.set(key, url);
  return url;
}
