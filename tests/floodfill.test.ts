import { describe, expect, it } from 'vitest';
import { dilate, floodFill } from '../src/paint/floodfill';

/** 10×10 transparentes Blatt mit einer schwarzen senkrechten Linie bei x = 5. */
function sheetWithLine(): Uint8ClampedArray {
  const w = 10;
  const d = new Uint8ClampedArray(w * w * 4);
  for (let y = 0; y < w; y++) d.set([0, 0, 0, 255], (y * w + 5) * 4);
  return d;
}

describe('Farbeimer', () => {
  it('füllt nur die Fläche links der Linie', () => {
    const r = floodFill(sheetWithLine(), 10, 10, 1, 1)!;
    const filled = [...r.mask].filter(Boolean).length;
    expect(filled).toBe(50);
    expect(r.x0).toBe(0);
    expect(r.x1).toBe(4);
    expect(r.mask[5]).toBe(0);
  });

  it('behandelt Transparenz wie das weiße Blatt', () => {
    const d = sheetWithLine();
    d.set([255, 255, 255, 255], (2 * 10 + 1) * 4); // ein weißer Pixel in der transparenten Fläche
    const r = floodFill(d, 10, 10, 0, 0)!;
    expect(r.mask[2 * 10 + 1]).toBe(1);
  });

  it('ignoriert Tipps außerhalb des Blatts', () => {
    expect(floodFill(sheetWithLine(), 10, 10, -1, 3)).toBeNull();
    expect(floodFill(sheetWithLine(), 10, 10, 10, 3)).toBeNull();
  });

  it('dehnt die Fläche um den Saum an weichen Linien aus', () => {
    const r = dilate(floodFill(sheetWithLine(), 10, 10, 1, 1)!, 10, 10, 1);
    expect(r.mask[5]).toBe(1);
    expect(r.mask[6]).toBe(0);
  });
});
