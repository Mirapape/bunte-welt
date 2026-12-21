// Ein fertiges Bild für die Erlebniswelt aufbereiten: Motive werden entlang ihrer Formen
// ausgeschnitten und in Ebenen zerlegt, damit bewegliche Teile sich mit den gemalten Farben bewegen.

import type { PictureMeta } from '../domain/picture';
import { motivFuer } from '../motive';
import { ladeLinien, linienBereit } from '../motive/linien';
import { drawDetails, drawVisibleKonturen, KONTUR_BREITE } from '../motive/render';
import type { Detail, Motiv, TeilBewegung } from '../motive/types';
import type { PictureLayers } from '../store/db';

const MAX_SIDE = 1400;
const SVGNS = 'http://www.w3.org/2000/svg';

export interface Auge {
  canvas: HTMLCanvasElement;
  /** Lage in Prozent der Ebene. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Ebene {
  canvas: HTMLCanvasElement;
  /** Lage in Prozent der Figur. */
  x: number;
  y: number;
  w: number;
  h: number;
  bewegung: TeilBewegung | null;
  /** Drehpunkt in Prozent der Ebene. */
  px: number;
  py: number;
  /** Verzögerung der Bewegung in Sekunden (z. B. blinkende Lichter nacheinander). */
  delay: number;
  augen: Auge[];
  /** Funkelpunkte in Prozent der Ebene. */
  funkeln: [number, number][];
}

export interface Figur {
  /** Seitenverhältnis Breite/Höhe der Figur. */
  ratio: number;
  ebenen: Ebene[];
  /** Freies Bild: als Karte zeigen (mit weißem Blatt). */
  karte: boolean;
  /** Das ganze Bild (mit Hintergrund) – für den Bilderrahmen. */
  ganz: HTMLCanvasElement;
  motiv: Motiv | null;
}

async function bitmap(b: Blob | undefined | null) {
  return b ? createImageBitmap(b) : null;
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Das ganze Bild auf weißem Grund (Farbe, Konturen, Details) in reduzierter Größe. */
async function compose(meta: PictureMeta, layers: PictureLayers | undefined, motiv: Motiv | null, withDetails: boolean, maxSide = MAX_SIDE) {
  const s = Math.min(1, maxSide / Math.max(meta.width, meta.height));
  const W = Math.round(meta.width * s);
  const H = Math.round(meta.height * s);
  const c = canvas(W, H);
  const ctx = c.getContext('2d')!;
  const [p, t] = await Promise.all([bitmap(layers?.paint), bitmap(layers?.trace)]);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  if (p && motiv && !withDetails) {
    // Für die Erlebniswelt: Hintergrund-Farbe weglassen, damit der Rand um die Figur weiß bleibt
    const tmp = canvas(W, H);
    const t = tmp.getContext('2d')!;
    t.drawImage(p, 0, 0, W, H);
    t.globalCompositeOperation = 'destination-in';
    if (motiv.linien) {
      t.drawImage(linienBereit(motiv).flaeche, 0, 0, W, H);
    } else {
      t.setTransform(W / motiv.w, 0, 0, W / motiv.w, 0, 0);
      for (const f of motiv.formen) t.fill(new Path2D(f.d), f.evenodd ? 'evenodd' : 'nonzero');
    }
    ctx.drawImage(tmp, 0, 0);
    tmp.width = tmp.height = 0;
  } else if (p) ctx.drawImage(p, 0, 0, W, H);
  if (t) ctx.drawImage(t, 0, 0, W, H);
  p?.close();
  t?.close();
  const k = motiv ? W / motiv.w : 1;
  if (motiv && meta.motifState?.konturStil !== 'nachgezeichnet') drawVisibleKonturen(ctx, motiv, k);
  if (motiv && withDetails) drawDetails(ctx, motiv, k);
  return { c, W, H, k };
}

function bboxOf(svg: SVGSVGElement, d: string) {
  const el = document.createElementNS(SVGNS, 'path');
  el.setAttribute('d', d);
  svg.appendChild(el);
  const b = el.getBBox();
  el.remove();
  return { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height };
}

/** Bereitet ein Bild für die Erlebniswelt vor. */
/** Gibt den Canvas-Speicher einer Figur frei (wichtig für Safari auf dem iPad). */
export function freeFigur(f: Figur) {
  for (const e of f.ebenen) {
    e.canvas.width = e.canvas.height = 0;
    for (const a of e.augen) a.canvas.width = a.canvas.height = 0;
  }
  f.ganz.width = f.ganz.height = 0;
}

export async function figurFor(meta: PictureMeta, layers: PictureLayers | undefined, maxSide = MAX_SIDE): Promise<Figur> {
  const motiv = motivFuer(meta) ?? null;
  await ladeLinien(motiv);
  const ganz = (await compose(meta, layers, motiv, true, maxSide)).c;
  if (!motiv) {
    return {
      ratio: meta.width / meta.height,
      karte: true,
      ganz,
      motiv: null,
      ebenen: [
        {
          canvas: ganz,
          x: 0,
          y: 0,
          w: 100,
          h: 100,
          bewegung: null,
          px: 50,
          py: 50,
          delay: 0,
          augen: [],
          funkeln: meta.sparkles.map(([x, y]) => [x * 100, y * 100]),
        },
      ],
    };
  }

  const { c: src, W, H, k } = await compose(meta, layers, motiv, false, maxSide);
  if (motiv.linien) return linienFigur(meta, motiv, src, k, ganz);
  const paths = motiv.formen.map((f) => new Path2D(f.d));
  const rule = (i: number) => (motiv.formen[i].evenodd ? 'evenodd' : 'nonzero') as CanvasFillRule;
  // Kontur-Rand der Maske: so breit wie der breiteste Nachzeichen-Strich
  const randBreite = Math.max(KONTUR_BREITE, (17 * meta.scale) / (meta.width / motiv.w)) + 4;

  // Läufe aufeinanderfolgender Formen mit derselben Bewegung bilden eine Ebene
  type Lauf = { teil: string | null; idx: number[] };
  const laeufe: Lauf[] = [];
  motiv.formen.forEach((f, i) => {
    const teil = f.teil && motiv.teile[f.teil] ? f.teil : null;
    const einzeln = teil && ['blinken', 'fallen'].includes(motiv.teile[teil].art);
    const last = laeufe[laeufe.length - 1];
    if (last && last.teil === teil && !einzeln) last.idx.push(i);
    else laeufe.push({ teil, idx: [i] });
  });

  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  document.body.appendChild(svg);
  try {
    const boxes = motiv.formen.map((f) => bboxOf(svg, f.d));
    const pad = randBreite / 2 + 2;
    // Gesamtumriss der Figur (ohne Hintergrund)
    let gx0 = Infinity, gy0 = Infinity, gx1 = -Infinity, gy1 = -Infinity;
    for (const b of boxes) {
      gx0 = Math.min(gx0, b.x0 - pad);
      gy0 = Math.min(gy0, b.y0 - pad);
      gx1 = Math.max(gx1, b.x1 + pad);
      gy1 = Math.max(gy1, b.y1 + pad);
    }
    gx0 = Math.max(0, gx0);
    gy0 = Math.max(0, gy0);
    gx1 = Math.min(motiv.w, gx1);
    gy1 = Math.min(motiv.h, gy1);
    const gw = gx1 - gx0;
    const gh = gy1 - gy0;
    // Mitte des festen Körpers (für Drehpunkte)
    let sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity;
    motiv.formen.forEach((f, i) => {
      if (f.teil && motiv.teile[f.teil]) return;
      const b = boxes[i];
      sx0 = Math.min(sx0, b.x0);
      sy0 = Math.min(sy0, b.y0);
      sx1 = Math.max(sx1, b.x1);
      sy1 = Math.max(sy1, b.y1);
    });
    const cx = isFinite(sx0) ? (sx0 + sx1) / 2 : motiv.w / 2;
    const cy = isFinite(sy0) ? (sy0 + sy1) / 2 : motiv.h / 2;

    // Feste Details der Form zuordnen, in der ihr Mittelpunkt liegt
    const probe = canvas(2, 2).getContext('2d')!;
    const detailHost = motiv.details.map((d) => {
      const b = bboxOf(svg, d.d);
      const mx = (b.x0 + b.x1) / 2;
      const my = (b.y0 + b.y1) / 2;
      let host = -1;
      paths.forEach((p, i) => {
        if (probe.isPointInPath(p, mx, my, rule(i))) host = i;
      });
      return { d, host, b };
    });

    const ebenen: Ebene[] = [];
    const blinkZaehler = { n: 0 };
    for (const lauf of laeufe) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const i of lauf.idx) {
        x0 = Math.min(x0, boxes[i].x0 - pad);
        y0 = Math.min(y0, boxes[i].y0 - pad);
        x1 = Math.max(x1, boxes[i].x1 + pad);
        y1 = Math.max(y1, boxes[i].y1 + pad);
      }
      x0 = Math.max(gx0, x0);
      y0 = Math.max(gy0, y0);
      x1 = Math.min(gx1, x1);
      y1 = Math.min(gy1, y1);
      const pw = Math.ceil((x1 - x0) * k);
      const ph = Math.ceil((y1 - y0) * k);
      if (pw <= 1 || ph <= 1) continue;
      const c = canvas(pw, ph);
      const ctx = c.getContext('2d')!;
      // Maske: eigene Formen mit Kontur, ohne spätere Formen
      ctx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      ctx.fillStyle = '#000';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = randBreite;
      ctx.lineJoin = 'round';
      for (const i of lauf.idx) {
        ctx.fill(paths[i], rule(i));
        ctx.stroke(paths[i]);
      }
      ctx.globalCompositeOperation = 'destination-out';
      const last = lauf.idx[lauf.idx.length - 1];
      for (let l = last + 1; l < paths.length; l++) ctx.fill(paths[l], rule(l));
      // Bildinhalt hineinlegen
      ctx.globalCompositeOperation = 'source-in';
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(src, x0 * k, y0 * k, pw, ph, 0, 0, pw, ph);
      ctx.globalCompositeOperation = 'source-over';
      // Details dieser Ebene (ohne Augen, wenn sie blinzeln)
      const meine = detailHost.filter((h) => lauf.idx.includes(h.host));
      const blink = !!motiv.blinzeln;
      const fest: Detail[] = meine.filter((h) => !(blink && h.d.auge)).map((h) => h.d);
      ctx.setTransform(1, 0, 0, 1, -x0 * k, -y0 * k);
      drawDetails(ctx, motiv, k, fest);
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // Augen zum Blinzeln: je Auge (aufeinanderfolgende Augen-Details) eine kleine Fläche
      const augen: Auge[] = [];
      if (blink) {
        const gruppen: { d: Detail[]; b: { x0: number; y0: number; x1: number; y1: number } }[] = [];
        for (const h of meine) {
          if (!h.d.auge) continue;
          const g = gruppen[gruppen.length - 1];
          const big = h.d.fill !== '#fff';
          if (g && !big) {
            g.d.push(h.d);
          } else {
            gruppen.push({ d: [h.d], b: { ...h.b } });
          }
        }
        for (const g of gruppen) {
          const ax0 = g.b.x0 - 2, ay0 = g.b.y0 - 2, ax1 = g.b.x1 + 2, ay1 = g.b.y1 + 2;
          const ac = canvas((ax1 - ax0) * k, (ay1 - ay0) * k);
          const actx = ac.getContext('2d')!;
          actx.translate(-ax0 * k, -ay0 * k);
          drawDetails(actx, motiv, k, g.d);
          augen.push({
            canvas: ac,
            x: ((ax0 - x0) / (x1 - x0)) * 100,
            y: ((ay0 - y0) / (y1 - y0)) * 100,
            w: ((ax1 - ax0) / (x1 - x0)) * 100,
            h: ((ay1 - ay0) / (y1 - y0)) * 100,
          });
        }
      }

      const bew = lauf.teil ? motiv.teile[lauf.teil] : null;
      // Drehpunkt: angegeben, sonst der Punkt der Ebene, der dem Körper am nächsten liegt
      let [px, py] = bew?.drehpunkt ?? [Math.min(x1, Math.max(x0, cx)), Math.min(y1, Math.max(y0, cy))];
      if (bew?.art === 'flackern' && !bew.drehpunkt) {
        px = (x0 + x1) / 2;
        py = y0;
      }
      const funkeln: [number, number][] = [];
      for (const [fx, fy] of meta.sparkles) {
        const ux = fx * motiv.w;
        const uy = fy * motiv.h;
        if (ux < x0 || ux > x1 || uy < y0 || uy > y1) continue;
        const a = ctx.getImageData(Math.floor((ux - x0) * k), Math.floor((uy - y0) * k), 1, 1).data[3];
        if (a > 200) funkeln.push([((ux - x0) / (x1 - x0)) * 100, ((uy - y0) / (y1 - y0)) * 100]);
      }
      ebenen.push({
        canvas: c,
        x: ((x0 - gx0) / gw) * 100,
        y: ((y0 - gy0) / gh) * 100,
        w: ((x1 - x0) / gw) * 100,
        h: ((y1 - y0) / gh) * 100,
        bewegung: bew,
        px: ((px - x0) / (x1 - x0)) * 100,
        py: ((py - y0) / (y1 - y0)) * 100,
        delay: bew?.art === 'blinken' || bew?.art === 'fallen' ? blinkZaehler.n++ * 0.45 : 0,
        augen,
        funkeln,
      });
    }
    return { ratio: gw / gh, ebenen, karte: false, ganz, motiv };
  } finally {
    svg.remove();
    src.width = src.height = 0;
    void W;
    void H;
  }
}

/** Linienbild: eine einzige Ebene entlang des Umrisses, mit weißem Aufkleber-Rand. */
function linienFigur(meta: PictureMeta, motiv: Motiv, src: HTMLCanvasElement, k: number, ganz: HTMLCanvasElement): Figur {
  const W = src.width;
  const H = src.height;
  const c = canvas(W, H);
  const ctx = c.getContext('2d')!;
  const flaeche = linienBereit(motiv).flaeche;
  // Rand: Umriss ringsum versetzt zeichnen
  const r = Math.max(3, KONTUR_BREITE * 0.6 * k);
  for (let a = 0; a < 16; a++) {
    const w = (a / 16) * Math.PI * 2;
    ctx.drawImage(flaeche, Math.cos(w) * r, Math.sin(w) * r, W, H);
  }
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // Bild innerhalb des Umrisses
  const innen = canvas(W, H);
  const ictx = innen.getContext('2d')!;
  ictx.drawImage(flaeche, 0, 0, W, H);
  ictx.globalCompositeOperation = 'source-in';
  ictx.drawImage(src, 0, 0);
  ctx.drawImage(innen, 0, 0);
  innen.width = innen.height = 0;
  drawDetails(ctx, motiv, k);
  src.width = src.height = 0;
  const funkeln: [number, number][] = [];
  for (const [fx, fy] of meta.sparkles) {
    const a = ctx.getImageData(Math.floor(fx * (W - 1)), Math.floor(fy * (H - 1)), 1, 1).data[3];
    if (a > 200) funkeln.push([fx * 100, fy * 100]);
  }
  return {
    ratio: W / H,
    karte: false,
    ganz,
    motiv,
    ebenen: [{ canvas: c, x: 0, y: 0, w: 100, h: 100, bewegung: null, px: 50, py: 50, delay: 0, augen: [], funkeln }],
  };
}
