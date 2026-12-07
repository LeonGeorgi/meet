# Distance

Minimale Treffpunkt-Karte für zwei Personen in Tokyo. React, TypeScript, Leaflet und Vite.

    npm install
    npm run dev

Zwei Startpunkte auf der Karte wählen. Die Farbe zeigt pro Ort die längere Anfahrt. Ein weiterer Klick zeigt beide Zeiten; „Neu wählen“ setzt die Auswahl zurück.

    npm run build

Prüft TypeScript und baut die Anwendung. Node.js ab 22.18.

## Graph aus offiziellen Rohdaten erzeugen

    npm run data

Dieser Befehl lädt die [MLIT-N02-Bahndaten 2025](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html) direkt vom japanischen Verkehrsministerium und erzeugt public/graph.json. Der Graph ist bereits enthalten; zum Starten der App ist kein Download nötig.

Der Import verwendet die amtlichen GeoJSON-Dateien für Strecken und Stationen, Stand 31. Dezember 2025. Die Quelldatei wird unter .cache/ gespeichert. Ihre SHA-256-Prüfsumme ist im Import festgehalten und wird vor jedem Lauf geprüft. Der Import benötigt das auf macOS vorhandene unzip.

- Quelle: https://nlftp.mlit.go.jp/ksj/gml/data/N02/N02-25/N02-25_GML.zip
- SHA-256: aaf76af133b2e771e538fabc4646d2e443dc1d5a67b221382a28d744e706cc9f
- Ausschnitt: 139,0–140,5° Ost, 35,2–36,2° Nord.
- Lizenz der Geodaten: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

scripts/build-graph.ts ist der vollständige Erzeugungscode und wird bei npm run build mit TypeScript geprüft:

1. Strecken und Stationsgeometrien derselben Linie und desselben Betreibers verbinden. Koordinaten werden für die Zuordnung auf fünf Nachkommastellen gerundet.
2. Den Mittelpunkt eines mittleren Geometrieabschnitts als Zugangspunkt jeder Station einsetzen.
3. Umstiege zwischen Einträgen derselben amtlichen Stationsgruppe (N02_005g) ergänzen.
4. Geometriepunkte mit genau zwei Nachbarn zusammenfassen; die Reisezeiten der Teilstücke werden addiert. Stationspunkte bleiben erhalten.

Quelle, Prüfsumme, Ausschnitt und Modellparameter stehen zusätzlich in der erzeugten JSON-Datei. Der Import verwendet keine Daten aus dem alten Chat und keinen aufbereiteten Graphen von Dritten.

## Zeitmodell

Die Rohdaten beschreiben das Bahnnetz. Alle Zeitgewichte sind eigene Näherungen. Die Parameter und die Gehzeitberechnung stehen in src/model.ts.

| Annahme | Wert |
| --- | --- |
| Gehen | 80 m/min, Luftlinie × 1,38 |
| Zugang zu einer Station | Unter 36 Minuten Fußweg |
| Umstieg innerhalb einer Stationsgruppe | Geschätzter Fußweg + 2,7 Minuten |
| U-Bahn-Betreiber und Toei | 540 m/min (32,4 km/h) |
| JR East, Keio, Odakyu, Tokyu und Keikyu | 740 m/min (44,4 km/h) |
| Sonstige Betreiber | 660 m/min (39,6 km/h) |

Fahrpläne, Wartezeiten, Haltezeiten und Busse fehlen. Umstiege zwischen verschiedenen amtlichen Stationsgruppen werden nicht modelliert. Fußwege berücksichtigen weder Straßenverlauf noch Hindernisse wie Flüsse.

## Anwendung

- src/routing.ts: Dijkstra; liefert je Startpunkt eine Funktion für die Reisezeit zu einem Ziel.
- src/heatmap.ts: Asynchrone Leaflet-Kacheln; übernimmt fertige Bilder vom Worker.
- src/heatmap.worker.ts: Berechnet und zeichnet die Farbkacheln im Hintergrund mit max(zeitA, zeitB).
- src/colors.ts: Gemeinsame Farbskala für Worker und Legende.
- src/App.tsx: Karte, Auswahl und Zeitanzeige.

Die Straßenkarte stammt von OpenStreetMap und wird online geladen. Das Bahnnetz liegt lokal bei. Kein Backend, keine API-Schlüssel.
