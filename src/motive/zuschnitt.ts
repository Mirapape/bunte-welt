// Motive auf ihren Inhalt zuschneiden: leere Ränder weg, damit das Motiv die Malfläche gut füllt.

import type { Motiv } from './types';

const RAND = 36;

type Cmd = { c: string; n: number[] };

function parse(d: string): Cmd[] {
  const out: Cmd[] = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const nums = m[2].match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi)?.map(Number) ?? [];
    out.push({ c: m[1], n: nums });
  }
  return out;
}

/** Wie viele Zahlen ein Befehl je Wiederholung hat und welche davon x/y-Koordinaten sind. */
const LAYOUT: Record<string, { size: number; xs: number[]; ys: number[] }> = {
  M: { size: 2, xs: [0], ys: [1] },
  L: { size: 2, xs: [0], ys: [1] },
  T: { size: 2, xs: [0], ys: [1] },
  H: { size: 1, xs: [0], ys: [] },
  V: { size: 1, xs: [], ys: [0] },
  C: { size: 6, xs: [0, 2, 4], ys: [1, 3, 5] },
  S: { size: 4, xs: [0, 2], ys: [1, 3] },
  Q: { size: 4, xs: [0, 2], ys: [1, 3] },
  A: { size: 7, xs: [5], ys: [6] },
};

const f = (v: number) => Math.round(v * 10) / 10;

/** Verschiebt einen Pfad (nur absolute Befehle; ein führendes „m“ gilt als absolut). */
export function verschiebe(d: string, dx: number, dy: number): string {
  return parse(d)
    .map(({ c, n }, i) => {
      const up = c.toUpperCase();
      const abs = c === up || (i === 0 && c === 'm');
      const lay = LAYOUT[up];
      if (!lay || !abs) return c + n.map(f).join(' ');
      const m = n.slice();
      for (let s = 0; s + lay.size <= m.length; s += lay.size) {
        // bei „m“ am Anfang nur das erste Paar verschieben
        if (c === 'm' && s > 0) break;
        for (const x of lay.xs) m[s + x] += dx;
        for (const y of lay.ys) m[s + y] += dy;
      }
      return c + m.map(f).join(' ');
    })
    .join('');
}

/** Ungefähre Umrandung eines Pfads (großzügig: Kontrollpunkte und Bogenradien zählen mit). */
export function umrandung(d: string) {
  let x = 0, y = 0, sx = 0, sy = 0;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (px: number, py: number, r = 0) => {
    x0 = Math.min(x0, px - r);
    y0 = Math.min(y0, py - r);
    x1 = Math.max(x1, px + r);
    y1 = Math.max(y1, py + r);
  };
  for (const { c, n } of parse(d)) {
    const up = c.toUpperCase();
    const rel = c !== up;
    if (up === 'Z') {
      x = sx;
      y = sy;
      continue;
    }
    const lay = LAYOUT[up];
    for (let s = 0; s + lay.size <= n.length; s += lay.size) {
      const bx = rel ? x : 0;
      const by = rel ? y : 0;
      if (up === 'H') {
        x = n[s] + bx;
        add(x, y);
        continue;
      }
      if (up === 'V') {
        y = n[s] + by;
        add(x, y);
        continue;
      }
      if (up === 'A') {
        const r = Math.max(n[s], n[s + 1]);
        const nx = n[s + 5] + bx;
        const ny = n[s + 6] + by;
        // Bogen liegt höchstens einen Radius neben der Sehne
        add((x + nx) / 2, (y + ny) / 2, r);
        x = nx;
        y = ny;
        continue;
      }
      for (let k = 0; k < lay.xs.length; k++) add(n[s + lay.xs[k]] + bx, n[s + lay.ys[k]] + by);
      x = n[s + lay.size - 2] + bx;
      y = n[s + lay.size - 1] + by;
      if (up === 'M' && s === 0) {
        sx = x;
        sy = y;
      }
    }
  }
  return { x0, y0, x1, y1 };
}

/** Schneidet ein Motiv auf seinen Inhalt zu (mit etwas Rand). */
export function zuschneiden(m: Motiv): Motiv {
  if (m.linien) return m; // Linienbilder sind schon zugeschnitten
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of [...m.formen.map((f) => f.d), ...m.details.map((d) => d.d)]) {
    const b = umrandung(p);
    x0 = Math.min(x0, b.x0);
    y0 = Math.min(y0, b.y0);
    x1 = Math.max(x1, b.x1);
    y1 = Math.max(y1, b.y1);
  }
  x0 = Math.max(0, x0 - RAND);
  y0 = Math.max(0, y0 - RAND);
  x1 = Math.min(m.w, x1 + RAND);
  y1 = Math.min(m.h, y1 + RAND);
  const dx = -x0;
  const dy = -y0;
  const teile: Motiv['teile'] = {};
  for (const [k, t] of Object.entries(m.teile)) {
    teile[k] = t.drehpunkt ? { ...t, drehpunkt: [t.drehpunkt[0] + dx, t.drehpunkt[1] + dy] } : t;
  }
  return {
    ...m,
    w: Math.round(x1 - x0),
    h: Math.round(y1 - y0),
    formen: m.formen.map((f) => ({ ...f, d: verschiebe(f.d, dx, dy) })),
    details: m.details.map((d) => ({ ...d, d: verschiebe(d.d, dx, dy) })),
    teile,
  };
}
