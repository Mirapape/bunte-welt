// Kleine Helfer, um Motive als SVG-Pfade zu beschreiben (Koordinaten im Motiv-Raster, meist 1000×1000).

export type Pt = [number, number];

const f = (n: number) => +n.toFixed(1);
const p = ([x, y]: Pt) => `${f(x)},${f(y)}`;

export const circle = (cx: number, cy: number, r: number) =>
  `M${f(cx - r)},${f(cy)}a${f(r)},${f(r)} 0 1,0 ${f(2 * r)},0a${f(r)},${f(r)} 0 1,0 ${f(-2 * r)},0Z`;

export const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f(cx - rx)},${f(cy)}a${f(rx)},${f(ry)} 0 1,0 ${f(2 * rx)},0a${f(rx)},${f(ry)} 0 1,0 ${f(-2 * rx)},0Z`;

export const rrect = (x: number, y: number, w: number, h: number, r: number) => {
  r = Math.min(r, w / 2, h / 2);
  return `M${f(x + r)},${f(y)}H${f(x + w - r)}A${f(r)},${f(r)} 0 0,1 ${f(x + w)},${f(y + r)}V${f(y + h - r)}A${f(r)},${f(r)} 0 0,1 ${f(x + w - r)},${f(y + h)}H${f(x + r)}A${f(r)},${f(r)} 0 0,1 ${f(x)},${f(y + h - r)}V${f(y + r)}A${f(r)},${f(r)} 0 0,1 ${f(x + r)},${f(y)}Z`;
};

/** Weiche, geschlossene Form durch die Punkte (Catmull-Rom). */
export function blob(pts: Pt[], tension = 1): string {
  const n = pts.length;
  let d = `M${p(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += `C${p(c1)} ${p(c2)} ${p(p2)}`;
  }
  return d + 'Z';
}

/** Offene, weiche Linie durch die Punkte (für Details wie ein Lächeln). */
export function curve(pts: Pt[]): string {
  let d = `M${p(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${p(c1)} ${p(c2)} ${p(p2)}`;
  }
  return d;
}

/** Vieleck mit abgerundeten Ecken. */
export function roundPoly(pts: Pt[], r: number): string {
  const n = pts.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const l1 = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    const l2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]);
    const r1 = Math.min(r, l1 / 2);
    const r2 = Math.min(r, l2 / 2);
    const a: Pt = [cur[0] + ((prev[0] - cur[0]) / l1) * r1, cur[1] + ((prev[1] - cur[1]) / l1) * r1];
    const b: Pt = [cur[0] + ((next[0] - cur[0]) / l2) * r2, cur[1] + ((next[1] - cur[1]) / l2) * r2];
    d += `${i === 0 ? 'M' : 'L'}${p(a)}Q${p(cur)} ${p(b)}`;
  }
  return d + 'Z';
}

export function starPts(cx: number, cy: number, R: number, r: number, n = 5, rot = 0): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const rr = i % 2 === 0 ? R : r;
    const a = (i * Math.PI) / n - Math.PI / 2 + rot;
    out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return out;
}

export const star = (cx: number, cy: number, R: number, rot = 0) =>
  roundPoly(starPts(cx, cy, R, R * 0.5, 5, rot), R * 0.12);

/** Halber Ring (Bogen) mit Mittelpunkt (cx, cy), oben gewölbt. */
export const halfRing = (cx: number, cy: number, ro: number, ri: number) =>
  `M${f(cx - ro)},${f(cy)}A${f(ro)},${f(ro)} 0 0,1 ${f(cx + ro)},${f(cy)}L${f(cx + ri)},${f(cy)}A${f(ri)},${f(ri)} 0 0,0 ${f(cx - ri)},${f(cy)}Z`;

/** Bauschige Wolke: Bögen oben, flacher Bauch unten. */
export function cloud(cx: number, cy: number, rx: number, ry: number, bumps = 4): string {
  const xL = cx - rx * 0.86;
  const xR = cx + rx * 0.86;
  const yB = cy + ry * 0.1;
  const yBot = cy + ry * 0.7;
  const w = (xR - xL) / bumps;
  const jy = (j: number) => yB - ry * 0.55 * Math.sin((Math.PI * j) / bumps);
  let d = `M${f(xL)},${f(yB)}`;
  for (let i = 0; i < bumps; i++) {
    const x2 = xL + w * (i + 1);
    const y2 = jy(i + 1);
    const chord = Math.hypot(w, y2 - jy(i));
    const r = chord * 0.56;
    d += `A${f(r)},${f(r)} 0 1,1 ${f(x2)},${f(y2)}`;
  }
  const hb = (yBot - yB) / 2;
  d += `A${f(hb)},${f(hb)} 0 0,1 ${f(xR)},${f(yBot)}H${f(xL)}A${f(hb)},${f(hb)} 0 0,1 ${f(xL)},${f(yB)}Z`;
  return d;
}

/** Bogenfenster bzw. Tür: unten gerade, oben rund. */
export const arch = (x: number, y: number, w: number, h: number) =>
  `M${f(x)},${f(y + h)}V${f(y + w / 2)}A${f(w / 2)},${f(w / 2)} 0 0,1 ${f(x + w)},${f(y + w / 2)}V${f(y + h)}Z`;

/** Tropfen, Spitze nach oben. */
export const drop = (cx: number, cy: number, r: number) =>
  `M${f(cx)},${f(cy - r * 1.9)}C${f(cx + r * 0.5)},${f(cy - r)} ${f(cx + r)},${f(cy - r * 0.4)} ${f(cx + r)},${f(cy)}A${f(r)},${f(r)} 0 0,1 ${f(cx - r)},${f(cy)}C${f(cx - r)},${f(cy - r * 0.4)} ${f(cx - r * 0.5)},${f(cy - r)} ${f(cx)},${f(cy - r * 1.9)}Z`;
