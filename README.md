# Room Studio Website

Statische Produktwebsite in HTML, CSS und JavaScript. Eine lokal mitgelieferte Three.js-Version rendert eine eigens modellierte Wohnung. Es gibt keinen Produktionsserver, kein Tracking und keine extern geladenen Schriften oder 3D-Dateien.

## Vorschau

Python 3 reicht für die Website:

```sh
python3 build.py
python3 serve.py
```

Anschließend **http://127.0.0.1:4173/** öffnen. Der Vorschau-Server bildet auch **http://127.0.0.1:4173/room-studio-website/** und die GitHub-Pages-Fehlerseite nach. Nach Änderungen `python3 build.py` erneut ausführen und die Seite neu laden. Für ES-Module die Website über HTTP öffnen, nicht per Doppelklick als `file://`.

Mit Node.js 24 und npm: `npm ci` und `npm run dev`.

## Deutsch und Englisch

Der Kopfbereich jeder Seite enthält einen **DE / EN**-Schalter, auch auf dem iPhone. Deutsch liegt im Stammverzeichnis, Englisch unter `en/`, zum Beispiel `en/produkte.html`. Der Schalter öffnet dieselbe Seite in der anderen Sprache; mit JavaScript bleibt auch der aktuelle Abschnitt erhalten. Alle weiteren Seitenlinks bleiben in der gewählten Sprache. Die Auswahl steckt in der URL, ohne Cookies oder Browser-Speicher. Ein neuer Aufruf der Stammadresse öffnet Deutsch.

Beide Fassungen enthalten vollständiges statisches HTML und funktionieren auch ohne JavaScript. Der Build übersetzt sichtbare Texte, Alternativtexte, zugängliche Beschriftungen und Metadaten. Sprachverweise (`hreflang`), Open-Graph-Sprache und Sitemap berücksichtigen beide Fassungen.

- Deutsche Texte: die neun HTML-Dateien im Stammverzeichnis dieses Repositorys.
- Englische Texte: `locales/en.json`. Jeder Schlüssel ist der deutsche Text mit zusammengefassten Leerzeichen/Zeilenumbrüchen; der Wert ist die englische Übersetzung. HTML-Entities werden als tatsächliche Zeichen geschrieben, z. B. `&`. Übersetzungen sind reiner Text; HTML-Struktur und Links stehen in den Quellseiten.
- Dynamische Beschriftungen der 3D-Ansicht: `assets/js/localized-copy.js` (Animationsschalter und Materialnamen).
- Geteilte Links: `assets/images/social-preview.png` (DE) und `social-preview-en.png` (EN). Die englische Grafik lässt sich bei laufendem Vorschau-Server mit `node scripts/render-social-preview.mjs` aus der tatsächlichen 3D-Seite neu rendern; dafür werden die Browser-Testabhängigkeiten benötigt. Anschließend erneut bauen.
- Anbieteridentität: `provider.json` wird erst nach der Übersetzung in **beide** Sprachen eingesetzt. Namen, Anschrift und E-Mail werden nicht übersetzt. Ergänzende Freitexte hier bei Bedarf zweisprachig formulieren.
- Nach Textänderungen den Katalog mitpflegen und `npm run build` ausführen. Fehlende Übersetzungen brechen den Build ab, bevor die vorhandene Vorschau ersetzt wird. Generierte Seiten unter `_site/en/` nicht direkt bearbeiten.

GitHub Pages verwendet für unbekannte URLs die zentrale deutsche `404.html`. Auch dort führt EN zur englischen Fehlerseite; direkt erreichbar ist sie unter `en/404.html`.

## GitHub Pages

Der Workflow liegt in `.github/workflows/pages.yml`:

1. In **Settings → Pages → Build and deployment → Source** einmal **GitHub Actions** wählen.
2. Änderungen auf `main` pushen.
3. Der Workflow prüft Links und Animationszustände, baut die öffentlichen Dateien, testet Desktop und Mobile in Chromium und WebKit und veröffentlicht erst bei erfolgreichen Prüfungen.

Pull Requests werden geprüft, aber nicht veröffentlicht. **Actions → Room Studio website → Run workflow** erlaubt einen manuellen Lauf auf `main`. Der Workflow benötigt keinen persönlichen Token und verwendet für das Deployment `pages: write` und `id-token: write`. Veröffentlicht wird ausschließlich `_site`; Entwicklungstools und Tests werden nicht hochgeladen.

Adresse: **https://sponsoredbypuma.github.io/room-studio-website/**. Die Website wurde aus dem App-Repository Room Studio ausgelagert.

`PAGES_BASE_PATH` ist standardmäßig `/room-studio-website/`. Für eine eigene Domain oder ein `<name>.github.io`-Repository mit Website im Stamm beim Build `PAGES_BASE_PATH=/` setzen. Bei Domain- oder Repositorywechsel außerdem die absoluten Adressen in `robots.txt`, `sitemap.xml` und den `og:image`-Metadaten der HTML-Seiten anpassen. Alle normalen Navigationen und Assets verwenden relative Links; die Fehlerseite erhält beim Build einen passenden Basispfad.

Offizielle Anleitung: [GitHub Pages mit eigenen Workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Seiten und Inhalte

| Datei              | Inhalt                                                 |
| ------------------ | ------------------------------------------------------ |
| `index.html`       | Scrollsequenz und Produktüberblick                     |
| `funktionen.html`  | Funktionen nach Erfassen, Gestalten und Erleben/Teilen |
| `produkte.html`    | iPhone- und Mac-App, Anforderungen und Verfügbarkeit   |
| `about.html`       | Projektidee und Platzhalterprofil für eine Person      |
| `support.html`     | FAQ und Kontaktplatzhalter                             |
| `datenschutz.html` | Datenschutzentwurf für Apps und Website                |
| `impressum.html`   | Gemeinsamer Anbieter für Website und Apps, Kontakt und Lizenzhinweise |
| `nutzungsbedingungen.html` | Lizenzhinweise mit Apple-Standard-EULA und Release-Platzhaltern |
| `404.html`         | Fehlerseite mit Rückweg zur Startseite                 |

Die Funktionsbeschreibungen wurden am 08.10.2026 mit den App-Einstiegspunkten und Fachmodulen abgeglichen: Aufnahme und Transfer, Grundrisserstellung/-analyse mit Stockwerken, Treppen und runden Wänden, Standardbibliothek (100 Objekte, direkte Platzierung aus dem Mac-Inventar), USDZ-Import, bedingter Foto-Objektimport, KI-Einrichtung und Raumcheck, 2D/3D-Planung, Varianten, Wandbilder, Bodenbeläge, Planungsdetails, Beleuchtung, Begehung und Exporte. Die Website zeigt eine illustrative Modellwohnung, keine Bildschirmaufnahme der fertigen Apps. Die App-Mindestversionen entsprechen dem aktuellen Xcode-Projekt: iOS 26.2 und macOS 26.2.

## Animation bearbeiten

- `assets/js/apartment.js`: 3D-Wohnung mit drei Räumen, Möbeln, prozeduralen Oberflächen, Licht und Kamera.
- `assets/js/timeline.js`: deterministische Keyframes. Scrollen steuert eine volle Drehung, die Möbelplatzierung, das Zusammenfügen der Räume, Wandfarbe und Bodenwechsel sowie den Rückweg zur Ausgangsübersicht vor der Kamerafahrt auf Augenhöhe.
- `assets/js/story.js`: Scrollfortschritt, sanftes Nachführen, Textkapitel, Materialauswahl und mobile Ausschnitte.
- `assets/style.css`: Layout und responsive Darstellung.

Die Storyhöhe beträgt 520 svh auf Desktop und 500 svh auf Mobile; die nutzbare Scrollstrecke ergibt sich nach Abzug des sichtbaren Bereichs. Eine formtreue kubische Kamerainterpolation vermeidet Zwischenstopps an den Orbit-Keyframes; die zeitbasierte Nachführung mit 32 ms Zeitkonstante reagiert auch auf kleine Eingaben. Native Scrollereignisse werden nicht abgefangen.

Die Animation läuft nur bei geänderter Darstellung, pausiert außerhalb des sichtbaren Bereichs und bei verborgenem Tab, begrenzt die Pixeldichte und reduziert Schattenauflösung auf Mobilgeräten. Die Betriebssystemeinstellung für reduzierte Bewegung und der eigene Schalter bieten eine kurze, statische Lesefassung. Ohne WebGL bleibt eine Illustration sichtbar; ohne JavaScript bleiben Inhalte und Navigation nutzbar. Vorwärts- und Rückwärtsscrollen berechnen denselben Zustand ohne aufgesammelte Animationseffekte.

## Platzhalter und App-Store-Vorbereitung

Persönliche Angaben bleiben auf Wunsch Platzhalter.

- `provider.json`: zentraler Anbietername, Anschrift, öffentliche Support-E-Mail, weiterer Kontaktweg und ergänzende Anbieterangaben. Leere Werte lassen den sichtbaren Platzhalter stehen. `build.py` schreibt ausgefüllte Werte sicher als Text in das ausgelieferte HTML; die Angaben funktionieren auch ohne JavaScript. Es gibt keine zweite JavaScript-Konfiguration für diese Daten.
- `assets/js/config.js`: tatsächliche App-Store-Links für iPhone und Mac.
- Hosting-/Maildetails, Zusatzpflichten und Entwurfsvermerke sind im HTML mit `RELEASE-…`-Kommentaren markiert und müssen vor Veröffentlichung vervollständigt werden.

Die beiden Apps verlinken Support, Datenschutz, Impressum und Nutzungsbedingungen unter **Einstellungen → Support & Rechtliches**. Der Button öffnet ein Sheet mit lokalen Hinweisen und den Weblinks. Auf dem Mac öffnet zusätzlich der eigene Menüpunkt „Rechtliches“ dieses Sheet. Die Apps verwenden diese Website als Basisadresse für ihre Links.

Die GitHub-Pages-Adresse ist vor Einreichung auf öffentliche Erreichbarkeit zu prüfen. Ein Build mit Platzhaltern ist eine Vorschau und kein Nachweis von Apple- oder Rechtskonformität.

## Prüfungen

```sh
npm ci
npm test
npm run check
npm run build
npx playwright install chromium webkit
npm run test:browser
```

Zusätzliche Python-Prüfungen testen die statischen Anbieterangaben einschließlich Text-Escaping, E-Mail-Validierung und Fallbacks. Die acht Node-Tests prüfen Kapitel, Szenenabfolge, vollständige Kameradrehung/Rückkehr, reversibles Scrollen, stetige Keyframes und zeitbasiertes Nachführen bei ausgelassenen Bildern sowie direkte Reaktion auf kleine Eingaben und stetige Kamerageschwindigkeit. Die Browserprüfungen laufen auf Desktop und Mobile, jeweils mit Chromium und WebKit. Sie prüfen kleine Mausradimpulse auf Desktop, die 3D-Szene, alle Scrollkapitel einschließlich Rückweg, stabile Grafikpuffer während der Animation, Materialauswahl, reduzierte Bewegung, WebGL-Ausfall, Navigation, Dialogfokus, alle Seiten und Assets, Darstellung ohne JavaScript und die Pages-Unterverzeichnis-/404-Auflösung. Ein zusätzlicher Layouttest verwendet eine breitere Ersatzschrift bei 390 und 320 Pixeln. Bei Fehlern werden Screenshots und Traces gespeichert. Der vollständige Scrolltest hat für Software-Grafik auf CI ein Gesamtbudget von 60 Sekunden; die Animation bleibt eingeschaltet.

Die Lokalisierungsprüfungen decken vollständige Übersetzungen, alle englischen Seiten, Sprachwechsel mit Abschnittslinks, Navigation innerhalb einer Sprache, dynamische englische Texte, die Darstellung des Schalters bei 320–1280 Pixeln und die englischen Rechtstexte ohne JavaScript ab. Der Build prüft Links, Metadaten und Assets in allen 18 erzeugten Seiten.

Optional kann ein vorhandener Chrome über `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` verwendet werden. `PLAYWRIGHT_BROWSERS_PATH` legt bei Bedarf einen separaten Browser-Cache fest. Screenshotkontrolle bleibt für Änderungen am 3D-Modell und an der Kameraführung sinnvoll.

Three.js **0.170.0** liegt mit MIT-Lizenz lokal in `assets/vendor/`. Playwright ist nur eine fest versionierte Entwicklungsabhängigkeit; `package-lock.json` gehört ins Repository.
