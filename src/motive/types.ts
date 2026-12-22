// Ein Motiv besteht aus Formen (Fläche + Kontur), festen Details und gehört zu einer Themenwelt.
// Siehe CONTEXT.md: Motiv, Kontur, Fläche, Festes Detail, Bewegliches Teil.

export type ThemenweltId = 'weltraum' | 'unterwasser' | 'fantasie' | 'bauernhof' | 'ausmalbilder';

export interface Form {
  /** Eindeutig innerhalb des Motivs. */
  id: string;
  /** SVG-Pfad im Motiv-Raster. Die Fläche ist das Innere, die Kontur der Umriss. */
  d: string;
  /** Füllregel für Formen mit Loch (z. B. Ring). */
  evenodd?: boolean;
  /** Name des beweglichen Teils (für die Erlebniswelt in Phase 3). */
  teil?: string;
}

export interface Detail {
  d: string;
  /** Gehört zu einem Auge (zum Blinzeln). */
  auge?: boolean;
  fill?: string;
  stroke?: string;
  width?: number;
}

/** Wie sich ein bewegliches Teil bewegt (Erlebniswelt). */
export type TeilArt = 'flackern' | 'schwingen' | 'wehen' | 'blinken' | 'pulsieren' | 'drehen' | 'fallen';

export interface TeilBewegung {
  art: TeilArt;
  /** Ausschlag in Grad (schwingen/wehen) bzw. Stärke. */
  amp?: number;
  /** Dauer eines Hin und Her in Sekunden. */
  dauer?: number;
  /** Drehpunkt im Motiv-Raster; ohne Angabe der Ansatz am Körper. */
  drehpunkt?: [number, number];
}

/** Wie sich das ganze Bild in der Erlebniswelt bewegt. */
export type GanzBewegung = 'schweben' | 'fliegen' | 'schwimmen' | 'huepfen' | 'schaukeln' | 'stehen';

export interface Motiv {
  id: string;
  themenwelt: ThemenweltId;
  /** Breite und Höhe des Motiv-Rasters (festes Seitenverhältnis). */
  w: number;
  h: number;
  /**
   * Formen von hinten nach vorn. Spätere Formen verdecken frühere; jede sichtbare
   * Stelle gehört genau zu einer Fläche. Alles außerhalb ist die Fläche „Hintergrund“.
   */
  formen: Form[];
  /** Vorgedruckte Details (Augen, Nase, Mund), liegen immer obenauf. */
  details: Detail[];
  /** Erlebniswelt, die nach „Fertig“ vorausgewählt ist (Phase 3). */
  erlebniswelt: string;
  /** Bewegung in der Erlebniswelt. */
  bewegung: GanzBewegung;
  /** Bewegliche Teile (Schlüssel = Form.teil). */
  teile: Record<string, TeilBewegung>;
  /** Die Augen blinzeln ab und zu. */
  blinzeln?: boolean;
  /** Großes Ausmalbild: kein Nachzeichnen, die Linien sind fest vorgedruckt. */
  nurAusmalen?: boolean;
  /** Motiv aus einer Strichzeichnung (dann sind formen und details leer). */
  linien?: Linien;
}

/**
 * Linienbild: ein Motiv aus einer fertigen Strichzeichnung statt aus Formen.
 * Die Flächen ergeben sich aus den Linien; die Konturen zum Nachzeichnen sind deren Mittellinien.
 * Bilder in doppelter Motiv-Auflösung (siehe scripts/linienbild.py).
 */
export interface Linien {
  /** Linien zum Nachzeichnen (schwarz, Deckkraft = Linie). */
  kontur: string;
  /** Vorgedruckte Linien (Augen, Wimpern, Mund). */
  detail: string;
  /** Umriss der Figur (deckend innen, außen durchsichtig). */
  flaeche: string;
  /** Kleines Vorschaubild. */
  vorschau: string;
  /**
   * Konturen (z. B. „haare“), je Kontur eine oder mehrere Mittellinien
   * als x0,y0,x1,y1 … in Motiv-Einheiten.
   */
  konturen: { id: string; teile: number[][] }[];
}

export interface Themenwelt {
  id: ThemenweltId;
  motive: Motiv[];
}
