// Große, textfreie Symbole. Alle Symbole sind eigene, schlichte Zeichnungen mit runden Ecken.

type P = { size?: number };

export const HomeIcon = ({ size = 40 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M8 23 L24 9 L40 23" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M13 22 V38 a2 2 0 0 0 2 2 H20 V30 H28 V40 H33 a2 2 0 0 0 2 -2 V22" fill="#fff" />
  </svg>
);

export const BackIcon = ({ size = 40 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M27 11 L13 24 L27 37 V29 H36 a2 2 0 0 0 2 -2 V21 a2 2 0 0 0 -2 -2 H27 Z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round" />
  </svg>
);

export const UndoIcon = ({ size = 36 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M18 14 L8 22 L18 30" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M9 22 H28 a11 11 0 0 1 0 22 H22" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" />
  </svg>
);

export const RedoIcon = ({ size = 36 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ transform: 'scaleX(-1)' }}>
    <path d="M18 14 L8 22 L18 30" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M9 22 H28 a11 11 0 0 1 0 22 H22" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" />
  </svg>
);

/** „Fertig“: Stern mit Häkchen. */
export const DoneIcon = ({ size = 48 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path
      d="M24 4 L29.5 16 L42.5 17.3 L32.7 26 L35.6 39 L24 32.3 L12.4 39 L15.3 26 L5.5 17.3 L18.5 16 Z"
      fill="#ffd23f"
      stroke="#fff"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <path d="M17 23 L22.5 28.5 L31.5 19" fill="none" stroke="#e07a00" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);

export const FitIcon = ({ size = 34 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="12" y="14" width="24" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="4" />
    <path d="M6 14 V8 H12 M36 8 H42 V14 M42 34 V40 H36 M12 40 H6 V34" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);

export const GearIcon = ({ size = 30 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path
      d="M20 4 h8 l1.4 5.6 a15 15 0 0 1 4.2 2.4 l5.5-1.7 4 6.9 -4.1 4 a15 15 0 0 1 0 4.8 l4.1 4 -4 6.9 -5.5-1.7 a15 15 0 0 1 -4.2 2.4 L28 44 h-8 l-1.4-5.6 a15 15 0 0 1 -4.2-2.4 l-5.5 1.7 -4-6.9 4.1-4 a15 15 0 0 1 0-4.8 l-4.1-4 4-6.9 5.5 1.7 a15 15 0 0 1 4.2-2.4 Z"
      fill="currentColor"
    />
    <circle cx="24" cy="24" r="6.5" fill="#fffaf0" />
  </svg>
);

export const CopyIcon = ({ size = 40 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="6" y="10" width="24" height="30" rx="5" fill="#bde0fe" stroke="#fff" stroke-width="3" />
    <rect x="18" y="6" width="24" height="30" rx="5" fill="#ffffff" stroke="#4cc9f0" stroke-width="3" />
    <path d="M24 21 H36 M30 15 V27" stroke="#4cc9f0" stroke-width="4" stroke-linecap="round" />
  </svg>
);

/** Bild mit Pfeil nach unten: in den Fotos speichern. */
export const FotoIcon = ({ size = 40 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <rect x="5" y="9" width="30" height="26" rx="5" fill="#ffffff" stroke="#4cc9f0" stroke-width="3" />
    <circle cx="14" cy="17" r="3" fill="#ffd166" />
    <path d="M8 31 L17 23 L23 28 L27 25 L33 30" fill="none" stroke="#06d6a0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="35" cy="35" r="10" fill="#4cc9f0" stroke="#fff" stroke-width="2.5" />
    <path d="M35 29.5 V40 M30.5 36 L35 40.5 L39.5 36" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);

export const TrashIcon = ({ size = 40 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M11 16 H37 L34 41 a3 3 0 0 1 -3 2.6 H17 a3 3 0 0 1 -3 -2.6 Z" fill="#9aa7b8" />
    <path d="M17 22 L18 37 M24 22 V37 M31 22 L30 37" stroke="#cfd8e3" stroke-width="2.6" stroke-linecap="round" />
    <rect x="8" y="10" width="32" height="6" rx="3" fill="#7d8a9b" />
    <rect x="19" y="6" width="10" height="5" rx="2.5" fill="#7d8a9b" />
  </svg>
);

/** Zerknülltes Papierknäuel. */
export const BallIcon = ({ size = 40 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 6 L33 9 L40 16 L42 26 L38 36 L29 42 L18 41 L9 35 L6 25 L9 14 L16 8 Z" fill="#f4f1ea" stroke="#c9c2b2" stroke-width="2" stroke-linejoin="round" />
    <path d="M14 16 L22 22 L18 31 M22 22 L32 18 L35 28 M22 22 L28 33" fill="none" stroke="#c9c2b2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);

/** Welt wechseln: kleine Weltkugel. */
export const GlobusIcon = ({ size = 44 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="19" fill="#7fd3f7" stroke="#3b9fd1" stroke-width="3" />
    <path d="M12,16 C18,14 20,20 16,24 C12,28 16,33 20,34 C16,38 11,33 8,28 M30,8 C28,14 34,16 37,14 C40,20 36,26 32,24 C28,22 26,30 30,34 C33,36 38,32 40,30" fill="#7bd389" stroke="#4caf6a" stroke-width="2" stroke-linejoin="round" />
  </svg>
);

/** Lautsprecher (an oder stumm). */
export const LautsprecherIcon = ({ size = 38, stumm = false }: P & { stumm?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M8 18 H16 L27 9 V39 L16 30 H8 Z" fill="#9b5de5" stroke="#9b5de5" stroke-width="3" stroke-linejoin="round" />
    {stumm ? (
      <path d="M33 18 L43 30 M43 18 L33 30" stroke="#ff6b8a" stroke-width="5" stroke-linecap="round" />
    ) : (
      <>
        <path d="M33 17 Q38 24 33 31" fill="none" stroke="#9b5de5" stroke-width="4" stroke-linecap="round" />
        <path d="M38 12 Q46 24 38 36" fill="none" stroke="#9b5de5" stroke-width="4" stroke-linecap="round" />
      </>
    )}
  </svg>
);

/** Nachzeichnen: Finger auf gestrichelter Linie. */
export const NachzeichnenIcon = ({ size = 86 }: P) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <path d="M6 44 C16 20 30 52 42 26 S58 18 60 14" fill="none" stroke="#9b5de5" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 9" />
    <path d="M30 22c2 0 3.5 1.5 3.5 3.5v11l1.5-.6c.6-2.6 5.4-2.6 6 0 1.4-2 5.4-1.4 5.4 1.4 1.4-1.4 4.8-.7 4.8 2v8.4C51.2 54 46.5 59 40.5 59h-2.8c-4 0-7.4-2-9.4-5.4L23 45c-1.4-2 0-4 2-4 1.4 0 2 .6 3.4 2V25.5c0-2 1.5-3.5 3.5-3.5z" fill="#fff" stroke="#3b3355" stroke-width="2.5" stroke-linejoin="round" />
  </svg>
);

/** Ausmalen: Pinsel mit Farbklecks. */
export const AusmalenIcon = ({ size = 50 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M33 5 L43 15 L25 31 L17 23 Z" fill="#ffd23f" stroke="#e0a800" stroke-width="2" stroke-linejoin="round" />
    <path d="M17 23 L25 31 C23 39 14 43 6 42 C7 34 10 25 17 23 Z" fill="#ff8fab" />
    <circle cx="36" cy="38" r="5" fill="#4cc9f0" />
    <circle cx="9" cy="12" r="3.5" fill="#7bd389" />
  </svg>
);

export const BrushBadge = ({ size = 28 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="22" fill="#fff" />
    <path d="M30 8 L40 18 L24 30 L18 24 Z" fill="#ff8fab" />
    <path d="M18 24 L24 30 C22 37 15 40 9 39 C10 33 12 26 18 24 Z" fill="#9b5de5" />
  </svg>
);

/** Weißes Blatt mit Stift (Startseite). */
export const BlankSheetArt = () => (
  <svg viewBox="0 0 200 160" aria-hidden="true" class="tile-art">
    <rect x="34" y="18" width="110" height="128" rx="14" fill="#fff" stroke="#e8e0cc" stroke-width="4" transform="rotate(-5 89 82)" />
    <path d="M60 104 C78 80 96 120 118 92" fill="none" stroke="#ff8fab" stroke-width="7" stroke-linecap="round" transform="rotate(-5 89 82)" />
    <g transform="rotate(35 150 70)">
      <rect x="140" y="20" width="22" height="86" rx="5" fill="#4cc9f0" />
      <path d="M140 106 L151 128 L162 106 Z" fill="#f6d7a7" />
      <path d="M147 120 L151 128 L155 120 Z" fill="#4cc9f0" />
      <rect x="140" y="20" width="22" height="12" rx="4" fill="#ff8fab" />
    </g>
  </svg>
);

/** Bilderrahmen mit Bild (Startseite: Galerie). */
export const GalleryArt = () => (
  <svg viewBox="0 0 200 160" aria-hidden="true" class="tile-art">
    <rect x="22" y="28" width="96" height="80" rx="10" fill="#ffd23f" stroke="#e0a800" stroke-width="4" transform="rotate(-6 70 68)" />
    <rect x="32" y="38" width="76" height="60" rx="5" fill="#fff" transform="rotate(-6 70 68)" />
    <circle cx="56" cy="62" r="9" fill="#ff8fab" />
    <path d="M40 92 L62 72 L76 84 L88 74 L104 90" fill="none" stroke="#7bd389" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
    <rect x="96" y="50" width="86" height="72" rx="10" fill="#9b5de5" stroke="#6a3cb5" stroke-width="4" transform="rotate(7 139 86)" />
    <rect x="106" y="60" width="66" height="52" rx="5" fill="#fff" transform="rotate(7 139 86)" />
    <path d="M124 98 C132 74 152 74 158 96" fill="none" stroke="#4cc9f0" stroke-width="6" stroke-linecap="round" />
    <circle cx="150" cy="70" r="6" fill="#ffd23f" />
  </svg>
);

// Reiter der Farbpalette
export const TabNormal = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="16" cy="18" r="9" fill="#ff4d6d" />
    <circle cx="32" cy="18" r="9" fill="#ffd23f" />
    <circle cx="24" cy="32" r="9" fill="#4cc9f0" />
  </svg>
);
export const TabMetallic = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <linearGradient id="tabgold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#8a6a12" />
        <stop offset="0.45" stop-color="#fff1a8" />
        <stop offset="1" stop-color="#b8860b" />
      </linearGradient>
    </defs>
    <circle cx="24" cy="24" r="17" fill="url(#tabgold)" stroke="#b8860b" stroke-width="2" />
    <path d="M17 18 a10 10 0 0 1 8 -5" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" />
  </svg>
);
export const TabGlitzer = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 4 C25 18 30 23 44 24 C30 25 25 30 24 44 C23 30 18 25 4 24 C18 23 23 18 24 4 Z" fill="#f15bb5" />
    <path d="M38 6 C38.5 10 40 11.5 44 12 C40 12.5 38.5 14 38 18 C37.5 14 36 12.5 32 12 C36 11.5 37.5 10 38 6 Z" fill="#ffd23f" />
  </svg>
);
export const TabRegenbogen = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    {['#ff3b3b', '#ff9f1a', '#ffe11a', '#3ccf4e', '#1aa3ff', '#9b5de5'].map((c, i) => (
      <path key={c} d={`M${6 + i * 3} 36 a${18 - i * 3} ${18 - i * 3} 0 0 1 ${36 - i * 6} 0`} fill="none" stroke={c} stroke-width="3.2" />
    ))}
  </svg>
);
export const TabVerlauf = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <linearGradient id="tabverlauf" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#ff5f6d" />
        <stop offset="1" stop-color="#4cc9f0" />
      </linearGradient>
    </defs>
    <rect x="6" y="6" width="36" height="36" rx="10" fill="url(#tabverlauf)" />
  </svg>
);
export const TabMuster = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="10" fill="#ffe3ef" />
    <path d="M17 26 C9 20 12 12 17 16 C22 12 25 20 17 26 Z" fill="#ff4d8d" />
    <path d="M32 38 C24 32 27 24 32 28 C37 24 40 32 32 38 Z" fill="#3ccfcf" />
    <circle cx="34" cy="14" r="3.5" fill="#ffd23f" />
  </svg>
);
export const TabRad = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    {Array.from({ length: 12 }, (_, i) => {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = ((i + 1) / 12) * Math.PI * 2;
      const r = 19;
      return (
        <path
          key={i}
          d={`M24 24 L${24 + Math.cos(a0) * r} ${24 + Math.sin(a0) * r} A${r} ${r} 0 0 1 ${24 + Math.cos(a1) * r} ${24 + Math.sin(a1) * r} Z`}
          fill={`hsl(${i * 30} 85% 58%)`}
        />
      );
    })}
    <circle cx="24" cy="24" r="6" fill="#fff" />
  </svg>
);
