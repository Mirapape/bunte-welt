// Motive aus fertigen Strichzeichnungen (vorbereitet mit scripts/linienbild.py).

import type { Linien, Motiv, ThemenweltId } from './types';
import astroKontur from './linien/astronautin-locken/kontur.png';
import astroDetail from './linien/astronautin-locken/detail.png';
import astroFlaeche from './linien/astronautin-locken/flaeche.png';
import astroVorschau from './linien/astronautin-locken/vorschau.png';
import astroStriche from './linien/astronautin-locken/striche.json';
import meerKontur from './linien/meerjungfrau/kontur.png';
import meerDetail from './linien/meerjungfrau/detail.png';
import meerFlaeche from './linien/meerjungfrau/flaeche.png';
import meerVorschau from './linien/meerjungfrau/vorschau.png';
import meerStriche from './linien/meerjungfrau/striche.json';

function linienMotiv(
  daten: { id: string; w: number; h: number; konturen: Linien['konturen'] },
  bilder: Omit<Linien, 'konturen'>,
  rest: Pick<Motiv, 'themenwelt' | 'erlebniswelt' | 'bewegung'>,
): Motiv {
  return {
    id: daten.id,
    w: daten.w,
    h: daten.h,
    formen: [],
    details: [],
    teile: {},
    linien: { ...bilder, konturen: daten.konturen },
    ...rest,
  };
}

export const LINIENBILDER: Record<ThemenweltId, Motiv[]> = {
  weltraum: [
    linienMotiv(
      astroStriche,
      { kontur: astroKontur, detail: astroDetail, flaeche: astroFlaeche, vorschau: astroVorschau },
      { themenwelt: 'weltraum', erlebniswelt: 'sternenhimmel', bewegung: 'schweben' },
    ),
  ],
  unterwasser: [
    linienMotiv(
      meerStriche,
      { kontur: meerKontur, detail: meerDetail, flaeche: meerFlaeche, vorschau: meerVorschau },
      { themenwelt: 'unterwasser', erlebniswelt: 'riff', bewegung: 'schwimmen' },
    ),
  ],
  fantasie: [],
};
