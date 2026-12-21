import { describe, expect, it } from 'vitest';
import { alleFertig, naechsteKontur, reihenfolge, waehleKontur, zuErgaenzen } from '../src/domain/tracing';

describe('Nachzeichnen', () => {
  const order = reihenfolge([
    { id: 'auge', laenge: 50 },
    { id: 'koerper', laenge: 900 },
    { id: 'flosse', laenge: 300 },
  ]);

  it('ordnet Konturen vom Großen zum Kleinen', () => {
    expect(order).toEqual(['koerper', 'flosse', 'auge']);
  });

  it('schlägt die erste nicht fertige Kontur vor', () => {
    expect(naechsteKontur(order, {})).toBe('koerper');
    expect(naechsteKontur(order, { koerper: 0.9 })).toBe('flosse');
    expect(naechsteKontur(order, { koerper: 0.9, flosse: 0.86, auge: 0.95 })).toBeNull();
    expect(alleFertig(order, { koerper: 1, flosse: 1, auge: 1 })).toBe(true);
  });

  it('bleibt bei der aktuellen Kontur, wenn der Finger nahe ist', () => {
    expect(waehleKontur({ koerper: 20, flosse: 5 }, 'koerper', 30)).toBe('koerper');
  });

  it('Ausweg: eine andere Kontur in Reichweite wird gewählt', () => {
    expect(waehleKontur({ koerper: 80, flosse: 12, auge: 25 }, 'koerper', 30)).toBe('flosse');
  });

  it('weit weg von allen Konturen malt nichts', () => {
    expect(waehleKontur({ koerper: 80, flosse: 60 }, 'koerper', 30)).toBeNull();
  });

  it('ergänzt nur kaum nachgezeichnete Konturen', () => {
    expect(zuErgaenzen(order, { koerper: 0.7, flosse: 0.3 })).toEqual(['flosse', 'auge']);
  });
});
