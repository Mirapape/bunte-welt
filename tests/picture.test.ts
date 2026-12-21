import { describe, expect, it } from 'vitest';
import {
  backupDue,
  BACKUP_REMINDER_MS,
  canModify,
  continuePainting,
  copyOf,
  createPicture,
  finish,
  galleryView,
  restore,
  shouldImport,
  trash,
} from '../src/domain/picture';

const pic = (id: string, now: number) => createPicture({ width: 100, height: 80, scale: 2 }, now, id);

describe('Bild-Lebenszyklus', () => {
  it('ein neues Bild ist angefangen und darf bemalt werden', () => {
    const p = pic('a', 1);
    expect(p.state).toBe('angefangen');
    expect(canModify(p)).toBe(true);
    expect(continuePainting(p)).toBe('edit');
  });

  it('ein fertiges Bild ist geschützt: Weitermalen geschieht auf einer Kopie', () => {
    const p = finish(pic('a', 1), 5);
    expect(p.state).toBe('fertig');
    expect(canModify(p)).toBe(false);
    expect(continuePainting(p)).toBe('copy');
  });

  it('fertig bleibt fertig, es gibt keinen Weg zurück', () => {
    const p = finish(pic('a', 1), 5);
    expect(finish(p, 9)).toBe(p);
  });

  it('eine Kopie ist ein neues, angefangenes Bild und verweist auf das Original', () => {
    const original = finish(pic('a', 1), 5);
    const c = copyOf(original, 10, 'b');
    expect(c.id).toBe('b');
    expect(c.state).toBe('angefangen');
    expect(c.copiedFrom).toBe('a');
    expect(c.width).toBe(original.width);
    expect(original.state).toBe('fertig');
  });

  it('gelöschte Bilder landen im Papierkorb und lassen sich zurückholen', () => {
    const t = trash(pic('a', 1), 7);
    expect(t.trashedAt).toBe(7);
    expect(canModify(t)).toBe(false);
    expect(restore(t).trashedAt).toBeNull();
  });
});

describe('Galerie', () => {
  it('trennt Weitermalen, Bilderwand und Papierkorb, jeweils neueste zuerst', () => {
    const a = pic('a', 1);
    const b = { ...pic('b', 2), updatedAt: 50 };
    const c = finish(pic('c', 3), 30);
    const d = finish(pic('d', 4), 40);
    const e = trash(pic('e', 5), 99);
    const f = trash(pic('f', 6), 98);
    const v = galleryView([a, b, c, d, e, f]);
    expect(v.started.map((m) => m.id)).toEqual(['b', 'a']);
    expect(v.finished.map((m) => m.id)).toEqual(['d', 'c']);
    expect(v.trashed.map((m) => m.id)).toEqual(['e', 'f']);
  });
});

describe('Sicherungskopie', () => {
  it('ersetzt vorhandene Bilder nur durch neuere Stände', () => {
    const old = { ...pic('a', 1), updatedAt: 10 };
    expect(shouldImport(undefined, old)).toBe(true);
    expect(shouldImport(old, { ...old, updatedAt: 11 })).toBe(true);
    expect(shouldImport(old, { ...old, updatedAt: 10 })).toBe(false);
    expect(shouldImport({ ...old, updatedAt: 20 }, old)).toBe(false);
  });

  it('erinnert nach 14 Tagen oder wenn noch nie gesichert wurde', () => {
    expect(backupDue(null, 0, 100)).toBe(false);
    expect(backupDue(null, 1, 100)).toBe(true);
    expect(backupDue(0, 1, BACKUP_REMINDER_MS)).toBe(false);
    expect(backupDue(0, 1, BACKUP_REMINDER_MS + 1)).toBe(true);
  });
});
