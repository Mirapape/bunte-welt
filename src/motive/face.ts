import { circle, curve, ellipse } from './geometry';
import type { Detail } from './types';

const INK = '#2b2340';

/** Glänzendes Kulleraug. */
export function eye(cx: number, cy: number, r: number): Detail[] {
  return [
    { d: circle(cx, cy, r), fill: INK, auge: true },
    { d: circle(cx + r * 0.32, cy - r * 0.32, r * 0.36), fill: '#fff', auge: true },
    { d: circle(cx - r * 0.3, cy + r * 0.35, r * 0.15), fill: '#fff', auge: true },
  ];
}

export const eyes = (cx: number, cy: number, gap: number, r: number) => [...eye(cx - gap / 2, cy, r), ...eye(cx + gap / 2, cy, r)];

export function smile(cx: number, cy: number, w: number, width = 9): Detail {
  return {
    d: curve([
      [cx - w / 2, cy],
      [cx, cy + w * 0.32],
      [cx + w / 2, cy],
    ]),
    stroke: INK,
    width,
  };
}

export const cheek = (cx: number, cy: number, r: number): Detail => ({ d: ellipse(cx, cy, r, r * 0.7), fill: '#ffb3c6' });

export const dot = (cx: number, cy: number, r: number): Detail => ({ d: circle(cx, cy, r), fill: INK });

export const line = (pts: [number, number][], width = 6, color = INK): Detail => ({ d: curve(pts), stroke: color, width });
