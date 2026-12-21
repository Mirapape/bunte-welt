# Meine bunte Welt

Private Mal-App (PWA) für ein Kind auf dem iPad. Fachbegriffe: `CONTEXT.md`, Entscheidungen: `docs/adr/`, Anforderungen: `docs/briefing.md`.

## Entwickeln

```bash
npm install
npm run dev        # http://localhost:5173 (auch im WLAN erreichbar, z. B. vom iPad)
npm test           # Fachregeln, Farbeimer, Farben
npm run build      # Typprüfung + Produktions-Build nach dist/
```

## Aufbau

- `src/domain/` – Fachregeln (Bild, fertig/angefangen, Kopie, Papierkorb, Sicherung)
- `src/paint/` – Mal-Engine (Striche, Farbeimer, Rückgängig, Funkeln), Farben, Muster
- `src/store/` – Speicherung im Browser (IndexedDB) und Sicherungskopie (ZIP)
- `src/ui/` – Bildschirme (Start, Malstudio, Galerie, Papierkorb, Bilderrahmen, Elternbereich)
