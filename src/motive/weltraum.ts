import { cheek, eyes, line, smile } from './face';
import { blob, circle, ellipse, roundPoly, rrect, star } from './geometry';
import type { Motiv } from './types';

const W = 'weltraum' as const;

const rakete: Motiv = {
  id: 'rakete',
  themenwelt: W,
  w: 1000,
  h: 1000,
  erlebniswelt: 'sternenhimmel',
  bewegung: 'fliegen',
  teile: { flamme: { art: 'flackern' } },
  formen: [
    { id: 'flamme', teil: 'flamme', d: blob([[430, 790], [455, 870], [500, 960], [545, 870], [570, 790]]) },
    { id: 'flamme-innen', teil: 'flamme', d: blob([[468, 800], [485, 860], [500, 905], [515, 860], [532, 800]]) },
    { id: 'fluegel-links', d: roundPoly([[405, 560], [290, 750], [305, 805], [405, 770]], 28) },
    { id: 'fluegel-rechts', d: roundPoly([[595, 560], [710, 750], [695, 805], [595, 770]], 28) },
    {
      id: 'rumpf',
      d: 'M400,775V400C400,260 455,170 500,110C545,170 600,260 600,400V775Q600,800 575,800H425Q400,800 400,775Z',
    },
    { id: 'spitze', d: 'M436,250C458,190 480,145 500,110C520,145 542,190 564,250Q500,232 436,250Z' },
    { id: 'band', d: rrect(400, 640, 200, 50, 0) },
    { id: 'fenster-ring', d: circle(500, 425, 88) },
    { id: 'fenster', d: circle(500, 425, 64) },
    { id: 'stern-1', d: star(170, 220, 55, 0.2) },
    { id: 'stern-2', d: star(830, 330, 40, -0.2) },
    { id: 'stern-3', d: star(800, 760, 48, 0.1) },
  ],
  details: [...eyes(500, 415, 52, 13), smile(500, 448, 40, 7)],
};

const astronautin: Motiv = {
  id: 'astronautin',
  themenwelt: W,
  w: 1000,
  h: 1000,
  erlebniswelt: 'sternenhimmel',
  bewegung: 'schweben',
  blinzeln: true,
  teile: { winken: { art: 'schwingen', amp: 14, dauer: 1.2, drehpunkt: [610, 500] } },
  formen: [
    { id: 'antenne', d: circle(500, 132, 24) },
    { id: 'rucksack', d: rrect(330, 440, 340, 320, 60) },
    { id: 'bein-links', d: rrect(400, 700, 90, 170, 40) },
    { id: 'bein-rechts', d: rrect(510, 700, 90, 170, 40) },
    { id: 'stiefel-links', d: rrect(375, 830, 125, 70, 35) },
    { id: 'stiefel-rechts', d: rrect(500, 830, 125, 70, 35) },
    { id: 'anzug', d: rrect(370, 470, 260, 300, 90) },
    { id: 'arm-links', d: blob([[390, 520], [318, 585], [292, 672], [342, 692], [408, 612]]) },
    { id: 'arm-rechts', teil: 'winken', d: blob([[612, 520], [690, 462], [730, 372], [690, 350], [648, 425], [598, 478]]) },
    { id: 'handschuh-links', d: circle(315, 690, 42) },
    { id: 'handschuh-rechts', teil: 'winken', d: circle(718, 342, 44) },
    { id: 'guertel', d: rrect(370, 662, 260, 40, 0) },
    { id: 'brustfeld', d: rrect(452, 545, 96, 72, 18) },
    { id: 'helm', d: circle(500, 330, 175) },
    { id: 'gesicht', d: circle(500, 348, 118) },
    { id: 'haare', d: blob([[392, 330], [410, 262], [500, 226], [590, 262], [608, 330], [565, 298], [500, 286], [435, 298]]) },
  ],
  details: [
    ...eyes(500, 362, 72, 15),
    smile(500, 400, 46, 7),
    cheek(442, 398, 15),
    cheek(558, 398, 15),
    { d: 'M418,210Q470,182 532,188', stroke: '#ffffff', width: 12 },
  ],
};

const iss: Motiv = {
  id: 'iss',
  themenwelt: W,
  w: 1000,
  h: 1000,
  erlebniswelt: 'sternenhimmel',
  bewegung: 'schweben',
  teile: { segel: { art: 'schwingen', amp: 4, dauer: 3 }, lichter: { art: 'blinken' } },
  formen: [
    { id: 'gitter', d: rrect(150, 480, 700, 40, 20) },
    { id: 'mast-links', d: rrect(205, 405, 20, 190, 10) },
    { id: 'mast-rechts', d: rrect(775, 405, 20, 190, 10) },
    { id: 'segel-lo', teil: 'segel', d: rrect(90, 250, 250, 170, 14) },
    { id: 'segel-lu', teil: 'segel', d: rrect(90, 580, 250, 170, 14) },
    { id: 'segel-ro', teil: 'segel', d: rrect(660, 250, 250, 170, 14) },
    { id: 'segel-ru', teil: 'segel', d: rrect(660, 580, 250, 170, 14) },
    { id: 'modul-oben', d: rrect(460, 290, 80, 120, 30) },
    { id: 'modul-unten', d: rrect(460, 590, 80, 120, 30) },
    { id: 'modul-links', d: rrect(330, 445, 90, 110, 30) },
    { id: 'modul-rechts', d: rrect(580, 445, 90, 110, 30) },
    { id: 'kern', d: rrect(400, 400, 200, 200, 60) },
    { id: 'fenster', d: circle(500, 500, 48) },
    { id: 'licht-oben', teil: 'lichter', d: circle(500, 330, 16) },
    { id: 'licht-unten', teil: 'lichter', d: circle(500, 672, 16) },
    { id: 'stern-1', d: star(500, 140, 50) },
    { id: 'stern-2', d: star(140, 870, 40, 0.3) },
    { id: 'stern-3', d: star(860, 880, 44, -0.2) },
  ],
  details: [
    ...[90, 660].flatMap((x) =>
      [250, 580].flatMap((y) => [
        line([[x + 83, y + 12], [x + 83, y + 158]], 5, '#6b6f80'),
        line([[x + 167, y + 12], [x + 167, y + 158]], 5, '#6b6f80'),
        line([[x + 12, y + 85], [x + 238, y + 85]], 5, '#6b6f80'),
      ]),
    ),
    ...eyes(500, 494, 30, 8),
    smile(500, 516, 22, 5),
  ],
};

const planet: Motiv = {
  id: 'planet',
  themenwelt: W,
  w: 1000,
  h: 1000,
  erlebniswelt: 'sternenhimmel',
  bewegung: 'schweben',
  blinzeln: true,
  teile: { planet: { art: 'drehen', dauer: 24, drehpunkt: [500, 500] } },
  formen: [
    { id: 'ring-hinten', evenodd: true, d: ellipse(500, 520, 430, 125) + ellipse(500, 520, 305, 72) },
    { id: 'planet', teil: 'planet', d: circle(500, 500, 250) },
    { id: 'krater-1', teil: 'planet', d: circle(395, 380, 40) },
    { id: 'krater-2', teil: 'planet', d: circle(615, 385, 28) },
    { id: 'krater-3', teil: 'planet', d: circle(560, 690, 34) },
    {
      id: 'ring-vorne',
      d: 'M70,520A430,125 0 0,0 930,520L805,520A305,72 0 0,1 195,520Z',
    },
    { id: 'stern-1', d: star(150, 170, 55, 0.2) },
    { id: 'stern-2', d: star(860, 190, 42, -0.15) },
    { id: 'stern-3', d: star(840, 840, 50) },
    { id: 'stern-4', d: star(160, 850, 36, 0.4) },
  ],
  details: [...eyes(500, 455, 100, 17), smile(500, 492, 50, 8), cheek(430, 495, 18), cheek(570, 495, 18)],
};

const ufo: Motiv = {
  id: 'ufo',
  themenwelt: W,
  w: 1000,
  h: 1000,
  erlebniswelt: 'sternenhimmel',
  bewegung: 'fliegen',
  blinzeln: true,
  teile: { lichter: { art: 'blinken' } },
  formen: [
    { id: 'strahl', d: roundPoly([[430, 580], [570, 580], [720, 900], [280, 900]], 30) },
    { id: 'unterteil', d: ellipse(500, 565, 190, 58) },
    { id: 'teller', d: ellipse(500, 505, 340, 95) },
    { id: 'kuppel', d: 'M320,480C320,285 680,285 680,480Z' },
    { id: 'kopf', d: circle(500, 420, 62) },
    { id: 'licht-1', teil: 'lichter', d: circle(285, 510, 24) },
    { id: 'licht-2', teil: 'lichter', d: circle(390, 538, 24) },
    { id: 'licht-3', teil: 'lichter', d: circle(500, 548, 24) },
    { id: 'licht-4', teil: 'lichter', d: circle(610, 538, 24) },
    { id: 'licht-5', teil: 'lichter', d: circle(715, 510, 24) },
    { id: 'stern-1', d: star(160, 180, 50) },
    { id: 'stern-2', d: star(840, 160, 42, 0.3) },
  ],
  details: [...eyes(500, 412, 50, 13), smile(500, 445, 34, 6)],
};

export const WELTRAUM: Motiv[] = [rakete, astronautin, iss, planet, ufo];
