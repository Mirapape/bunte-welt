import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { shouldImport, type PictureMeta } from '../domain/picture';
import { allMeta, getLayers, getMeta, getThumb, savePicture, setSetting } from './db';

const FORMAT = 'bunte-welt-sicherung';

interface Manifest {
  format: typeof FORMAT;
  version: 1;
  exportedAt: number;
  pictures: PictureMeta[];
}

async function bytes(b: Blob): Promise<Uint8Array> {
  return new Uint8Array(await b.arrayBuffer());
}

/** Erstellt die Sicherungskopie: ganze Galerie inklusive Papierkorb als ZIP. */
export async function createBackup(now = Date.now()): Promise<File> {
  const metas = await allMeta();
  const files: Zippable = {};
  for (const m of metas) {
    const [layers, thumb] = await Promise.all([getLayers(m.id), getThumb(m.id)]);
    if (layers) {
      files[`bilder/${m.id}/farbe.png`] = [await bytes(layers.paint), { level: 0 }];
      files[`bilder/${m.id}/effekte.png`] = [await bytes(layers.effects), { level: 0 }];
      if (layers.trace) files[`bilder/${m.id}/kontur.png`] = [await bytes(layers.trace), { level: 0 }];
    }
    if (thumb) files[`bilder/${m.id}/vorschau.jpg`] = [await bytes(thumb), { level: 0 }];
  }
  const manifest: Manifest = { format: FORMAT, version: 1, exportedAt: now, pictures: metas };
  files['sicherung.json'] = strToU8(JSON.stringify(manifest, null, 1));
  const zip = zipSync(files);
  const d = new Date(now);
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return new File([zip as BlobPart], `bunte-welt-sicherung-${stamp}.zip`, { type: 'application/zip' });
}

/** Teilt die Datei über das iPad-Teilen-Menü (z. B. „In Dateien sichern“), sonst Download. */
export async function deliverFile(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'downloaded';
}

export async function markBackupDone(now = Date.now()) {
  await setSetting('lastBackupAt', now);
}

export interface ImportResult {
  added: number;
  updated: number;
  skipped: number;
}

/** Spielt eine Sicherungskopie ein. Vorhandene Bilder werden nur durch neuere Stände ersetzt. */
export async function importBackup(file: Blob): Promise<ImportResult> {
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()));
  const raw = entries['sicherung.json'];
  if (!raw) throw new Error('Das ist keine Sicherungskopie dieser Mal-App.');
  const manifest = JSON.parse(strFromU8(raw)) as Manifest;
  if (manifest.format !== FORMAT) throw new Error('Unbekanntes Format der Sicherungskopie.');
  const result: ImportResult = { added: 0, updated: 0, skipped: 0 };
  for (const m of manifest.pictures) {
    const existing = await getMeta(m.id);
    if (!shouldImport(existing, m)) {
      result.skipped++;
      continue;
    }
    const paint = entries[`bilder/${m.id}/farbe.png`];
    const effects = entries[`bilder/${m.id}/effekte.png`];
    const thumb = entries[`bilder/${m.id}/vorschau.jpg`];
    const trace = entries[`bilder/${m.id}/kontur.png`];
    if (!paint || !effects) {
      result.skipped++;
      continue;
    }
    await savePicture(
      { ...m, scale: m.scale ?? 2 },
      {
        id: m.id,
        paint: new Blob([paint as BlobPart], { type: 'image/png' }),
        effects: new Blob([effects as BlobPart], { type: 'image/png' }),
        ...(trace ? { trace: new Blob([trace as BlobPart], { type: 'image/png' }) } : {}),
      },
      thumb ? new Blob([thumb as BlobPart], { type: 'image/jpeg' }) : null,
    );
    if (existing) result.updated++;
    else result.added++;
  }
  return result;
}
