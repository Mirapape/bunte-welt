import { useRef, useState } from 'preact/hooks';
import { motivById, THEMENWELTEN, type ThemenweltId } from '../motive';
import { BlankSheetArt, GalleryArt, GearIcon } from './icons';
import { BaldKacheln } from './Bald';
import { Lautsprecher } from './Lautsprecher';
import { motivBild, THEMENWELT_STIL } from './Themenwelt';

const HOLD_MS = 3000;

/** Startseite: weißes Blatt, Galerie, kleines Zahnrad zum Elternbereich. */
export function Start(props: {
  onBlank: () => void;
  onThemenwelt: (id: ThemenweltId) => void;
  onGallery: () => void;
  onParents: () => void;
  backupDue: boolean;
}) {
  return (
    <div class="screen start">
      <div class="start-top">
        <Lautsprecher />
        <ParentGear onUnlocked={props.onParents} reminder={props.backupDue} />
      </div>
      <div class="start-tiles">
        <div class="tile-row">
          {THEMENWELTEN.filter((t) => t.id !== 'ausmalbilder').map((t) => {
            const stil = THEMENWELT_STIL[t.id];
            return (
              <button
                key={t.id}
                class={`big-tile ${stil.klasse}`}
                style={stil.icon ? { background: `url(${stil.icon}) center / cover` } : undefined}
                onClick={() => props.onThemenwelt(t.id)}
                aria-label={stil.titel}
              >
                {!stil.icon && <img class="tile-motiv" src={motivBild(motivById(stil.vorschau)!)} alt="" draggable={false} />}
              </button>
            );
          })}
        </div>
        <div class="tile-row">
          <button class="big-tile white" onClick={props.onBlank} aria-label="Weißes Blatt">
            <BlankSheetArt />
          </button>
          <button class="big-tile lilac" onClick={props.onGallery} aria-label="Meine Galerie">
            <GalleryArt />
          </button>
          <button class="big-tile tw-ausmalbilder" onClick={() => props.onThemenwelt('ausmalbilder')} aria-label="Ausmalbilder">
            <img class="tile-motiv" src={motivBild(motivById('planet-b')!)} alt="" draggable={false} />
          </button>
        </div>
        <BaldKacheln />
      </div>
    </div>
  );
}

/** Eltern-Tor, Stufe 1: Zahnrad 3 Sekunden gedrückt halten. */
function ParentGear(props: { onUnlocked: () => void; reminder: boolean }) {
  const [progress, setProgress] = useState(0);
  const raf = useRef(0);
  const startAt = useRef(0);

  const tick = (t: number) => {
    const p = Math.min(1, (t - startAt.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) {
      setProgress(0);
      props.onUnlocked();
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  const begin = (e: PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startAt.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(raf.current);
    setProgress(0);
  };
  const C = 2 * Math.PI * 26;
  return (
    <button
      class="gear"
      onPointerDown={begin}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="Elternbereich (gedrückt halten)"
    >
      {progress > 0 && <svg class="gear-ring" viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="26" fill="none" stroke="#f2c94c" stroke-width="5" stroke-dasharray={`${progress * C} ${C}`} transform="rotate(-90 30 30)" stroke-linecap="round" />
      </svg>}
      <GearIcon />
      {props.reminder && <span class="count-dot" />}
    </button>
  );
}
