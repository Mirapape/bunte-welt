import { sparkleLevel, type Farbe } from './colors';
import { dilate, floodFill } from './floodfill';
import { alongColor, fillStyleFor, grainMaskUrl, grainTile, speckleTile } from './sources';

export type Tool = 'buntstift' | 'filzstift' | 'pinsel' | 'farbeimer' | 'radiergummi';
export type StrokeTool = Exclude<Tool, 'farbeimer'>;

/** Strichbreiten in CSS-Pixeln bei Zoom 1 (genau drei Strichstärken + Radiergummi). */
export const WIDTH_CSS: Record<StrokeTool, number> = {
  buntstift: 9,
  filzstift: 22,
  pinsel: 46,
  radiergummi: 40,
};

/** Beim Nachzeichnen sind die Striche schmaler, damit sie zur Kontur passen. */
export const TRACE_WIDTH_CSS: Record<Exclude<StrokeTool, 'radiergummi'>, number> = {
  buntstift: 8,
  filzstift: 12,
  pinsel: 17,
};

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Alpha-Maske einer Fläche, positioniert im Blatt. */
export interface RegionMask extends Region {
  canvas: HTMLCanvasElement;
}

export type Layer = 'paint' | 'trace';

export interface StrokeOptions {
  target?: Layer;
  /** Farbe bleibt innerhalb dieser Fläche. */
  clip?: RegionMask | null;
  /** Abweichende Strichbreite in CSS-Pixeln. */
  widthCss?: number;
}

interface UndoStep {
  r: Region;
  before: ImageData;
  after: ImageData;
  traceBefore: ImageData | null;
  traceAfter: ImageData | null;
  fr: Region;
  fxBefore: ImageData;
  fxAfter: ImageData;
  extraBefore: unknown;
  extraAfter: unknown;
  bytes: number;
}

interface Sparkle {
  x: number;
  y: number;
  phase: number;
  speed: number;
  size: number;
}

interface StrokeState {
  tool: StrokeTool;
  farbe: Farbe;
  width: number;
  target: Layer;
  clip: RegionMask | null;
  last: { x: number; y: number };
  lastMid: { x: number; y: number };
  dist: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  level: number;
}

const UNDO_BUDGET_BYTES = 96 * 1024 * 1024;
const MAX_SPARKLES = 2200;

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/**
 * Gibt den Speicher eines Canvas sofort frei. Safari auf dem iPad hat eine feste Obergrenze
 * für Canvas-Speicher und räumt erst spät auf; ohne Freigabe scheitern spätere Canvas-Aufrufe.
 */
export function freeCanvas(c: HTMLCanvasElement | null | undefined) {
  if (c) c.width = c.height = 0;
}

let starSprite: HTMLCanvasElement | null = null;
function sparkleSprite(): HTMLCanvasElement {
  if (starSprite) return starSprite;
  const s = 64;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.25, 'rgba(255,255,240,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  const c0 = s / 2;
  ctx.moveTo(c0, 2);
  ctx.quadraticCurveTo(c0, c0, s - 2, c0);
  ctx.quadraticCurveTo(c0, c0, c0, s - 2);
  ctx.quadraticCurveTo(c0, c0, 2, c0);
  ctx.quadraticCurveTo(c0, c0, c0, 2);
  ctx.fill();
  starSprite = c;
  return c;
}

/** Ebenen im Blatt, von unten nach oben. */
const Z = { paint: 1, livePaint: 2, guides: 3, trace: 4, liveTrace: 5, konturen: 6, sparkle: 7, overlay: 8 };

/**
 * Die Mal-Engine eines Bildes: Farbschicht, optional Konturschicht (Nachzeichnen),
 * Live-Strich, Effektschicht (Funkeln) und Rückgängig/Wiederherstellen.
 */
export class PaintEngine {
  readonly w: number;
  readonly h: number;
  /** Blattpixel pro CSS-Pixel bei Zoom 1. */
  readonly scale: number;
  readonly el: HTMLDivElement;

  private paint: HTMLCanvasElement;
  private live: HTMLCanvasElement;
  private trace: HTMLCanvasElement | null = null;
  private fx: HTMLCanvasElement;
  private sparkleCanvas: HTMLCanvasElement;
  private snap: HTMLCanvasElement;
  private traceSnap: HTMLCanvasElement | null = null;
  private fxSnap: HTMLCanvasElement;
  private pctx: CanvasRenderingContext2D;
  private lctx: CanvasRenderingContext2D;
  private tctx: CanvasRenderingContext2D | null = null;
  private fctx: CanvasRenderingContext2D;
  private sctx: CanvasRenderingContext2D;
  private snapCtx: CanvasRenderingContext2D;
  private traceSnapCtx: CanvasRenderingContext2D | null = null;
  private fxSnapCtx: CanvasRenderingContext2D;

  private undoStack: UndoStep[] = [];
  private redoStack: UndoStep[] = [];
  private stroke: StrokeState | null = null;
  private sparkles: Sparkle[] = [];
  private raf = 0;
  private lastFrame = 0;
  private disposed = false;
  private lastExtra: unknown = null;

  /** Wird nach jeder abgeschlossenen Änderung aufgerufen. */
  onChange: (() => void) | null = null;
  /** Zusätzlicher Zustand, der mit Rückgängig zurückgesetzt wird (z. B. Nachzeichen-Fortschritt). */
  captureExtra: (() => unknown) | null = null;
  restoreExtra: ((s: unknown) => void) | null = null;

  constructor(w: number, h: number, scale: number, opts: { trace?: boolean } = {}) {
    this.w = Math.round(w);
    this.h = Math.round(h);
    this.scale = scale;
    this.el = document.createElement('div');
    this.el.className = 'sheet';
    this.paint = makeCanvas(this.w, this.h);
    this.live = makeCanvas(this.w, this.h);
    this.fx = makeCanvas(this.w / 2, this.h / 2);
    this.sparkleCanvas = makeCanvas(this.w / 2, this.h / 2);
    this.snap = makeCanvas(this.w, this.h);
    this.fxSnap = makeCanvas(this.w / 2, this.h / 2);
    this.layer(this.paint, Z.paint);
    this.layer(this.live, Z.livePaint);
    if (opts.trace) {
      this.trace = makeCanvas(this.w, this.h);
      this.traceSnap = makeCanvas(this.w, this.h);
      this.layer(this.trace, Z.trace);
      this.tctx = this.trace.getContext('2d')!;
      this.traceSnapCtx = this.traceSnap.getContext('2d')!;
    }
    this.layer(this.sparkleCanvas, Z.sparkle);
    this.pctx = this.paint.getContext('2d')!;
    this.lctx = this.live.getContext('2d')!;
    this.fctx = this.fx.getContext('2d', { willReadFrequently: true })!;
    this.sctx = this.sparkleCanvas.getContext('2d')!;
    this.snapCtx = this.snap.getContext('2d')!;
    this.fxSnapCtx = this.fxSnap.getContext('2d', { willReadFrequently: true })!;
    this.startLoop();
  }

  private layer(el: HTMLElement, z: number) {
    el.classList.add('sheet-layer');
    el.style.zIndex = String(z);
    this.el.appendChild(el);
  }

  /** Fügt eine eigene Ebene (z. B. SVG mit Konturen) an der richtigen Stelle ein. */
  addOverlay(el: HTMLElement | SVGElement, kind: 'guides' | 'konturen' | 'overlay') {
    (el as HTMLElement).classList.add('sheet-layer');
    (el as HTMLElement).style.zIndex = String(Z[kind]);
    this.el.appendChild(el);
  }

  get hasTrace(): boolean {
    return this.trace !== null;
  }

  // ───────────────────────────── Striche ─────────────────────────────

  get drawing(): boolean {
    return this.stroke !== null;
  }

  begin(x: number, y: number, tool: Tool, farbe: Farbe, opts: StrokeOptions = {}): void {
    if (this.stroke) this.end();
    if (tool === 'farbeimer') {
      this.fill(x, y, farbe);
      return;
    }
    const target: Layer = opts.target === 'trace' && this.tctx && tool !== 'radiergummi' ? 'trace' : 'paint';
    const width = (opts.widthCss ?? WIDTH_CSS[tool]) * this.scale;
    const level = tool === 'radiergummi' ? 0 : sparkleLevel(farbe);
    this.stroke = {
      tool,
      farbe,
      width,
      target,
      clip: opts.clip ?? null,
      last: { x, y },
      lastMid: { x, y },
      dist: 0,
      minX: x,
      minY: y,
      maxX: x,
      maxY: y,
      level,
    };
    this.live.style.zIndex = String(target === 'trace' ? Z.liveTrace : Z.livePaint);
    const ctx = this.strokeCtx();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    if (tool === 'radiergummi') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = ctx.fillStyle = '#000';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      const style = farbe.kind === 'along' ? alongColor(farbe, 0, this.period()) : fillStyleFor(ctx, farbe, this.scale);
      ctx.strokeStyle = ctx.fillStyle = style;
    }
    if (tool === 'buntstift') {
      const url = `url(${grainMaskUrl()})`;
      this.live.style.setProperty('-webkit-mask-image', url);
      this.live.style.setProperty('mask-image', url);
      this.live.style.setProperty('-webkit-mask-size', '48px 48px');
      this.live.style.setProperty('mask-size', '48px 48px');
    }
    this.fctx.lineCap = 'round';
    this.fctx.lineJoin = 'round';
    this.fctx.lineWidth = width / 2;
    if (level > 0) {
      this.fctx.globalCompositeOperation = 'source-over';
      this.fctx.strokeStyle = this.fctx.fillStyle = `rgb(${level},0,0)`;
    } else {
      this.fctx.globalCompositeOperation = 'destination-out';
      this.fctx.strokeStyle = this.fctx.fillStyle = '#000';
    }
    ctx.beginPath();
    ctx.arc(x, y, width / 2, 0, Math.PI * 2);
    ctx.fill();
    this.fctx.beginPath();
    this.fctx.arc(x / 2, y / 2, width / 4, 0, Math.PI * 2);
    this.fctx.fill();
    this.afterSegment(x - width, y - width, width * 2, width * 2);
  }

  move(x: number, y: number): void {
    const s = this.stroke;
    if (!s) return;
    const d = Math.hypot(x - s.last.x, y - s.last.y);
    if (d < 0.75) return;
    const mid = { x: (s.last.x + x) / 2, y: (s.last.y + y) / 2 };
    const ctx = this.strokeCtx();
    if (s.farbe.kind === 'along' && s.tool !== 'radiergummi') {
      ctx.strokeStyle = alongColor(s.farbe, s.dist, this.period());
    }
    ctx.beginPath();
    ctx.moveTo(s.lastMid.x, s.lastMid.y);
    ctx.quadraticCurveTo(s.last.x, s.last.y, mid.x, mid.y);
    ctx.stroke();
    this.fctx.beginPath();
    this.fctx.moveTo(s.lastMid.x / 2, s.lastMid.y / 2);
    this.fctx.quadraticCurveTo(s.last.x / 2, s.last.y / 2, mid.x / 2, mid.y / 2);
    this.fctx.stroke();

    const pad = s.width;
    const sx = Math.min(s.lastMid.x, s.last.x, mid.x) - pad;
    const sy = Math.min(s.lastMid.y, s.last.y, mid.y) - pad;
    const ex = Math.max(s.lastMid.x, s.last.x, mid.x) + pad;
    const ey = Math.max(s.lastMid.y, s.last.y, mid.y) + pad;
    this.afterSegment(sx, sy, ex - sx, ey - sy);

    s.dist += d;
    s.last = { x, y };
    s.lastMid = mid;
    s.minX = Math.min(s.minX, x);
    s.minY = Math.min(s.minY, y);
    s.maxX = Math.max(s.maxX, x);
    s.maxY = Math.max(s.maxY, y);
  }

  /** Setzt den Stift ohne Linie an eine neue Stelle (Lücke im selben Strich). */
  jump(x: number, y: number): void {
    const s = this.stroke;
    if (!s) return;
    const ctx = this.strokeCtx();
    ctx.beginPath();
    ctx.moveTo(s.lastMid.x, s.lastMid.y);
    ctx.lineTo(s.last.x, s.last.y);
    ctx.stroke();
    s.last = { x, y };
    s.lastMid = { x, y };
    s.minX = Math.min(s.minX, x);
    s.minY = Math.min(s.minY, y);
    s.maxX = Math.max(s.maxX, x);
    s.maxY = Math.max(s.maxY, y);
  }

  end(): void {
    const s = this.stroke;
    if (!s) return;
    const ctx = this.strokeCtx();
    ctx.beginPath();
    ctx.moveTo(s.lastMid.x, s.lastMid.y);
    ctx.lineTo(s.last.x, s.last.y);
    ctx.stroke();
    this.fctx.beginPath();
    this.fctx.moveTo(s.lastMid.x / 2, s.lastMid.y / 2);
    this.fctx.lineTo(s.last.x / 2, s.last.y / 2);
    this.fctx.stroke();
    const r = this.strokeRegion(s);
    this.afterSegment(r.x, r.y, r.w, r.h);
    if (s.tool !== 'radiergummi') {
      if (s.tool === 'buntstift') {
        this.lctx.globalCompositeOperation = 'destination-in';
        this.lctx.fillStyle = this.lctx.createPattern(grainTile(this.scale), 'repeat')!;
        this.lctx.fillRect(r.x, r.y, r.w, r.h);
      }
      const dest = s.target === 'trace' ? this.tctx! : this.pctx;
      dest.globalCompositeOperation = 'source-over';
      dest.drawImage(this.live, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
      this.clearLive();
    } else {
      this.pctx.globalCompositeOperation = 'source-over';
    }
    this.fctx.globalCompositeOperation = 'source-over';
    if (s.clip) this.clipFx(r, s.clip);
    this.stroke = null;
    this.commit(r);
  }

  /** Bricht den laufenden Strich ab (z. B. wenn ein zweiter Finger zum Zoomen dazukommt). */
  cancel(): void {
    const s = this.stroke;
    if (!s) return;
    const r = this.strokeRegion(s);
    this.clearLive();
    this.pctx.globalCompositeOperation = 'source-over';
    this.pctx.clearRect(r.x, r.y, r.w, r.h);
    this.pctx.drawImage(this.snap, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
    const fr = this.fxRegion(r);
    this.fctx.globalCompositeOperation = 'source-over';
    this.fctx.putImageData(this.fxSnapCtx.getImageData(fr.x, fr.y, fr.w, fr.h), fr.x, fr.y);
    this.stroke = null;
    this.refreshSparkles(fr);
  }

  /** Farbeimer auf freiem Blatt: füllt die zusammenhängende Fläche. */
  fill(x: number, y: number, farbe: Farbe): void {
    const img = this.pctx.getImageData(0, 0, this.w, this.h);
    const raw = floodFill(img.data, this.w, this.h, x, y, 48);
    if (!raw) return;
    const res = dilate(raw, this.w, this.h, Math.max(1, Math.round(this.scale)));
    const r: Region = { x: res.x0, y: res.y0, w: res.x1 - res.x0 + 1, h: res.y1 - res.y0 + 1 };
    const maskC = makeCanvas(r.w, r.h);
    const mctx = maskC.getContext('2d')!;
    const mimg = mctx.createImageData(r.w, r.h);
    for (let yy = 0; yy < r.h; yy++) {
      const row = (r.y + yy) * this.w + r.x;
      for (let xx = 0; xx < r.w; xx++) {
        if (res.mask[row + xx]) mimg.data[(yy * r.w + xx) * 4 + 3] = 255;
      }
    }
    mctx.putImageData(mimg, 0, 0);
    this.fillMask({ ...r, canvas: maskC }, farbe);
    freeCanvas(maskC);
  }

  /** Farbeimer auf einer Fläche eines Motivs bzw. einer beliebigen Maske. */
  fillMask(mask: RegionMask, farbe: Farbe): void {
    const r: Region = { x: mask.x, y: mask.y, w: mask.w, h: mask.h };
    const tmp = makeCanvas(r.w, r.h);
    const t = tmp.getContext('2d')!;
    t.translate(-r.x, -r.y);
    if (farbe.kind === 'along') {
      const g = t.createLinearGradient(r.x, r.y + r.h, r.x + r.w, r.y);
      const n = farbe.stops.length;
      farbe.stops.forEach((c, i) => g.addColorStop(n === 1 ? 0 : i / (n - 1), c));
      t.fillStyle = g;
    } else {
      t.fillStyle = fillStyleFor(t, farbe, this.scale);
    }
    t.fillRect(r.x, r.y, r.w, r.h);
    if (farbe.kind === 'along' && farbe.glitter) {
      t.fillStyle = t.createPattern(speckleTile(this.scale), 'repeat')!;
      t.fillRect(r.x, r.y, r.w, r.h);
    }
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = 'destination-in';
    t.drawImage(mask.canvas, 0, 0);
    this.pctx.globalCompositeOperation = 'source-over';
    this.pctx.drawImage(tmp, r.x, r.y);
    freeCanvas(tmp);

    const level = sparkleLevel(farbe);
    this.fctx.globalCompositeOperation = 'destination-out';
    this.fctx.drawImage(mask.canvas, r.x / 2, r.y / 2, r.w / 2, r.h / 2);
    if (level > 0) {
      const lvl = makeCanvas(r.w, r.h);
      const l = lvl.getContext('2d')!;
      l.fillStyle = `rgb(${level},0,0)`;
      l.fillRect(0, 0, r.w, r.h);
      l.globalCompositeOperation = 'destination-in';
      l.drawImage(mask.canvas, 0, 0);
      this.fctx.globalCompositeOperation = 'source-over';
      this.fctx.drawImage(lvl, r.x / 2, r.y / 2, r.w / 2, r.h / 2);
      freeCanvas(lvl);
    }
    this.fctx.globalCompositeOperation = 'source-over';
    this.commit(r);
  }

  // ───────────────────────── Rückgängig ─────────────────────────

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }
  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): void {
    const step = this.undoStack.pop();
    if (!step) return;
    this.apply(step, 'before');
    this.redoStack.push(step);
    this.onChange?.();
  }

  redo(): void {
    const step = this.redoStack.pop();
    if (!step) return;
    this.apply(step, 'after');
    this.undoStack.push(step);
    this.onChange?.();
  }

  /** Verlauf leeren (z. B. beim Wechsel vom Nachzeichnen zum Ausmalen). */
  clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.lastExtra = this.captureExtra?.() ?? null;
  }

  private apply(step: UndoStep, which: 'before' | 'after') {
    const img = which === 'before' ? step.before : step.after;
    const fxImg = which === 'before' ? step.fxBefore : step.fxAfter;
    const tImg = which === 'before' ? step.traceBefore : step.traceAfter;
    this.pctx.putImageData(img, step.r.x, step.r.y);
    this.snapCtx.putImageData(img, step.r.x, step.r.y);
    if (tImg && this.tctx && this.traceSnapCtx) {
      this.tctx.putImageData(tImg, step.r.x, step.r.y);
      this.traceSnapCtx.putImageData(tImg, step.r.x, step.r.y);
    }
    this.fctx.putImageData(fxImg, step.fr.x, step.fr.y);
    this.fxSnapCtx.putImageData(fxImg, step.fr.x, step.fr.y);
    const extra = which === 'before' ? step.extraBefore : step.extraAfter;
    this.lastExtra = extra;
    if (extra !== null) this.restoreExtra?.(extra);
    this.refreshSparkles(step.fr);
  }

  private commit(r: Region) {
    if (r.w <= 0 || r.h <= 0) return;
    const before = this.snapCtx.getImageData(r.x, r.y, r.w, r.h);
    const after = this.pctx.getImageData(r.x, r.y, r.w, r.h);
    this.snapCtx.putImageData(after, r.x, r.y);
    let traceBefore: ImageData | null = null;
    let traceAfter: ImageData | null = null;
    if (this.tctx && this.traceSnapCtx) {
      traceBefore = this.traceSnapCtx.getImageData(r.x, r.y, r.w, r.h);
      traceAfter = this.tctx.getImageData(r.x, r.y, r.w, r.h);
      this.traceSnapCtx.putImageData(traceAfter, r.x, r.y);
    }
    const fr = this.fxRegion(r);
    const fxBefore = this.fxSnapCtx.getImageData(fr.x, fr.y, fr.w, fr.h);
    const fxAfter = this.fctx.getImageData(fr.x, fr.y, fr.w, fr.h);
    this.fxSnapCtx.putImageData(fxAfter, fr.x, fr.y);
    const extraBefore = this.lastExtra;
    const extraAfter = this.captureExtra?.() ?? null;
    this.lastExtra = extraAfter;
    const bytes = (r.w * r.h * (traceBefore ? 2 : 1) + fr.w * fr.h) * 8;
    this.undoStack.push({ r, before, after, traceBefore, traceAfter, fr, fxBefore, fxAfter, extraBefore, extraAfter, bytes });
    this.redoStack = [];
    let total = this.undoStack.reduce((n, s) => n + s.bytes, 0);
    while (total > UNDO_BUDGET_BYTES && this.undoStack.length > 1) {
      total -= this.undoStack.shift()!.bytes;
    }
    this.refreshSparkles(fr);
    this.onChange?.();
  }

  // ───────────────────────── Hilfsfunktionen ─────────────────────────

  private strokeCtx(): CanvasRenderingContext2D {
    return this.stroke?.tool === 'radiergummi' ? this.pctx : this.lctx;
  }

  /** Länge, über die Regenbogen und Verlauf einmal durchlaufen. */
  private period(): number {
    return 420 * this.scale;
  }

  /** Nach jedem Teilstück: Glitzerkörnchen auflegen und auf die Fläche zuschneiden. */
  private afterSegment(x: number, y: number, w: number, h: number) {
    const s = this.stroke;
    if (!s || s.tool === 'radiergummi') return;
    if (s.farbe.kind === 'along' && s.farbe.glitter) {
      this.lctx.save();
      this.lctx.globalCompositeOperation = 'source-atop';
      this.lctx.fillStyle = this.lctx.createPattern(speckleTile(this.scale), 'repeat')!;
      this.lctx.fillRect(x, y, w, h);
      this.lctx.restore();
    }
    if (s.clip) {
      // Alles außerhalb der Fläche wieder entfernen (deckende Striche, daher beliebig oft wiederholbar)
      this.lctx.save();
      this.lctx.beginPath();
      this.lctx.rect(x, y, w, h);
      this.lctx.clip();
      this.lctx.globalCompositeOperation = 'destination-in';
      this.lctx.drawImage(s.clip.canvas, s.clip.x, s.clip.y);
      this.lctx.restore();
    }
  }

  /** Effektschicht außerhalb der Fläche auf den Stand vor dem Strich zurücksetzen. */
  private clipFx(r: Region, clip: RegionMask) {
    const fr = this.fxRegion(r);
    const inside = makeCanvas(fr.w, fr.h);
    const ic = inside.getContext('2d')!;
    ic.drawImage(this.fx, fr.x, fr.y, fr.w, fr.h, 0, 0, fr.w, fr.h);
    ic.globalCompositeOperation = 'destination-in';
    ic.drawImage(clip.canvas, clip.x / 2 - fr.x, clip.y / 2 - fr.y, clip.w / 2, clip.h / 2);
    const outside = makeCanvas(fr.w, fr.h);
    const oc = outside.getContext('2d')!;
    oc.drawImage(this.fxSnap, fr.x, fr.y, fr.w, fr.h, 0, 0, fr.w, fr.h);
    oc.globalCompositeOperation = 'destination-out';
    oc.drawImage(clip.canvas, clip.x / 2 - fr.x, clip.y / 2 - fr.y, clip.w / 2, clip.h / 2);
    oc.globalCompositeOperation = 'source-over';
    oc.drawImage(inside, 0, 0);
    this.fctx.clearRect(fr.x, fr.y, fr.w, fr.h);
    this.fctx.drawImage(outside, fr.x, fr.y);
    freeCanvas(inside);
    freeCanvas(outside);
  }

  private clearLive() {
    this.lctx.globalCompositeOperation = 'source-over';
    this.lctx.clearRect(0, 0, this.w, this.h);
    this.live.style.removeProperty('-webkit-mask-image');
    this.live.style.removeProperty('mask-image');
  }

  private strokeRegion(s: StrokeState): Region {
    const pad = Math.ceil(s.width / 2 + 3);
    return this.clamp({
      x: Math.floor(s.minX - pad),
      y: Math.floor(s.minY - pad),
      w: Math.ceil(s.maxX - s.minX + pad * 2),
      h: Math.ceil(s.maxY - s.minY + pad * 2),
    });
  }

  private clamp(r: Region): Region {
    const x = Math.max(0, r.x);
    const y = Math.max(0, r.y);
    const x2 = Math.min(this.w, r.x + r.w);
    const y2 = Math.min(this.h, r.y + r.h);
    return { x, y, w: Math.max(0, x2 - x), h: Math.max(0, y2 - y) };
  }

  private fxRegion(r: Region): Region {
    const fw = this.fx.width;
    const fh = this.fx.height;
    const x = Math.max(0, Math.floor(r.x / 2) - 1);
    const y = Math.max(0, Math.floor(r.y / 2) - 1);
    const x2 = Math.min(fw, Math.ceil((r.x + r.w) / 2) + 1);
    const y2 = Math.min(fh, Math.ceil((r.y + r.h) / 2) + 1);
    return { x, y, w: Math.max(1, x2 - x), h: Math.max(1, y2 - y) };
  }

  // ───────────────────────── Funkeln ─────────────────────────

  /** Verteilt Funkelpunkte neu im Bereich r der Effektschicht (null = ganzes Blatt). */
  private refreshSparkles(r: Region | null) {
    const R = r ?? { x: 0, y: 0, w: this.fx.width, h: this.fx.height };
    const data = this.fctx.getImageData(R.x, R.y, R.w, R.h).data;
    this.sparkles = this.sparkles.filter((p) => p.x < R.x || p.y < R.y || p.x >= R.x + R.w || p.y >= R.y + R.h);
    const cell = (19 * this.scale) ** 2;
    const attempts = Math.ceil((R.w * R.h) / cell);
    for (let i = 0; i < attempts; i++) {
      const px = Math.floor(Math.random() * R.w);
      const py = Math.floor(Math.random() * R.h);
      const v = data[(py * R.w + px) * 4];
      const a = data[(py * R.w + px) * 4 + 3];
      if (a > 0 && v > 0 && Math.random() < v / 255) {
        this.sparkles.push({
          x: R.x + px,
          y: R.y + py,
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 2.2,
          size: (5 + Math.random() * 9) * (this.scale / 2) * (0.6 + (v / 255) * 0.6),
        });
      }
    }
    while (this.sparkles.length > MAX_SPARKLES) {
      this.sparkles.splice(Math.floor(Math.random() * this.sparkles.length), 1);
    }
  }

  private startLoop() {
    const sprite = sparkleSprite();
    let cleared = false;
    const frame = (t: number) => {
      if (this.disposed) return;
      this.raf = requestAnimationFrame(frame);
      if (t - this.lastFrame < 33) return; // ~30 Bilder pro Sekunde reichen
      this.lastFrame = t;
      const ctx = this.sctx;
      if (this.sparkles.length === 0) {
        if (!cleared) {
          ctx.clearRect(0, 0, this.sparkleCanvas.width, this.sparkleCanvas.height);
          cleared = true;
        }
        return;
      }
      cleared = false;
      ctx.clearRect(0, 0, this.sparkleCanvas.width, this.sparkleCanvas.height);
      const sec = t / 1000;
      for (const p of this.sparkles) {
        const v = Math.sin(sec * p.speed + p.phase);
        if (v < 0.35) continue;
        const k = (v - 0.35) / 0.65;
        const size = p.size * (0.4 + k * 0.8);
        ctx.globalAlpha = k;
        ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };
    this.raf = requestAnimationFrame(frame);
  }

  // ───────────────────────── Laden & Speichern ─────────────────────────

  async load(paint: Blob, effects: Blob, trace?: Blob | null): Promise<void> {
    const [p, f, t] = await Promise.all([
      createImageBitmap(paint),
      createImageBitmap(effects),
      trace && this.tctx ? createImageBitmap(trace) : Promise.resolve(null),
    ]);
    this.pctx.clearRect(0, 0, this.w, this.h);
    this.pctx.drawImage(p, 0, 0, this.w, this.h);
    this.fctx.clearRect(0, 0, this.fx.width, this.fx.height);
    this.fctx.drawImage(f, 0, 0, this.fx.width, this.fx.height);
    p.close();
    f.close();
    if (t && this.tctx) {
      this.tctx.clearRect(0, 0, this.w, this.h);
      this.tctx.drawImage(t, 0, 0, this.w, this.h);
      t.close();
    }
    this.resync();
    this.refreshSparkles(null);
  }

  /** Schnappschüsse an den aktuellen Stand angleichen und Verlauf leeren. */
  private resync() {
    this.snapCtx.clearRect(0, 0, this.w, this.h);
    this.snapCtx.drawImage(this.paint, 0, 0);
    if (this.trace && this.traceSnapCtx) {
      this.traceSnapCtx.clearRect(0, 0, this.w, this.h);
      this.traceSnapCtx.drawImage(this.trace, 0, 0);
    }
    this.fxSnapCtx.clearRect(0, 0, this.fx.width, this.fx.height);
    this.fxSnapCtx.drawImage(this.fx, 0, 0);
    this.clearHistory();
  }

  async exportLayers(): Promise<{ paint: Blob; effects: Blob; trace?: Blob }> {
    const [paint, effects, trace] = await Promise.all([
      toBlob(this.paint, 'image/png'),
      toBlob(this.fx, 'image/png'),
      this.trace ? toBlob(this.trace, 'image/png') : Promise.resolve(undefined),
    ]);
    return trace ? { paint, effects, trace } : { paint, effects };
  }

  /** Zeichnet das ganze Bild (ohne Funkeln) in einen Canvas; overlay ergänzt Konturen und Details. */
  compose(ctx: CanvasRenderingContext2D, w: number, h: number, overlay?: (ctx: CanvasRenderingContext2D, k: number) => void) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.paint, 0, 0, w, h);
    if (this.trace) ctx.drawImage(this.trace, 0, 0, w, h);
    overlay?.(ctx, w / this.w);
  }

  /** Vorschaubild auf weißem Grund für die Galerie. */
  async thumbnail(max = 480, overlay?: (ctx: CanvasRenderingContext2D, k: number) => void): Promise<Blob> {
    const k = Math.min(1, max / Math.max(this.w, this.h));
    const c = makeCanvas(this.w * k, this.h * k);
    this.compose(c.getContext('2d')!, c.width, c.height, overlay);
    try {
      return await toBlob(c, 'image/jpeg', 0.88);
    } finally {
      freeCanvas(c);
    }
  }

  /** Einige Funkelpunkte (normalisiert) für das Funkeln in der Galerie. */
  sparkleSample(n = 16): [number, number][] {
    const out: [number, number][] = [];
    const pool = [...this.sparkles];
    while (out.length < n && pool.length) {
      const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      out.push([+(p.x / this.fx.width).toFixed(4), +(p.y / this.fx.height).toFixed(4)]);
    }
    return out;
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.el.remove();
    const all = [this.paint, this.live, this.fx, this.sparkleCanvas, this.snap, this.fxSnap, this.trace, this.traceSnap];
    for (const c of all) freeCanvas(c);
  }
}

function toBlob(c: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob fehlgeschlagen'))), type, quality),
  );
}

const MAX_PIXELS = 4_800_000; // Safari-Grenzen für Canvas-Speicher beachten

/** Blattgröße für ein neues weißes Blatt: Format der Malfläche beim Start, volle Geräteauflösung. */
export function sheetSizeFor(areaW: number, areaH: number, dpr: number): { w: number; h: number; scale: number } {
  let scale = Math.max(1, dpr);
  if (areaW * areaH * scale * scale > MAX_PIXELS) scale = Math.sqrt(MAX_PIXELS / (areaW * areaH));
  return { w: Math.round(areaW * scale), h: Math.round(areaH * scale), scale };
}

/** Blattgröße für ein Motiv mit festem Seitenverhältnis, eingepasst in die Malfläche. */
export function sheetSizeForAspect(areaW: number, areaH: number, aspect: number, dpr: number) {
  const cssW = Math.min(areaW, areaH * aspect);
  const cssH = cssW / aspect;
  return sheetSizeFor(cssW, cssH, dpr);
}
