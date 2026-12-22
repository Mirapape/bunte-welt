import { useState } from 'preact/hooks';
import { themenwelt, type Motiv, type ThemenweltId } from '../motive';
import { motivSvg } from '../motive/render';
import { ton } from '../sound/audio';
import { AusmalenIcon, BackIcon, NachzeichnenIcon } from './icons';

import scheune from '../assets/bauernhof-scheune.webp';

/** vorschau: Motiv für die Startkachel; icon: eigenes Bild statt Motiv. */
export const THEMENWELT_STIL: Record<ThemenweltId, { klasse: string; titel: string; vorschau: string; icon?: string }> = {
  weltraum: { klasse: 'tw-weltraum', titel: 'Weltraum', vorschau: 'rakete' },
  unterwasser: { klasse: 'tw-unterwasser', titel: 'Unterwasserwelt', vorschau: 'fisch' },
  fantasie: { klasse: 'tw-fantasie', titel: 'Fantasiewelt', vorschau: 'einhorn' },
  bauernhof: { klasse: 'tw-bauernhof', titel: 'Bauernhof', vorschau: 'kuh', icon: scheune },
  ausmalbilder: { klasse: 'tw-ausmalbilder', titel: 'Ausmalbilder', vorschau: 'planet-b' },
};

const svgCache = new Map<string, string>();
export function motivBild(m: Motiv): string {
  if (m.linien) return m.linien.vorschau;
  let url = svgCache.get(m.id);
  if (!url) {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(motivSvg(m, { width: 14 }))}`;
    svgCache.set(m.id, url);
  }
  return url;
}

/** Eine Themenwelt: alle Motive als Raster; nach dem Antippen Nachzeichnen oder Ausmalen wählen. */
export function ThemenweltScreen(props: {
  id: ThemenweltId;
  onBack: () => void;
  onStart: (motifId: string, nachzeichnen: boolean) => void;
}) {
  const tw = themenwelt(props.id);
  const stil = THEMENWELT_STIL[props.id];
  const [chosen, setChosen] = useState<Motiv | null>(null);
  return (
    <div class={`screen themenwelt ${stil.klasse}`}>
      <div class="topbar">
        <button class="round-btn yellow" onClick={props.onBack} aria-label="Zurück">
          <BackIcon />
        </button>
      </div>
      <div class="motiv-grid">
        {tw.motive.map((m) => (
          <button key={m.id} class={`motiv-card ${m.nurAusmalen ? 'hoch' : ''}`} onClick={() => {
              ton.effekt('pling', 0.5);
              // Ausmalbilder haben nichts zum Nachzeichnen: direkt ausmalen
              if (m.nurAusmalen) props.onStart(m.id, false);
              else setChosen(m);
            }} aria-label={m.id}>
            <img src={motivBild(m)} alt="" draggable={false} />
          </button>
        ))}
      </div>
      {chosen && (
        <div class="mode-choice" onClick={() => setChosen(null)}>
          <div class="mode-card" onClick={(e) => e.stopPropagation()}>
            <img class="mode-preview" src={motivBild(chosen)} alt="" draggable={false} />
            <div class="mode-buttons">
              <button class="mode-btn trace" onClick={() => props.onStart(chosen.id, true)} aria-label="Nachzeichnen">
                <NachzeichnenIcon />
              </button>
              <button class="mode-btn fill" onClick={() => props.onStart(chosen.id, false)} aria-label="Ausmalen">
                <AusmalenIcon size={86} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
