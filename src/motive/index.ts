import type { PictureMeta } from '../domain/picture';
import { FANTASIE } from './fantasie';
import type { Motiv, Themenwelt, ThemenweltId } from './types';
import { UNTERWASSER } from './unterwasser';
import { WELTRAUM } from './weltraum';
import { LINIENBILDER } from './linienbilder';
import { zuschneiden } from './zuschnitt';

const ROH: Record<ThemenweltId, Motiv[]> = { weltraum: WELTRAUM, unterwasser: UNTERWASSER, fantasie: FANTASIE, bauernhof: [], ausmalbilder: [] };

/** Themenwelten mit zugeschnittenen Motiven (füllen die Malfläche besser). */
export const THEMENWELTEN: Themenwelt[] = (['weltraum', 'unterwasser', 'fantasie', 'bauernhof', 'ausmalbilder'] as const).map((id) => ({
  id,
  motive: [...LINIENBILDER[id], ...ROH[id].map(zuschneiden)],
}));

const byId = new Map<string, Motiv>(THEMENWELTEN.flatMap((t) => t.motive.map((m) => [m.id, m] as const)));
const rohById = new Map<string, Motiv>([...Object.values(ROH), ...Object.values(LINIENBILDER)].flatMap((l) => l.map((m) => [m.id, m] as const)));

/** Motiv für neue Bilder (zugeschnitten). */
export function motivById(id: string): Motiv | undefined {
  return byId.get(id);
}

/** Motiv passend zu einem gespeicherten Bild: ältere Bilder entstanden auf dem ungeschnittenen Motiv. */
export function motivFuer(meta: Pick<PictureMeta, 'motifId' | 'motifState'>): Motiv | undefined {
  if (!meta.motifId) return undefined;
  return meta.motifState?.zuschnitt ? byId.get(meta.motifId) : rohById.get(meta.motifId);
}

export function themenwelt(id: ThemenweltId): Themenwelt {
  return THEMENWELTEN.find((t) => t.id === id)!;
}

export type { Motiv, Themenwelt, ThemenweltId };
