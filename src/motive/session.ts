// Malen auf einem Motiv: Nachzeichnen (geführt, mit Ausweg) und Ausmalen (Farbe bleibt in der Fläche).

import { FERTIG_AB, naechsteKontur, waehleKontur, zuErgaenzen, type Abdeckung } from '../domain/tracing';
import type { MotifState } from '../domain/picture';
import type { Farbe } from '../paint/colors';
import { freeCanvas, TRACE_WIDTH_CSS, type PaintEngine, type Tool } from '../paint/engine';
import { KONTUR_BREITE } from './render';
import type { KonturSamples, MotifRuntime } from './runtime';
import { ton } from '../sound/audio';

const SVGNS = 'http://www.w3.org/2000/svg';
export const TRACE_TOOLS: Tool[] = ['buntstift', 'filzstift', 'pinsel'];
const HAND_AFTER_MS = 4000;

type PenTool = 'buntstift' | 'filzstift' | 'pinsel';

interface Snap {
  c: KonturSamples;
  idx: number;
  pen: boolean;
}

export class MotifSession {
  readonly rt: MotifRuntime;
  private engine: PaintEngine;
  state: MotifState;
  private cov = new Map<string, Uint8Array>();
  private celebrated = new Set<string>();

  private guides: HTMLCanvasElement | null = null;
  private dashSvg: SVGSVGElement | null = null;
  private dashPath: SVGPathElement | null = null;
  private black: HTMLCanvasElement | null = null;
  private details: HTMLCanvasElement | null = null;
  private fxLayer: HTMLDivElement;
  private hand: HTMLDivElement | null = null;
  private handTimer = 0;
  private handAnim = 0;
  private lastSpark = 0;

  private snap: Snap | null = null;
  /** Fläche des laufenden Strichs beim Ausmalen. */
  private busy = false;

  /** Alle Konturen nachgezeichnet. */
  onAllTraced: (() => void) | null = null;
  /** Zustand hat sich geändert (zum Speichern). */
  onState: (() => void) | null = null;

  constructor(engine: PaintEngine, rt: MotifRuntime, state: MotifState) {
    this.engine = engine;
    this.rt = rt;
    this.state = state;
    for (const c of rt.konturen) {
      const bits = new Uint8Array(c.xs.length);
      const saved = state.coverage[c.id];
      if (saved) decodeBits(saved, bits);
      this.cov.set(c.id, bits);
      if (this.fraction(c.id) >= FERTIG_AB) this.celebrated.add(c.id);
    }
    this.fxLayer = document.createElement('div');
    this.fxLayer.className = 'motif-fx';
    engine.addOverlay(this.fxLayer, 'overlay');
    engine.captureExtra = () => this.snapshot();
    engine.restoreExtra = (s) => this.restore(s as Extra);
    engine.clearHistory();
    this.buildLayers();
    this.scheduleHand();
  }

  get mode() {
    return this.state.mode;
  }

  // ───────────────────────── Ebenen ─────────────────────────

  private buildLayers() {
    this.freeLayers();
    this.guides = this.dashSvg = this.dashPath = this.black = null;
    if (this.state.mode === 'nachzeichnen') {
      this.guides = this.rt.konturCanvas('guide');
      this.engine.addOverlay(this.guides, 'guides');
      const svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${this.rt.w} ${this.rt.h}`);
      svg.setAttribute('class', 'dash-layer');
      const path = document.createElementNS(SVGNS, 'path');
      path.setAttribute('class', 'dash');
      path.setAttribute('stroke-width', String(KONTUR_BREITE * this.rt.k * 1.6));
      path.style.setProperty('--dash', `${KONTUR_BREITE * this.rt.k * 1.6}`);
      svg.appendChild(path);
      this.dashSvg = svg;
      this.dashPath = path;
      this.engine.addOverlay(svg as unknown as HTMLElement, 'guides');
      this.updateDash();
    } else if (this.state.konturStil === 'schwarz') {
      this.black = this.rt.konturCanvas('schwarz');
      this.engine.addOverlay(this.black, 'konturen');
    }
    this.details = this.rt.detailCanvas();
    this.engine.addOverlay(this.details, 'konturen');
  }

  private updateDash() {
    if (!this.dashPath) return;
    const id = this.state.aktuelle;
    const c = id ? this.rt.kontur(id) : undefined;
    this.dashPath.setAttribute('d', c ? this.rt.visiblePath(c) : '');
  }

  // ───────────────────────── Nachzeichnen ─────────────────────────

  private fraction(id: string): number {
    const c = this.rt.kontur(id);
    const bits = this.cov.get(id);
    if (!c || !bits || c.visibleCount === 0) return 1;
    let n = 0;
    for (let j = 0; j < bits.length; j++) if (bits[j] && c.visible[j]) n++;
    return n / c.visibleCount;
  }

  abdeckung(): Abdeckung {
    const out: Abdeckung = {};
    for (const id of this.rt.order) out[id] = this.fraction(id);
    return out;
  }

  /** Beginnt einen Strich. reach = Fangradius in Blattpixeln. */
  begin(x: number, y: number, tool: Tool, farbe: Farbe, reach: number): void {
    this.hideHand();
    if (this.busy) return;
    if (this.state.mode === 'ausmalen') {
      if (tool === 'radiergummi') {
        this.engine.begin(x, y, tool, farbe);
        return;
      }
      const mask = this.rt.maskFor(this.rt.regionAt(x, y));
      if (tool === 'farbeimer') this.engine.fillMask(mask, farbe);
      else this.engine.begin(x, y, tool, farbe, { clip: mask });
      return;
    }
    const pen = (TRACE_TOOLS.includes(tool) ? tool : 'filzstift') as PenTool;
    const id = waehleKontur(this.rt.abstaende(x, y, reach), this.state.aktuelle, reach);
    if (!id) {
      this.showHand(true);
      return;
    }
    if (id !== this.state.aktuelle) {
      this.state.aktuelle = id;
      this.updateDash();
    }
    const c = this.rt.kontur(id)!;
    const { i } = this.rt.nearestIndex(c, x, y, null, 0);
    this.engine.begin(c.xs[i], c.ys[i], pen, farbe, { target: 'trace', widthCss: TRACE_WIDTH_CSS[pen] });
    this.snap = { c, idx: i, pen: c.visible[i] === 1 };
    this.cov.get(id)![i] = 1;
    this.spark(c.xs[i], c.ys[i]);
  }

  move(x: number, y: number, reach: number): void {
    if (this.state.mode === 'ausmalen' || this.busy) {
      this.engine.move(x, y);
      return;
    }
    const s = this.snap;
    if (!s) return;
    const window = Math.ceil((reach * 1.5) / 2.5);
    const { i, d } = this.rt.nearestIndex(s.c, x, y, s.idx, window);
    const bits = this.cov.get(s.c.id)!;
    if (i < 0 || d > reach * 1.6) {
      // Weit weg vom bisherigen Stück: auf ein anderes Stück derselben Kontur springen
      // (z. B. an einer Verzweigung der Haare weitermalen)
      const g = this.rt.nearestIndex(s.c, x, y, null, 0);
      if (g.i < 0 || g.d > reach || !s.c.visible[g.i]) return;
      this.engine.jump(s.c.xs[g.i], s.c.ys[g.i]);
      s.idx = g.i;
      s.pen = true;
      bits[g.i] = 1;
      return;
    }
    if (i === s.idx) return;
    for (const j of this.rt.pathBetween(s.c, s.idx, i)) {
      if (!s.c.visible[j]) {
        s.pen = false;
        continue;
      }
      if (!s.pen) this.engine.jump(s.c.xs[j], s.c.ys[j]);
      else this.engine.move(s.c.xs[j], s.c.ys[j]);
      s.pen = true;
      bits[j] = 1;
    }
    s.idx = i;
    const now = performance.now();
    if (now - this.lastSpark > 140) {
      this.lastSpark = now;
      this.spark(s.c.xs[i], s.c.ys[i]);
    }
  }

  end(): void {
    if (this.state.mode === 'ausmalen' || this.busy) {
      this.engine.end();
      return;
    }
    const s = this.snap;
    this.snap = null;
    if (!s) return;
    // Zustand vor dem Abschließen setzen, damit Rückgängig ihn mitnimmt
    const id = s.c.id;
    const fertig = this.fraction(id) >= FERTIG_AB && !this.celebrated.has(id);
    if (fertig) {
      this.celebrated.add(id);
      this.state.aktuelle = naechsteKontur(this.rt.order, this.abdeckung());
    }
    this.syncCoverage();
    this.engine.end();
    this.updateDash();
    if (fertig) {
      this.burst(s.c.xs[s.idx], s.c.ys[s.idx]);
      ton.effekt('stern');
      if (this.state.aktuelle === null) setTimeout(() => this.onAllTraced?.(), 700);
    }
    this.scheduleHand();
  }

  cancel(): void {
    this.snap = null;
    this.engine.cancel();
    // Abdeckung aus dem letzten gesicherten Stand wiederherstellen
    this.restoreCoverage(this.state.coverage);
  }

  /** Wechsel zum Ausmalen: kaum nachgezeichnete Konturen werden ergänzt (animiert). */
  async toAusmalen(tool: Tool, farbe: Farbe): Promise<void> {
    if (this.state.mode === 'ausmalen' || this.busy) return;
    this.busy = true;
    this.hideHand();
    this.dashPath?.setAttribute('d', '');
    const pen = (TRACE_TOOLS.includes(tool) ? tool : 'filzstift') as PenTool;
    const ids = zuErgaenzen(this.rt.order, this.abdeckung());
    // Insgesamt höchstens etwa 3 Sekunden, auch bei vielen Konturen
    const frames = Math.max(4, Math.min(36, Math.round(180 / Math.max(1, ids.length))));
    for (const id of ids) {
      const c = this.rt.kontur(id)!;
      await this.drawAnimated(c, pen, farbe, frames);
    }
    this.state = { ...this.state, mode: 'ausmalen', konturStil: 'nachgezeichnet', aktuelle: null };
    this.syncCoverage();
    this.engine.clearHistory();
    this.buildLayers();
    this.busy = false;
    this.onState?.();
  }

  private drawAnimated(c: KonturSamples, pen: PenTool, farbe: Farbe, frames = 36): Promise<void> {
    return new Promise((resolve) => {
      const n = c.xs.length;
      // Startpunkt: erste sichtbare Stelle
      let start = 0;
      while (start < n && !c.visible[start]) start++;
      if (start >= n) return resolve();
      const total = c.closed ? n + 1 : n;
      const perFrame = Math.max(6, Math.ceil(total / frames)); // bei 36 Bildern etwa 0,6 s pro Kontur
      let s = 0;
      let pen2 = false;
      this.engine.begin(c.xs[start], c.ys[start], pen, farbe, { target: 'trace', widthCss: TRACE_WIDTH_CSS[pen] });
      pen2 = true;
      const step = () => {
        for (let q = 0; q < perFrame && s < total; q++, s++) {
          const j = (start + s) % n;
          if (!c.visible[j]) {
            pen2 = false;
            continue;
          }
          if (!pen2) this.engine.jump(c.xs[j], c.ys[j]);
          else this.engine.move(c.xs[j], c.ys[j]);
          pen2 = true;
          if (q === 0) this.spark(c.xs[j], c.ys[j]);
        }
        if (s < total) requestAnimationFrame(step);
        else {
          this.engine.end();
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  }

  // ───────────────────────── Zustand & Rückgängig ─────────────────────────

  private syncCoverage() {
    const out: Record<string, string> = {};
    for (const [id, bits] of this.cov) out[id] = encodeBits(bits);
    this.state = { ...this.state, coverage: out };
  }

  private restoreCoverage(cov: Record<string, string>) {
    for (const [id, bits] of this.cov) {
      bits.fill(0);
      if (cov[id]) decodeBits(cov[id], bits);
    }
  }

  private snapshot(): Extra {
    return { coverage: { ...this.state.coverage }, aktuelle: this.state.aktuelle, celebrated: [...this.celebrated] };
  }

  private restore(x: Extra) {
    if (this.state.mode !== 'nachzeichnen') return;
    this.state = { ...this.state, coverage: { ...x.coverage }, aktuelle: x.aktuelle };
    this.celebrated = new Set(x.celebrated);
    this.restoreCoverage(x.coverage);
    this.updateDash();
  }

  // ───────────────────────── Zeige-Hand & Funken ─────────────────────────

  private pos(el: HTMLElement, x: number, y: number) {
    el.style.left = `${(x / this.rt.w) * 100}%`;
    el.style.top = `${(y / this.rt.h) * 100}%`;
  }

  private scheduleHand() {
    window.clearTimeout(this.handTimer);
    if (this.state.mode !== 'nachzeichnen') return;
    this.handTimer = window.setTimeout(() => this.showHand(false), HAND_AFTER_MS);
  }

  /** Zeigt mit der Hand, wo es weitergeht: am ersten noch freien Stück der aktuellen Kontur. */
  private showHand(soon: boolean) {
    if (this.state.mode !== 'nachzeichnen') return;
    const id = this.state.aktuelle ?? naechsteKontur(this.rt.order, this.abdeckung());
    if (!id) return;
    const c = this.rt.kontur(id)!;
    const bits = this.cov.get(id)!;
    const n = c.xs.length;
    let start = -1;
    for (let j = 0; j < n; j++) {
      if (c.visible[j] && !bits[j]) {
        start = j;
        break;
      }
    }
    if (start < 0) return;
    this.hideHand();
    const hand = document.createElement('div');
    hand.className = 'zeige-hand';
    hand.innerHTML = HAND_SVG;
    this.fxLayer.appendChild(hand);
    this.hand = hand;
    const len = Math.min(n, Math.round(n * 0.22));
    const t0 = performance.now();
    const dur = 1600;
    const tick = (t: number) => {
      const p = ((t - t0) % (dur + 600)) / dur;
      const q = Math.min(1, p);
      let j = start;
      for (let s = 0; s < Math.round(q * len); s++) {
        const nj = c.closed ? (j + 1) % n : Math.min(n - 1, j + 1);
        if (!c.visible[nj]) break;
        j = nj;
      }
      this.pos(hand, c.xs[j], c.ys[j]);
      hand.style.opacity = p > 1 ? '0' : '1';
      this.handAnim = requestAnimationFrame(tick);
    };
    this.handAnim = requestAnimationFrame(tick);
    if (!soon) this.scheduleHand();
  }

  private hideHand() {
    window.clearTimeout(this.handTimer);
    cancelAnimationFrame(this.handAnim);
    this.hand?.remove();
    this.hand = null;
  }

  private spark(x: number, y: number) {
    const el = document.createElement('span');
    el.className = 'funke';
    el.style.setProperty('--dx', `${(Math.random() - 0.5) * 60}px`);
    el.style.setProperty('--dy', `${-20 - Math.random() * 40}px`);
    el.style.setProperty('--c', FUNKEN[Math.floor(Math.random() * FUNKEN.length)]);
    this.pos(el, x, y);
    this.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  /** Sternenregen, wenn eine Kontur fertig ist. */
  private burst(x: number, y: number) {
    for (let i = 0; i < 14; i++) {
      const el = document.createElement('span');
      el.className = 'stern-burst';
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
      const r = 70 + Math.random() * 60;
      el.style.setProperty('--dx', `${Math.cos(a) * r}px`);
      el.style.setProperty('--dy', `${Math.sin(a) * r}px`);
      el.style.setProperty('--c', FUNKEN[i % FUNKEN.length]);
      el.innerHTML = STAR_SVG;
      this.pos(el, x, y);
      this.fxLayer.appendChild(el);
      setTimeout(() => el.remove(), 1100);
    }
  }

  /** Überlage fürs Vorschaubild. */
  thumbOverlay() {
    if (this.state.mode === 'nachzeichnen') return this.rt.overlay('guide');
    return this.rt.overlay(this.state.konturStil === 'schwarz' ? 'schwarz' : null);
  }

  private freeLayers() {
    for (const c of [this.guides, this.black, this.details]) {
      c?.remove();
      freeCanvas(c);
    }
    this.dashSvg?.remove();
  }

  dispose() {
    this.freeLayers();
    this.rt.dispose();
    this.hideHand();
    this.engine.captureExtra = null;
    this.engine.restoreExtra = null;
  }
}

interface Extra {
  coverage: Record<string, string>;
  aktuelle: string | null;
  celebrated: string[];
}

const FUNKEN = ['#ffd23f', '#ff8fab', '#4cc9f0', '#9b5de5', '#7bd389', '#ff9f1c'];

const STAR_SVG =
  '<svg viewBox="0 0 24 24"><path d="M12 1.5l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.3 3.6 1.5-7.1L1.8 8.9 9 8.1z" fill="currentColor" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>';

const HAND_SVG =
  '<svg viewBox="0 0 64 64"><path d="M22 6c3 0 5 2 5 5v18l2-1c1-4 8-4 9 0 2-3 8-2 8 2 2-2 7-1 7 3v13c0 9-7 16-16 16h-4c-6 0-11-3-14-8L9 41c-2-3 0-6 3-6 2 0 3 1 5 3V11c0-3 2-5 5-5z" fill="#fff" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/></svg>';

function encodeBits(bits: Uint8Array): string {
  const bytes = new Uint8Array(Math.ceil(bits.length / 8));
  for (let i = 0; i < bits.length; i++) if (bits[i]) bytes[i >> 3] |= 1 << (i & 7);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function decodeBits(b64: string, out: Uint8Array) {
  const s = atob(b64);
  for (let i = 0; i < out.length; i++) {
    const byte = s.charCodeAt(i >> 3) || 0;
    out[i] = (byte >> (i & 7)) & 1;
  }
}
