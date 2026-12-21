// Farben und Farbarten (siehe CONTEXT.md: Farbe, Farbart, Muster).

export type PatternId =
  | 'herzen'
  | 'sterne'
  | 'blumen'
  | 'punkte'
  | 'schuppen'
  | 'streifen'
  | 'schmetterlinge'
  | 'pfoten'
  | 'konfetti'
  | 'monde'
  | 'wellen'
  | 'karos';

export type Farbe =
  | { kind: 'solid'; id: string; color: string }
  | { kind: 'metallic'; id: string; base: string; light: string; dark: string }
  | { kind: 'glitter'; id: string; color: string }
  /** Farbe wandert entlang des Strichs durch die Farbstopps (Regenbogen, Verlauf). */
  | { kind: 'along'; id: string; stops: string[]; glitter?: boolean }
  | { kind: 'pattern'; id: string; pattern: PatternId; bg: string; fg: string[] };

export type FarbartId = 'normal' | 'metallic' | 'glitzer' | 'regenbogen' | 'verlauf' | 'muster';

export interface Farbart {
  id: FarbartId;
  /** Zeilen der Palette (z. B. kräftig, hell, pastell …). */
  rows: Farbe[][];
}

const solid = (color: string): Farbe => ({ kind: 'solid', id: `s:${color}`, color });

// 12 Grundtöne im Farbkreis
const HUES = [0, 18, 36, 50, 75, 120, 160, 190, 210, 235, 270, 310];

function hsl(h: number, s: number, l: number): string {
  // in Hex umrechnen, damit Farben stabil vergleichbar und speicherbar sind
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

const kraeftig = HUES.map((h) => solid(hsl(h, 88, 52)));
const hell = HUES.map((h) => solid(hsl(h, 85, 68)));
const pastell = HUES.map((h) => solid(hsl(h, 75, 85)));
const dunkel = HUES.map((h) => solid(hsl(h, 70, 32)));
const neon = ['#ff2bd6', '#ff3b3b', '#ff9f1a', '#fff01f', '#39ff14', '#00f5d4', '#00b3ff', '#b026ff'].map(solid);
const erde = ['#fde2c8', '#f5c6a0', '#e0a878', '#c68642', '#8d5524', '#5c3a1e', '#a0522d', '#d2b48c'].map(solid);
const grau = ['#ffffff', '#e6e6e6', '#bdbdbd', '#8a8a8a', '#555555', '#222222'].map(solid);

const metal = (id: string, base: string, light: string, dark: string): Farbe => ({
  kind: 'metallic',
  id: `m:${id}`,
  base,
  light,
  dark,
});

const glitter = (color: string): Farbe => ({ kind: 'glitter', id: `g:${color}`, color });

const along = (id: string, stops: string[], glitterOn = false): Farbe => ({
  kind: 'along',
  id: `a:${id}`,
  stops,
  glitter: glitterOn,
});

const RAINBOW = ['#ff3b3b', '#ff9f1a', '#ffe11a', '#3ccf4e', '#1aa3ff', '#6b4dff', '#c04dff'];
const RAINBOW_PASTELL = ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'];
const RAINBOW_NEON = ['#ff2bd6', '#ff9f1a', '#fff01f', '#39ff14', '#00f5d4', '#00b3ff', '#b026ff'];

const pat = (pattern: PatternId, bg: string, fg: string[]): Farbe => ({
  kind: 'pattern',
  id: `p:${pattern}:${bg}`,
  pattern,
  bg,
  fg,
});

export const FARBARTEN: Farbart[] = [
  {
    id: 'normal',
    rows: [kraeftig, hell, pastell, dunkel, [...neon, ...grau.slice(0, 4)], [...erde, ...grau.slice(4)]],
  },
  {
    id: 'metallic',
    rows: [
      [
        metal('gold', '#d4a72c', '#fff1a8', '#8a6a12'),
        metal('silber', '#b8bec7', '#ffffff', '#6d747d'),
        metal('bronze', '#b0703a', '#f3c48e', '#6b3d17'),
        metal('rosegold', '#e3a39b', '#fde2dc', '#a8655d'),
        metal('kupfer', '#c8673c', '#ffb48a', '#7a3417'),
        metal('champagner', '#e8d3a2', '#fffaf0', '#a8925e'),
      ],
      [
        metal('blau', '#3a7bd5', '#bfe0ff', '#173d73'),
        metal('gruen', '#2fa36b', '#b8f5d4', '#135235'),
        metal('lila', '#8e5bd6', '#e2cdff', '#43207a'),
        metal('pink', '#e0559e', '#ffd0ea', '#87204f'),
        metal('tuerkis', '#1fb5b0', '#c4fffb', '#0c5e5b'),
        metal('rot', '#d63a3a', '#ffc0c0', '#7a1515'),
      ],
    ],
  },
  {
    id: 'glitzer',
    rows: [
      ['#ff4d6d', '#ff8fab', '#ff9f1a', '#ffd23f', '#d4a72c', '#7bd389'].map(glitter),
      ['#2ec4b6', '#4cc9f0', '#4361ee', '#9b5de5', '#f15bb5', '#c0c0c0'].map(glitter),
      ['#ffffff', '#ffc6ff', '#bdb2ff', '#caffbf', '#e63946', '#222244'].map(glitter),
    ],
  },
  {
    id: 'regenbogen',
    rows: [
      [
        along('regenbogen', RAINBOW),
        along('regenbogen-glitzer', RAINBOW, true),
        along('pastell-regenbogen', RAINBOW_PASTELL),
        along('pastell-regenbogen-glitzer', RAINBOW_PASTELL, true),
        along('neon-regenbogen', RAINBOW_NEON),
        along('neon-regenbogen-glitzer', RAINBOW_NEON, true),
      ],
    ],
  },
  {
    id: 'verlauf',
    rows: [
      [
        along('sonnenuntergang', ['#ff5f6d', '#ffc371']),
        along('meer', ['#00c6ff', '#0072ff']),
        along('einhorn', ['#ffafcc', '#cdb4db', '#a2d2ff']),
        along('feuer', ['#ffdd00', '#ff6a00', '#e3170a']),
      ],
      [
        along('wald', ['#a8e063', '#2f8f46']),
        along('bonbon', ['#ff9ad5', '#fff3a3', '#9df5ff']),
        along('nachthimmel', ['#141e61', '#6a3093', '#a044ff']),
        along('zitrone', ['#fff95b', '#7ee8a2']),
      ],
    ],
  },
  {
    id: 'muster',
    rows: [
      [
        pat('herzen', '#ffe3ef', ['#ff4d8d', '#3ccfcf']),
        pat('sterne', '#2b3a8c', ['#ffd23f', '#ffffff']),
        pat('blumen', '#fff7d6', ['#ff7eb6', '#ffb703', '#7bd389']),
        pat('punkte', '#c9b6ff', ['#ffffff']),
        pat('schuppen', '#7fe3e0', ['#2ba8c9', '#bff7f4']),
        pat('streifen', '#ffffff', ['#ff6b6b']),
      ],
      [
        pat('schmetterlinge', '#e9fff1', ['#9b5de5', '#ff8fab', '#ffd23f']),
        pat('pfoten', '#ffe8cc', ['#8d5524']),
        pat('konfetti', '#ffffff', ['#ff4d6d', '#ffd23f', '#4cc9f0', '#7bd389', '#9b5de5']),
        pat('monde', '#1b2a6b', ['#ffe066', '#ffffff']),
        pat('wellen', '#d7f3ff', ['#1aa3ff', '#7fd1ff']),
        pat('karos', '#fff3d6', ['#ffb3c6', '#9bd0ff']),
      ],
      [
        pat('herzen', '#fff3a3', ['#e63946', '#ff9f1a']),
        pat('sterne', '#ffe3ef', ['#ff4d8d', '#9b5de5']),
        pat('blumen', '#bde0fe', ['#ffffff', '#ffd23f']),
        pat('punkte', '#ff6b6b', ['#ffffff']),
        pat('schuppen', '#cdb4db', ['#9b5de5', '#ffc8dd']),
        pat('streifen', '#caffbf', ['#3ccf4e']),
      ],
      [
        pat('schmetterlinge', '#1b2a6b', ['#4cc9f0', '#f15bb5', '#ffd23f']),
        pat('pfoten', '#cfe8ff', ['#3a5a99']),
        pat('konfetti', '#222244', ['#ff4d6d', '#ffd23f', '#4cc9f0', '#7bd389', '#ffffff']),
        pat('monde', '#ffc8dd', ['#9b5de5', '#ffffff']),
        pat('wellen', '#ffe3ef', ['#ff8fab', '#ffffff']),
        pat('karos', '#e6ffe0', ['#7bd389', '#ffd23f']),
      ],
    ],
  },
];

export const DEFAULT_FARBE: Farbe = kraeftig[8];

/** Eigene Farbe aus dem Farbrad. */
export function wheelFarbe(hue: number, sat: number, light: number): Farbe {
  return solid(hsl(hue, sat, light));
}

export { hsl };

/**
 * Wie stark eine Farbe funkelt (0..255). Wird in der Effektschicht gespeichert.
 * Glitzer funkelt stark, Regenbogen schimmert, Metallic glänzt dezent.
 */
export function sparkleLevel(f: Farbe): number {
  switch (f.kind) {
    case 'glitter':
      return 255;
    case 'along':
      if (f.glitter) return 255;
      return f.id.includes('regenbogen') ? 110 : 0;
    case 'metallic':
      return 70;
    default:
      return 0;
  }
}

export function countFarben(art: FarbartId): number {
  return FARBARTEN.find((a) => a.id === art)!.rows.reduce((n, r) => n + r.length, 0);
}
