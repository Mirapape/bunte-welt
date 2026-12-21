import { useEffect, useState } from 'preact/hooks';
import { ton } from '../sound/audio';
import { backupDue, galleryView } from '../domain/picture';
import { allMeta, getSetting, requestPersistence } from '../store/db';
import { Gallery } from './Gallery';
import { ParentGate, Parents } from './Parents';
import { Start } from './Start';
import type { ThemenweltId } from '../motive';
import { Studio, type NewMotif } from './Studio';
import { ThemenweltScreen } from './Themenwelt';
import { Trash } from './Trash';
import { Welt } from './Welt';

type Screen =
  | { name: 'start' }
  | { name: 'studio'; id: string | null; key: number; motif?: NewMotif; from?: ThemenweltId }
  | { name: 'themenwelt'; id: ThemenweltId }
  | { name: 'framed'; id: string; celebrate: boolean }
  | { name: 'gallery' }
  | { name: 'trash' }
  | { name: 'parents' };

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'start' });
  const [gate, setGate] = useState(false);
  const [reminder, setReminder] = useState(false);

  useEffect(() => void requestPersistence(), []);

  useEffect(() => {
    if (screen.name !== 'start') return;
    void (async () => {
      const v = galleryView(await allMeta());
      const last = (await getSetting<number>('lastBackupAt')) ?? null;
      setReminder(backupDue(last, v.started.length + v.finished.length + v.trashed.length));
    })();
  }, [screen.name]);

  // Musik: auf Startseite, Galerie und beim freien Malen allgemein; Studio und Welt stellen selbst um
  useEffect(() => {
    if (screen.name === 'themenwelt') ton.setStimmung(screen.id);
    else if (screen.name !== 'framed' && !(screen.name === 'studio' && (screen.motif || screen.id))) ton.setStimmung('frei');
    if (screen.name !== 'framed') ton.setKulisse(null);
  }, [screen]);

  const go = (s: Screen) => setScreen(s);
  const home = () => go({ name: 'start' });

  return (
    <div class="app">
      {screen.name === 'start' && (
        <Start
          onBlank={() => go({ name: 'studio', id: null, key: Date.now() })}
          onThemenwelt={(id) => go({ name: 'themenwelt', id })}
          onGallery={() => go({ name: 'gallery' })}
          onParents={() => setGate(true)}
          backupDue={reminder}
        />
      )}
      {screen.name === 'studio' && (
        <Studio
          key={`${screen.id ?? 'neu'}-${screen.key}`}
          id={screen.id}
          motif={screen.motif}
          onHome={home}
          onFinished={(id) => go({ name: 'framed', id, celebrate: true })}
        />
      )}
      {screen.name === 'themenwelt' && (
        <ThemenweltScreen
          id={screen.id}
          onBack={home}
          onStart={(motifId, nachzeichnen) =>
            go({ name: 'studio', id: null, key: Date.now(), motif: { motifId, nachzeichnen }, from: screen.id })
          }
        />
      )}
      {screen.name === 'framed' && (
        <Welt
          key={screen.id}
          id={screen.id}
          celebrate={screen.celebrate}
          onBack={() => go({ name: 'gallery' })}
          onPaint={(id) => go({ name: 'studio', id, key: Date.now() })}
        />
      )}
      {screen.name === 'gallery' && (
        <Gallery
          onHome={home}
          onTrash={() => go({ name: 'trash' })}
          onOpen={(m) =>
            m.state === 'fertig'
              ? go({ name: 'framed', id: m.id, celebrate: false })
              : go({ name: 'studio', id: m.id, key: Date.now() })
          }
        />
      )}
      {screen.name === 'trash' && <Trash onBack={() => go({ name: 'gallery' })} />}
      {screen.name === 'parents' && <Parents onClose={home} />}
      {gate && (
        <ParentGate
          onPass={() => {
            setGate(false);
            go({ name: 'parents' });
          }}
          onCancel={() => setGate(false)}
        />
      )}
    </div>
  );
}
