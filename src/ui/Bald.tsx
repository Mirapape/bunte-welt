// Geplante Themenwelten auf der Startseite: noch verschlossen (Vorhängeschloss).
// Antippen lässt die Kachel nur wackeln – es passiert sonst nichts.

import type { JSX } from 'preact';
import { ton } from '../sound/audio';

const BALD: { id: string; titel: string; farbe: string; bild: () => JSX.Element }[] = [
  { id: 'bauernhof', titel: 'Bauernhof', farbe: '#ffe1d1', bild: Scheune },
  { id: 'wilde-tiere', titel: 'Wilde Tiere', farbe: '#ffefc2', bild: Loewe },
  { id: 'insekten', titel: 'Insekten', farbe: '#dff6d8', bild: Marienkaefer },
  { id: 'zirkus', titel: 'Zirkus', farbe: '#ffd9e4', bild: Zelt },
  { id: 'buchstaben', titel: 'Buchstaben', farbe: '#dcecff', bild: () => <Text t="ABC" /> },
  { id: 'zahlen', titel: 'Zahlen', farbe: '#efe2ff', bild: () => <Text t="123" /> },
  { id: 'dinosaurier', titel: 'Dinosaurier', farbe: '#d9f3ec', bild: Dino },
];

export function BaldKacheln() {
  const wackeln = (e: MouseEvent) => {
    const el = e.currentTarget as HTMLElement;
    ton.effekt('klick', 0.5);
    el.animate(
      [{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }],
      { duration: 420, easing: 'ease-out' },
    );
  };
  return (
    <div class="bald-row">
      {BALD.map((b) => (
        <button key={b.id} class="bald-tile" style={{ background: b.farbe }} onClick={wackeln} aria-label={`${b.titel} (kommt bald)`}>
          <span class="bald-bild">{b.bild()}</span>
          <Schloss />
        </button>
      ))}
    </div>
  );
}

function Schloss() {
  return (
    <svg class="bald-schloss" viewBox="0 0 32 36" aria-hidden="true">
      <path d="M9 16 V11 a7 7 0 0 1 14 0 V16" fill="none" stroke="#8a7a5c" stroke-width="4" stroke-linecap="round" />
      <rect x="4" y="15" width="24" height="19" rx="5" fill="#f2c94c" stroke="#fff" stroke-width="2.5" />
      <circle cx="16" cy="23" r="2.6" fill="#8a7a5c" />
      <path d="M16 24 V28" stroke="#8a7a5c" stroke-width="2.6" stroke-linecap="round" />
    </svg>
  );
}

function Scheune() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 22 L24 8 L42 22 V42 H6 Z" fill="#e85d5d" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" />
      <rect x="17" y="27" width="14" height="15" fill="#fff" />
      <path d="M17 27 L31 42 M31 27 L17 42" stroke="#e85d5d" stroke-width="2.5" />
      <circle cx="24" cy="19" r="3" fill="#fff" />
    </svg>
  );
}

function Loewe() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="25" r="18" fill="#f0a04b" />
      <circle cx="24" cy="26" r="12" fill="#ffd27a" />
      <circle cx="19.5" cy="23.5" r="1.8" fill="#4a3b2a" />
      <circle cx="28.5" cy="23.5" r="1.8" fill="#4a3b2a" />
      <path d="M22 29 h4 l-2 2.4 Z" fill="#4a3b2a" />
      <path d="M21 33 q3 2 6 0" fill="none" stroke="#4a3b2a" stroke-width="1.6" stroke-linecap="round" />
    </svg>
  );
}

function Marienkaefer() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="13" r="6" fill="#3b3b4f" />
      <ellipse cx="24" cy="28" rx="15" ry="14" fill="#e84a4a" />
      <path d="M24 15 V42" stroke="#3b3b4f" stroke-width="2.4" />
      <circle cx="17" cy="24" r="3" fill="#3b3b4f" />
      <circle cx="31" cy="24" r="3" fill="#3b3b4f" />
      <circle cx="18" cy="34" r="2.6" fill="#3b3b4f" />
      <circle cx="30" cy="34" r="2.6" fill="#3b3b4f" />
    </svg>
  );
}

function Zelt() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 6 L6 26 H42 Z" fill="#ff6b8a" stroke="#fff" stroke-width="2" stroke-linejoin="round" />
      <path d="M24 6 L16 26 M24 6 L32 26" stroke="#fff" stroke-width="3" />
      <rect x="9" y="26" width="30" height="16" fill="#ffd166" />
      <path d="M20 42 V34 a4 4 0 0 1 8 0 V42 Z" fill="#c2415f" />
      <path d="M24 6 V2 L30 4 L24 6" fill="#4cc9f0" />
    </svg>
  );
}

function Dino() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 40 Q8 28 16 26 Q14 12 24 10 Q34 10 33 22 L44 34 Q36 40 26 40 Z" fill="#5cc49a" />
      <path d="M22 10 L25 5 L28 10 M30 13 L34 9 L34 15" fill="#3e9c78" />
      <circle cx="27" cy="17" r="2" fill="#2d3b36" />
      <path d="M14 40 V45 M24 40 V45" stroke="#5cc49a" stroke-width="4" stroke-linecap="round" />
    </svg>
  );
}

function Text(props: { t: string }) {
  const farben = ['#ff6b6b', '#4cc9f0', '#7bd389'];
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {props.t.split('').map((z, i) => (
        <text key={i} x={9 + i * 15} y={32} font-size="20" font-weight="800" font-family="system-ui, sans-serif" text-anchor="middle" fill={farben[i]}>
          {z}
        </text>
      ))}
    </svg>
  );
}
