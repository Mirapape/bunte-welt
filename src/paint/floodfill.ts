export interface FillResult {
  /** 1 = gehört zur Fläche, Größe w*h. */
  mask: Uint8Array;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Füllt die zusammenhängende Fläche um (sx, sy) aus. Farben werden so verglichen,
 * wie sie auf dem weißen Blatt erscheinen (Transparenz = Weiß).
 */
export function floodFill(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  sx: number,
  sy: number,
  tolerance = 48,
): FillResult | null {
  sx = Math.floor(sx);
  sy = Math.floor(sy);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;

  const seen = (i: number) => {
    const a = data[i * 4 + 3] / 255;
    return [
      data[i * 4] * a + 255 * (1 - a),
      data[i * 4 + 1] * a + 255 * (1 - a),
      data[i * 4 + 2] * a + 255 * (1 - a),
    ];
  };
  const [tr, tg, tb] = seen(sy * w + sx);
  const tol2 = tolerance * tolerance * 3;
  const mask = new Uint8Array(w * h);
  const match = (i: number) => {
    if (mask[i]) return false;
    const a = data[i * 4 + 3] / 255;
    const r = data[i * 4] * a + 255 * (1 - a) - tr;
    const g = data[i * 4 + 1] * a + 255 * (1 - a) - tg;
    const b = data[i * 4 + 2] * a + 255 * (1 - a) - tb;
    return r * r + g * g + b * b <= tol2;
  };

  let x0 = sx,
    x1 = sx,
    y0 = sy,
    y1 = sy;
  const stack: number[] = [sx, sy];
  while (stack.length) {
    const y = stack.pop()!;
    let x = stack.pop()!;
    // nach links bis zum Rand der Fläche
    while (x > 0 && match(y * w + x - 1)) x--;
    let spanUp = false;
    let spanDown = false;
    for (; x < w && match(y * w + x); x++) {
      mask[y * w + x] = 1;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (y > 0) {
        const up = match((y - 1) * w + x);
        if (up && !spanUp) stack.push(x, y - 1);
        spanUp = up;
      }
      if (y < h - 1) {
        const down = match((y + 1) * w + x);
        if (down && !spanDown) stack.push(x, y + 1);
        spanDown = down;
      }
    }
  }
  return { mask, x0, y0, x1, y1 };
}

/**
 * Erweitert die Fläche um einige Pixel, damit keine hellen Säume an
 * weichen (kantengeglätteten) Linien stehen bleiben.
 */
export function dilate(res: FillResult, w: number, h: number, radius: number): FillResult {
  let { mask } = res;
  const x0 = Math.max(0, res.x0 - radius);
  const y0 = Math.max(0, res.y0 - radius);
  const x1 = Math.min(w - 1, res.x1 + radius);
  const y1 = Math.min(h - 1, res.y1 + radius);
  for (let step = 0; step < radius; step++) {
    const next = mask.slice();
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * w + x;
        if (mask[i]) continue;
        if (
          (x > 0 && mask[i - 1]) ||
          (x < w - 1 && mask[i + 1]) ||
          (y > 0 && mask[i - w]) ||
          (y < h - 1 && mask[i + w])
        )
          next[i] = 1;
      }
    }
    mask = next;
  }
  return { mask, x0, y0, x1, y1 };
}
