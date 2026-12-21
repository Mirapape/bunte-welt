// Fachregeln fürs Nachzeichnen (siehe CONTEXT.md: Kontur, aktuelle Kontur, Ergänzen).

/** Ab diesem Anteil gilt eine Kontur als fertig nachgezeichnet; dann wird die nächste vorgeschlagen. */
export const FERTIG_AB = 0.85;
/** Unter diesem Anteil wird eine Kontur beim Wechsel zum Ausmalen ergänzt (Startwert, wird beim Ausprobieren eingestellt). */
export const ERGAENZEN_UNTER = 0.5;

export type Abdeckung = Record<string, number>;

/**
 * Reihenfolge der Konturen: vom Großen zum Kleinen (nach Länge).
 * Bei gleicher Länge bleibt die Reihenfolge des Motivs.
 */
export function reihenfolge(laengen: { id: string; laenge: number }[]): string[] {
  return laengen
    .map((k, i) => ({ ...k, i }))
    .sort((a, b) => b.laenge - a.laenge || a.i - b.i)
    .map((k) => k.id);
}

/** Die aktuelle Kontur ist die erste noch nicht fertige in der Reihenfolge; null = alle fertig. */
export function naechsteKontur(order: string[], abdeckung: Abdeckung): string | null {
  return order.find((id) => (abdeckung[id] ?? 0) < FERTIG_AB) ?? null;
}

/**
 * Welche Kontur bekommt den Strich? Liegt der Finger nahe an der aktuellen Kontur, diese.
 * Sonst die nächstgelegene Kontur in Reichweite (Ausweg: sie wird zur aktuellen).
 * null = keine Kontur in Reichweite, der Strich malt nichts.
 */
export function waehleKontur(
  abstaende: Record<string, number>,
  aktuelle: string | null,
  reichweite: number,
): string | null {
  if (aktuelle && (abstaende[aktuelle] ?? Infinity) <= reichweite) return aktuelle;
  let best: string | null = null;
  let bestD = reichweite;
  for (const [id, d] of Object.entries(abstaende)) {
    if (d <= bestD) {
      best = id;
      bestD = d;
    }
  }
  return best;
}

/** Konturen, die beim Wechsel zum Ausmalen ergänzt werden: kaum nachgezeichnete. */
export function zuErgaenzen(order: string[], abdeckung: Abdeckung): string[] {
  return order.filter((id) => (abdeckung[id] ?? 0) < ERGAENZEN_UNTER);
}

export function alleFertig(order: string[], abdeckung: Abdeckung): boolean {
  return naechsteKontur(order, abdeckung) === null;
}
