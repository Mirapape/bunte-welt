import { useEffect, useState } from 'preact/hooks';
import { ton } from '../sound/audio';
import { LautsprecherIcon } from './icons';

/** Lautsprecher-Knopf des Kindes: schaltet alles stumm oder wieder an. */
export function Lautsprecher() {
  const [stumm, setStumm] = useState(ton.stumm);
  useEffect(() => {
    const off = ton.subscribe(() => setStumm(ton.stumm));
    return () => void off();
  }, []);
  return (
    <button
      class={`round-btn white lautsprecher ${stumm ? 'stumm' : ''}`}
      onClick={() => {
        const next = !ton.stumm;
        void ton.setStumm(next);
        if (!next) setTimeout(() => ton.effekt('pling', 0.6), 150);
      }}
      aria-label={stumm ? 'Ton an' : 'Ton aus'}
    >
      <LautsprecherIcon stumm={stumm} />
    </button>
  );
}
