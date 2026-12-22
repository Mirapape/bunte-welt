# Briefing: Meine bunte Welt (überarbeitet nach Grilling-Session, 21.12.2026)

Fachbegriffe sind in `CONTEXT.md` definiert, Architekturentscheidungen in `docs/adr/`. Dieses Dokument ersetzt das ursprüngliche Briefing „Meine bunte Malwelt“.

## Grundsätze

- Private Mal-App für **genau ein Kind**, ab ca. 5 Jahren, auf dem iPad.
- **PWA** auf **GitHub Pages**, vom Home-Bildschirm gestartet, offline nutzbar, keine Konten, kein Backend, kein Tracking (ADR 0001).
- Alle Farben, Motive und Werkzeuge sind sofort verfügbar. Keine Werbung, keine Zeitlimits, keine Bewertungen, keine Fehleranzeigen.
- Kaum Text, alles über große Bildsymbole bedienbar.
- **Auslieferung als Ganzes**: Das Kind testet erst die vollständige Version. Die Phasen unten sind nur die interne Bauplan-Reihenfolge.

## Visueller Stil

Die Referenz-Screenshots (Ausmal-App auf dem iPhone, 21.12.2026) dienen nur als Inspiration für Prinzipien. Die Illustrationen, Figuren und das Gesamtbild werden eigenständig gestaltet.

- Weißes Blatt als große Karte mit stark abgerundeten Ecken, viel Weißraum.
- Werkzeuge als **gegenständliche, plastische Malutensilien** (Radiergummi, Buntstift, Farbeimer, Pinsel, Stift) in einer cremefarbenen, abgerundeten Ablage mit goldgelbem Rand. Das aktive Werkzeug ist leicht eingefärbt hinterlegt.
- Farb- und Musterauswahl als Raster großer, abgerundeter Kacheln in einer Sprechblase über der Werkzeugablage.
- Navigation über runde Symbol-Knöpfe (gelber Zurück-Knopf, X zum Schließen), kein Text.
- Motive: dicke, runde Konturen, große glänzende Kulleraugen, freundliches Lächeln.
- Materialien sind sichtbar unterscheidbar: Buntstift mit wachsiger, leicht rauer Kante, Filzstift glatt, Glitzer mit Funkelkörnern, Muster gleichmäßig gekachelt.
- Nachzeichnen: Nicht nachgezeichnete Konturen sind hellgrau, die aktuelle Kontur ist gestrichelt, beim Malen sprühen kleine bunte Sternchen am Finger.
- Eine animierte **Zeige-Hand** macht ohne Worte vor, was zu tun ist (z. B. die gestrichelte Linie entlangfahren).
- Feste Details eines Motivs (Augen, Nase, Mund) sind schon vorgedruckt und werden weder nachgezeichnet noch übermalt.

## Startseite und Galerie

- Startseite: Kachel „Weißes Blatt“, drei Themenwelten, „Meine Galerie“, kleines Zahnrad für den Elternbereich.
- Die App startet immer auf der Startseite. Ein großes Haus-Symbol führt von überall dorthin zurück.
- Themenwelt: **Raster** mit großen Bildkacheln aller Motive auf einen Blick (kein Wischen zwischen Motiven). Antippen öffnet die Wahl Nachzeichnen oder Ausmalen.
- Galerie: oben eine Reihe „Weitermalen“ (angefangene Bilder, mit Pinsel-Markierung), darunter die Bilderwand der fertigen Bilder, jeweils das neueste zuerst. Unten der Papierkorb.
- Automatisches Speichern, es gibt kein „Speichern?“.

## Bild-Lebenszyklus

- Jeder Start (Motiv antippen oder weißes Blatt) erzeugt ein **neues Bild**. Es wird nie etwas überschrieben.
- Angefangenes Bild: kann direkt weitergemalt werden.
- „Fertig“ ⇒ **fertiges Bild**, das geschützt ist. Wer weitermalen will, malt automatisch auf einer **Kopie**.
- Das Kind kann Bilder selbst kopieren.
- **Löschen ohne Rückfrage**: Das Bild wird zerknödelt und fliegt in den Papierkorb. Das Kind kann es selbst zurückholen (Entknödel-Animation).
- Endgültig gelöscht wird nur im Elternbereich, nie automatisch.

## Malmodi

- **Nachzeichnen**: graue Konturen, die Farbe rastet auf der Kontur ein. Ein Pinsel-Knopf wechselt jederzeit zum Ausmalen. Beim Wechsel wird jede Kontur einzeln geprüft: Eine weitgehend nachgezeichnete bleibt mit ihren Lücken, eine kaum nachgezeichnete (Startwert: < ca. 50 %, wird beim Ausprobieren eingestellt) wird animiert **ergänzt**, in der aktuellen Stiftfarbe.
- **Ausmalen**: Die Flächen kommen immer aus dem Motiv. Farbe bleibt immer in ihrer Fläche und übermalt nie Konturen.
- Geführtes Nachzeichnen mit Ausweg: Die **aktuelle Kontur** ist gestrichelt (Reihenfolge vom Großen zum Kleinen), fertige Konturen sind bunt, die übrigen hellgrau. Fängt das Kind woanders an, wird diese Kontur zur aktuellen. Jede fertige Kontur gibt einen Sternchen-Funken. Die Zeige-Hand erscheint erst, wenn ein paar Sekunden nichts passiert.
- Beim Nachzeichnen zeigt die Ablage nur Buntstift, Filzstift und Pinsel. Farbeimer und Radiergummi kommen beim Ausmalen dazu.
- Nach dem Antippen eines Motivs gibt es zwei Bildknöpfe: Nachzeichnen (Finger auf gestrichelter Linie) oder direkt Ausmalen (Pinsel).
- **Freies Malen**: weißes Blatt im Bildschirmformat (hoch/quer) zum Zeitpunkt des Starts, in voller Geräteauflösung (auf dem iPad 2 Blattpixel pro Bildschirmpunkt, höchstens ca. 4,8 Mio. Pixel wegen der Canvas-Speichergrenzen von Safari). Beim starken Hineinzoomen wird es daher leicht weich.
- Motive haben ein festes Seitenverhältnis.
- Bedienung mit dem **Finger**. Zoomen und Verschieben mit zwei Fingern, ein Knopf „ganzes Bild zeigen“. Hoch- und Querformat werden unterstützt.

## Werkzeuge und Farben

- **Werkzeuge** (5): Buntstift (dünn, wachsige Kante), Filzstift (dick, glatt), Pinsel, Farbeimer, Radiergummi. Die Werkzeuge nehmen in der Ablage sichtbar die gewählte Farbe an (Herzchen-Buntstift, Glitzer-Eimer …). Eine große Farbkachel zeigt die aktuelle Farbe und öffnet das Raster. Genau drei feste Strichstärken, kein Schieberegler. Rückgängig und Wiederherstellen.
- **Farbarten**: normal (≥ 60 Farben inkl. Pastell und Neon, plus Farbrad), Metallic (Gold, Silber, Bronze, Roségold), Glitzer (in allen Farben), Regenbogen, Verlauf, Muster.
- **Jedes Werkzeug funktioniert mit jeder Farbe.**
- **Muster** zum Start (12): Herzen, Sterne, Blumen, Punkte, Schuppen, Streifen, Schmetterlinge, Pfoten, Konfetti, Monde, Wellen, Karos. Erweiterbar auf 40+.
- **Glitzer funkelt und Regenbogen schimmert animiert**, beim Malen, in der Galerie und in der Erlebniswelt.
- Palette mit großen Reitern pro Farbart.

## Themenwelten, Motive, Erlebniswelten

Stil: schlicht, kindlich, runde Ecken, als SVG gezeichnet. Das Motiv-Format soll leicht austauschbar und erweiterbar sein.

| 🚀 Weltraum | 🐠 Unterwasserwelt | 🦄 Fantasiewelt |
|---|---|---|
| Rakete (Flamme flackert) | Fisch (Schwanzflosse wedelt) | Einhorn (Mähne weht, blinzelt) |
| Astronautin (winkt) | Oktopus (Arme wellen) | Drache (Flügel schlagen) |
| ISS (Solarpaneele schwenken, Lichter blinken) | Schildkröte (Flossen paddeln) | Fee (Flügel flattern) |
| Planet mit Ring (dreht sich) | Seepferdchen (Schwanz ringelt) | Schloss (Fahnen wehen) |
| Ufo (Lichter blinken) | Qualle (pulsiert) | Regenbogen-Wolke (lächelt, regnet Glitzer) |

Erlebniswelten: Sternenhimmel mit Planeten, Riff mit Blasen und Seegras, Zauberwald mit Regenbogen, Blumenwiese (neutral) und Bilderrahmen (ohne Welt).

- Jedes Motiv hat eine vorausgewählte Erlebniswelt. Bei freien Bildern wählt das Kind selbst. Die Welt lässt sich jederzeit wechseln, auch „Schaf auf dem Mond“.
- **Bewegliche Teile**: Flächengruppen eines Motivs, die sich bewegen. Die Farben des Kindes darauf bewegen sich mit.
- Freie Bilder bewegen sich als Ganzes, passend zur Welt (schwebend, schaukelnd, hüpfend).
- **Antippen**: Das Bild macht ein Geräusch und einen kleinen Hüpfer, Dinge in der Welt reagieren.

## Ton

- Hintergrundmusik beim Malen (passend zur Themenwelt, beim freien Malen allgemein) und in der Erlebniswelt.
- Klangkulisse pro Erlebniswelt und Effektgeräusche (Stift, Pling, Glitzer-Klingeln, Zerknödeln, Tada).
- Alle Klänge werden in der App selbst erzeugt (Web Audio): offline, ohne fremde Dateien und ohne Lizenzfragen. Statt CC0-Dateien, damit nichts heruntergeladen werden muss.
- Ein Lautsprecher-Knopf für das Kind (alles stumm). Im Elternbereich lassen sich Musik, Klangkulisse und Effekte einzeln schalten.

## Elternbereich

- Eltern-Tor: Zahnrad 3 Sekunden gedrückt halten, dann eine einfache Rechenaufgabe.
- Inhalt: Sicherungskopie exportieren und importieren (enthält Galerie und Papierkorb), Erinnerung an die Sicherung (alle 2 Wochen), Papierkorb endgültig leeren, PNG speichern, teilen und drucken (mit Erlebniswelt als Standbild oder ohne), Ton-Schalter.

## Interne Bauphasen

1. Malstudio: freies Malen, Werkzeuge, alle Farbarten, Speichern, Galerie, Papierkorb, Elternbereich und Sicherungskopie, PWA.
2. Motive: Nachzeichnen mit Ergänzen, Ausmalen mit Flächen, 15 Motive.
3. Erlebniswelten: Welten, bewegliche Teile, Antippen, Ton, Export.
4. Feinschliff, dann Übergabe an das Kind.

## Später (nicht in der ersten Version)

- Apple-Pencil-Unterstützung (Druckstärke, Handballenerkennung).
- Mitwachsendes Blatt beim freien Malen (die Speicherung jetzt schon darauf vorbereiten).
- Weitere Themenwelten (Wilde Tiere, Insekten, Zirkus, Buchstaben, Zahlen, Dinosaurier …), mehr Muster. Bis dahin stehen sie als verschlossene Kacheln (Vorhängeschloss) auf der Startseite; Antippen lässt sie nur wackeln. Der Bauernhof ist schon offen (7 Tiere); fertige Tiere hüpfen vorerst auf der Blumenwiese, eine eigene Bauernhof-Erlebniswelt mit Scheune fehlt noch.
- Eigene Papierzeichnungen per Foto in Motive umwandeln.
