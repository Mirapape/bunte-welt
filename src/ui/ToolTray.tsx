import type { JSX } from 'preact';
import type { Farbe } from '../paint/colors';
import type { Tool } from '../paint/engine';
import { previewUrl } from '../paint/sources';

/** SVG-Füllung, die die gewählte Farbe zeigt (Werkzeuge nehmen die Farbe an). */
function farbFill(f: Farbe, uid: string): { defs: JSX.Element | null; fill: string } {
  if (f.kind === 'solid') return { defs: null, fill: f.color };
  if (f.kind === 'along') {
    const n = f.stops.length;
    return {
      defs: (
        <linearGradient id={uid} x1="0" y1="1" x2="0" y2="0">
          {f.stops.map((c, i) => (
            <stop key={i} offset={n === 1 ? 0 : i / (n - 1)} stop-color={c} />
          ))}
        </linearGradient>
      ),
      fill: `url(#${uid})`,
    };
  }
  const tile = f.kind === 'pattern' ? 26 : 34;
  return {
    defs: (
      <pattern id={uid} patternUnits="userSpaceOnUse" width={tile} height={tile}>
        <image href={previewUrl(f, 96)} width={tile} height={tile} />
      </pattern>
    ),
    fill: `url(#${uid})`,
  };
}

const shine = (
  <path d="M12 30 V92" stroke="#fff" stroke-opacity="0.45" stroke-width="5" stroke-linecap="round" fill="none" />
);

function Eraser() {
  return (
    <svg viewBox="0 0 60 120" class="tool-svg" aria-hidden="true">
      <rect x="9" y="22" width="42" height="90" rx="14" fill="#a5b4fc" />
      <rect x="9" y="22" width="42" height="44" rx="14" fill="#f1f5e8" />
      <rect x="9" y="52" width="42" height="14" fill="#f1f5e8" />
      <rect x="9" y="62" width="42" height="6" fill="#8b9cf0" />
      {shine}
    </svg>
  );
}

function Buntstift({ f }: { f: Farbe }) {
  const { defs, fill } = farbFill(f, 'fill-buntstift');
  return (
    <svg viewBox="0 0 60 120" class="tool-svg" aria-hidden="true">
      <defs>{defs}</defs>
      <rect x="14" y="40" width="32" height="74" rx="6" fill={fill} />
      <rect x="14" y="40" width="32" height="74" rx="6" fill="none" stroke="#00000022" stroke-width="2" />
      <path d="M14 42 L30 8 L46 42 Z" fill="#f6d7a7" />
      <path d="M24 21 L30 8 L36 21 Z" fill={fill} />
      <path d="M24 46 V110" stroke="#ffffff55" stroke-width="3" />
      <path d="M36 46 V110" stroke="#00000018" stroke-width="3" />
    </svg>
  );
}

function Filzstift({ f }: { f: Farbe }) {
  const { defs, fill } = farbFill(f, 'fill-filzstift');
  return (
    <svg viewBox="0 0 60 120" class="tool-svg" aria-hidden="true">
      <defs>{defs}</defs>
      <path d="M18 26 C18 12 42 12 42 26 Z" fill={fill} />
      <rect x="12" y="24" width="36" height="14" rx="6" fill="#7b8794" />
      <rect x="10" y="36" width="40" height="72" rx="12" fill={fill} />
      <rect x="10" y="100" width="40" height="14" rx="6" fill="#7b8794" />
      {shine}
    </svg>
  );
}

function Pinsel({ f }: { f: Farbe }) {
  const { defs, fill } = farbFill(f, 'fill-pinsel');
  return (
    <svg viewBox="0 0 60 120" class="tool-svg" aria-hidden="true">
      <defs>{defs}</defs>
      <path d="M17 34 C14 18 22 6 30 4 C38 6 46 18 43 34 Z" fill="#f6d7a7" />
      <path d="M17 34 C15 22 21 12 30 10 C39 12 45 22 43 34 Z" fill={fill} />
      <rect x="14" y="32" width="32" height="14" rx="5" fill="#7b8794" />
      <path d="M18 46 H42 L39 108 a8 8 0 0 1 -18 0 Z" fill={fill} />
      <path d="M18 46 H42 L39 108 a8 8 0 0 1 -18 0 Z" fill="#ffffff" fill-opacity="0.18" />
      <path d="M25 52 L26 100" stroke="#fff" stroke-opacity="0.5" stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}

function Farbeimer({ f }: { f: Farbe }) {
  const { defs, fill } = farbFill(f, 'fill-eimer');
  return (
    <svg viewBox="0 0 60 120" class="tool-svg" aria-hidden="true">
      <defs>{defs}</defs>
      <path d="M8 48 C8 28 52 28 52 48" fill="none" stroke="#5b6573" stroke-width="5" stroke-linecap="round" />
      <path d="M6 50 H54 L50 108 a6 6 0 0 1 -6 5 H16 a6 6 0 0 1 -6 -5 Z" fill={fill} />
      <ellipse cx="30" cy="50" rx="24" ry="8" fill={fill} />
      <ellipse cx="30" cy="50" rx="24" ry="8" fill="#000" fill-opacity="0.12" />
      <path d="M40 54 C40 66 46 68 46 76 a4 4 0 0 1 -8 0 C38 70 40 66 40 54 Z" fill={fill} />
      <rect x="10" y="94" width="40" height="8" fill="#000" fill-opacity="0.12" />
      <path d="M14 60 V98" stroke="#fff" stroke-opacity="0.4" stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}

export const TOOL_ORDER: Tool[] = ['radiergummi', 'buntstift', 'filzstift', 'pinsel', 'farbeimer'];

export function ToolTray(props: {
  /** Angebotene Werkzeuge (beim Nachzeichnen weniger). */
  tools?: Tool[];
  tool: Tool;
  farbe: Farbe;
  onTool: (t: Tool) => void;
  onFarbe: () => void;
  paletteOpen: boolean;
}) {
  const { tool, farbe } = props;
  return (
    <div class="tray-row">
      <button
        class={`farbkachel ${props.paletteOpen ? 'open' : ''}`}
        style={{ backgroundImage: `url(${previewUrl(farbe, 96)})` }}
        onClick={props.onFarbe}
        aria-label="Farbe wählen"
      />
      <div class="tray">
        {TOOL_ORDER.filter((t) => !props.tools || props.tools.includes(t)).map((t) => (
          <button key={t} class={`tool ${tool === t ? 'active' : ''}`} onClick={() => props.onTool(t)} aria-label={t}>
            {t === 'radiergummi' && <Eraser />}
            {t === 'buntstift' && <Buntstift f={farbe} />}
            {t === 'filzstift' && <Filzstift f={farbe} />}
            {t === 'pinsel' && <Pinsel f={farbe} />}
            {t === 'farbeimer' && <Farbeimer f={farbe} />}
          </button>
        ))}
      </div>
    </div>
  );
}
