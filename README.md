# 🌙 Lunarversum – Portal

Startseite von **lunarversum.de** mit Kacheln für alle Projekte. Reines HTML/CSS – kein Server-Code.

| Datei | Inhalt |
|---|---|
| `index.html` | Startseite mit den Kacheln |
| `ueber.html` | „Über mich“ und Kontakt |
| `impressum.html`, `datenschutz.html` | Rechtstexte (gelten auch für bot.lunarversum.de) |
| `style.css` | Design (Farben ganz oben) |
| `status.js` | Live-Status des Discord-Bots auf der Kachel |

## Ändern & veröffentlichen
1. Datei bearbeiten (z. B. mit dem Editor oder VS Code), im Browser per Doppelklick auf `index.html` ansehen.
2. In GitHub Desktop committen und pushen.
3. Nach spätestens **5 Minuten** ist die Änderung auf lunarversum.de online (der Server holt sie automatisch).

## Neues Projekt hinzufügen
In `index.html` eine „Bald verfügbar“-Kachel durch diese Vorlage ersetzen:
```html
<a class="kachel drittel" href="https://NAME.lunarversum.de">
  <div><h2>Projektname <span class="pfeil">→</span></h2><p>Kurze Beschreibung.</p></div>
  <div class="links"><span>Link 1</span><span>Link 2</span></div>
</a>
```
Größen: `gross` (7/12 Breite), `mittel` (5/12), `drittel` (4/12) – pro Reihe sollten sie zusammen 12 ergeben.

> Dieses Repository ist öffentlich (die Webseite ist ja auch öffentlich). Hier gehören **keine** Passwörter oder Tokens hinein.
