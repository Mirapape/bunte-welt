// Kleines Fehlerprotokoll: Fehler auf dem iPad sichtbar machen, ohne Entwicklerwerkzeuge.

import { getSetting, setSetting } from './db';

export interface Fehler {
  at: number;
  wo: string;
  text: string;
}

const MAX = 30;
let queue: Promise<void> = Promise.resolve();

export function logFehler(wo: string, e: unknown) {
  const err = e instanceof Error ? e : null;
  const text = err ? `${err.name}: ${err.message}\n${(err.stack ?? '').split('\n').slice(0, 4).join('\n')}` : String(e);
  console.error(`[${wo}]`, e);
  queue = queue.then(async () => {
    try {
      const list = (await getSetting<Fehler[]>('fehler')) ?? [];
      list.unshift({ at: Date.now(), wo, text: text.slice(0, 800) });
      await setSetting('fehler', list.slice(0, MAX));
    } catch {
      // Protokoll darf nie selbst scheitern
    }
  });
}

export async function fehlerListe(): Promise<Fehler[]> {
  return (await getSetting<Fehler[]>('fehler')) ?? [];
}

export async function fehlerLeeren() {
  await setSetting('fehler', []);
}

export function installErrorLog() {
  window.addEventListener('error', (e) => logFehler('Fehler', e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => logFehler('Versprechen', e.reason));
}
