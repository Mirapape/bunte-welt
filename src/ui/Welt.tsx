import { useEffect, useRef, useState } from 'preact/hooks';
import { continuePainting, type PictureMeta } from '../domain/picture';
import { motivById } from '../motive';
import { ton } from '../sound/audio';
import { getLayers, getMeta, putMeta } from '../store/db';
import { duplicate, trashPicture } from '../store/pictures';
import { logFehler } from '../store/log';
import { exportPng } from '../welt/export';
import { figurFor, freeFigur, type Figur } from '../welt/cutout';
import { isWelt, WELT_INFO, WELTEN, WeltKnopfBild, WeltLandschaft, type WeltId } from '../welt/welten';
import { confetti, crumple, pop } from './anim';
import { BackIcon, BrushBadge, FotoIcon, GlobusIcon, TrashIcon } from './icons';
import { Lautsprecher } from './Lautsprecher';

/** Baut die Figur (Ebenen mit beweglichen Teilen) als DOM. */
function buildFigur(f: Figur): HTMLDivElement {
  const root = document.createElement('div');
  root.className = `figur-inhalt ${f.karte ? 'karte' : ''}`;
  for (const e of f.ebenen) {
    const w = document.createElement('div');
    w.className = 'ebene';
    Object.assign(w.style, { left: `${e.x}%`, top: `${e.y}%`, width: `${e.w}%`, height: `${e.h}%`, transformOrigin: `${e.px}% ${e.py}%` });
    if (e.bewegung) {
      w.classList.add(`teil-${e.bewegung.art}`);
      w.style.setProperty('--amp', String(e.bewegung.amp ?? (e.bewegung.art === 'pulsieren' ? 0.06 : 8)));
      w.style.setProperty('--dauer', `${e.bewegung.dauer ?? 1.2}s`);
      w.style.animationDelay = `${e.delay}s`;
    }
    e.canvas.className = 'ebene-bild';
    w.appendChild(e.canvas);
    for (const a of e.augen) {
      const ad = document.createElement('div');
      ad.className = 'auge';
      Object.assign(ad.style, { left: `${a.x}%`, top: `${a.y}%`, width: `${a.w}%`, height: `${a.h}%` });
      ad.style.animationDelay = `${(Math.random() * 3).toFixed(2)}s`;
      a.canvas.className = 'ebene-bild';
      ad.appendChild(a.canvas);
      w.appendChild(ad);
    }
    e.funkeln.forEach(([x, y], i) => {
      const s = document.createElement('span');
      s.className = 'twinkle';
      Object.assign(s.style, { left: `${x}%`, top: `${y}%`, animationDelay: `${((i * 0.37) % 2.4).toFixed(2)}s` });
      w.appendChild(s);
    });
    root.appendChild(w);
  }
  return root;
}

/**
 * Ein fertiges Bild in seiner Erlebniswelt (oder im Bilderrahmen).
 * Weitermalen erzeugt automatisch eine Kopie – das Original bleibt geschützt.
 */
export function Welt(props: { id: string; celebrate?: boolean; onBack: () => void; onPaint: (id: string) => void }) {
  const [meta, setMeta] = useState<PictureMeta | null>(null);
  const [figur, setFigur] = useState<Figur | null>(null);
  const [welt, setWelt] = useState<WeltId>('blumenwiese');
  const [waehlen, setWaehlen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const figurRef = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const fx = useRef<HTMLDivElement>(null);
  const fotoBtn = useRef<HTMLButtonElement>(null);
  /** Fertiges Bild für die Fotos, vorab erzeugt: Safari öffnet das Teilen-Menü nur direkt nach dem Antippen. */
  const fotoBild = useRef<{ welt: string | undefined; datei: Promise<File> } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    let alive = true;
    let figurNow: Figur | null = null;
    void (async () => {
      const m = await getMeta(props.id);
      if (!m || !alive) return;
      setMeta(m);
      const motiv = m.motifId ? motivById(m.motifId) : undefined;
      const start = isWelt(m.welt) ? m.welt : isWelt(motiv?.erlebniswelt) ? motiv!.erlebniswelt : null;
      setWelt((start ?? 'blumenwiese') as WeltId);
      if (!start) setWaehlen(true); // freies Bild: das Kind wählt selbst
      const f = await figurFor(m, await getLayers(m.id));
      if (!alive) {
        freeFigur(f);
        return;
      }
      figurNow = f;
      setFigur(f);
      if (props.celebrate) {
        ton.effekt('tada');
        if (fx.current) confetti(fx.current);
      }
    })();
    return () => {
      alive = false;
      if (figurNow) freeFigur(figurNow);
    };
  }, [props.id]);

  // Musik und Klangkulisse passend zur Welt
  useEffect(() => {
    ton.setStimmung(WELT_INFO[welt].stimmung);
    ton.setKulisse(WELT_INFO[welt].kulisse);
  }, [welt]);
  useEffect(() => () => ton.setKulisse(null), []);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);


  const chooseWelt = (w: WeltId) => {
    setWelt(w);
    setWaehlen(false);
    ton.effekt('pling', 0.7);
    if (meta) {
      // Die Wahl der Welt verändert das Bild nicht (kein neues Änderungsdatum)
      const next = { ...meta, welt: w };
      setMeta(next);
      void putMeta(next);
    }
  };

  const tapFigur = () => {
    const el = figurRef.current;
    if (!el) return;
    el.classList.remove('hopp');
    void el.offsetWidth;
    el.classList.add('hopp');
    ton.effekt(figur?.motiv ? 'boing' : 'pling', 0.6);
    if (fx.current) {
      const r = el.getBoundingClientRect();
      for (let i = 0; i < 10; i++) {
        const s = document.createElement('span');
        s.className = 'funke';
        s.style.left = `${r.left + r.width / 2}px`;
        s.style.top = `${r.top + r.height * 0.3}px`;
        s.style.setProperty('--dx', `${(Math.random() - 0.5) * 300}px`);
        s.style.setProperty('--dy', `${-60 - Math.random() * 160}px`);
        s.style.setProperty('--c', ['#ffd23f', '#ff8fab', '#4cc9f0', '#9b5de5', '#7bd389'][i % 5]);
        fx.current.appendChild(s);
        setTimeout(() => s.remove(), 800);
      }
    }
  };

  const paintOn = async () => {
    if (!meta) return;
    if (continuePainting(meta) === 'copy') {
      const copy = await duplicate(meta.id);
      if (copy) props.onPaint(copy.id);
    } else props.onPaint(meta.id);
  };

  const fotoDatei = (m: PictureMeta) => {
    if (!fotoBild.current || fotoBild.current.welt !== m.welt) {
      const datum = new Date(m.updatedAt).toISOString().slice(0, 10);
      const datei = exportPng(m, true).then((blob) => new File([blob], `bild-${datum}.png`, { type: 'image/png' }));
      datei.catch((e) => logFehler('Foto vorbereiten', e));
      fotoBild.current = { welt: m.welt, datei };
    }
    return fotoBild.current!.datei;
  };

  // Das Foto vorbereiten, sobald das Bild in seiner Welt steht (und nach jedem Weltwechsel)
  useEffect(() => {
    if (!meta) return;
    const t = window.setTimeout(() => void fotoDatei(meta), 800);
    return () => window.clearTimeout(t);
  }, [meta]);

  const saveFoto = async () => {
    if (!meta) return;
    if (fotoBtn.current) pop(fotoBtn.current);
    try {
      const datei = await fotoDatei(meta);
      if (navigator.canShare?.({ files: [datei] })) {
        // Im Teilen-Menü: „Bild sichern“ legt es in die Fotos
        await navigator.share({ files: [datei] });
      } else {
        const url = URL.createObjectURL(datei);
        const a = document.createElement('a');
        a.href = url;
        a.download = datei.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
      }
      ton.effekt('pling', 0.8);
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return; // Menü geschlossen
      logFehler('Foto speichern', e);
      ton.effekt('boing');
    }
  };

  const remove = async () => {
    if (!meta || !figurRef.current) return;
    await trashPicture(meta.id);
    ton.effekt('zerknoedeln');
    await crumple(figurRef.current, null);
    props.onBack();
  };

  // Größe der Figur: eingepasst, in der Welt etwas kleiner als im Rahmen
  const rahmen = welt === 'bilderrahmen';
  const ratio = figur ? (rahmen ? figur.ganz.width / figur.ganz.height : figur.ratio) : 1;
  const maxW = size.w * (rahmen ? 0.8 : figur?.karte ? 0.6 : 0.66);
  const maxH = size.h * (rahmen ? 0.66 : figur?.karte ? 0.6 : 0.64);
  const fw = Math.min(maxW, maxH * ratio);
  const fh = fw / ratio;
  const bewegung = figur?.motiv ? figur.motiv.bewegung : WELT_INFO[welt].frei;

  // Figur in den DOM hängen; im Rahmen das ganze Bild mit Hintergrund
  useEffect(() => {
    const h = holder.current;
    if (!h || !figur) return;
    if (rahmen) {
      figur.ganz.className = 'ebene-bild';
      h.replaceChildren(figur.ganz);
    } else h.replaceChildren(buildFigur(figur));
  }, [figur, rahmen]);

  return (
    <div class={`screen welt welt-${welt}`}>
      <div class="welt-stage" ref={stage}>
        <WeltLandschaft welt={welt} />
        {figur && (
          <div
            class={`figur ${rahmen ? 'im-rahmen' : `bew-${bewegung}`}`}
            ref={figurRef}
            style={{ width: `${fw}px`, height: `${fh}px`, left: `${(size.w - fw) / 2}px`, top: `${size.h * (rahmen ? 0.47 : 0.54) - fh / 2}px` }}
            onPointerDown={tapFigur}
          >
            <div class="figur-bewegung">
              <div class={rahmen ? 'frame' : 'figur-holder'}>
                <div class={rahmen ? 'frame-inner fill' : 'figur-holder'} ref={holder} />
              </div>
            </div>
          </div>
        )}
      </div>
      <div class="topbar welt-top">
        <button class="round-btn yellow" onClick={props.onBack} aria-label="Zur Galerie">
          <BackIcon />
        </button>
        <Lautsprecher />
        <button class="round-btn white" onClick={() => setWaehlen((w) => !w)} aria-label="Welt wechseln">
          <GlobusIcon />
        </button>
      </div>
      {waehlen && (
        <div class="welt-wahl">
          {WELTEN.map((w) => (
            <button key={w} class={`welt-knopf ${w === welt ? 'aktiv' : ''}`} onClick={() => chooseWelt(w)} aria-label={WELT_INFO[w].titel}>
              <WeltKnopfBild welt={w} />
            </button>
          ))}
        </div>
      )}
      <div class="framed-actions welt-actions">
        <button class="round-btn big white" onClick={() => void paintOn()} aria-label="Weitermalen">
          <BrushBadge size={52} />
        </button>
        <button class="round-btn big white" ref={fotoBtn} onClick={() => void saveFoto()} aria-label="In den Fotos speichern">
          <FotoIcon size={52} />
        </button>
        <button class="round-btn big white" onClick={() => void remove()} aria-label="Löschen">
          <TrashIcon size={52} />
        </button>
      </div>
      <div class="confetti-layer" ref={fx} />
    </div>
  );
}
