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
import feeKontur from './linien/fee-dutts/kontur.png';
import feeDetail from './linien/fee-dutts/detail.png';
import feeFlaeche from './linien/fee-dutts/flaeche.png';
import feeVorschau from './linien/fee-dutts/vorschau.png';
import feeStriche from './linien/fee-dutts/striche.json';
import prinzKontur from './linien/prinzessin-dutts/kontur.png';
import prinzDetail from './linien/prinzessin-dutts/detail.png';
import prinzFlaeche from './linien/prinzessin-dutts/flaeche.png';
import prinzVorschau from './linien/prinzessin-dutts/vorschau.png';
import prinzStriche from './linien/prinzessin-dutts/striche.json';
import einhornKontur from './linien/einhorn-sitzend/kontur.png';
import einhornDetail from './linien/einhorn-sitzend/detail.png';
import einhornFlaeche from './linien/einhorn-sitzend/flaeche.png';
import einhornVorschau from './linien/einhorn-sitzend/vorschau.png';
import einhornStriche from './linien/einhorn-sitzend/striche.json';
import dinoKontur from './linien/dino/kontur.png';
import dinoDetail from './linien/dino/detail.png';
import dinoFlaeche from './linien/dino/flaeche.png';
import dinoVorschau from './linien/dino/vorschau.png';
import dinoStriche from './linien/dino/striche.json';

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
  fantasie: [
    linienMotiv(
      feeStriche,
      { kontur: feeKontur, detail: feeDetail, flaeche: feeFlaeche, vorschau: feeVorschau },
      { themenwelt: 'fantasie', erlebniswelt: 'zauberwald', bewegung: 'fliegen' },
    ),
    linienMotiv(
      prinzStriche,
      { kontur: prinzKontur, detail: prinzDetail, flaeche: prinzFlaeche, vorschau: prinzVorschau },
      { themenwelt: 'fantasie', erlebniswelt: 'zauberwald', bewegung: 'huepfen' },
    ),
    linienMotiv(
      einhornStriche,
      { kontur: einhornKontur, detail: einhornDetail, flaeche: einhornFlaeche, vorschau: einhornVorschau },
      { themenwelt: 'fantasie', erlebniswelt: 'zauberwald', bewegung: 'huepfen' },
    ),
    linienMotiv(
      dinoStriche,
      { kontur: dinoKontur, detail: dinoDetail, flaeche: dinoFlaeche, vorschau: dinoVorschau },
      { themenwelt: 'fantasie', erlebniswelt: 'zauberwald', bewegung: 'huepfen' },
    ),
  ],
};
