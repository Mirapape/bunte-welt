// Die Erlebniswelten: Landschaften hinter einem fertigen Bild. Dinge darin reagieren auf Antippen.
// Farben stehen als Attribute im SVG, damit sich eine Welt auch als Standbild exportieren lässt.

import type { JSX } from 'preact';
import type { GanzBewegung } from '../motive/types';
import { ton, type Effekt, type Kulisse, type Stimmung } from '../sound/audio';

export type WeltId = 'sternenhimmel' | 'riff' | 'zauberwald' | 'blumenwiese' | 'bilderrahmen';

export const WELTEN: WeltId[] = ['sternenhimmel', 'riff', 'zauberwald', 'blumenwiese', 'bilderrahmen'];

export const WELT_INFO: Record<WeltId, { stimmung: Stimmung; kulisse: Kulisse; frei: GanzBewegung; titel: string }> = {
  sternenhimmel: { stimmung: 'weltraum', kulisse: 'sternenhimmel', frei: 'schweben', titel: 'Sternenhimmel' },
  riff: { stimmung: 'unterwasser', kulisse: 'riff', frei: 'schaukeln', titel: 'Riff' },
  zauberwald: { stimmung: 'fantasie', kulisse: 'zauberwald', frei: 'schweben', titel: 'Zauberwald' },
  blumenwiese: { stimmung: 'frei', kulisse: 'blumenwiese', frei: 'huepfen', titel: 'Blumenwiese' },
  bilderrahmen: { stimmung: 'frei', kulisse: null, frei: 'stehen', titel: 'Bilderrahmen' },
};

export function isWelt(s: string | undefined | null): s is WeltId {
  return !!s && (WELTEN as string[]).includes(s);
}

/** Wiederholbarer Zufall, damit eine Welt immer gleich aussieht. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Lässt ein Ding auf Antippen reagieren: Klasse neu setzen und Geräusch spielen. */
function antippen(effekt: Effekt, klasse = 'tapped', hoehe?: number) {
  return (e: PointerEvent) => {
    e.stopPropagation();
    const el = e.currentTarget as SVGElement;
    el.classList.remove(klasse);
    void (el as unknown as HTMLElement).getBoundingClientRect();
    el.classList.add(klasse);
    const box = el.ownerSVGElement?.getBoundingClientRect();
    const h = hoehe ?? (box ? 1 - (e.clientY - box.top) / box.height : 0.5);
    ton.effekt(effekt, h);
  };
}

const VB = '0 0 1600 1000';

function Stern({ x, y, r, fill = '#fff8d6' }: { x: number; y: number; r: number; fill?: string }) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
  }
  return <polygon points={pts.join(' ')} fill={fill} stroke-linejoin="round" stroke={fill} stroke-width={r * 0.25} />;
}

// ───────────────────────── Sternenhimmel ─────────────────────────

function Sternenhimmel() {
  const r = rng(7);
  const sterne = Array.from({ length: 70 }, () => ({ x: r() * 1600, y: r() * 1000, s: 0.4 + r() * 1.2, d: r() * 4 }));
  return (
    <svg class="welt-svg" viewBox={VB} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="wsh" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#151a45" />
          <stop offset="1" stop-color="#3b2f7a" />
        </linearGradient>
        <radialGradient id="wsh-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stop-color="#fff6c8" stop-opacity="0.6" />
          <stop offset="1" stop-color="#fff6c8" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#wsh)" />
      {sterne.map((s, i) =>
        s.s > 1.2 ? (
          <g key={i} class="w-stern tappable" style={{ animationDelay: `${s.d}s` }} onPointerDown={antippen('pling', 'tapped')}>
            <circle cx={s.x} cy={s.y} r={28} fill="transparent" />
            <Stern x={s.x} y={s.y} r={9 + s.s * 6} />
          </g>
        ) : (
          <circle key={i} class="w-funkel" cx={s.x} cy={s.y} r={s.s * 2.4} fill="#ffffff" style={{ animationDelay: `${s.d}s` }} />
        ),
      )}
      <g class="w-sternschnuppe">
        <path d="M1300,120 L1460,60" stroke="#fff8d6" stroke-width="5" stroke-linecap="round" opacity="0.8" />
        <Stern x={1300} y={120} r={14} />
      </g>
      {/* Mond mit Gesicht */}
      <g class="w-mond tappable" onPointerDown={antippen('boing', 'tapped')}>
        <circle cx="1360" cy="210" r="170" fill="url(#wsh-glow)" />
        <path d="M1340,110 A105,105 0 1,0 1450,250 A85,85 0 1,1 1340,110 Z" fill="#ffe9a8" stroke="#f5c95c" stroke-width="6" stroke-linejoin="round" />
        <circle cx="1370" cy="230" r="7" fill="#3b3355" />
        <path d="M1352,262 Q1368,276 1386,264" fill="none" stroke="#3b3355" stroke-width="5" stroke-linecap="round" />
      </g>
      {/* kleine Planeten */}
      <g class="w-planet tappable" onPointerDown={antippen('hui', 'spin')}>
        <circle cx="210" cy="230" r="70" fill="#ff9fc4" />
        <circle cx="185" cy="205" r="14" fill="#ffc4dc" />
        <circle cx="240" cy="260" r="10" fill="#ffc4dc" />
        <ellipse cx="210" cy="235" rx="120" ry="26" fill="none" stroke="#ffd23f" stroke-width="10" />
      </g>
      <g class="w-planet tappable" onPointerDown={antippen('hui', 'spin')}>
        <circle cx="230" cy="840" r="48" fill="#7bd3f7" />
        <path d="M190,820 Q230,800 268,825" fill="none" stroke="#b5ecff" stroke-width="8" stroke-linecap="round" />
      </g>
      <g class="w-planet tappable" onPointerDown={antippen('hui', 'spin')}>
        <circle cx="1440" cy="820" r="36" fill="#a78bfa" />
        <circle cx="1428" cy="810" r="8" fill="#c4b5fd" />
      </g>
    </svg>
  );
}

// ───────────────────────── Riff ─────────────────────────

function Riff() {
  const r = rng(3);
  const blasen = Array.from({ length: 22 }, () => ({ x: 60 + r() * 1480, s: 10 + r() * 22, d: r() * 9, t: 7 + r() * 6 }));
  const gras = Array.from({ length: 9 }, (_, i) => ({ x: 70 + i * 185 + r() * 60, h: 220 + r() * 220, d: r() * 2 }));
  return (
    <svg class="welt-svg" viewBox={VB} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="wri" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#8de6f2" />
          <stop offset="1" stop-color="#1e7fc2" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#wri)" />
      {[200, 560, 980, 1340].map((x, i) => (
        <polygon key={i} class="w-strahl" points={`${x},0 ${x + 120},0 ${x - 80},1000 ${x - 260},1000`} fill="#ffffff" opacity="0.12" style={{ animationDelay: `${i * 1.3}s` }} />
      ))}
      <path d="M0,900 Q200,860 400,890 T800,880 T1200,895 T1600,870 V1000 H0 Z" fill="#f6dfa4" />
      <path d="M0,940 Q300,915 600,935 T1200,930 T1600,925 V1000 H0 Z" fill="#edcf86" />
      {gras.map((g, i) => (
        <path
          key={i}
          class="w-seegras tappable"
          style={{ animationDelay: `${g.d}s` }}
          onPointerDown={antippen('blubb', 'tapped', 0.2)}
          d={`M${g.x},930 C${g.x - 40},${930 - g.h * 0.35} ${g.x + 40},${930 - g.h * 0.65} ${g.x},${930 - g.h} C${g.x + 30},${930 - g.h * 0.6} ${g.x - 10},${930 - g.h * 0.3} ${g.x + 28},930 Z`}
          fill={i % 2 ? '#3fbf7f' : '#2fa36b'}
        />
      ))}
      {/* Korallen */}
      <g class="w-koralle tappable" onPointerDown={antippen('boing', 'tapped')}>
        <path d="M240,930 C230,840 180,800 200,760 C230,790 250,820 262,860 C270,800 300,760 330,740 C340,790 300,840 300,930 Z" fill="#ff8fab" />
      </g>
      <g class="w-koralle tappable" onPointerDown={antippen('boing', 'tapped')}>
        <circle cx="1340" cy="900" r="60" fill="#ffb26b" />
        <circle cx="1395" cy="885" r="44" fill="#ffc98f" />
        <circle cx="1300" cy="870" r="30" fill="#ffc98f" />
      </g>
      {/* kleine Fische */}
      {[
        { y: 230, c: '#ffd23f', d: 0, t: 16 },
        { y: 620, c: '#ff8fab', d: 6, t: 20 },
        { y: 400, c: '#c4b5fd', d: 11, t: 18 },
      ].map((f, i) => (
        <g key={i} class="w-fischzug" style={{ animationDelay: `-${f.d}s`, animationDuration: `${f.t}s` }}>
          <g class="w-fischlein tappable" onPointerDown={antippen('hui', 'dash')}>
            <path d={`M30,${f.y} l-30,-24 v48 Z`} fill={f.c} />
            <ellipse cx="68" cy={f.y} rx="46" ry="28" fill={f.c} />
            <circle cx="92" cy={f.y - 6} r="6" fill="#2b2340" />
            <circle cx="94" cy={f.y - 8} r="2" fill="#ffffff" />
          </g>
        </g>
      ))}
      {blasen.map((b, i) => (
        <g key={i} class="w-blase-steigen" style={{ animationDelay: `-${b.d}s`, animationDuration: `${b.t}s` }}>
          <circle class="w-blase tappable" cx={b.x} cy={1000} r={b.s} fill="#ffffff" fill-opacity="0.25" stroke="#ffffff" stroke-opacity="0.8" stroke-width="3" onPointerDown={antippen('blubb', 'pop')} />
        </g>
      ))}
    </svg>
  );
}

// ───────────────────────── Zauberwald ─────────────────────────

function Zauberwald() {
  const r = rng(11);
  const gluehen = Array.from({ length: 26 }, () => ({ x: r() * 1600, y: 200 + r() * 700, d: r() * 6, t: 5 + r() * 5 }));
  const baum = (x: number, s: number, c: string, i: number) => (
    <g key={i} class="w-baum tappable" onPointerDown={antippen('glitzer', 'tapped')}>
      <rect x={x - 22 * s} y={880 - 260 * s} width={44 * s} height={260 * s} rx={16 * s} fill="#9a6b4f" />
      <circle cx={x} cy={880 - 300 * s} r={130 * s} fill={c} />
      <circle cx={x - 90 * s} cy={880 - 230 * s} r={90 * s} fill={c} />
      <circle cx={x + 95 * s} cy={880 - 235 * s} r={95 * s} fill={c} />
    </g>
  );
  return (
    <svg class="welt-svg" viewBox={VB} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="wzw" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#b7a2f5" />
          <stop offset="0.65" stop-color="#9fe0d0" />
          <stop offset="1" stop-color="#6cc58f" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#wzw)" />
      {/* Regenbogen */}
      <g class="w-regenbogen tappable" onPointerDown={antippen('stern', 'tapped')} opacity="0.85">
        {['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'].map((c, i) => (
          <path key={i} d={`M${260 + i * 34},760 A${540 - i * 34},${540 - i * 34} 0 0,1 ${1340 - i * 34},760`} fill="none" stroke={c} stroke-width="36" />
        ))}
      </g>
      <path d="M0,820 Q400,760 800,800 T1600,780 V1000 H0 Z" fill="#59b97c" />
      {baum(130, 1.05, '#4caf7a', 0)}
      {baum(1470, 1.1, '#3fa06e', 1)}
      {baum(330, 0.7, '#62c48a', 2)}
      {baum(1260, 0.75, '#56bb84', 3)}
      <path d="M0,890 Q500,850 1000,880 T1600,870 V1000 H0 Z" fill="#4aa86f" />
      {/* Pilze */}
      {[
        { x: 520, s: 1 },
        { x: 1080, s: 0.8 },
        { x: 640, s: 0.6 },
      ].map((p, i) => (
        <g key={i} class="w-pilz tappable" onPointerDown={antippen('boing', 'tapped')}>
          <rect x={p.x - 22 * p.s} y={930 - 90 * p.s} width={44 * p.s} height={90 * p.s} rx={18 * p.s} fill="#fff4e0" />
          <path d={`M${p.x - 80 * p.s},${930 - 80 * p.s} C${p.x - 80 * p.s},${930 - 170 * p.s} ${p.x + 80 * p.s},${930 - 170 * p.s} ${p.x + 80 * p.s},${930 - 80 * p.s} Z`} fill="#ff5d73" />
          <circle cx={p.x - 32 * p.s} cy={930 - 112 * p.s} r={11 * p.s} fill="#ffffff" />
          <circle cx={p.x + 22 * p.s} cy={930 - 128 * p.s} r={14 * p.s} fill="#ffffff" />
          <circle cx={p.x + 50 * p.s} cy={930 - 96 * p.s} r={8 * p.s} fill="#ffffff" />
        </g>
      ))}
      {gluehen.map((g, i) => (
        <g key={i} class="w-gluehwurm" style={{ animationDelay: `-${g.d}s`, animationDuration: `${g.t}s` }}>
          <circle class="tappable" cx={g.x} cy={g.y} r={20} fill="transparent" onPointerDown={antippen('pling', 'flash')} />
          <circle cx={g.x} cy={g.y} r={7} fill="#fff59d" />
          <circle cx={g.x} cy={g.y} r={16} fill="#fff59d" opacity="0.3" />
        </g>
      ))}
    </svg>
  );
}

// ───────────────────────── Blumenwiese ─────────────────────────

function Blume({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return (
    <g class="w-blume tappable" onPointerDown={antippen('pling', 'tapped')}>
      <path d={`M${x},${y} C${x - 10},${y + 60 * s} ${x + 10},${y + 120 * s} ${x},${y + 170 * s}`} stroke="#3c9a5f" stroke-width={10 * s} fill="none" stroke-linecap="round" />
      <ellipse cx={x + 30 * s} cy={y + 100 * s} rx={26 * s} ry={11 * s} fill="#58b36f" transform={`rotate(-30 ${x + 30 * s} ${y + 100 * s})`} />
      <g class="w-bluete" style={{ transformOrigin: `${x}px ${y}px` }}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={x} cy={y - 30 * s} rx={20 * s} ry={30 * s} fill={c} transform={`rotate(${a} ${x} ${y})`} />
        ))}
        <circle cx={x} cy={y} r={18 * s} fill="#ffd23f" />
      </g>
    </g>
  );
}

function Blumenwiese() {
  const r = rng(5);
  const farben = ['#ff8fab', '#b197fc', '#4dabf7', '#ffa94d', '#ff6b6b', '#ffffff'];
  const blumen = Array.from({ length: 14 }, (_, i) => ({ x: 60 + i * 110 + r() * 60, y: 780 + r() * 90, s: 0.7 + r() * 0.5, c: farben[i % farben.length] }));
  return (
    <svg class="welt-svg" viewBox={VB} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="wbw" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#8fd3ff" />
          <stop offset="1" stop-color="#d9f3ff" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1000" fill="url(#wbw)" />
      <g class="w-sonne tappable" onPointerDown={antippen('stern', 'spin')}>
        <g class="w-strahlen">
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x="1385" y="40" width="20" height="60" rx="10" fill="#ffd23f" transform={`rotate(${i * 30} 1395 170)`} />
          ))}
        </g>
        <circle cx="1395" cy="170" r="85" fill="#ffe066" stroke="#ffd23f" stroke-width="8" />
        <circle cx="1368" cy="160" r="8" fill="#3b3355" />
        <circle cx="1422" cy="160" r="8" fill="#3b3355" />
        <path d="M1365,195 Q1395,220 1425,195" fill="none" stroke="#3b3355" stroke-width="7" stroke-linecap="round" />
      </g>
      {[
        { x: 220, y: 150, s: 1, t: 60 },
        { x: 760, y: 90, s: 0.8, t: 80 },
      ].map((w, i) => (
        <g key={i} class="w-wolke" style={{ animationDuration: `${w.t}s` }}>
          <g fill="#ffffff">
            <ellipse cx={w.x} cy={w.y + 20} rx={130 * w.s} ry={40 * w.s} />
            <circle cx={w.x - 50 * w.s} cy={w.y} r={50 * w.s} />
            <circle cx={w.x + 30 * w.s} cy={w.y - 20 * w.s} r={65 * w.s} />
          </g>
        </g>
      ))}
      <path d="M0,700 Q400,620 800,690 T1600,660 V1000 H0 Z" fill="#8ed081" />
      <path d="M0,780 Q500,730 1000,770 T1600,750 V1000 H0 Z" fill="#74c06a" />
      {blumen.map((b, i) => (
        <Blume key={i} {...b} />
      ))}
      {[
        { c: '#ff8fab', d: 0 },
        { c: '#b197fc', d: 5 },
      ].map((s, i) => (
        <g key={i} class="w-flug" style={{ animationDelay: `-${s.d}s` }}>
          <g class="w-schmetterling tappable" onPointerDown={antippen('hui', 'dash')} transform="scale(1.6)">
            <ellipse class="w-fluegel-l" cx="-22" cy="0" rx="26" ry="20" fill={s.c} />
            <ellipse class="w-fluegel-r" cx="22" cy="0" rx="26" ry="20" fill={s.c} />
            <rect x="-5" y="-22" width="10" height="44" rx="5" fill="#3b3355" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Die Landschaft einer Erlebniswelt (Bilderrahmen hat keine). */
export function WeltLandschaft(props: { welt: WeltId }) {
  switch (props.welt) {
    case 'sternenhimmel':
      return <Sternenhimmel />;
    case 'riff':
      return <Riff />;
    case 'zauberwald':
      return <Zauberwald />;
    case 'blumenwiese':
      return <Blumenwiese />;
    default:
      return (
        <svg class="welt-svg" viewBox={VB} preserveAspectRatio="xMidYMid slice">
          <rect width="1600" height="1000" fill="#fffaf0" />
        </svg>
      );
  }
}

/** Kleines Vorschaubild einer Welt für die Auswahl. */
export function WeltKnopfBild(props: { welt: WeltId }) {
  const bg: Record<WeltId, JSX.Element> = {
    sternenhimmel: (
      <>
        <rect width="100" height="100" fill="#22275c" />
        <path d="M66,22 A20,20 0 1,0 80,48 A16,16 0 1,1 66,22 Z" fill="#ffe9a8" />
        <circle cx="25" cy="30" r="3" fill="#fff" />
        <circle cx="40" cy="70" r="2.5" fill="#fff" />
        <circle cx="75" cy="78" r="2" fill="#fff" />
      </>
    ),
    riff: (
      <>
        <rect width="100" height="100" fill="#3fb3e0" />
        <path d="M0,82 Q50,72 100,80 V100 H0 Z" fill="#f6dfa4" />
        <path d="M25,84 C18,64 34,50 26,34 C40,48 34,66 32,84 Z" fill="#2fa36b" />
        <circle cx="66" cy="40" r="7" fill="none" stroke="#fff" stroke-width="3" />
        <circle cx="74" cy="22" r="4" fill="none" stroke="#fff" stroke-width="2.5" />
      </>
    ),
    zauberwald: (
      <>
        <rect width="100" height="100" fill="#a9c9e8" />
        {['#ff6b6b', '#ffe066', '#69db7c', '#4dabf7'].map((c, i) => (
          <path key={i} d={`M${14 + i * 6},70 A${36 - i * 6},${36 - i * 6} 0 0,1 ${86 - i * 6},70`} fill="none" stroke={c} stroke-width="6" />
        ))}
        <path d="M0,74 Q50,66 100,72 V100 H0 Z" fill="#4aa86f" />
        <path d="M52,84 C52,68 74,68 74,84 Z" fill="#ff5d73" />
      </>
    ),
    blumenwiese: (
      <>
        <rect width="100" height="100" fill="#9fdcff" />
        <circle cx="78" cy="22" r="12" fill="#ffe066" />
        <path d="M0,66 Q50,56 100,64 V100 H0 Z" fill="#7cc66f" />
        <circle cx="30" cy="76" r="8" fill="#ff8fab" />
        <circle cx="30" cy="76" r="3.5" fill="#ffd23f" />
        <circle cx="62" cy="84" r="7" fill="#b197fc" />
        <circle cx="62" cy="84" r="3" fill="#ffd23f" />
      </>
    ),
    bilderrahmen: (
      <>
        <rect width="100" height="100" fill="#fffaf0" />
        <rect x="18" y="18" width="64" height="64" rx="10" fill="#ffd23f" stroke="#e0a800" stroke-width="3" />
        <rect x="28" y="28" width="44" height="44" rx="5" fill="#fff" />
        <path d="M34,62 C44,44 56,70 66,46" fill="none" stroke="#ff8fab" stroke-width="5" stroke-linecap="round" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 100 100" class="welt-knopf-bild" aria-hidden="true">
      {bg[props.welt]}
    </svg>
  );
}
