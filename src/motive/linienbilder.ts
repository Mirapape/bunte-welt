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
import kroeteKontur from './linien/schildkroete-panzer/kontur.png';
import kroeteDetail from './linien/schildkroete-panzer/detail.png';
import kroeteFlaeche from './linien/schildkroete-panzer/flaeche.png';
import kroeteVorschau from './linien/schildkroete-panzer/vorschau.png';
import kroeteStriche from './linien/schildkroete-panzer/striche.json';
import kuhKontur from './linien/kuh/kontur.png';
import kuhDetail from './linien/kuh/detail.png';
import kuhFlaeche from './linien/kuh/flaeche.png';
import kuhVorschau from './linien/kuh/vorschau.png';
import kuhStriche from './linien/kuh/striche.json';
import schweinKontur from './linien/schwein/kontur.png';
import schweinDetail from './linien/schwein/detail.png';
import schweinFlaeche from './linien/schwein/flaeche.png';
import schweinVorschau from './linien/schwein/vorschau.png';
import schweinStriche from './linien/schwein/striche.json';
import schafKontur from './linien/schaf/kontur.png';
import schafDetail from './linien/schaf/detail.png';
import schafFlaeche from './linien/schaf/flaeche.png';
import schafVorschau from './linien/schaf/vorschau.png';
import schafStriche from './linien/schaf/striche.json';
import pferdKontur from './linien/pferd/kontur.png';
import pferdDetail from './linien/pferd/detail.png';
import pferdFlaeche from './linien/pferd/flaeche.png';
import pferdVorschau from './linien/pferd/vorschau.png';
import pferdStriche from './linien/pferd/striche.json';
import ziegeKontur from './linien/ziege/kontur.png';
import ziegeDetail from './linien/ziege/detail.png';
import ziegeFlaeche from './linien/ziege/flaeche.png';
import ziegeVorschau from './linien/ziege/vorschau.png';
import ziegeStriche from './linien/ziege/striche.json';
import huhnKontur from './linien/huhn/kontur.png';
import huhnDetail from './linien/huhn/detail.png';
import huhnFlaeche from './linien/huhn/flaeche.png';
import huhnVorschau from './linien/huhn/vorschau.png';
import huhnStriche from './linien/huhn/striche.json';
import hofhundKontur from './linien/hofhund/kontur.png';
import hofhundDetail from './linien/hofhund/detail.png';
import hofhundFlaeche from './linien/hofhund/flaeche.png';
import hofhundVorschau from './linien/hofhund/vorschau.png';
import hofhundStriche from './linien/hofhund/striche.json';
import planetKontur from './linien/planet-b/kontur.png';
import planetDetail from './linien/planet-b/detail.png';
import planetFlaeche from './linien/planet-b/flaeche.png';
import planetVorschau from './linien/planet-b/vorschau.png';
import planetStriche from './linien/planet-b/striche.json';

function linienMotiv(
  daten: { id: string; w: number; h: number; konturen: Linien['konturen'] },
  bilder: Omit<Linien, 'konturen'>,
  rest: Pick<Motiv, 'themenwelt' | 'erlebniswelt' | 'bewegung' | 'nurAusmalen'>,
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
    linienMotiv(
      kroeteStriche,
      { kontur: kroeteKontur, detail: kroeteDetail, flaeche: kroeteFlaeche, vorschau: kroeteVorschau },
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
  bauernhof: [
    linienMotiv(
      kuhStriche,
      { kontur: kuhKontur, detail: kuhDetail, flaeche: kuhFlaeche, vorschau: kuhVorschau },
      { themenwelt: 'bauernhof', erlebniswelt: 'blumenwiese', bewegung: 'schaukeln' },
    ),
    linienMotiv(
      schweinStriche,
      { kontur: schweinKontur, detail: schweinDetail, flaeche: schweinFlaeche, vorschau: schweinVorschau },
      { themenwelt: 'bauernhof', erlebniswelt: 'blumenwiese', bewegung: 'huepfen' },
    ),
    linienMotiv(
      schafStriche,
      { kontur: schafKontur, detail: schafDetail, flaeche: schafFlaeche, vorschau: schafVorschau },
      { themenwelt: 'bauernhof', erlebniswelt: 'blumenwiese', bewegung: 'huepfen' },
    ),
    linienMotiv(
      pferdStriche,
      { kontur: pferdKontur, detail: pferdDetail, flaeche: pferdFlaeche, vorschau: pferdVorschau },
      { themenwelt: 'bauernhof', erlebniswelt: 'blumenwiese', bewegung: 'huepfen' },
    ),
    linienMotiv(
      ziegeStriche,
      { kontur: ziegeKontur, detail: ziegeDetail, flaeche: ziegeFlaeche, vorschau: ziegeVorschau },
      { themenwelt: 'bauernhof', erlebniswelt: 'blumenwiese', bewegung: 'huepfen' },
    ),
    linienMotiv(
      huhnStriche,
      { kontur: huhnKontur, detail: huhnDetail, flaeche: huhnFlaeche, vorschau: huhnVorschau },
      { themenwelt: 'bauernhof', erlebniswelt: 'blumenwiese', bewegung: 'huepfen' },
    ),
    linienMotiv(
      hofhundStriche,
      { kontur: hofhundKontur, detail: hofhundDetail, flaeche: hofhundFlaeche, vorschau: hofhundVorschau },
      { themenwelt: 'bauernhof', erlebniswelt: 'blumenwiese', bewegung: 'schaukeln' },
    ),
  ],
  ausmalbilder: [
    linienMotiv(
      planetStriche,
      { kontur: planetKontur, detail: planetDetail, flaeche: planetFlaeche, vorschau: planetVorschau },
      { themenwelt: 'ausmalbilder', erlebniswelt: 'bilderrahmen', bewegung: 'stehen', nurAusmalen: true },
    ),
  ],
};
