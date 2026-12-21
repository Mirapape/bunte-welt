# PWA statt nativer iPad-App, Bilder nur lokal auf dem Gerät

Die App wird als Progressive Web App gebaut, die vom Home-Bildschirm des iPads gestartet wird, und nicht als native SwiftUI/PencilKit-App. Es steht kein Mac zur Verfügung, ein Apple-Entwicklerkonto und der App Store wären für eine rein private App unverhältnismäßig, und Updates sollen ohne Kabel oder TestFlight ankommen. Alle Bilder bleiben ausschließlich im Browser-Speicher des iPads. Es gibt kein Backend, kein Konto und keine Synchronisation.

## Consequences

- Safari kann Website-Daten löschen, etwa wenn jemand „Verlauf und Websitedaten löschen“ tippt. Die exportierbare Sicherungskopie der Galerie ist deshalb eine Pflichtfunktion, und die Eltern werden regelmäßig daran erinnert.
- Die App muss immer vom Home-Bildschirm gestartet werden, weil installierte PWAs von Safari weniger aggressiv bereinigt werden.
- Die App wird statisch über **GitHub Pages** ausgeliefert (kostenlos, getrennt vom Vercel-Firmenteam). Die URL ist öffentlich erreichbar, Bilddaten verlassen das Gerät aber nie.
- Teilen, Speichern und Drucken laufen über das iPad-Teilen-Menü (Web Share API), nicht über native Schnittstellen.
