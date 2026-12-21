// Ein Bild als PNG für die Eltern: ohne Welt (das Bild selbst) oder als Standbild in seiner Erlebniswelt.

import { render, h } from 'preact';
import type { PictureMeta } from '../domain/picture';
import { motivById } from '../motive';
import { getLayers } from '../store/db';
import { figurFor, freeFigur, type Figur } from './cutout';
import { isWelt, WeltLandschaft, type WeltId } from './welten';

const EXPORT_W = 2400;
const EXPORT_H = 1500;

function toPng(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG fehlgeschlagen'))), 'image/png'));
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Bild konnte nicht geladen werden'));
    img.src = url;
  });
}

/** Zeichnet die Landschaft einer Welt als Standbild. */
async function landschaft(welt: WeltId, ctx: CanvasRenderingContext2D, w: number, hgt: number) {
  const host = document.createElement('div');
  render(h(WeltLandschaft, { welt }), host);
  const svg = host.querySelector('svg')!;
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', String(w));
  svg.setAttribute('height', String(hgt));
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.outerHTML)}`;
  render(null, host);
  ctx.drawImage(await loadImage(url), 0, 0, w, hgt);
}

/** Zeichnet die Figur in Ruhestellung in ein Rechteck. */
function figurZeichnen(ctx: CanvasRenderingContext2D, f: Figur, x: number, y: number, w: number, hgt: number) {
  if (f.karte) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 10, w + 20, hgt + 20, 28);
    ctx.fill();
    ctx.restore();
  }
  for (const e of f.ebenen) {
    const ex = x + (e.x / 100) * w;
    const ey = y + (e.y / 100) * hgt;
    const ew = (e.w / 100) * w;
    const eh = (e.h / 100) * hgt;
    ctx.drawImage(e.canvas, ex, ey, ew, eh);
    for (const a of e.augen) ctx.drawImage(a.canvas, ex + (a.x / 100) * ew, ey + (a.y / 100) * eh, (a.w / 100) * ew, (a.h / 100) * eh);
  }
}

export async function exportPng(meta: PictureMeta, mitWelt: boolean): Promise<Blob> {
  const layers = await getLayers(meta.id);
  const f = await figurFor(meta, layers, 3000);
  const motiv = meta.motifId ? motivById(meta.motifId) : undefined;
  const welt: WeltId = isWelt(meta.welt) ? meta.welt : isWelt(motiv?.erlebniswelt) ? motiv!.erlebniswelt : 'blumenwiese';
  try {
    return await zeichnen(f, meta, welt, mitWelt);
  } finally {
    freeFigur(f);
  }
}

async function zeichnen(f: Figur, meta: PictureMeta, welt: WeltId, mitWelt: boolean): Promise<Blob> {
  if (!mitWelt || welt === 'bilderrahmen') return toPng(f.ganz);
  const c = document.createElement('canvas');
  c.width = EXPORT_W;
  c.height = EXPORT_H;
  const ctx = c.getContext('2d')!;
  await landschaft(welt, ctx, EXPORT_W, EXPORT_H);
  const ratio = f.karte ? meta.width / meta.height : f.ratio;
  const fw = Math.min(EXPORT_W * (f.karte ? 0.6 : 0.66), EXPORT_H * (f.karte ? 0.6 : 0.64) * ratio);
  const fh = fw / ratio;
  figurZeichnen(ctx, f, (EXPORT_W - fw) / 2, EXPORT_H * 0.54 - fh / 2, fw, fh);
  try {
    return await toPng(c);
  } finally {
    c.width = c.height = 0;
  }
}

/** Druckt ein PNG über ein unsichtbares Fenster im Dokument. */
export function printBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(
    `<!doctype html><html><head><style>@page{margin:10mm}html,body{margin:0;height:100%}img{max-width:100%;max-height:100%;display:block;margin:auto}</style></head><body><img src="${url}"></body></html>`,
  );
  doc.close();
  const img = doc.querySelector('img')!;
  const go = () => {
    frame.contentWindow!.focus();
    frame.contentWindow!.print();
    setTimeout(() => {
      frame.remove();
      URL.revokeObjectURL(url);
    }, 60_000);
  };
  if (img.complete) go();
  else img.onload = go;
}
