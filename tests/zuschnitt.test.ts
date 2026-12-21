import { describe, expect, it } from 'vitest';
import { umrandung, verschiebe } from '../src/motive/zuschnitt';
import { THEMENWELTEN } from '../src/motive';

describe('Motive zuschneiden', () => {
  it('verschiebt absolute Befehle, relative bleiben', () => {
    expect(verschiebe('M10,20L30,40H50V60Z', 5, -10)).toBe('M15 10L35 30H55V50Z');
    expect(verschiebe('M100,100a50,50 0 1,0 100,0Z', -100, 0)).toBe('M0 100a50 50 0 1 0 100 0Z');
    expect(verschiebe('M0,0A10,10 0 0,1 20,0', 1, 2)).toBe('M1 2A10 10 0 0 1 21 2');
  });

  it('findet die Umrandung eines Kreises', () => {
    const b = umrandung('M450,500a50,50 0 1,0 100,0a50,50 0 1,0 -100,0Z');
    expect(b.x0).toBeLessThanOrEqual(450);
    expect(b.x1).toBeGreaterThanOrEqual(550);
    expect(b.y0).toBeLessThanOrEqual(450);
    expect(b.y1).toBeGreaterThanOrEqual(550);
  });

  it('alle Motive werden kleiner oder bleiben gleich und haben Inhalt', () => {
    for (const t of THEMENWELTEN)
      for (const m of t.motive.filter((m) => !m.linien)) {
        expect(m.w).toBeLessThanOrEqual(1000);
        expect(m.h).toBeLessThanOrEqual(1000);
        expect(m.w).toBeGreaterThan(300);
        expect(m.h).toBeGreaterThan(300);
      }
  });
});
