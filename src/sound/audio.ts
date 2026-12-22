// Ton: Hintergrundmusik, Klangkulisse und Effektgeräusche – alles in der App erzeugt (Web Audio),
// daher offline und ohne fremde Lizenzen.

import { getSetting, setSetting } from '../store/db';

export type Stimmung = 'frei' | 'weltraum' | 'unterwasser' | 'fantasie';
export type Kulisse = 'sternenhimmel' | 'riff' | 'zauberwald' | 'blumenwiese' | null;
export type Effekt =
  | 'pling'
  | 'stift'
  | 'klick'
  | 'plopp'
  | 'glitzer'
  | 'stern'
  | 'zerknoedeln'
  | 'entknoedeln'
  | 'tada'
  | 'blubb'
  | 'boing'
  | 'hui';

export interface TonEinstellungen {
  musik: boolean;
  kulisse: boolean;
  effekte: boolean;
}

const DEFAULTS: TonEinstellungen = { musik: true, kulisse: true, effekte: true };

/** Ohne Berührung so lange läuft die Musik weiter, dann klingt sie aus. */
export const RUHE_NACH_MS = 3 * 60 * 1000;

const MIDI = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/** Kurze, ruhige Spieluhr-Stücke: Akkordfolge (Grundtöne) und Melodie auf einer Tonleiter. */
const STUECKE: Record<Stimmung, { tempo: number; grund: number; leiter: number[]; akkorde: number[]; melodie: (number | null)[] }> = {
  frei: {
    tempo: 92,
    grund: 60,
    leiter: [0, 2, 4, 7, 9, 12, 14, 16],
    akkorde: [0, 5, 9, 7],
    melodie: [4, 3, 2, null, 3, 4, 5, null, 4, 2, 1, null, 2, 3, 2, null, 4, 3, 2, null, 5, 6, 5, 4, 3, 2, 1, null, 0, null, null, null],
  },
  weltraum: {
    tempo: 70,
    grund: 57,
    leiter: [0, 2, 3, 7, 9, 12, 14, 15],
    akkorde: [0, 8, 3, 10],
    melodie: [5, null, 4, null, 3, null, 4, 2, null, null, 3, null, 5, null, 7, null, 6, null, 5, null, 3, null, 4, null, 2, null, null, null, 0, null, null, null],
  },
  unterwasser: {
    tempo: 84,
    grund: 62,
    leiter: [0, 2, 4, 7, 9, 12, 14, 16],
    akkorde: [0, 7, 9, 5],
    melodie: [2, 4, 3, null, 2, 1, 2, null, 4, 5, 4, null, 3, null, null, null, 2, 4, 5, null, 6, 5, 4, null, 3, 2, 1, null, 2, null, null, null],
  },
  fantasie: {
    tempo: 96,
    grund: 65,
    leiter: [0, 2, 4, 6, 7, 9, 11, 12],
    akkorde: [0, 7, 9, 4],
    melodie: [0, 2, 4, 5, 7, null, 5, null, 4, 5, 4, 2, 4, null, null, null, 2, 4, 5, 7, 7, null, 5, 4, 2, 4, 2, 1, 0, null, null, null],
  },
};

class Ton {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musikBus!: GainNode;
  private kulisseBus!: GainNode;
  private effektBus!: GainNode;
  private noise: AudioBuffer | null = null;
  private einst: TonEinstellungen = { ...DEFAULTS };
  private stummState = false;
  private stimmung: Stimmung = 'frei';
  private kulisse: Kulisse = null;
  private schritt = 0;
  private naechsteNote = 0;
  private kulisseStop: (() => void) | null = null;
  private listeners = new Set<() => void>();
  /** Länger nichts berührt: Musik und Klangkulisse ausgeblendet, bis zur nächsten Berührung. */
  private ruhe = false;
  private ruheTimer: number | undefined;

  /** Lädt die gespeicherten Einstellungen. */
  async init() {
    const e = await getSetting<TonEinstellungen>('ton');
    if (e) this.einst = { ...DEFAULTS, ...e };
    this.stummState = (await getSetting<boolean>('stumm')) ?? false;
    this.notify();
  }

  /** Audio darf erst nach einer Berührung starten (iPad). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      // Stummschalter am iPad respektieren
      const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'ambient';
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.musikBus = this.bus(0.16);
      this.kulisseBus = this.bus(0.22);
      this.effektBus = this.bus(0.5);
      this.applyGains(true);
      this.startMusik();
      this.startKulisse();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.beruehrt();
  }

  /** Jede Berührung weckt den Ton und startet die Wartezeit bis zur Ruhe neu. */
  private beruehrt() {
    window.clearTimeout(this.ruheTimer);
    if (this.ruhe) {
      this.ruhe = false;
      this.applyGains();
    }
    this.ruheTimer = window.setTimeout(() => this.einschlafen(), RUHE_NACH_MS);
  }

  /** Musik langsam ausklingen lassen und danach den Ton ganz anhalten (spart Akku). */
  private einschlafen() {
    if (!this.ctx) return;
    this.ruhe = true;
    this.applyGains(false, 1.2);
    window.setTimeout(() => {
      if (this.ruhe) this.pause();
    }, 6000);
  }

  /** App im Hintergrund: Ton anhalten. */
  pause() {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  private bus(gain: number) {
    const g = this.ctx!.createGain();
    g.gain.value = gain;
    const level = this.ctx!.createGain();
    g.connect(level);
    level.connect(this.master);
    (g as GainNode & { level?: GainNode }).level = level;
    return g;
  }

  private applyGains(now = false, langsam = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const set = (bus: GainNode, on: boolean) => {
      const level = (bus as GainNode & { level?: GainNode }).level!;
      level.gain.cancelScheduledValues(t);
      level.gain.setTargetAtTime(on ? 1 : 0, t, now ? 0.001 : langsam || 0.15);
    };
    set(this.musikBus, this.einst.musik && !this.ruhe);
    set(this.kulisseBus, this.einst.kulisse && !this.ruhe);
    set(this.effektBus, this.einst.effekte);
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.stummState ? 0 : 1, t, now ? 0.001 : 0.12);
  }

  // ───────────── Einstellungen ─────────────

  get einstellungen(): TonEinstellungen {
    return { ...this.einst };
  }
  get stumm(): boolean {
    return this.stummState;
  }

  async setEinstellungen(e: TonEinstellungen) {
    this.einst = { ...e };
    await setSetting('ton', this.einst);
    this.applyGains();
    this.notify();
  }

  async setStumm(s: boolean) {
    this.stummState = s;
    await setSetting('stumm', s);
    this.applyGains();
    this.notify();
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private notify() {
    for (const fn of this.listeners) fn();
  }

  // ───────────── Musik ─────────────

  setStimmung(stimmung: Stimmung | string) {
    // Themenwelten ohne eigenes Stück (z. B. Ausmalbilder) spielen die allgemeine Musik
    const s: Stimmung = stimmung in STUECKE ? (stimmung as Stimmung) : 'frei';
    if (s === this.stimmung) return;
    this.stimmung = s;
    this.schritt = 0;
  }

  private startMusik() {
    const ctx = this.ctx!;
    this.naechsteNote = ctx.currentTime + 0.3;
    const tick = () => {
      const st = STUECKE[this.stimmung];
      const achtel = 60 / st.tempo / 2;
      // Nur einplanen, wenn die Musik auch zu hören ist (spart Rechenzeit)
      while (this.naechsteNote < ctx.currentTime + 0.4) {
        const t = this.naechsteNote;
        const i = this.schritt % st.melodie.length;
        if (this.einst.musik && !this.stummState && !this.ruhe && ctx.state === 'running') {
          const takt = Math.floor(i / 8) % st.akkorde.length;
          if (i % 8 === 0) this.pad(st.grund - 12 + st.akkorde[takt], t, achtel * 8);
          if (i % 4 === 2) this.spieluhr(MIDI(st.grund - 12 + st.akkorde[takt] + 7), t, 0.08);
          const m = st.melodie[i];
          if (m !== null) this.spieluhr(MIDI(st.grund + st.leiter[m % st.leiter.length]), t, 0.22);
        }
        this.naechsteNote += achtel;
        this.schritt++;
      }
    };
    window.setInterval(tick, 120);
  }

  private spieluhr(freq: number, t: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o2.type = 'triangle';
    o.frequency.value = freq;
    o2.frequency.value = freq * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.15;
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.musikBus);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.4);
    o.start(t);
    o2.start(t);
    o.stop(t + 1.5);
    o2.stop(t + 1.5);
  }

  private pad(midi: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    g.connect(f).connect(this.musikBus);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    for (const iv of [0, 4, 7]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = MIDI(midi + iv);
      o.detune.value = (Math.random() - 0.5) * 8;
      o.connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  // ───────────── Klangkulisse ─────────────

  setKulisse(k: Kulisse) {
    if (k === this.kulisse) return;
    this.kulisse = k;
    this.startKulisse();
  }

  private noiseBuffer(): AudioBuffer {
    if (this.noise) return this.noise;
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 2;
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // Braunes Rauschen: weicher als weißes
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }
    this.noise = b;
    return b;
  }

  private startKulisse() {
    this.kulisseStop?.();
    this.kulisseStop = null;
    const ctx = this.ctx;
    if (!ctx || !this.kulisse) return;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(1, ctx.currentTime, 0.6);
    out.connect(this.kulisseBus);
    const stops: (() => void)[] = [];
    const rauschen = (freq: number, vol: number, lfo: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer();
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = vol;
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      l.frequency.value = lfo;
      lg.gain.value = vol * 0.8;
      l.connect(lg).connect(g.gain);
      src.connect(f).connect(g).connect(out);
      src.start();
      l.start();
      stops.push(() => {
        src.stop();
        l.stop();
      });
    };
    const zufall = (minMs: number, maxMs: number, fn: (t: number) => void) => {
      let timer = 0;
      const next = () => {
        timer = window.setTimeout(() => {
          if (ctx.state === 'running' && this.einst.kulisse && !this.stummState) fn(ctx.currentTime + 0.05);
          next();
        }, minMs + Math.random() * (maxMs - minMs));
      };
      next();
      stops.push(() => window.clearTimeout(timer));
    };
    const ton = (freq: number, t: number, dur: number, vol: number, type: OscillatorType = 'sine', bis?: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    };

    switch (this.kulisse) {
      case 'sternenhimmel':
        rauschen(300, 0.05, 0.05);
        zufall(900, 2600, (t) => ton(MIDI(84 + [0, 3, 7, 10, 12][Math.floor(Math.random() * 5)]), t, 1.6, 0.05));
        break;
      case 'riff':
        rauschen(500, 0.25, 0.12);
        zufall(500, 1800, (t) => ton(300 + Math.random() * 300, t, 0.12, 0.1, 'sine', 900 + Math.random() * 600));
        break;
      case 'zauberwald':
        rauschen(700, 0.08, 0.08);
        zufall(1500, 4000, (t) => {
          const base = MIDI(79 + Math.floor(Math.random() * 6));
          for (let i = 0; i < 3; i++) ton(base * Math.pow(1.26, i), t + i * 0.09, 1.2, 0.04, 'triangle');
        });
        break;
      case 'blumenwiese':
        rauschen(1200, 0.04, 0.1);
        zufall(1200, 3500, (t) => {
          const f0 = 2200 + Math.random() * 1400;
          const n = 2 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) ton(f0, t + i * 0.13, 0.09, 0.05, 'sine', f0 * 1.35);
        });
        break;
    }
    this.kulisseStop = () => {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      setTimeout(() => {
        stops.forEach((s) => s());
        out.disconnect();
      }, 1200);
    };
  }

  // ───────────── Effektgeräusche ─────────────

  /** Spielt ein Effektgeräusch; hoehe verschiebt die Tonhöhe (0..1). */
  effekt(e: Effekt, hoehe = 0.5) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.einst.effekte || this.stummState) return;
    const t = ctx.currentTime + 0.01;
    const out = this.effektBus;
    const ton = (freq: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine', bis?: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, at);
      if (bis) o.frequency.exponentialRampToValueAtTime(bis, at + dur);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(vol, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
      o.connect(g).connect(out);
      o.start(at);
      o.stop(at + dur + 0.05);
    };
    const rausch = (at: number, dur: number, vol: number, freq: number, q = 1) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer();
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, at);
      g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
      src.connect(f).connect(g).connect(out);
      src.start(at, Math.random());
      src.stop(at + dur + 0.05);
    };
    const pent = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const note = (o: number) => MIDI(72 + pent[Math.max(0, Math.min(pent.length - 1, o))]);
    switch (e) {
      case 'pling':
        ton(note(Math.round(hoehe * 9)), t, 0.6, 0.35);
        ton(note(Math.round(hoehe * 9)) * 2, t, 0.3, 0.08, 'triangle');
        break;
      case 'stern':
        for (let i = 0; i < 4; i++) ton(note(3 + i * 2), t + i * 0.06, 0.5, 0.18);
        break;
      case 'glitzer':
        for (let i = 0; i < 7; i++) ton(MIDI(88 + pent[Math.floor(Math.random() * 6)]), t + i * 0.045, 0.35, 0.07, 'triangle');
        break;
      case 'stift':
        rausch(t, 0.12, 0.25, 2500, 0.8);
        break;
      case 'klick':
        ton(1400, t, 0.05, 0.18, 'triangle', 900);
        break;
      case 'plopp':
        ton(380, t, 0.18, 0.4, 'sine', 120);
        rausch(t, 0.08, 0.2, 800);
        break;
      case 'blubb':
        ton(280 + hoehe * 400, t, 0.15, 0.35, 'sine', 900 + hoehe * 600);
        break;
      case 'boing':
        ton(180, t, 0.45, 0.35, 'triangle', 520);
        break;
      case 'hui':
        ton(500, t, 0.5, 0.18, 'sine', 1400);
        break;
      case 'zerknoedeln':
        for (let i = 0; i < 9; i++) rausch(t + i * 0.05 + Math.random() * 0.03, 0.06, 0.5, 1500 + Math.random() * 2500, 2);
        break;
      case 'entknoedeln':
        for (let i = 0; i < 6; i++) rausch(t + i * 0.08, 0.07, 0.3, 3000 - i * 300, 2);
        ton(note(2), t + 0.5, 0.5, 0.2);
        ton(note(5), t + 0.62, 0.6, 0.2);
        break;
      case 'tada':
        [0, 4, 7].forEach((iv, i) => ton(MIDI(67 + iv), t + i * 0.1, 0.4, 0.22, 'triangle'));
        [0, 4, 7, 12].forEach((iv) => ton(MIDI(79 + iv), t + 0.32, 1.3, 0.12, 'triangle'));
        for (let i = 0; i < 6; i++) ton(MIDI(96 + pent[i % 5]), t + 0.4 + i * 0.05, 0.4, 0.04);
        break;
    }
  }
}

export const ton = new Ton();
