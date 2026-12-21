import { useEffect, useRef, useState } from 'preact/hooks';
import { galleryView, type PictureMeta } from '../domain/picture';
import { createBackup, deliverFile, importBackup, markBackupDone } from '../store/backup';
import { allMeta, deleteForever, getSetting } from '../store/db';
import { ton, type TonEinstellungen } from '../sound/audio';
import { exportPng, printBlob } from '../welt/export';
import { fehlerLeeren, fehlerListe, type Fehler } from '../store/log';
import { Thumb } from './Thumb';

/** Eltern-Tor, Stufe 2: einfache Rechenaufgabe. */
export function ParentGate(props: { onPass: () => void; onCancel: () => void }) {
  const make = () => {
    const a = 3 + Math.floor(Math.random() * 7);
    const b = 3 + Math.floor(Math.random() * 7);
    return { a, b };
  };
  const [task, setTask] = useState(make);
  const [input, setInput] = useState('');
  const [shake, setShake] = useState(false);

  const press = (d: string) => {
    const next = (input + d).slice(0, 2);
    setInput(next);
    const want = String(task.a + task.b);
    if (next.length >= want.length) {
      if (next === want) props.onPass();
      else {
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setInput('');
          setTask(make());
        }, 450);
      }
    }
  };

  return (
    <div class="gate-backdrop">
      <div class={`gate ${shake ? 'shake' : ''}`}>
        <p class="gate-title">Für Eltern</p>
        <p class="gate-task">
          {task.a} + {task.b} = <span class="gate-input">{input || '?'}</span>
        </p>
        <div class="gate-pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
            <button key={d} onClick={() => press(d)}>
              {d}
            </button>
          ))}
        </div>
        <button class="text-btn" onClick={props.onCancel}>
          Abbrechen
        </button>
      </div>
    </div>
  );
}

function formatDate(ts: number | null | undefined) {
  if (!ts) return 'noch nie';
  return new Date(ts).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Elternbereich: Sicherungskopie, Papierkorb endgültig leeren. */
export function Parents(props: { onClose: () => void }) {
  const [lastBackup, setLastBackup] = useState<number | null>(null);
  const [trashed, setTrashed] = useState<PictureMeta[]>([]);
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [bilder, setBilder] = useState<PictureMeta[]>([]);
  const [gewaehlt, setGewaehlt] = useState<PictureMeta | null>(null);
  const [mitWelt, setMitWelt] = useState(true);
  const [fehler, setFehler] = useState<Fehler[]>([]);
  const [einst, setEinst] = useState<TonEinstellungen>(ton.einstellungen);
  const fileInput = useRef<HTMLInputElement>(null);

  const reload = async () => {
    const all = await allMeta();
    const v = galleryView(all);
    setTrashed(v.trashed);
    setBilder([...v.finished, ...v.started]);
    setFehler(await fehlerListe());
    setCount(v.started.length + v.finished.length);
    setLastBackup((await getSetting<number>('lastBackupAt')) ?? null);
  };
  useEffect(() => {
    void reload();
    void navigator.storage?.persisted?.().then(setPersisted);
  }, []);

  const doBackup = async () => {
    setBusy('backup');
    setMsg(null);
    try {
      const file = await createBackup();
      const res = await deliverFile(file);
      if (res === 'cancelled') setMsg('Die Sicherungskopie wurde nicht gespeichert.');
      else {
        await markBackupDone();
        setMsg(`Sicherungskopie „${file.name}“ erstellt (${(file.size / 1024 / 1024).toFixed(1)} MB). Am besten in „Dateien“ oder iCloud ablegen.`);
      }
      await reload();
    } catch (e) {
      setMsg(`Das hat nicht geklappt: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  const doImport = async (file: File | undefined) => {
    if (!file) return;
    setBusy('import');
    setMsg(null);
    try {
      const r = await importBackup(file);
      setMsg(`Eingespielt: ${r.added} neue Bilder, ${r.updated} aktualisiert, ${r.skipped} unverändert.`);
      await reload();
    } catch (e) {
      setMsg(`Das hat nicht geklappt: ${(e as Error).message}`);
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const png = async (aktion: 'teilen' | 'drucken') => {
    if (!gewaehlt) return;
    setBusy(aktion);
    setMsg(null);
    try {
      const blob = await exportPng(gewaehlt, mitWelt);
      const datum = new Date(gewaehlt.updatedAt).toISOString().slice(0, 10);
      if (aktion === 'drucken') printBlob(blob);
      else {
        const file = new File([blob], `bild-${datum}.png`, { type: 'image/png' });
        const res = await deliverFile(file);
        if (res !== 'cancelled') setMsg('Das Bild wurde weitergegeben.');
      }
    } catch (e) {
      setMsg(`Das hat nicht geklappt: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  const setTon = (key: keyof TonEinstellungen, value: boolean) => {
    const next = { ...einst, [key]: value };
    setEinst(next);
    void ton.setEinstellungen(next);
  };

  const removeOne = async (id: string) => {
    await deleteForever(id);
    await reload();
  };

  const emptyTrash = async () => {
    for (const m of trashed) await deleteForever(m.id);
    setConfirmEmpty(false);
    setMsg('Der Papierkorb ist leer.');
    await reload();
  };

  return (
    <div class="screen parents">
      <div class="parents-head">
        <h1>Elternbereich</h1>
        <button class="text-btn strong" onClick={props.onClose}>
          Schließen
        </button>
      </div>

      {msg && <p class="parents-msg">{msg}</p>}

      <section>
        <h2>Sicherungskopie</h2>
        <p>
          Die Bilder liegen nur auf diesem iPad. Wenn die Website-Daten von Safari gelöscht werden, sind sie weg. Die
          Sicherungskopie enthält alle {count} Bilder und den Papierkorb.
        </p>
        <p class="muted">Letzte Sicherung: {formatDate(lastBackup)}</p>
        <div class="btn-row">
          <button class="pill" disabled={busy !== null} onClick={() => void doBackup()}>
            {busy === 'backup' ? 'Wird erstellt …' : 'Sicherungskopie erstellen'}
          </button>
          <button class="pill secondary" disabled={busy !== null} onClick={() => fileInput.current?.click()}>
            {busy === 'import' ? 'Wird eingespielt …' : 'Sicherungskopie einspielen'}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".zip,application/zip"
            hidden
            onChange={(e) => void doImport((e.currentTarget as HTMLInputElement).files?.[0])}
          />
        </div>
        <p class="muted">
          Beim Einspielen gehen keine Bilder verloren: Vorhandene Bilder werden nur durch neuere Stände ersetzt.
        </p>
      </section>

      <section>
        <h2>Bild speichern, teilen oder drucken</h2>
        {bilder.length === 0 ? (
          <p class="muted">Noch keine Bilder in der Galerie.</p>
        ) : (
          <>
            <p>Ein Bild antippen, dann wählen, ob es mit Erlebniswelt (als Standbild) oder ohne Welt gespeichert wird.</p>
            <div class="parents-export">
              {bilder.map((m) => (
                <button key={m.id} class={`parents-export-item ${gewaehlt?.id === m.id ? 'chosen' : ''}`} onClick={() => setGewaehlt(m)}>
                  <Thumb meta={m} />
                </button>
              ))}
            </div>
            {gewaehlt && (
              <div class="btn-row">
                <label class="switch-row">
                  <input type="checkbox" checked={mitWelt} onChange={(e) => setMitWelt((e.currentTarget as HTMLInputElement).checked)} />
                  mit Erlebniswelt
                </label>
                <button class="pill" disabled={busy !== null} onClick={() => void png('teilen')}>
                  {busy === 'teilen' ? 'Wird vorbereitet …' : 'Speichern oder teilen'}
                </button>
                <button class="pill secondary" disabled={busy !== null} onClick={() => void png('drucken')}>
                  {busy === 'drucken' ? 'Wird vorbereitet …' : 'Drucken'}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <section>
        <h2>Ton</h2>
        <p class="muted">Das Kind kann mit dem Lautsprecher-Knopf alles stumm schalten. Hier lassen sich die Teile einzeln abschalten.</p>
        {(
          [
            ['musik', 'Hintergrundmusik'],
            ['kulisse', 'Klangkulisse der Erlebniswelten'],
            ['effekte', 'Effektgeräusche'],
          ] as const
        ).map(([key, label]) => (
          <label class="switch-row" key={key}>
            <input type="checkbox" checked={einst[key]} onChange={(e) => setTon(key, (e.currentTarget as HTMLInputElement).checked)} />
            {label}
          </label>
        ))}
      </section>

      <section>
        <h2>Papierkorb</h2>
        {trashed.length === 0 ? (
          <p class="muted">Der Papierkorb ist leer.</p>
        ) : (
          <>
            <p>
              {trashed.length} {trashed.length === 1 ? 'Bild liegt' : 'Bilder liegen'} im Papierkorb. Das Kind kann sie selbst
              zurückholen. Endgültig löschen geht nur hier.
            </p>
            <div class="parents-trash">
              {trashed.map((m) => (
                <div class="parents-trash-item" key={m.id}>
                  <Thumb meta={m} />
                  <button class="text-btn danger" onClick={() => void removeOne(m.id)}>
                    Endgültig löschen
                  </button>
                </div>
              ))}
            </div>
            <div class="btn-row">
              {!confirmEmpty ? (
                <button class="pill danger" onClick={() => setConfirmEmpty(true)}>
                  Papierkorb leeren
                </button>
              ) : (
                <>
                  <button class="pill danger" onClick={() => void emptyTrash()}>
                    Ja, {trashed.length} {trashed.length === 1 ? 'Bild' : 'Bilder'} endgültig löschen
                  </button>
                  <button class="pill secondary" onClick={() => setConfirmEmpty(false)}>
                    Abbrechen
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </section>

      {fehler.length > 0 && (
        <section>
          <h2>Fehlerprotokoll</h2>
          <p class="muted">Technische Meldungen der App. Hilfreich, wenn etwas nicht klappt.</p>
          <pre class="fehler">
            {fehler
              .map((f) => `${new Date(f.at).toLocaleString('de-DE')} · ${f.wo}\n${f.text}`)
              .join('\n\n')}
          </pre>
          <div class="btn-row">
            <button
              class="pill secondary"
              onClick={() => void navigator.clipboard?.writeText(fehler.map((f) => `${new Date(f.at).toISOString()} ${f.wo}: ${f.text}`).join('\n\n') + '\n\n' + navigator.userAgent)}
            >
              Kopieren
            </button>
            <button
              class="pill secondary"
              onClick={() => {
                void fehlerLeeren();
                setFehler([]);
              }}
            >
              Leeren
            </button>
          </div>
        </section>
      )}

      <section>
        <h2>Hinweise</h2>
        <ul>
          <li>Die App immer über das Symbol auf dem Home-Bildschirm öffnen, nicht in Safari.</li>
          <li>
            Dauerhafter Speicher:{' '}
            {persisted === null ? 'unbekannt' : persisted ? 'von Safari zugesichert' : 'nicht zugesichert – Sicherungskopien sind besonders wichtig'}
            .
          </li>
          <li>An die Sicherungskopie erinnert ein roter Punkt am Zahnrad (alle 14 Tage).</li>
        </ul>
      </section>
    </div>
  );
}
