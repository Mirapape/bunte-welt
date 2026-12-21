import { cheek, eye, eyes, smile } from './face';
import { blob, circle, ellipse, rrect } from './geometry';
import type { Motiv } from './types';

const U = 'unterwasser' as const;

const fisch: Motiv = {
  id: 'fisch',
  themenwelt: U,
  w: 1000,
  h: 1000,
  erlebniswelt: 'riff',
  bewegung: 'schwimmen',
  blinzeln: true,
  teile: { schwanz: { art: 'schwingen', amp: 12, dauer: 0.9 } },
  formen: [
    { id: 'schwanz', teil: 'schwanz', d: blob([[310, 500], [170, 350], [115, 390], [175, 500], [115, 610], [170, 650]]) },
    { id: 'rueckenflosse', d: blob([[410, 345], [485, 225], [590, 238], [640, 330]]) },
    { id: 'bauchflosse', d: blob([[470, 680], [505, 765], [575, 735], [590, 670]]) },
    { id: 'koerper', d: ellipse(560, 500, 300, 200) },
    { id: 'streifen-1', d: blob([[430, 375], [468, 365], [480, 500], [468, 635], [430, 625], [442, 500]]) },
    { id: 'streifen-2', d: blob([[545, 330], [588, 328], [602, 500], [588, 672], [545, 670], [560, 500]]) },
    { id: 'seitenflosse', d: blob([[640, 525], [722, 555], [718, 610], [645, 590]]) },
    { id: 'blase-1', d: circle(880, 300, 32) },
    { id: 'blase-2', d: circle(920, 200, 22) },
    { id: 'blase-3', d: circle(860, 130, 16) },
  ],
  details: [...eye(745, 450, 32), smile(812, 530, 50, 8), cheek(770, 515, 18)],
};

const arm = (pts: [number, number][]) => ({ id: '', teil: 'arme', d: blob(pts) });

const oktopus: Motiv = {
  id: 'oktopus',
  themenwelt: U,
  w: 1000,
  h: 1000,
  erlebniswelt: 'riff',
  bewegung: 'schweben',
  blinzeln: true,
  teile: { arme: { art: 'schwingen', amp: 8, dauer: 1.6 } },
  formen: [
    { ...arm([[330, 560], [235, 690], [195, 820], [255, 845], [318, 725], [392, 605]]), id: 'arm-1' },
    { ...arm([[408, 600], [378, 760], [395, 885], [458, 878], [450, 745], [472, 612]]), id: 'arm-2' },
    { ...arm([[478, 615], [488, 780], [528, 885], [585, 862], [545, 762], [545, 615]]), id: 'arm-3' },
    { ...arm([[555, 608], [598, 750], [640, 862], [702, 840], [645, 720], [625, 590]]), id: 'arm-4' },
    { ...arm([[640, 568], [742, 690], [800, 805], [848, 762], [785, 640], [682, 540]]), id: 'arm-5' },
    { id: 'kopf', d: blob([[300, 560], [298, 350], [395, 205], [500, 172], [605, 205], [702, 350], [700, 560], [500, 625]]) },
    { id: 'punkt-1', d: circle(395, 330, 32) },
    { id: 'punkt-2', d: circle(612, 300, 42) },
    { id: 'punkt-3', d: circle(645, 455, 22) },
    { id: 'blase-1', d: circle(180, 260, 34) },
    { id: 'blase-2', d: circle(130, 160, 22) },
  ],
  details: [...eyes(500, 445, 120, 30), smile(500, 515, 60, 9), cheek(410, 505, 22), cheek(590, 505, 22)],
};

const schildkroete: Motiv = {
  id: 'schildkroete',
  themenwelt: U,
  w: 1000,
  h: 1000,
  erlebniswelt: 'riff',
  bewegung: 'schwimmen',
  blinzeln: true,
  teile: { flossen: { art: 'schwingen', amp: 14, dauer: 1.4 } },
  formen: [
    { id: 'flosse-hinten-oben', teil: 'flossen', d: blob([[345, 420], [250, 330], [300, 295], [405, 390]]) },
    { id: 'flosse-vorne-oben', teil: 'flossen', d: blob([[595, 415], [680, 325], [735, 355], [655, 440]]) },
    { id: 'schwanz', d: blob([[235, 520], [160, 545], [235, 575]]) },
    { id: 'hals', d: blob([[640, 470], [722, 438], [745, 565], [655, 565]]) },
    { id: 'kopf', d: circle(785, 500, 95) },
    { id: 'flosse-hinten-unten', teil: 'flossen', d: blob([[305, 590], [205, 700], [255, 745], [360, 655]]) },
    { id: 'flosse-vorne-unten', teil: 'flossen', d: blob([[615, 615], [718, 728], [772, 698], [690, 596]]) },
    { id: 'bauchrand', d: ellipse(470, 560, 285, 70) },
    { id: 'panzer', d: 'M195,560C195,320 745,320 745,560Z' },
    { id: 'platte-mitte', d: blob([[420, 420], [520, 420], [565, 490], [520, 550], [420, 550], [375, 490]], 0.5) },
    { id: 'platte-links', d: blob([[270, 530], [320, 452], [358, 492], [335, 550], [282, 552]], 0.5) },
    { id: 'platte-rechts', d: blob([[585, 450], [640, 470], [670, 540], [600, 552], [568, 492]], 0.5) },
  ],
  details: [...eye(810, 480, 20), smile(820, 530, 40, 7), cheek(760, 535, 14)],
};

const seepferdchen: Motiv = {
  id: 'seepferdchen',
  themenwelt: U,
  w: 1000,
  h: 1000,
  erlebniswelt: 'riff',
  bewegung: 'schweben',
  blinzeln: true,
  teile: { schwanz: { art: 'schwingen', amp: 7, dauer: 2, drehpunkt: [500, 640] }, flosse: { art: 'schwingen', amp: 14, dauer: 0.5 } },
  formen: [
    { id: 'flosse', teil: 'flosse', d: blob([[590, 440], [690, 400], [725, 470], [685, 525], [605, 520]]) },
    { id: 'kamm', d: blob([[505, 185], [590, 165], [630, 240], [580, 300]]) },
    {
      id: 'schwanz',
      teil: 'schwanz',
      d: 'M470,640C455,740 480,830 545,860C610,890 680,850 665,790C652,742 595,745 590,785C588,805 610,812 620,800C628,820 612,840 588,835C555,828 540,790 548,760C560,705 620,690 650,720L640,690C600,650 540,660 525,620Z',
    },
    { id: 'koerper', d: blob([[420, 360], [565, 360], [625, 480], [600, 620], [525, 700], [440, 650], [418, 520], [455, 430]]) },
    { id: 'bauch', d: blob([[462, 445], [525, 470], [548, 575], [508, 655], [458, 615], [448, 520]]) },
    { id: 'schnauze', d: rrect(262, 262, 160, 62, 31) },
    { id: 'kopf', d: circle(470, 285, 112) },
    { id: 'blase-1', d: circle(240, 160, 30) },
    { id: 'blase-2', d: circle(190, 80, 20) },
    { id: 'seegras', d: blob([[820, 900], [790, 700], [830, 560], [870, 600], [850, 720], [870, 900]]) },
  ],
  details: [...eye(485, 262, 26), smile(320, 300, 34, 6), cheek(430, 330, 16)],
};

const tentakel = (x: number, i: number) => ({
  id: `tentakel-${i}`,
  teil: 'tentakel',
  d: blob([[x - 22, 540], [x + 18, 640], [x - 22, 740], [x + 14, 840], [x + 42, 828], [x + 14, 740], [x + 54, 640], [x + 24, 540]]),
});

const qualle: Motiv = {
  id: 'qualle',
  themenwelt: U,
  w: 1000,
  h: 1000,
  erlebniswelt: 'riff',
  bewegung: 'schweben',
  blinzeln: true,
  teile: { glocke: { art: 'pulsieren', amp: 0.06, dauer: 1.6, drehpunkt: [500, 560] }, tentakel: { art: 'wehen', amp: 6, dauer: 1.6, drehpunkt: [500, 540] } },
  formen: [
    tentakel(370, 1),
    tentakel(455, 2),
    tentakel(540, 3),
    tentakel(625, 4),
    {
      id: 'glocke',
      teil: 'glocke',
      d: 'M250,560C250,290 750,290 750,560Q700,600 650,560Q600,600 550,560Q500,600 450,560Q400,600 350,560Q300,600 250,560Z',
    },
    { id: 'punkt-1', d: circle(370, 420, 30) },
    { id: 'punkt-2', d: circle(630, 410, 24) },
    { id: 'punkt-3', d: circle(560, 335, 18) },
    { id: 'blase-1', d: circle(820, 250, 34) },
    { id: 'blase-2', d: circle(880, 150, 22) },
    { id: 'blase-3', d: circle(160, 700, 28) },
  ],
  details: [...eyes(500, 470, 110, 24), smile(500, 512, 46, 8), cheek(420, 510, 18), cheek(580, 510, 18)],
};

export const UNTERWASSER: Motiv[] = [fisch, oktopus, schildkroete, seepferdchen, qualle];
