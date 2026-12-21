import {
  copyOf,
  finish as finishMeta,
  restore as restoreMeta,
  trash as trashMeta,
  type PictureMeta,
} from '../domain/picture';
import { getLayers, getMeta, getThumb, putMeta, savePicture } from './db';

/** Legt eine Kopie mit identischem Inhalt an (neues, angefangenes Bild). */
export async function duplicate(id: string): Promise<PictureMeta | null> {
  const src = await getMeta(id);
  if (!src) return null;
  const [layers, thumb] = await Promise.all([getLayers(id), getThumb(id)]);
  const meta = copyOf(src);
  await savePicture(meta, layers ? { ...layers, id: meta.id } : null, thumb ?? null);
  return meta;
}

async function update(id: string, fn: (m: PictureMeta) => PictureMeta): Promise<PictureMeta | null> {
  const m = await getMeta(id);
  if (!m) return null;
  const next = fn(m);
  if (next !== m) await putMeta(next);
  return next;
}

export const finishPicture = (id: string) => update(id, (m) => finishMeta(m));
export const trashPicture = (id: string) => update(id, (m) => trashMeta(m));
export const restorePicture = (id: string) => update(id, (m) => restoreMeta(m));
