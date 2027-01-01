# 🌙 Lunarversum – Community- und Gaming-Portal

**Stand 01.01.2027** · Das Twitch-Profil erklärt den gemeinsamen Titelshop, LunarCoins und das Mondrätsel. Der Shop und die Kontoverwaltung laufen im Discord-Dashboard. Das Portal speichert keine Käufe oder Spielstände. Die Twitch-Seite und der Datenschutz erläutern die direkte KI-Ansprache und das Löschen des Gesprächskontexts ab Twitch 1.13.00.

[Lunarversum.de](https://lunarversum.de) verbindet den Discord-Bot **fuechslein**, Twitch, Community-News und WoW-Forever-Guides. Das Portal besteht aus statischem HTML, CSS, JavaScript und JSON. Es benötigt keinen Build-Schritt. Für Live-Inhalte fragt der Browser den separaten Webserver auf [bot.lunarversum.de](https://bot.lunarversum.de) ab.

[Twitch → Mein Profil](twitch.html#konto) führt zur freiwilligen Kontoverknüpfung auf `bot.lunarversum.de/dashboard/profil`. Discord-Bot 1.07.00 übernimmt Anmeldung, Bestätigung und Trennung. Twitch-Bot 1.10.00 meldet Live-Chat-Aktivität und Spielaktionen über die lokale Schnittstelle. Der Portalcode erhält keine OAuth-Tokens, IDs oder Kontostände. Vor der Veröffentlichung den Profilzugang im Discord-Dashboard bereitstellen und die OAuth-Rückleitung gemäß Discord-Serveranleitung konfigurieren. Die Hinweise in [Datenschutz](datenschutz.html#twitch-konto) und die Spielregeln bei Änderungen mitprüfen.

**Entwicklungsstand vom 26.12.2026** – 42 HTML-Seiten, 23 Boss-Guides und 426 statische Sucheinträge. Der Git-Verlauf auf `main` dokumentiert den Stand des Portals. Die Versionsnummer auf [Neu bei fuechslein](neu.html) gehört zum Bot. Auf der WoW-Seite sind Addons als Ausblick gekennzeichnet.

## Lokal ansehen

Im Stammverzeichnis dieses Repositories unter Windows mit installiertem Python starten.

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

[Startseite öffnen](http://127.0.0.1:8000/) und den Server später mit Strg+C beenden. Unter Linux kann `python3` anstelle von `py` verwendet werden. Über HTTP funktionieren auch Pfade ab der Domainwurzel und das Nachladen des Suchindex.

Die Skripte verwenden die produktive Bot-Adresse. Bei lokaler Vorschau können die CORS-Regeln der API den Zugriff einschränken. Bei fehlenden Live-Daten zuerst die Browserkonsole und den Netzwerk-Tab prüfen. Für reproduzierbare Tests lokale Beispielantworten verwenden.

## Seiten und Funktionen

| Einstieg | Inhalt |
|---|---|
| [Startseite](index.html) | Projektkacheln, Discord-Einladung, Bot- und Twitch-Status, aktuelle Beiträge und Community-Links |
| [Bot-Anleitung](bot-anleitung.html) | Einladung, Rechte, Rollenreihenfolge, Einrichtung, Modulpakete und Dashboard |
| [News](news.html) · [Bot-Updates](neu.html) | Redaktionelle Meldungen und die getrennte Änderungshistorie von fuechslein |
| [Twitch](twitch.html) | Kanalempfehlungen, Filter „Nur live“ und Player, der erst nach einem Klick geladen wird |
| [Stream-Plan](stream-plan.html) · [Clips](clips.html) · [Roadmap](roadmap.html) | Termine, Clips des Monats und Status der Ideen aus der Discord-Community |
| [Gaming](gaming.html) → [World of Warcraft](wow.html) → [Guides](guides.html) | Einstieg in die Raid-Übersichten, Bossstrategien und den Raidplaner |
| [Über mich](ueber.html) · [Impressum](impressum.html) · [Datenschutz](datenschutz.html) | Vorstellung, Kontakt und rechtliche Angaben |

Der sichtbare Stream-Plan lädt jede Minute und bei Rückkehr zum Tab neu. Alle Zeiten gelten für Berlin. Der Countdown wechselt alle 30 Sekunden zum jeweils nächsten zukünftigen Termin. Nach dem geplanten Start bleibt ein Eintrag bis zu drei Stunden sichtbar. Die API liefert keine Endzeit. „Live“ erscheint nur bei bestätigtem Twitch-Status des Kanals. Bei Ausfall bleibt der letzte Plan mit einem Hinweis sichtbar.

### WoW Forever

Die [Raid-Übersicht](forever/index.html) führt zu [Barrow Deeps](forever/barrow-deeps/index.html) mit neun Bossen, [Hyjal Summit](forever/hyjal-summit/index.html) mit 13 Bossen und [Onyxias Hort](forever/onyxias-lair/index.html) mit einem Boss.

- **Bossseiten** enthalten Strategien, Aufgaben nach Rolle und Beute. [beute.js](beute.js) filtert nach Klasse. Die externe Wowhead-Vorschau wird erst nach Zustimmung geladen.
- **Ausrüstungsvergleich** – [vergleich.js](vergleich.js) wird beim Aufklappen auf einer Bossseite geladen. Erst „Vergleichen“ oder „Aktualisieren“ fragt die Bot-API ab. Gespeicherte Eingaben füllen das Formular vor. „Eingaben löschen“ bricht laufende Anfragen ab. Gegenstandsdaten bleiben je Region getrennt. Die Bewertung verwendet geschätzte Gewichtungen je Rollenprofil und dient als Orientierung.
- **[Raidplaner](forever/raidplaner.html)** – Kader zusammenstellen, Gruppen verteilen und Aufgaben pro Boss zuweisen. [raidplaner.js](forever/raidplaner.js) speichert den Plan lokal. Zum Teilen lässt sich der Plan als Discord-Text oder als Link mit dem Plan im URL-Fragment `#plan=` kopieren. Wer den Link erhält, kann den enthaltenen Kader lesen. Der Link öffnet eine bearbeitbare Vorschau. Erst „Als eigenen Plan übernehmen“ mit Bestätigung ersetzt den eigenen Plan. Bei ungültigem Link oder fehlendem Speicherplatz bleibt der alte Plan erhalten.
- **Discord** – Der Bot lädt für `/guide` die [Bossdaten](forever/guides.json) von dieser Website. Beim Bearbeiten einer Strategie die HTML-Seite und die Kurzfassung im JSON gemeinsam prüfen.

Der Browser merkt sich Raidplan, Charakterauswahl, Klasse und Wowhead-Einwilligung in `localStorage` unter `lv-raidplan`, `lv-char`, `lv-klasse` und `lv-wowhead`. Beim Wechsel des Browsers oder der Domain stehen diese Werte dort nicht automatisch zur Verfügung.

## Suche und Gestaltung

[effekte.js](effekte.js) lädt [suche.js](suche.js) und steuert Mondphasen, Tagesbegrüßung, Kacheleffekte und Sternschnuppen. Die Suche öffnet sich über die Lupe, `/` oder Strg+K. Sie durchsucht [suche.json](suche.json) im Browser und ergänzt veröffentlichte News aus der API.

| Art im Index | Seiten | Guides | Bosse | Beute | Bot-Befehle |
|---|---:|---:|---:|---:|---:|
| Einträge am 26.12.2026 | 16 | 5 | 23 | 316 | 66 |

Die 66 Befehlseinträge enthalten alle 82 registrierten Hauptbefehle. Zusammengehörige Befehle teilen sich teilweise einen Treffer.

[style.css](style.css) enthält das gemeinsame Design. Symbole liegen in [icons/](icons/), Raidbilder in [forever/bilder/](forever/bilder/). Die Startseite verwendet ein Raster mit zwölf Spalten. `gross` belegt sieben, `mittel` fünf und `drittel` vier Spalten.

## Wo werden Inhalte gepflegt?

### Im Bot und im Dashboard

Der Bot-Besitzer verbindet mit `/webseite-server` den Discord-Server, dessen Termine, Ideen und Clips öffentlich erscheinen sollen. Vor der Auswahl prüfen, welche Inhalte veröffentlicht werden dürfen.

- **Portal-News** im [News-Editor](https://bot.lunarversum.de/dashboard/webseite-news) anlegen, bearbeiten, anheften oder als Entwurf speichern. Erst veröffentlichte Beiträge erscheinen auf der Startseite, auf der News-Seite und in der Suche.
- **Community-Inhalte** über Stream-Plan, Ideen-Board und Clip des Monats im verbundenen Discord-Server oder im Dashboard pflegen.
- **Bot-Updates** stammen aus `patchnotes_liste.py` im Bot-Projekt. Änderungen werden nach Aktualisierung des Bots sichtbar.

Für diese Daten ist kein Commit in diesem Portal-Repository erforderlich.

### Im Portal-Repository

1. Für ein neues Projekt die kommentierte Kachelvorlage in [index.html](index.html) übernehmen. Ziel, Titel, Beschreibung und Links anpassen. Navigation und Rückwege auch auf Unterseiten prüfen.
2. Bei neuen oder geänderten Seiten, Befehlen, Bossen und Gegenständen die passenden Einträge in `suche.json` und das Feld `stand` aktualisieren. An einem vorhandenen Eintrag derselben Art orientieren. Die Suche liest den Index direkt.
3. Bei neuen Bossen die Raid-Übersicht, Bossseite, Bilder, Beute und `forever/guides.json` gemeinsam pflegen. Bestehende Slugs und Links für `/guide` erhalten. Für neue Aufgaben auch [planer-daten.js](forever/planer-daten.js) prüfen.
4. Links und Pfade aus dem jeweiligen Unterordner testen. Bei Änderungen am gemeinsamen CSS sowohl die Startseite als auch eine Bossseite und den Raidplaner auf Mobil- und Desktopbreite prüfen.

## Schnittstellen

Alle folgenden Pfade liegen unter `https://bot.lunarversum.de`. Der Bot verwaltet die Zugangsdaten zu externen Diensten.

| JavaScript | Pfade | Zweck |
|---|---|---|
| [status.js](status.js) | `/status.json`, `/twitch.json` | Live-Status auf der Startseite |
| [twitch.js](twitch.js) | `/twitch.json`, `/twitch-bild` für Bilder | Empfehlungen und Vorschaubilder |
| [streamplan.js](streamplan.js) | `/webseite/streamplan.json`, `/twitch.json` | Termine und bestätigter Kanalstatus |
| [community.js](community.js) | `/webseite/ideen.json`, `/webseite/clips.json` | Roadmap und Clips |
| [community.js](community.js) und [suche.js](suche.js) | `/webseite/news.json` | Beiträge und Suchtreffer |
| [community.js](community.js) | `/patchnotes.json` | Version und Patchnotes des Bots |
| [vergleich.js](vergleich.js) | `/wow/charakter`, `/wow/items` | Blizzard-Daten für den Beutevergleich |

Bei Änderungen am Datenformat zuerst eine kompatible API bereitstellen. Auch leere Listen, fehlende Serverzuordnung und einen nicht erreichbaren Bot testen. Bei einer eigenen Domain die Bot-URLs in den Skripten sowie `PORTAL_URL` und die CORS-Freigaben im Bot-Projekt abstimmen.

## Prüfen und veröffentlichen

[tests/portal.py](tests/portal.py) prüft lokale Links, Menü- und Footerziele sowie die Übereinstimmung von Suchindex und Bossdaten. Mit `--bot ../discord-bot` vergleicht es zusätzlich die registrierten Hauptbefehle. Dafür die Bot-Abhängigkeiten in derselben Testumgebung installieren. Bei geändertem Befehlsumfang die Sollzahl in `tests/portal.py` nach dem Abgleich aktualisieren.

[tests/browser.py](tests/browser.py) prüft die Suche, Vorschau, Speicherung, Zeitwechsel und WoW-Abfragen auf Desktop- und Mobilbreite. Playwright liefert lokale Dateien und simulierte API-Antworten aus. Beispiel für PowerShell mit Python 3.12 oder neuer

```powershell
py -m venv ..\.venv-portal
$python = "..\.venv-portal\Scripts\python.exe"
& $python -m pip install -r tests/requirements.txt
& $python -m playwright install chromium
& $python -B -X utf8 tests/portal.py
& $python -B -X utf8 tests/browser.py
git diff --check
git status -sb
```

[GitHub Actions](.github/workflows/checks.yml) prüft Branch-Pushes und Pull Requests. Für eine Freigabe den Workflow „Prüfungen und Freigabe“ manuell auf `main` starten und `freigabe` aktivieren. Nach grünen Tests markiert er den geprüften Stand mit `web-JJJJ-MM-TT-<8 Zeichen der Commit-ID>` (UTC). Der Tag ist unabhängig vom Server-Timer.

1. Lokal die geänderten Seiten aufrufen. Einen Suchtreffer öffnen, bei Änderungen an WoW den Beutefilter und einen geteilten Raidplan prüfen.
2. Änderungen mit Git oder GitHub Desktop prüfen, committen und auf `main` pushen. **Dieses Repository ist öffentlich.** Keine Zugangsdaten, privaten Serverdaten oder persönlichen Testpläne einchecken.
3. Bei der vorgesehenen Servereinrichtung liefert Caddy die Dateien aus `/var/www/lunarversum` aus. Das Skript `server/portal-einrichten.sh` im Bot-Projekt richtet `portal-update.timer` ein. Er startet alle fünf Minuten über `portal-update.service` ein `git pull --ff-only`. Ein Push auf `main` kann damit automatisch live gehen.
4. Nach dem Abruf die betroffenen Seiten auf [lunarversum.de](https://lunarversum.de) prüfen. Bleibt der alte Stand sichtbar, den Timer und das Protokoll von `portal-update.service` kontrollieren.
