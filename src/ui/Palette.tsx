import { useEffect, useRef, useState } from 'preact/hooks';
import { FARBARTEN, hsl, wheelFarbe, type Farbart, type FarbartId, type Farbe } from '../paint/colors';
import { previewUrl } from '../paint/sources';
import { TabGlitzer, TabMetallic, TabMuster, TabNormal, TabRad, TabRegenbogen, TabVerlauf } from './icons';

type TabId = FarbartId | 'rad';

const TABS: { id: TabId; icon: () => preact.JSX.Element }[] = [
  { id: 'normal', icon: TabNormal },
  { id: 'glitzer', icon: TabGlitzer },
  { id: 'regenbogen', icon: TabRegenbogen },
  { id: 'muster', icon: TabMuster },
  { id: 'metallic', icon: TabMetallic },
  { id: 'verlauf', icon: TabVerlauf },
  { id: 'rad', icon: TabRad },
];

function tabOf(f: Farbe): TabId {
  for (const art of FARBARTEN) if (art.rows.some((r) => r.some((x) => x.id === f.id))) return art.id;
  return f.kind === 'solid' ? 'rad' : 'normal';
}

export function Palette(props: { farbe: Farbe; onPick: (f: Farbe) => void; onClose: () => void }) {
  const [tab, setTab] = useState<TabId>(() => tabOf(props.farbe));
  const art: Farbart | undefined = FARBARTEN.find((a) => a.id === tab);
  return (
    <div class="palette-backdrop" onPointerDown={props.onClose}>
      <div class="palette" onPointerDown={(e) => e.stopPropagation()}>
        <div class="palette-tabs">
          {TABS.map(({ id, icon: Icon }) => (
            <button key={id} class={`palette-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)} aria-label={id}>
              <Icon />
            </button>
          ))}
        </div>
        {art ? (
          <div class="palette-grid">
            {art.rows.map((row, i) => (
              <div class="palette-row" key={i}>
                {row.map((f) => (
                  <button
                    key={f.id}
                    class={`swatch ${f.id === props.farbe.id ? 'active' : ''}`}
                    style={{ backgroundImage: `url(${previewUrl(f, 96)})` }}
                    onClick={() => props.onPick(f)}
                    aria-label={f.id}
                  />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <ColorWheel farbe={props.farbe} onPick={props.onPick} />
        )}
      </div>
    </div>
  );
}

/** Farbrad: Farbton rundherum, Sättigung nach außen; darunter Helligkeitsstufen. */
function ColorWheel(props: { farbe: Farbe; onPick: (f: Farbe) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [pick, setPick] = useState<{ h: number; s: number } | null>(null);
  const SIZE = 260;

  useEffect(() => {
    const c = ref.current!;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = SIZE * dpr;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(c.width, c.height);
    const r0 = c.width / 2;
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        const dx = x - r0;
        const dy = y - r0;
        const d = Math.hypot(dx, dy) / r0;
        if (d > 1) continue;
        const h = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const hex = hsl(h, d * 100, 100 - d * 45);
        const i = (y * c.width + x) * 4;
        img.data[i] = parseInt(hex.slice(1, 3), 16);
        img.data[i + 1] = parseInt(hex.slice(3, 5), 16);
        img.data[i + 2] = parseInt(hex.slice(5, 7), 16);
        img.data[i + 3] = d > 0.985 ? Math.round((1 - d) / 0.015 * 255) : 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, []);

  const onPointer = (e: PointerEvent) => {
    const rect = ref.current!.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;
    const d = Math.min(1, Math.hypot(dx, dy) / (rect.width / 2));
    const h = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    setPick({ h, s: d * 100 });
    props.onPick(wheelFarbe(h, d * 100, 100 - d * 45));
  };

  return (
    <div class="wheel">
      <canvas
        ref={ref}
        style={{ width: `${SIZE}px`, height: `${SIZE}px`, touchAction: 'none' }}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
          onPointer(e);
        }}
        onPointerMove={(e) => e.buttons && onPointer(e)}
      />
      {pick && (
        <div class="wheel-shades">
          {[85, 70, 55, 40, 25].map((l) => {
            const f = wheelFarbe(pick.h, Math.max(pick.s, 30), l);
            return (
              <button
                key={l}
                class={`swatch ${f.id === props.farbe.id ? 'active' : ''}`}
                style={{ background: (f as { color: string }).color }}
                onClick={() => props.onPick(f)}
                aria-label={`Helligkeit ${l}`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
