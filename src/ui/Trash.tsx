import { useEffect, useState } from 'preact/hooks';
import { galleryView, type PictureMeta } from '../domain/picture';
import { allMeta } from '../store/db';
import { restorePicture } from '../store/pictures';
import { ton } from '../sound/audio';
import { uncrumple } from './anim';
import { BackIcon, BallIcon } from './icons';
import { Thumb } from './Thumb';

/** Papierkorb: Das Kind holt Bilder selbst zurück (Entknödeln). */
export function Trash(props: { onBack: () => void }) {
  const [items, setItems] = useState<PictureMeta[] | null>(null);
  const reload = async () => setItems(galleryView(await allMeta()).trashed);
  useEffect(() => void reload(), []);

  const bringBack = async (id: string, el: HTMLElement) => {
    await restorePicture(id);
    ton.effekt('entknoedeln');
    await uncrumple(el);
    await reload();
  };

  return (
    <div class="screen trash">
      <div class="topbar">
        <button class="round-btn yellow" onClick={props.onBack} aria-label="Zurück zur Galerie">
          <BackIcon />
        </button>
        <div />
        <div />
      </div>
      <div class="trash-grid">
        {items?.map((m) => (
          <button
            key={m.id}
            class="crumpled"
            onClick={(e) => void bringBack(m.id, e.currentTarget as HTMLElement)}
            aria-label="Zurückholen"
          >
            <Thumb meta={m} />
            <div class="wrinkles" />
          </button>
        ))}
        {items && items.length === 0 && (
          <div class="trash-empty" aria-hidden="true">
            <BallIcon size={120} />
          </div>
        )}
      </div>
    </div>
  );
}
