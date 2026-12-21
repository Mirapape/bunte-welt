import { useEffect, useRef, useState } from 'preact/hooks';
import { galleryView, type GalleryView, type PictureMeta } from '../domain/picture';
import { allMeta } from '../store/db';
import { duplicate, trashPicture } from '../store/pictures';
import { ton } from '../sound/audio';
import { crumple, pop } from './anim';
import { CopyIcon, HomeIcon, TrashIcon } from './icons';
import { Thumb } from './Thumb';

const LONG_PRESS_MS = 550;

export function Gallery(props: {
  onHome: () => void;
  onOpen: (meta: PictureMeta) => void;
  onTrash: () => void;
}) {
  const [view, setView] = useState<GalleryView | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const trashBtn = useRef<HTMLButtonElement>(null);

  const reload = async () => setView(galleryView(await allMeta()));
  useEffect(() => void reload(), []);

  /** Antippen öffnet, langes Drücken zeigt Kopieren und Löschen. */
  const pressHandlers = (meta: PictureMeta) => {
    let timer = 0;
    let long = false;
    let start = { x: 0, y: 0 };
    return {
      onPointerDown: (e: PointerEvent) => {
        long = false;
        start = { x: e.clientX, y: e.clientY };
        timer = window.setTimeout(() => {
          long = true;
          setMenuFor(meta.id);
        }, LONG_PRESS_MS);
      },
      onPointerMove: (e: PointerEvent) => {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) window.clearTimeout(timer);
      },
      onPointerUp: () => {
        window.clearTimeout(timer);
        if (!long && menuFor === null) props.onOpen(meta);
      },
      onPointerCancel: () => window.clearTimeout(timer),
      onContextMenu: (e: Event) => e.preventDefault(),
    };
  };

  const doTrash = async (id: string) => {
    setMenuFor(null);
    const el = document.querySelector<HTMLElement>(`[data-pic="${id}"]`);
    await trashPicture(id);
    ton.effekt('zerknoedeln');
    if (el) await crumple(el, trashBtn.current);
    await reload();
    if (trashBtn.current) pop(trashBtn.current);
  };

  const doCopy = async (id: string) => {
    setMenuFor(null);
    const copy = await duplicate(id);
    await reload();
    if (copy) {
      const el = document.querySelector<HTMLElement>(`[data-pic="${copy.id}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        pop(el);
      }
    }
  };

  const tile = (m: PictureMeta, started: boolean) => (
    <div class="tile-wrap" key={m.id}>
      <div class={`pic-tile ${menuFor === m.id ? 'menu-open' : ''}`} data-pic={m.id} {...pressHandlers(m)}>
        <Thumb meta={m} badge={started} />
      </div>
      {menuFor === m.id && (
        <div class="pic-menu">
          <button class="round-btn white" onClick={() => void doCopy(m.id)} aria-label="Kopieren">
            <CopyIcon />
          </button>
          <button class="round-btn white" onClick={() => void doTrash(m.id)} aria-label="Löschen">
            <TrashIcon />
          </button>
        </div>
      )}
    </div>
  );

  const empty = view && view.started.length === 0 && view.finished.length === 0;

  return (
    <div class="screen gallery" onPointerDown={(e) => {
      if (!(e.target as HTMLElement).closest('.pic-menu, .pic-tile')) setMenuFor(null);
    }}>
      <div class="topbar">
        <button class="round-btn yellow" onClick={props.onHome} aria-label="Startseite">
          <HomeIcon />
        </button>
        <div />
        <button class="round-btn white trash-btn" ref={trashBtn} onClick={props.onTrash} aria-label="Papierkorb">
          <TrashIcon size={44} />
          {view && view.trashed.length > 0 && <span class="count-dot" />}
        </button>
      </div>
      <div class="gallery-scroll">
        {view && view.started.length > 0 && (
          <div class="started-row">
            {view.started.map((m) => tile(m, true))}
          </div>
        )}
        {view && view.finished.length > 0 && <div class="wall">{view.finished.map((m) => tile(m, false))}</div>}
        {empty && <div class="empty-frame" aria-hidden="true" />}
      </div>
    </div>
  );
}
