// Fachregeln rund um ein Bild (siehe CONTEXT.md: Bild, angefangenes/fertiges Bild, Kopie, Papierkorb).

export type PictureState = 'angefangen' | 'fertig';

/** Wie ein Bild mit Motiv gerade gemalt wird. */
export interface MotifState {
  /** Nachzeichnen kommt zuerst (falls gewählt), danach immer Ausmalen. */
  mode: 'nachzeichnen' | 'ausmalen';
  /** schwarz = Konturen vorgedruckt (direktes Ausmalen); nachgezeichnet = die Striche des Kindes sind die Konturen. */
  konturStil: 'schwarz' | 'nachgezeichnet';
  /** Nachgezeichnete Stellen je Kontur (Bitfeld, base64). */
  coverage: Record<string, string>;
  aktuelle: string | null;
  /** Bild entstand auf dem zugeschnittenen Motiv (neuere Bilder). */
  zuschnitt?: boolean;
}

export interface PictureMeta {
  id: string;
  createdAt: number;
  updatedAt: number;
  state: PictureState;
  /** Motiv, auf dem das Bild beruht; null beim freien Malen. */
  motifId: string | null;
  /** Blattgröße in Pixeln. */
  width: number;
  height: number;
  /** Blattpixel pro CSS-Pixel beim Anlegen (bestimmt Strichbreiten und Mustergröße). */
  scale: number;
  /** Zeitpunkt, zu dem das Bild in den Papierkorb gewandert ist; null = in der Galerie. */
  trashedAt: number | null;
  /** Bild, von dem diese Kopie stammt. */
  copiedFrom: string | null;
  /** Einige normalisierte Funkelpunkte (0..1) für das Funkeln in der Galerie. */
  sparkles: [number, number][];
  /** Nur bei Bildern mit Motiv. */
  motifState?: MotifState;
  /** Gewählte Erlebniswelt (oder Bilderrahmen); fehlt = noch nicht gewählt. */
  welt?: string;
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function createPicture(
  opts: { width: number; height: number; scale: number; motifId?: string | null; motifState?: MotifState },
  now = Date.now(),
  id = newId(),
): PictureMeta {
  return {
    id,
    createdAt: now,
    updatedAt: now,
    state: 'angefangen',
    motifId: opts.motifId ?? null,
    width: opts.width,
    height: opts.height,
    scale: opts.scale,
    trashedAt: null,
    copiedFrom: null,
    sparkles: [],
    ...(opts.motifState ? { motifState: opts.motifState } : {}),
  };
}

/** Eine Kopie ist immer ein neues, angefangenes Bild mit identischem Inhalt. */
export function copyOf(source: PictureMeta, now = Date.now(), id = newId()): PictureMeta {
  return {
    ...source,
    id,
    createdAt: now,
    updatedAt: now,
    state: 'angefangen',
    trashedAt: null,
    copiedFrom: source.id,
    sparkles: [...source.sparkles],
    ...(source.motifState ? { motifState: structuredClone(source.motifState) } : {}),
  };
}

/**
 * Was passiert, wenn das Kind ein Bild weitermalen will:
 * Ein fertiges Bild ist geschützt, daher wird auf einer Kopie weitergemalt.
 */
export function continuePainting(meta: PictureMeta): 'edit' | 'copy' {
  return meta.state === 'fertig' ? 'copy' : 'edit';
}

/** Ein fertiges Bild darf nie verändert werden. */
export function canModify(meta: PictureMeta): boolean {
  return meta.state === 'angefangen' && meta.trashedAt === null;
}

export function finish(meta: PictureMeta, now = Date.now()): PictureMeta {
  if (meta.state === 'fertig') return meta;
  return { ...meta, state: 'fertig', updatedAt: now };
}

export function trash(meta: PictureMeta, now = Date.now()): PictureMeta {
  if (meta.trashedAt !== null) return meta;
  return { ...meta, trashedAt: now };
}

export function restore(meta: PictureMeta): PictureMeta {
  if (meta.trashedAt === null) return meta;
  return { ...meta, trashedAt: null };
}

export interface GalleryView {
  /** Reihe „Weitermalen“: angefangene Bilder, neueste zuerst. */
  started: PictureMeta[];
  /** Bilderwand: fertige Bilder, neueste zuerst. */
  finished: PictureMeta[];
  /** Papierkorb: zuletzt gelöschte zuerst. */
  trashed: PictureMeta[];
}

export function galleryView(all: PictureMeta[]): GalleryView {
  const byUpdated = (a: PictureMeta, b: PictureMeta) => b.updatedAt - a.updatedAt;
  const live = all.filter((m) => m.trashedAt === null);
  return {
    started: live.filter((m) => m.state === 'angefangen').sort(byUpdated),
    finished: live.filter((m) => m.state === 'fertig').sort(byUpdated),
    trashed: all
      .filter((m) => m.trashedAt !== null)
      .sort((a, b) => (b.trashedAt ?? 0) - (a.trashedAt ?? 0)),
  };
}

/** Beim Einspielen einer Sicherungskopie: Ein vorhandenes Bild wird nur durch ein neueres ersetzt. */
export function shouldImport(existing: PictureMeta | undefined, incoming: PictureMeta): boolean {
  if (!existing) return true;
  return incoming.updatedAt > existing.updatedAt;
}

export const BACKUP_REMINDER_MS = 14 * 24 * 60 * 60 * 1000;

export function backupDue(lastBackupAt: number | null, pictureCount: number, now = Date.now()): boolean {
  if (pictureCount === 0) return false;
  if (lastBackupAt === null) return true;
  return now - lastBackupAt > BACKUP_REMINDER_MS;
}
