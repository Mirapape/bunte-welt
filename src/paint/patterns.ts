import type { PatternId } from './colors';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Zeichnet ein Motiv an allen 9 Kachelpositionen, damit die Kachel nahtlos wiederholt. */
function wrap(_ctx: Ctx, s: number, x: number, y: number, draw: (x: number, y: number) => void) {
  for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) draw(x + dx, y + dy);
}

function heart(ctx: Ctx, x: number, y: number, r: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.7, -r * 1.2, 0, -r * 0.45);
  ctx.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.4, -r * 0.1, 0, r * 0.9);
  ctx.fill();
  ctx.restore();
}

function star(ctx: Ctx, x: number, y: number, r: number, rot = 0, points = 5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? r : r * 0.48;
    const a = (i * Math.PI) / points - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fill();
  ctx.restore();
}

function circle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function flower(ctx: Ctx, x: number, y: number, r: number, petal: string, center: string) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    circle(ctx, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45);
  }
  ctx.fillStyle = center;
  circle(ctx, x, y, r * 0.35);
}

function butterfly(ctx: Ctx, x: number, y: number, r: number, wing: string, body: string, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = wing;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * r * 0.5, -r * 0.3, r * 0.5, r * 0.42, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * r * 0.4, r * 0.35, r * 0.36, r * 0.3, -side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.12, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paw(ctx: Ctx, x: number, y: number, r: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, r * 0.25, r * 0.5, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes: [number, number][] = [
    [-0.55, -0.3],
    [-0.2, -0.65],
    [0.2, -0.65],
    [0.55, -0.3],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx * r, ty * r, r * 0.17, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function moon(ctx: Ctx, x: number, y: number, r: number, bg: string, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  circle(ctx, 0, 0, r);
  ctx.fillStyle = bg;
  circle(ctx, r * 0.45, -r * 0.25, r * 0.85);
  ctx.restore();
}

/** Deterministischer Zufall, damit Kacheln immer gleich aussehen. */
export function seeded(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zeichnet eine nahtlose Musterkachel der Größe s×s. */
export function drawPatternTile(ctx: Ctx, id: PatternId, s: number, bg: string, fg: string[]) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);
  const c = (i: number) => fg[i % fg.length];
  const rnd = seeded(id.length * 7919 + s);
  switch (id) {
    case 'herzen': {
      const spots: [number, number, number, number][] = [
        [0.25, 0.25, 0.16, -0.3],
        [0.75, 0.7, 0.16, 0.3],
        [0.72, 0.2, 0.09, 0.2],
        [0.25, 0.75, 0.09, -0.2],
      ];
      spots.forEach(([x, y, r, rot], i) => {
        ctx.fillStyle = c(i);
        wrap(ctx, s, x * s, y * s, (px, py) => heart(ctx, px, py, r * s, rot));
      });
      break;
    }
    case 'sterne': {
      const spots: [number, number, number][] = [
        [0.25, 0.3, 0.15],
        [0.75, 0.72, 0.15],
        [0.78, 0.2, 0.07],
        [0.2, 0.8, 0.07],
        [0.5, 0.5, 0.04],
      ];
      spots.forEach(([x, y, r], i) => {
        ctx.fillStyle = c(i);
        wrap(ctx, s, x * s, y * s, (px, py) => star(ctx, px, py, r * s, i * 0.3));
      });
      break;
    }
    case 'blumen': {
      wrap(ctx, s, 0.27 * s, 0.27 * s, (px, py) => flower(ctx, px, py, 0.2 * s, c(0), c(1)));
      wrap(ctx, s, 0.77 * s, 0.75 * s, (px, py) => flower(ctx, px, py, 0.2 * s, c(2), c(1)));
      ctx.fillStyle = c(2);
      wrap(ctx, s, 0.78 * s, 0.2 * s, (px, py) => circle(ctx, px, py, 0.04 * s));
      wrap(ctx, s, 0.22 * s, 0.78 * s, (px, py) => circle(ctx, px, py, 0.04 * s));
      break;
    }
    case 'punkte': {
      ctx.fillStyle = c(0);
      wrap(ctx, s, 0.25 * s, 0.25 * s, (px, py) => circle(ctx, px, py, 0.13 * s));
      wrap(ctx, s, 0.75 * s, 0.75 * s, (px, py) => circle(ctx, px, py, 0.13 * s));
      break;
    }
    case 'schuppen': {
      const r = s / 4;
      for (let row = -1; row < 5; row++) {
        for (let col = -1; col < 5; col++) {
          const x = col * (s / 2) + (row % 2 ? s / 4 : 0);
          const y = row * (s / 4);
          ctx.fillStyle = c(0);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI);
          ctx.fill();
          ctx.fillStyle = c(1);
          ctx.beginPath();
          ctx.arc(x, y, r * 0.62, 0, Math.PI);
          ctx.fill();
        }
      }
      break;
    }
    case 'streifen': {
      ctx.fillStyle = c(0);
      ctx.save();
      ctx.beginPath();
      for (let i = -2; i < 4; i++) {
        const o = i * (s / 2);
        ctx.moveTo(o, 0);
        ctx.lineTo(o + s / 4, 0);
        ctx.lineTo(o + s / 4 + s, s);
        ctx.lineTo(o + s, s);
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'schmetterlinge': {
      wrap(ctx, s, 0.28 * s, 0.3 * s, (px, py) => butterfly(ctx, px, py, 0.18 * s, c(0), '#333', -0.3));
      wrap(ctx, s, 0.76 * s, 0.75 * s, (px, py) => butterfly(ctx, px, py, 0.18 * s, c(1), '#333', 0.35));
      ctx.fillStyle = c(2);
      wrap(ctx, s, 0.78 * s, 0.22 * s, (px, py) => circle(ctx, px, py, 0.03 * s));
      break;
    }
    case 'pfoten': {
      ctx.fillStyle = c(0);
      wrap(ctx, s, 0.27 * s, 0.3 * s, (px, py) => paw(ctx, px, py, 0.17 * s, -0.35));
      wrap(ctx, s, 0.75 * s, 0.75 * s, (px, py) => paw(ctx, px, py, 0.17 * s, 0.35));
      break;
    }
    case 'konfetti': {
      for (let i = 0; i < 16; i++) {
        const x = rnd() * s;
        const y = rnd() * s;
        const rot = rnd() * Math.PI;
        ctx.fillStyle = c(i);
        wrap(ctx, s, x, y, (px, py) => {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rot);
          if (i % 3 === 0) circle(ctx, 0, 0, s * 0.035);
          else ctx.fillRect(-s * 0.05, -s * 0.018, s * 0.1, s * 0.036);
          ctx.restore();
        });
      }
      break;
    }
    case 'monde': {
      ctx.fillStyle = c(0);
      wrap(ctx, s, 0.28 * s, 0.3 * s, (px, py) => moon(ctx, px, py, 0.15 * s, bg, -0.4));
      ctx.fillStyle = c(0);
      wrap(ctx, s, 0.75 * s, 0.75 * s, (px, py) => moon(ctx, px, py, 0.12 * s, bg, 0.3));
      ctx.fillStyle = c(1);
      wrap(ctx, s, 0.75 * s, 0.22 * s, (px, py) => star(ctx, px, py, 0.06 * s));
      wrap(ctx, s, 0.22 * s, 0.78 * s, (px, py) => star(ctx, px, py, 0.05 * s));
      break;
    }
    case 'wellen': {
      ctx.lineWidth = s * 0.09;
      ctx.lineCap = 'round';
      for (let row = 0; row < 3; row++) {
        ctx.strokeStyle = c(row);
        const y0 = (row + 0.5) * (s / 3);
        ctx.beginPath();
        for (let x = -s * 0.1; x <= s * 1.1; x += s / 40) {
          const y = y0 + Math.sin((x / s) * Math.PI * 2) * s * 0.07;
          if (x <= -s * 0.1) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }
    case 'karos': {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = c(0);
      ctx.fillRect(0, 0, s / 2, s);
      ctx.fillStyle = c(1);
      ctx.fillRect(0, 0, s, s / 2);
      ctx.globalAlpha = 1;
      break;
    }
  }
}
