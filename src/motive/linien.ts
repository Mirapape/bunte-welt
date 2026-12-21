// Bilder eines Linienbild-Motivs laden und eingefärbt zeichnen.

import { freeCanvas, makeCanvas } from '../paint/engine';
import type { Motiv } from './types';

export interface LinienBilder {
  kontur: HTMLImageElement;
  detail: HTMLImageElement;
  flaeche: HTMLImageElement;
}

const cache = new Map<string, LinienBilder>();
const laden = new Map<string, Promise<LinienBilder>>();

async function bild(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** Lädt die Bilder eines Linienbild-Motivs (einmal je Motiv). Für andere Motive sofort fertig. */
export function ladeLinien(m: Motiv | null | undefined): Promise<LinienBilder | null> {
  if (!m?.linien) return Promise.resolve(null);
  const l = m.linien;
  let p = laden.get(m.id);
  if (!p) {
    p = Promise.all([bild(l.kontur), bild(l.detail), bild(l.flaeche)]).then(([kontur, detail, flaeche]) => {
      const b = { kontur, detail, flaeche };
      cache.set(m.id, b);
      return b;
    });
    p.catch(() => laden.delete(m.id));
    laden.set(m.id, p);
  }
  return p;
}

/** Die geladenen Bilder (vorher ladeLinien abwarten). */
export function linienBereit(m: Motiv): LinienBilder {
  const b = cache.get(m.id);
  if (!b) throw new Error(`Linienbild ${m.id} ist noch nicht geladen`);
  return b;
}

/** Zeichnet ein Linienbild eingefärbt in den Bereich (0,0)–(w,h) des aktuellen Koordinatensystems. */
export function zeichneGetoent(ctx: CanvasRenderingContext2D, img: HTMLImageElement, farbe: string, w: number, h: number) {
  const t = ctx.getTransform();
  const sx = Math.hypot(t.a, t.b) || 1;
  const sy = Math.hypot(t.c, t.d) || 1;
  const tmp = makeCanvas(Math.max(1, Math.ceil(w * sx)), Math.max(1, Math.ceil(h * sy)));
  const c = tmp.getContext('2d')!;
  c.drawImage(img, 0, 0, tmp.width, tmp.height);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = farbe;
  c.fillRect(0, 0, tmp.width, tmp.height);
  ctx.drawImage(tmp, 0, 0, w, h);
  freeCanvas(tmp);
}
