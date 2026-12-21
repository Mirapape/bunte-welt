import { describe, expect, it } from 'vitest';
import { countFarben, FARBARTEN, sparkleLevel } from '../src/paint/colors';

describe('Farben', () => {
  it('bietet mindestens 60 normale Farben', () => {
    expect(countFarben('normal')).toBeGreaterThanOrEqual(60);
  });

  it('bietet alle 12 Muster aus dem Briefing', () => {
    const muster = FARBARTEN.find((a) => a.id === 'muster')!.rows.flat();
    const ids = new Set(muster.map((f) => (f.kind === 'pattern' ? f.pattern : '')));
    expect(ids.size).toBe(12);
  });

  it('hat Gold, Silber, Bronze und Roségold als Metallic', () => {
    const ids = FARBARTEN.find((a) => a.id === 'metallic')!.rows.flat().map((f) => f.id);
    for (const m of ['gold', 'silber', 'bronze', 'rosegold']) expect(ids).toContain(`m:${m}`);
  });

  it('jede Farbe hat eine eindeutige Kennung', () => {
    const all = FARBARTEN.flatMap((a) => a.rows.flat()).map((f) => f.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it('Glitzer funkelt, normale Farben nicht', () => {
    const glitter = FARBARTEN.find((a) => a.id === 'glitzer')!.rows[0][0];
    const normal = FARBARTEN.find((a) => a.id === 'normal')!.rows[0][0];
    expect(sparkleLevel(glitter)).toBe(255);
    expect(sparkleLevel(normal)).toBe(0);
  });
});
