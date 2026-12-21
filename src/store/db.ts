import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { PictureMeta } from '../domain/picture';

export interface PictureLayers {
  id: string;
  /** Farbschicht (PNG mit Transparenz, weißes Blatt liegt darunter). */
  paint: Blob;
  /** Effektschicht in halber Auflösung: Rotkanal = Funkeldichte. */
  effects: Blob;
  /** Nachgezeichnete Konturen (nur bei Bildern mit Motiv, die nachgezeichnet wurden). */
  trace?: Blob;
}

export interface Thumb {
  id: string;
  blob: Blob;
}

interface MalweltDB extends DBSchema {
  meta: { key: string; value: PictureMeta };
  layers: { key: string; value: PictureLayers };
  thumbs: { key: string; value: Thumb };
  settings: { key: string; value: unknown };
}

let dbPromise: Promise<IDBPDatabase<MalweltDB>> | null = null;

function db() {
  dbPromise ??= openDB<MalweltDB>('bunte-welt', 1, {
    upgrade(d) {
      d.createObjectStore('meta', { keyPath: 'id' });
      d.createObjectStore('layers', { keyPath: 'id' });
      d.createObjectStore('thumbs', { keyPath: 'id' });
      d.createObjectStore('settings');
    },
  });
  return dbPromise;
}

export async function allMeta(): Promise<PictureMeta[]> {
  return (await db()).getAll('meta');
}

export async function getMeta(id: string): Promise<PictureMeta | undefined> {
  return (await db()).get('meta', id);
}

export async function putMeta(meta: PictureMeta): Promise<void> {
  await (await db()).put('meta', meta);
}

export async function getLayers(id: string): Promise<PictureLayers | undefined> {
  return (await db()).get('layers', id);
}

export async function getThumb(id: string): Promise<Blob | undefined> {
  return (await (await db()).get('thumbs', id))?.blob;
}

/** Speichert ein Bild vollständig in einer Transaktion. */
export async function savePicture(
  meta: PictureMeta,
  layers: PictureLayers | null,
  thumb: Blob | null,
): Promise<void> {
  const d = await db();
  const tx = d.transaction(['meta', 'layers', 'thumbs'], 'readwrite');
  await Promise.all([
    tx.objectStore('meta').put(meta),
    layers ? tx.objectStore('layers').put(layers) : Promise.resolve(),
    thumb ? tx.objectStore('thumbs').put({ id: meta.id, blob: thumb }) : Promise.resolve(),
    tx.done,
  ]);
}

/** Endgültiges Löschen, nur aus dem Elternbereich. */
export async function deleteForever(id: string): Promise<void> {
  const d = await db();
  const tx = d.transaction(['meta', 'layers', 'thumbs'], 'readwrite');
  await Promise.all([
    tx.objectStore('meta').delete(id),
    tx.objectStore('layers').delete(id),
    tx.objectStore('thumbs').delete(id),
    tx.done,
  ]);
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get('settings', key)) as T | undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await (await db()).put('settings', value, key);
}

/** Bittet Safari, die Daten nicht automatisch zu bereinigen (ADR 0001). */
export async function requestPersistence(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    // nicht unterstützt – Sicherungskopie bleibt die eigentliche Absicherung
  }
}
