import { useEffect, useState } from 'preact/hooks';
import type { PictureMeta } from '../domain/picture';
import { getThumb } from '../store/db';
import { BrushBadge } from './icons';

/** Vorschaubild eines Bildes mit Funkeln (und Pinsel-Markierung bei angefangenen Bildern). */
export function Thumb(props: { meta: PictureMeta; badge?: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const { meta } = props;
  useEffect(() => {
    let u: string | null = null;
    let alive = true;
    void getThumb(meta.id).then((b) => {
      if (!alive || !b) return;
      u = URL.createObjectURL(b);
      setUrl(u);
    });
    return () => {
      alive = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [meta.id, meta.updatedAt]);

  return (
    <div class="thumb" style={{ aspectRatio: `${meta.width} / ${meta.height}` }}>
      {url && <img src={url} alt="" draggable={false} />}
      {meta.sparkles.map(([x, y], i) => (
        <span
          key={i}
          class="twinkle"
          style={{ left: `${x * 100}%`, top: `${y * 100}%`, animationDelay: `${(i * 0.37) % 2.4}s` }}
        />
      ))}
      {props.badge && (
        <span class="badge">
          <BrushBadge />
        </span>
      )}
    </div>
  );
}
