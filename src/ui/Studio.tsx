import { useEffect, useRef, useState } from 'preact/hooks';
import { canModify, createPicture, type PictureMeta } from '../domain/picture';
import { motivById, motivFuer } from '../motive';
import { ladeLinien } from '../motive/linien';
import { MotifRuntime } from '../motive/runtime';
import { MotifSession, TRACE_TOOLS } from '../motive/session';
import { DEFAULT_FARBE, type Farbe } from '../paint/colors';
import { PaintEngine, sheetSizeFor, sheetSizeForAspect, type Tool } from '../paint/engine';
import { getLayers, getMeta, getSetting, savePicture, setSetting } from '../store/db';
import { finishPicture } from '../store/pictures';
import { ton } from '../sound/audio';
import { logFehler } from '../store/log';
import { sparkleLevel } from '../paint/colors';
import { AusmalenIcon, DoneIcon, FitIcon, HomeIcon, RedoIcon, UndoIcon } from './icons';
import { Palette } from './Palette';
import { ToolTray } from './ToolTray';

const MARGIN = 16;

/** Ränder um das Blatt. Im Querformat stehen die Knöpfe links und rechts neben dem Blatt. */
function margins() {
  const quer = window.matchMedia('(orientation: landscape)').matches;
  return quer ? { x: 118, y: 14 } : { x: MARGIN, y: MARGIN };
}
const MAX_ZOOM = 6;

interface View {
  k: number; // CSS-Pixel pro Blatt-CSS-Pixel
  ox: number;
  oy: number;
}

/** Neues Bild auf einem Motiv. */
export interface NewMotif {
  motifId: string;
  nachzeichnen: boolean;
}

export function Studio(props: {
  id: string | null;
  motif?: NewMotif;
  onHome: () => void;
  onFinished: (id: string) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PaintEngine | null>(null);
  const sessionRef = useRef<MotifSession | null>(null);
  const [motifMode, setMotifMode] = useState<'nachzeichnen' | 'ausmalen' | null>(null);
  const [switching, setSwitching] = useState(false);
  const metaRef = useRef<PictureMeta | null>(null);
  const [tool, setTool] = useState<Tool>('filzstift');
  const [farbe, setFarbe] = useState<Farbe>(DEFAULT_FARBE);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteClosedAt = useRef(0);
  const [history, setHistory] = useState({ undo: false, redo: false });
  const [zoomed, setZoomed] = useState(false);
  const [ready, setReady] = useState(false);

  // Werkzeug und Farbe merken
  const toolRef = useRef(tool);
  const farbeRef = useRef(farbe);
  toolRef.current = tool;
  farbeRef.current = farbe;

  // Erst laden, dann speichern – sonst überschreibt der Startwert die gemerkte Wahl.
  const prefsLoaded = useRef(false);
  useEffect(() => {
    void (async () => {
      const t = await getSetting<Tool>('tool');
      const f = await getSetting<Farbe>('farbe');
      if (t) setTool(t);
      if (f) setFarbe(f);
      prefsLoaded.current = true;
    })();
  }, []);
  useEffect(() => {
    if (prefsLoaded.current) void setSetting('tool', tool);
  }, [tool]);
  useEffect(() => {
    if (prefsLoaded.current) void setSetting('farbe', farbe);
  }, [farbe]);

  // ───────────── Speichern ─────────────
  const dirty = useRef(false);
  const saveTimer = useRef<number | undefined>(undefined);
  const saving = useRef<Promise<void> | null>(null);

  const saveNow = async (): Promise<void> => {
    window.clearTimeout(saveTimer.current);
    if (saving.current) await saving.current;
    const engine = engineRef.current;
    const meta = metaRef.current;
    if (!engine || !meta || !dirty.current) return;
    dirty.current = false;
    saving.current = (async () => {
      const session = sessionRef.current;
      const [layers, thumb] = await Promise.all([engine.exportLayers(), engine.thumbnail(480, session?.thumbOverlay())]);
      const next: PictureMeta = {
        ...meta,
        updatedAt: Date.now(),
        sparkles: engine.sparkleSample(),
        ...(session ? { motifState: session.state } : {}),
      };
      metaRef.current = next;
      await savePicture(next, { id: next.id, ...layers }, thumb);
    })();
    try {
      await saving.current;
    } catch (e) {
      dirty.current = true; // beim nächsten Mal erneut versuchen
      throw e;
    } finally {
      saving.current = null;
    }
  };
  const scheduleSave = () => {
    dirty.current = true;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => void saveNow().catch((e) => logFehler('Automatisch speichern', e)), 1200);
  };

  // ───────────── Ansicht (Zoom & Verschieben) ─────────────
  const view = useRef<View>({ k: 1, ox: 0, oy: 0 });
  const fitK = useRef(1);

  const applyView = (animate = false) => {
    const e = engineRef.current;
    if (!e) return;
    const v = view.current;
    e.el.style.transition = animate ? 'transform 220ms ease-out' : 'none';
    e.el.style.transform = `translate(${v.ox}px, ${v.oy}px) scale(${v.k})`;
    setZoomed(v.k > fitK.current * 1.05);
  };

  const fitView = (animate = false) => {
    const e = engineRef.current;
    const stage = stageRef.current;
    if (!e || !stage) return;
    const cw = e.w / e.scale;
    const ch = e.h / e.scale;
    const mg = margins();
    const k = Math.min((stage.clientWidth - mg.x * 2) / cw, (stage.clientHeight - mg.y * 2) / ch);
    fitK.current = k;
    view.current = { k, ox: (stage.clientWidth - cw * k) / 2, oy: (stage.clientHeight - ch * k) / 2 };
    applyView(animate);
  };

  /** Hält das Blatt im sichtbaren Bereich. */
  const clampView = () => {
    const e = engineRef.current!;
    const stage = stageRef.current!;
    const v = view.current;
    const sw = (e.w / e.scale) * v.k;
    const sh = (e.h / e.scale) * v.k;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    v.ox = sw <= W ? (W - sw) / 2 : Math.min(MARGIN * 4, Math.max(W - sw - MARGIN * 4, v.ox));
    v.oy = sh <= H ? (H - sh) / 2 : Math.min(MARGIN * 4, Math.max(H - sh - MARGIN * 4, v.oy));
  };

  // ───────────── Blatt anlegen oder laden ─────────────
  useEffect(() => {
    let cancelled = false;
    const stage = stageRef.current!;
    void (async () => {
      let meta: PictureMeta | undefined;
      let engine: PaintEngine;
      if (props.id) {
        meta = await getMeta(props.id);
        if (!meta || !canModify(meta)) {
          props.onHome();
          return;
        }
        const withTrace = !!meta.motifState && (meta.motifState.mode === 'nachzeichnen' || meta.motifState.konturStil === 'nachgezeichnet');
        engine = new PaintEngine(meta.width, meta.height, meta.scale, { trace: withTrace });
        const layers = await getLayers(meta.id);
        if (layers) await engine.load(layers.paint, layers.effects, layers.trace);
      } else if (props.motif && motivById(props.motif.motifId)) {
        const m = motivById(props.motif.motifId)!;
        const areaW = stage.clientWidth - margins().x * 2;
        const areaH = stage.clientHeight - margins().y * 2;
        const s = sheetSizeForAspect(areaW, areaH, m.w / m.h, window.devicePixelRatio || 1);
        const nz = props.motif.nachzeichnen;
        meta = createPicture({
          width: s.w,
          height: s.h,
          scale: s.scale,
          motifId: m.id,
          motifState: { mode: nz ? 'nachzeichnen' : 'ausmalen', konturStil: nz ? 'nachgezeichnet' : 'schwarz', coverage: {}, aktuelle: null, zuschnitt: true },
        });
        engine = new PaintEngine(s.w, s.h, s.scale, { trace: nz });
      } else {
        // Neues weißes Blatt im Format der Malfläche beim Start
        const areaW = stage.clientWidth - margins().x * 2;
        const areaH = stage.clientHeight - margins().y * 2;
        const s = sheetSizeFor(areaW, areaH, window.devicePixelRatio || 1);
        meta = createPicture({ width: s.w, height: s.h, scale: s.scale });
        engine = new PaintEngine(s.w, s.h, s.scale);
      }
      const motiv = motivFuer(meta);
      await ladeLinien(motiv);
      if (cancelled) {
        engine.dispose();
        return;
      }
      if (motiv && meta.motifState) {
        const rt = new MotifRuntime(motiv, engine.w, engine.h);
        const state = { ...meta.motifState };
        if (state.mode === 'nachzeichnen' && !state.aktuelle) state.aktuelle = rt.order[0] ?? null;
        const session = new MotifSession(engine, rt, state);
        session.onState = () => {
          setMotifMode(session.mode);
          scheduleSave();
        };
        session.onAllTraced = () => void switchToAusmalen();
        ton.setStimmung(motiv.themenwelt);
        sessionRef.current = session;
        setMotifMode(session.mode);
      }
      if (cancelled) {
        sessionRef.current?.dispose();
        engine.dispose();
        return;
      }
      metaRef.current = meta;
      engineRef.current = engine;
      engine.el.style.width = `${engine.w / engine.scale}px`;
      engine.el.style.height = `${engine.h / engine.scale}px`;
      stage.appendChild(engine.el);
      engine.onChange = () => {
        setHistory({ undo: engine.canUndo, redo: engine.canRedo });
        scheduleSave();
      };
      fitView();
      setReady(true);
    })();

    const ro = new ResizeObserver(() => fitView());
    ro.observe(stage);
    const onHide = () => {
      if (document.visibilityState === 'hidden') void saveNow();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      cancelled = true;
      ro.disconnect();
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      const engine = engineRef.current;
      const session = sessionRef.current;
      void saveNow().finally(() => {
        session?.dispose();
        engine?.dispose();
      });
    };
  }, [props.id]);

  // ───────────── Finger ─────────────
  useEffect(() => {
    const stage = stageRef.current!;
    const pointers = new Map<number, { x: number; y: number }>();
    let mode: 'idle' | 'draw' | 'fill' | 'gesture' = 'idle';
    let drawId = -1;
    let strokeStart = 0;
    let fillAt: { x: number; y: number; cx: number; cy: number } | null = null;
    let pinch: { dist: number; mid: { x: number; y: number }; k: number; ox: number; oy: number } | null = null;

    const toSheet = (cx: number, cy: number) => {
      const e = engineRef.current!;
      const r = e.el.getBoundingClientRect();
      return { x: ((cx - r.left) / r.width) * e.w, y: ((cy - r.top) / r.height) * e.h };
    };
    /** Fangradius fürs Nachzeichnen: etwa eine Fingerkuppe auf dem Bildschirm. */
    const reach = () => {
      const e = engineRef.current!;
      return (40 * e.w) / e.el.getBoundingClientRect().width;
    };
    const local = (cx: number, cy: number) => {
      const r = stage.getBoundingClientRect();
      return { x: cx - r.left, y: cy - r.top };
    };
    const twoFinger = () => {
      const [a, b] = [...pointers.values()];
      return { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    };

    const down = (ev: PointerEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      ev.preventDefault();
      stage.setPointerCapture(ev.pointerId);
      pointers.set(ev.pointerId, local(ev.clientX, ev.clientY));
      if (pointers.size === 1) {
        const p = toSheet(ev.clientX, ev.clientY);
        drawId = ev.pointerId;
        const session = sessionRef.current;
        if (toolRef.current === 'farbeimer' && session?.mode !== 'nachzeichnen') {
          mode = 'fill';
          fillAt = { ...p, cx: ev.clientX, cy: ev.clientY };
        } else {
          mode = 'draw';
          strokeStart = performance.now();
          if (session) session.begin(p.x, p.y, toolRef.current, farbeRef.current, reach());
          else engine.begin(p.x, p.y, toolRef.current, farbeRef.current);
          ton.effekt('stift');
        }
      } else if (pointers.size === 2) {
        if (mode === 'draw') {
          // Zweiter Finger kurz nach dem ersten: Das war kein Strich, sondern Zoomen.
          const session = sessionRef.current;
          const quick = performance.now() - strokeStart < 350;
          if (session) {
            if (quick) session.cancel();
            else session.end();
          } else if (engine.drawing) {
            if (quick) engine.cancel();
            else engine.end();
          }
        }
        fillAt = null;
        mode = 'gesture';
        const t = twoFinger();
        pinch = { ...t, k: view.current.k, ox: view.current.ox, oy: view.current.oy };
      }
    };

    const move = (ev: PointerEvent) => {
      if (!pointers.has(ev.pointerId)) return;
      pointers.set(ev.pointerId, local(ev.clientX, ev.clientY));
      const engine = engineRef.current;
      if (!engine) return;
      if (mode === 'draw' && ev.pointerId === drawId) {
        const events = ev.getCoalescedEvents?.() ?? [ev];
        for (const ce of events.length ? events : [ev]) {
          const p = toSheet(ce.clientX, ce.clientY);
          const session = sessionRef.current;
          if (session) session.move(p.x, p.y, reach());
          else engine.move(p.x, p.y);
        }
      } else if (mode === 'fill' && fillAt) {
        if (Math.hypot(ev.clientX - fillAt.cx, ev.clientY - fillAt.cy) > 24) fillAt = null;
      } else if (mode === 'gesture' && pinch && pointers.size >= 2) {
        const t = twoFinger();
        const k = Math.min(fitK.current * MAX_ZOOM, Math.max(fitK.current * 0.9, pinch.k * (t.dist / pinch.dist)));
        // Punkt unter der Fingermitte festhalten
        const sx = (pinch.mid.x - pinch.ox) / pinch.k;
        const sy = (pinch.mid.y - pinch.oy) / pinch.k;
        view.current = { k, ox: t.mid.x - sx * k, oy: t.mid.y - sy * k };
        clampView();
        applyView();
      }
    };

    const up = (ev: PointerEvent) => {
      if (!pointers.has(ev.pointerId)) return;
      pointers.delete(ev.pointerId);
      const engine = engineRef.current;
      if (!engine) return;
      if (mode === 'draw' && ev.pointerId === drawId) {
        const session = sessionRef.current;
        if (session) {
          if (ev.type === 'pointercancel') session.cancel();
          else session.end();
        } else if (ev.type === 'pointercancel') engine.cancel();
        else engine.end();
        mode = 'idle';
      } else if (mode === 'fill' && ev.pointerId === drawId) {
        if (fillAt && ev.type !== 'pointercancel') {
          const session = sessionRef.current;
          if (session) session.begin(fillAt.x, fillAt.y, 'farbeimer', farbeRef.current, 0);
          else engine.fill(fillAt.x, fillAt.y, farbeRef.current);
          ton.effekt('plopp');
        }
        fillAt = null;
        mode = 'idle';
      } else if (mode === 'gesture') {
        if (pointers.size < 2) pinch = null;
        if (pointers.size === 0) {
          mode = 'idle';
          if (view.current.k < fitK.current * 1.05) fitView(true);
        }
      }
    };

    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    return () => {
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', up);
    };
  }, []);

  // Beim Nachzeichnen gibt es nur Stifte und Pinsel
  useEffect(() => {
    if (motifMode === 'nachzeichnen' && !TRACE_TOOLS.includes(tool)) setTool('filzstift');
  }, [motifMode, tool]);

  const switchToAusmalen = async () => {
    const session = sessionRef.current;
    if (!session || session.mode !== 'nachzeichnen') return;
    setSwitching(true);
    ton.effekt('glitzer');
    await session.toAusmalen(toolRef.current, farbeRef.current);
    ton.effekt('stern');
    setSwitching(false);
    setHistory({ undo: false, redo: false });
    dirty.current = true;
    void saveNow();
  };

  const goHome = async () => {
    await saveNow();
    props.onHome();
  };

  const [finishing, setFinishing] = useState(false);
  const done = async () => {
    const meta = metaRef.current;
    if (!meta || finishing) return;
    setFinishing(true);
    try {
      dirty.current = true; // auch ein leeres Blatt wird als Bild gespeichert
      try {
        await saveNow();
      } catch (e) {
        // Zweiter Versuch, z. B. wenn Safari kurz keinen Canvas-Speicher hatte
        logFehler('Fertig: Speichern', e);
        dirty.current = true;
        await new Promise((r) => setTimeout(r, 300));
        await saveNow();
      }
      const ok = await finishPicture(meta.id);
      if (!ok) throw new Error('Bild nicht gefunden');
      props.onFinished(meta.id);
    } catch (e) {
      logFehler('Fertig', e);
      ton.effekt('boing', 0.2);
    } finally {
      setFinishing(false);
    }
  };

  return (
    <div class="studio">
      <div class="topbar">
        <button class="round-btn yellow" onClick={goHome} aria-label="Startseite">
          <HomeIcon />
        </button>
        <div class="topbar-group">
          <button class="round-btn soft" disabled={!history.undo} onClick={() => engineRef.current?.undo()} aria-label="Rückgängig">
            <UndoIcon />
          </button>
          <button class="round-btn soft" disabled={!history.redo} onClick={() => engineRef.current?.redo()} aria-label="Wiederherstellen">
            <RedoIcon />
          </button>
          {zoomed && (
            <button class="round-btn soft" onClick={() => fitView(true)} aria-label="Ganzes Bild">
              <FitIcon />
            </button>
          )}
        </div>
        {motifMode === 'nachzeichnen' ? (
          <button class="round-btn ausmalen" onClick={switchToAusmalen} disabled={!ready || switching} aria-label="Ausmalen">
            <AusmalenIcon />
          </button>
        ) : (
          <button class={`round-btn done ${finishing ? 'busy' : ''}`} onClick={done} disabled={!ready || switching} aria-label="Fertig">
            <DoneIcon size={52} />
          </button>
        )}
      </div>
      <div class="stage" ref={stageRef} />
      <div class="traybar">
        {paletteOpen && (
          <Palette
            farbe={farbe}
            onPick={(f) => {
              setFarbe(f);
              ton.effekt(sparkleLevel(f) > 100 || f.kind === 'along' ? 'glitzer' : 'pling', 0.7);
              if (tool === 'radiergummi') setTool('filzstift');
            }}
            onClose={() => {
              paletteClosedAt.current = performance.now();
              setPaletteOpen(false);
            }}
          />
        )}
        <ToolTray
          tools={motifMode === 'nachzeichnen' ? TRACE_TOOLS : undefined}
          tool={tool}
          farbe={farbe}
          paletteOpen={paletteOpen}
          onTool={(t) => {
            ton.effekt('klick');
            // Noch einmal auf das gewählte Werkzeug tippen öffnet die Farbwahl
            if (t === tool && t !== 'radiergummi') {
              // Gerade erst durch dasselbe Antippen geschlossen? Dann geschlossen lassen.
              if (performance.now() - paletteClosedAt.current > 400) setPaletteOpen((o) => !o);
              return;
            }
            setTool(t);
            setPaletteOpen(false);
          }}
          onFarbe={() => setPaletteOpen((o) => !o)}
        />
      </div>
    </div>
  );
}
