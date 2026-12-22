// Ein Motiv auf einem konkreten Blatt: abgetastete Konturen, Flächenkarte, Ebenen.

import { freeCanvas, makeCanvas, type RegionMask } from '../paint/engine';
import { reihenfolge } from '../domain/tracing';
import { GUIDE_FARBE, KONTUR_BREITE, KONTUR_FARBE, drawDetails } from './render';
import { linienBereit, zeichneGetoent, type LinienBilder } from './linien';
import type { Motiv } from './types';

export interface KonturSamples {
  id: string;
  /** Punkte in Blattpixeln, etwa alle 2–3 Pixel. */
  xs: Float32Array;
  ys: Float32Array;
  /** Sichtbar = nicht von einer späteren Form verdeckt. */
  visible: Uint8Array;
  visibleCount: number;
  closed: boolean;
  laenge: number;
}

const SVGNS = 'http://www.w3.org/2000/svg';

/** Höchstzahl der Flächen eines Linienbilds (16-Bit-Flächenkarte, 0 = Hintergrund, 0xffff = frei). */
const MAX_FLAECHEN = 65000;

export class MotifRuntime {
  readonly motiv: Motiv;
  readonly w: number;
  readonly h: number;
  /** Blattpixel pro Motiv-Einheit. */
  readonly k: number;
  readonly konturen!: KonturSamples[];
  readonly order: string[];
  private paths: Path2D[];
  /** Flächen-ID je Blattpixel: 0 = Hintergrund, i+1 = Form i. */
  private regionMap!: Uint8Array | Uint16Array;
  private bboxes!: { x0: number; y0: number; x1: number; y1: number }[];
  private masks = new Map<number, RegionMask>();
  /** Bei Linienbildern: die geladenen Linien. */
  private linien: LinienBilder | null = null;

  constructor(motiv: Motiv, w: number, h: number) {
    this.motiv = motiv;
    this.w = w;
    this.h = h;
    this.k = w / motiv.w;
    this.paths = motiv.formen.map((f) => new Path2D(f.d));
    if (motiv.linien) {
      this.linien = linienBereit(motiv);
      const { map, bboxes } = this.buildLinienRegions();
      this.regionMap = map;
      this.bboxes = bboxes;
      this.konturen = motiv.linien.konturen.map((k) => this.sampleKontur(k.id, k.teile));
      this.order = reihenfolge(this.konturen.map((c) => ({ id: c.id, laenge: c.laenge })));
      return;
    }
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    document.body.appendChild(svg);
    try {
      const boxes = motiv.formen.map((f) => {
        const el = document.createElementNS(SVGNS, 'path');
        el.setAttribute('d', f.d);
        svg.appendChild(el);
        const b = el.getBBox();
        el.remove();
        const pad = KONTUR_BREITE;
        return {
          x0: Math.max(0, Math.floor((b.x - pad) * this.k)),
          y0: Math.max(0, Math.floor((b.y - pad) * this.k)),
          x1: Math.min(w - 1, Math.ceil((b.x + b.width + pad) * this.k)),
          y1: Math.min(h - 1, Math.ceil((b.y + b.height + pad) * this.k)),
        };
      });
      const { map, bboxes } = this.buildRegions(boxes);
      this.regionMap = map;
      this.bboxes = bboxes;
      this.konturen = this.sample(svg);
    } finally {
      svg.remove();
    }
    this.order = reihenfolge(this.konturen.filter((c) => c.visibleCount > 0).map((c) => ({ id: c.id, laenge: c.laenge })));
  }

  // ───────────────────────── Flächen ─────────────────────────

  private buildRegions(boxes: { x0: number; y0: number; x1: number; y1: number }[]) {
    const { w, h, k } = this;
    const map = new Uint8Array(w * h);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const bboxes = [{ x0: 0, y0: 0, x1: w - 1, y1: h - 1 }];
    this.motiv.formen.forEach((f, i) => {
      const id = i + 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const bb = boxes[i];
      if (bb.x1 < bb.x0 || bb.y1 < bb.y0) {
        bboxes.push({ x0: 0, y0: 0, x1: 0, y1: 0 });
        return;
      }
      ctx.clearRect(bb.x0, bb.y0, bb.x1 - bb.x0 + 1, bb.y1 - bb.y0 + 1);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.fillStyle = '#000';
      ctx.fill(this.paths[i], f.evenodd ? 'evenodd' : 'nonzero');
      const img = ctx.getImageData(bb.x0, bb.y0, bb.x1 - bb.x0 + 1, bb.y1 - bb.y0 + 1);
      const bw = img.width;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < img.height; y++) {
        for (let x = 0; x < bw; x++) {
          if (img.data[(y * bw + x) * 4 + 3] >= 128) {
            const gx = bb.x0 + x;
            const gy = bb.y0 + y;
            map[gy * w + gx] = id;
            if (gx < x0) x0 = gx;
            if (gx > x1) x1 = gx;
            if (gy < y0) y0 = gy;
            if (gy > y1) y1 = gy;
          }
        }
      }
      bboxes.push(x1 < 0 ? { x0: 0, y0: 0, x1: 0, y1: 0 } : { x0, y0, x1, y1 });
    });
    freeCanvas(c);
    return { map, bboxes };
  }

  /**
   * Flächen eines Linienbilds: zusammenhängende Stellen zwischen den Linien. Die Linien selbst
   * werden der nächsten Fläche zugeschlagen, damit Farbe bis zur Mitte der Linie reicht.
   */
  private buildLinienRegions() {
    const { w, h } = this;
    const l = this.linien!;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(l.kontur, 0, 0, w, h);
    ctx.drawImage(l.detail, 0, 0, w, h);
    const tinte = ctx.getImageData(0, 0, w, h).data;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(l.flaeche, 0, 0, w, h);
    const innen = ctx.getImageData(0, 0, w, h).data;
    freeCanvas(c);

    // 16 Bit: auch große Ausmalbilder mit Hunderten von Flächen
    const FREI = 0xffff;
    const map = new Uint16Array(w * h).fill(FREI);
    const n = w * h;
    // Außen = Hintergrund (0)
    for (let i = 0; i < n; i++) if (innen[i * 4 + 3] < 128) map[i] = 0;
    // Flächen zwischen den Linien finden
    const label = new Int32Array(n).fill(-1);
    const queue = new Int32Array(n);
    const comps: { size: number; px: number }[] = [];
    for (let i = 0; i < n; i++) {
      if (map[i] !== FREI || tinte[i * 4 + 3] >= 128 || label[i] >= 0) continue;
      const id = comps.length;
      let head = 0, tail = 0;
      queue[tail++] = i;
      label[i] = id;
      while (head < tail) {
        const p = queue[head++];
        const x = p % w;
        const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w];
        for (const q of nb) {
          if (q < 0 || q >= n || label[q] >= 0 || map[q] !== FREI || tinte[q * 4 + 3] >= 128) continue;
          label[q] = id;
          queue[tail++] = q;
        }
      }
      comps.push({ size: tail, px: i });
    }
    // Große Flächen bekommen eine Nummer (max. 65 000), winzige werden wie Linie behandelt
    const minSize = Math.max(24, (w * h) / 40000);
    const groesse = comps.map((cp, id) => ({ id, size: cp.size })).filter((cp) => cp.size >= minSize);
    groesse.sort((a, b) => b.size - a.size);
    const nummer = new Int32Array(comps.length).fill(-1);
    groesse.slice(0, MAX_FLAECHEN).forEach((cp, i) => (nummer[cp.id] = i + 1));
    let tail = 0;
    for (let i = 0; i < n; i++) {
      if (map[i] === 0) {
        queue[tail++] = i;
        continue;
      }
      const lb = label[i];
      if (lb >= 0 && nummer[lb] > 0) {
        map[i] = nummer[lb];
        queue[tail++] = i;
      }
    }
    // Linien und Winzlinge der nächsten Fläche zuschlagen (Ausbreitung in Ringen)
    let head = 0;
    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const v = map[p];
      const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w];
      for (const q of nb) {
        if (q < 0 || q >= n || map[q] !== FREI) continue;
        map[q] = v;
        queue[tail++] = q;
      }
    }
    const count = Math.min(MAX_FLAECHEN, groesse.length) + 1;
    const bboxes = Array.from({ length: count }, () => ({ x0: w, y0: h, x1: -1, y1: -1 }));
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const b = bboxes[map[i]];
        if (!b) continue;
        if (x < b.x0) b.x0 = x;
        if (x > b.x1) b.x1 = x;
        if (y < b.y0) b.y0 = y;
        if (y > b.y1) b.y1 = y;
      }
    }
    for (const b of bboxes) if (b.x1 < 0) Object.assign(b, { x0: 0, y0: 0, x1: 0, y1: 0 });
    return { map, bboxes };
  }

  /**
   * Kontur eines Linienbilds: ihre Mittellinien gleichmäßig abgetastet und hintereinandergehängt.
   * Zwischen zwei Linien liegt ein unsichtbarer Punkt, damit nichts quer verbunden wird.
   */
  private sampleKontur(id: string, teile: number[][]): KonturSamples {
    const linien = teile.map((s) => this.sampleLinie(s));
    if (linien.length === 1) return { ...linien[0], id };
    const xs: number[] = [];
    const ys: number[] = [];
    const vis: number[] = [];
    let laenge = 0;
    linien.forEach((l, i) => {
      if (i > 0) {
        // Trenner an der Stelle des letzten Punkts
        xs.push(xs[xs.length - 1]);
        ys.push(ys[ys.length - 1]);
        vis.push(0);
      }
      const n = l.xs.length + (l.closed ? 1 : 0); // geschlossene Linien wieder zum Anfang führen
      for (let j = 0; j < n; j++) {
        xs.push(l.xs[j % l.xs.length]);
        ys.push(l.ys[j % l.ys.length]);
        vis.push(1);
      }
      laenge += l.laenge;
    });
    const visible = Uint8Array.from(vis);
    return { id, xs: Float32Array.from(xs), ys: Float32Array.from(ys), visible, visibleCount: visible.reduce((a, b) => a + b, 0), closed: false, laenge };
  }

  /** Eine Mittellinie (Motiv-Einheiten) etwa alle 2,5 Blattpixel abtasten. */
  private sampleLinie(s: number[]): KonturSamples {
    const step = 2.5;
    const pts: [number, number][] = [];
    for (let i = 0; i + 1 < s.length; i += 2) pts.push([s[i] * this.k, s[i + 1] * this.k]);
    const closed = pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1;
    const xs: number[] = [];
    const ys: number[] = [];
    let rest = 0;
    let laenge = 0;
    xs.push(pts[0][0]);
    ys.push(pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const seg = Math.hypot(bx - ax, by - ay);
      laenge += seg;
      let t = step - rest;
      while (t <= seg) {
        xs.push(ax + ((bx - ax) * t) / seg);
        ys.push(ay + ((by - ay) * t) / seg);
        t += step;
      }
      rest = seg - (t - step);
    }
    if (!closed) {
      const [lx, ly] = pts[pts.length - 1];
      xs.push(lx);
      ys.push(ly);
    } else if (xs.length > 2 && Math.hypot(xs[0] - xs[xs.length - 1], ys[0] - ys[ys.length - 1]) < step / 2) {
      xs.pop();
      ys.pop();
    }
    const visible = new Uint8Array(xs.length).fill(1);
    return { id: '', xs: Float32Array.from(xs), ys: Float32Array.from(ys), visible, visibleCount: xs.length, closed, laenge };
  }

  /** Fläche unter einem Blattpunkt (0 = Hintergrund). */
  regionAt(x: number, y: number): number {
    const xi = Math.min(this.w - 1, Math.max(0, Math.round(x)));
    const yi = Math.min(this.h - 1, Math.max(0, Math.round(y)));
    return this.regionMap[yi * this.w + xi];
  }

  /** Alpha-Maske einer Fläche (zwischengespeichert). */
  maskFor(region: number): RegionMask {
    const cached = this.masks.get(region);
    if (cached) return cached;
    const r0 = this.bboxes[region];
    const bb = {
      x0: Math.max(0, r0.x0 - 2),
      y0: Math.max(0, r0.y0 - 2),
      x1: Math.min(this.w - 1, r0.x1 + 2),
      y1: Math.min(this.h - 1, r0.y1 + 2),
    };
    const mw = bb.x1 - bb.x0 + 1;
    const mh = bb.y1 - bb.y0 + 1;
    const canvas = makeCanvas(mw, mh);
    const ctx = canvas.getContext('2d')!;
    if (this.linien) {
      // Linienbild: Maske aus der Flächenkarte (die Kanten liegen unter den Linien)
      const img = ctx.createImageData(mw, mh);
      for (let y = 0; y < mh; y++) {
        const row = (bb.y0 + y) * this.w + bb.x0;
        for (let x = 0; x < mw; x++) if (this.regionMap[row + x] === region) img.data[(y * mw + x) * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return this.cacheMask(region, { x: bb.x0, y: bb.y0, w: mw, h: mh, canvas });
    }
    // Weiche Kanten: eigene Form füllen, spätere Formen wieder herausnehmen
    ctx.setTransform(this.k, 0, 0, this.k, -bb.x0, -bb.y0);
    ctx.fillStyle = '#000';
    if (region === 0) {
      ctx.fillRect(0, 0, this.motiv.w, this.motiv.h);
    } else {
      const f = this.motiv.formen[region - 1];
      ctx.fill(this.paths[region - 1], f.evenodd ? 'evenodd' : 'nonzero');
    }
    ctx.globalCompositeOperation = 'destination-out';
    for (let l = region; l < this.paths.length; l++) {
      ctx.fill(this.paths[l], this.motiv.formen[l].evenodd ? 'evenodd' : 'nonzero');
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    return this.cacheMask(region, { x: bb.x0, y: bb.y0, w: mw, h: mh, canvas });
  }

  private cacheMask(region: number, m: RegionMask): RegionMask {
    if (this.masks.size > 12) {
      const first = this.masks.keys().next().value!;
      const old = this.masks.get(first)!;
      freeCanvas(old.canvas);
      this.masks.delete(first);
    }
    this.masks.set(region, m);
    return m;
  }

  // ───────────────────────── Konturen ─────────────────────────

  private sample(svg: SVGSVGElement): KonturSamples[] {
    const probe = makeCanvas(4, 4).getContext('2d')!;
    probe.lineWidth = KONTUR_BREITE * 0.9;
    const step = 2.5 / this.k; // ca. 2,5 Blattpixel
    const out: KonturSamples[] = [];
    {
      this.motiv.formen.forEach((f, i) => {
        // Pfade mit mehreren Teilen (Ring mit Loch) als einzelne Konturen
        const parts = splitSubpaths(f.d);
        parts.forEach((d, pi) => {
          const el = document.createElementNS(SVGNS, 'path');
          el.setAttribute('d', d);
          svg.appendChild(el);
          const len = el.getTotalLength();
          const n = Math.max(8, Math.ceil(len / step));
          const xs = new Float32Array(n);
          const ys = new Float32Array(n);
          const visible = new Uint8Array(n);
          let vc = 0;
          for (let j = 0; j < n; j++) {
            const p = el.getPointAtLength((j / n) * len);
            xs[j] = p.x * this.k;
            ys[j] = p.y * this.k;
            let hidden = false;
            for (let l = i + 1; l < this.paths.length && !hidden; l++) {
              const rule = this.motiv.formen[l].evenodd ? 'evenodd' : 'nonzero';
              if (probe.isPointInPath(this.paths[l], p.x, p.y, rule) && !probe.isPointInStroke(this.paths[l], p.x, p.y)) hidden = true;
            }
            if (!hidden) {
              visible[j] = 1;
              vc++;
            }
          }
          el.remove();
          out.push({
            id: parts.length > 1 ? `${f.id}~${pi}` : f.id,
            xs,
            ys,
            visible,
            visibleCount: vc,
            closed: /z\s*$/i.test(d.trim()),
            laenge: (len * this.k * vc) / n,
          });
        });
      });
    }
    return out;
  }

  /** Gibt die zwischengespeicherten Flächenmasken frei. */
  dispose() {
    for (const m of this.masks.values()) freeCanvas(m.canvas);
    this.masks.clear();
  }

  kontur(id: string): KonturSamples | undefined {
    return this.konturen.find((c) => c.id === id);
  }

  /** Kürzester Abstand eines Punkts zu jeder Kontur (nur sichtbare Stellen). */
  abstaende(x: number, y: number, maxD: number): Record<string, number> {
    const out: Record<string, number> = {};
    const m2 = maxD * maxD;
    for (const c of this.konturen) {
      let best = Infinity;
      for (let j = 0; j < c.xs.length; j++) {
        if (!c.visible[j]) continue;
        const dx = c.xs[j] - x;
        const dy = c.ys[j] - y;
        const d = dx * dx + dy * dy;
        if (d < best) best = d;
      }
      if (best <= m2) out[c.id] = Math.sqrt(best);
    }
    return out;
  }

  /** Nächster Punkt einer Kontur; bei last nur in einem Fenster darum (damit der Strich nicht springt). */
  nearestIndex(c: KonturSamples, x: number, y: number, last: number | null, window: number): { i: number; d: number } {
    let best = -1;
    let bestD = Infinity;
    const n = c.xs.length;
    const visit = (j: number) => {
      const dx = c.xs[j] - x;
      const dy = c.ys[j] - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    };
    if (last === null) {
      for (let j = 0; j < n; j++) visit(j);
    } else {
      for (let o = -window; o <= window; o++) {
        let j = last + o;
        if (c.closed) j = ((j % n) + n) % n;
        else if (j < 0 || j >= n) continue;
        visit(j);
      }
    }
    return { i: best, d: Math.sqrt(bestD) };
  }

  /** Indizes von a nach b auf dem kürzeren Weg (geschlossene Konturen in beide Richtungen). */
  pathBetween(c: KonturSamples, a: number, b: number): number[] {
    const n = c.xs.length;
    if (a === b) return [b];
    let dir = b > a ? 1 : -1;
    let steps = Math.abs(b - a);
    if (c.closed) {
      const fwd = (((b - a) % n) + n) % n;
      const back = n - fwd;
      dir = fwd <= back ? 1 : -1;
      steps = Math.min(fwd, back);
    }
    const out: number[] = [];
    for (let s = 1; s <= steps; s++) out.push(c.closed ? (((a + dir * s) % n) + n) % n : a + dir * s);
    return out;
  }

  // ───────────────────────── Ebenen ─────────────────────────

  /** Graue Hilfslinien (Nachzeichnen) oder schwarze Konturen (Ausmalen) als Canvas – nur sichtbare Teile. */
  konturCanvas(color: 'guide' | 'schwarz'): HTMLCanvasElement {
    const c = makeCanvas(this.w, this.h);
    this.drawKonturen(c.getContext('2d')!, this.w / this.w, color === 'guide' ? GUIDE_FARBE : KONTUR_FARBE);
    return c;
  }

  /** Zeichnet die sichtbaren Konturen in einen Canvas (k = Zielpixel je Blattpixel). */
  drawKonturen(ctx: CanvasRenderingContext2D, k: number, color = KONTUR_FARBE, width = KONTUR_BREITE) {
    if (this.linien) {
      zeichneGetoent(ctx, this.linien.kontur, color, this.w * k, this.h * k);
      return;
    }
    // Erst auf eigener Fläche, damit spätere Formen frühere Konturen verdecken
    const w = Math.ceil(this.w * k);
    const h = Math.ceil(this.h * k);
    const tmp = makeCanvas(w, h);
    const t = tmp.getContext('2d')!;
    t.setTransform(this.k * k, 0, 0, this.k * k, 0, 0);
    t.lineJoin = 'round';
    t.lineCap = 'round';
    t.strokeStyle = color;
    t.lineWidth = width;
    this.motiv.formen.forEach((f, i) => {
      t.globalCompositeOperation = 'destination-out';
      t.fill(this.paths[i], f.evenodd ? 'evenodd' : 'nonzero');
      t.globalCompositeOperation = 'source-over';
      t.stroke(this.paths[i]);
    });
    ctx.drawImage(tmp, 0, 0);
    freeCanvas(tmp);
  }

  /** Feste Details (Augen, Mund …) als Canvas. */
  detailCanvas(): HTMLCanvasElement {
    const c = makeCanvas(this.w, this.h);
    this.drawFesteDetails(c.getContext('2d')!, 1);
    return c;
  }

  private drawFesteDetails(ctx: CanvasRenderingContext2D, k: number) {
    if (this.linien) zeichneGetoent(ctx, this.linien.detail, KONTUR_FARBE, this.w * k, this.h * k);
    else drawDetails(ctx, this.motiv, this.k * k);
  }

  /** Überlage für Vorschaubilder und Export. */
  overlay(konturen: 'schwarz' | 'guide' | null) {
    return (ctx: CanvasRenderingContext2D, k: number) => {
      if (konturen === 'schwarz') this.drawKonturen(ctx, k);
      if (konturen === 'guide') {
        // Hilfslinien unter die nachgezeichneten Striche legen
        const tmp = makeCanvas(ctx.canvas.width, ctx.canvas.height);
        const t = tmp.getContext('2d')!;
        this.drawKonturen(t, k, GUIDE_FARBE);
        ctx.globalCompositeOperation = 'darken';
        ctx.drawImage(tmp, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        freeCanvas(tmp);
      }
      this.drawFesteDetails(ctx, k);
    };
  }

  /** SVG-Pfad (Blattkoordinaten) für die sichtbaren Teile einer Kontur – für die gestrichelte aktuelle Kontur. */
  visiblePath(c: KonturSamples): string {
    let d = '';
    let pen = false;
    const n = c.xs.length;
    const total = c.closed ? n + 1 : n;
    for (let s = 0; s < total; s++) {
      const j = s % n;
      if (!c.visible[j]) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${c.xs[j].toFixed(1)},${c.ys[j].toFixed(1)}`;
      pen = true;
    }
    return d;
  }
}

/** Teilt einen Pfad an jedem neuen „M“ in Teilpfade (absolute Befehle vorausgesetzt). */
function splitSubpaths(d: string): string[] {
  const parts = d.split(/(?=M)/).map((s) => s.trim()).filter(Boolean);
  return parts.length ? parts : [d];
}

export { KONTUR_BREITE };
