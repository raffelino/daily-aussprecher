---
name: random-feature-pr
description: Wählt frei ein kleines, sinnvolles Feature für Aussprecher, implementiert es in index.html, schreibt/erweitert Node-basierte Logik-Tests, prüft sie und öffnet bei Erfolg automatisch einen PR.
---

# Random Feature → Test → PR

Dieser Skill setzt eigenständig **ein** kleines, sinnvolles Feature für die
Aussprecher-App um, testet es und öffnet bei Erfolg automatisch einen Pull
Request. Kein fester Ideen-Pool – die Feature-Wahl liegt bei jedem Lauf frei
bei dir.

**Wichtig:** Dieser Skill ist bewusst so angelegt, dass er am Ende **ohne
weitere Rückfrage** pusht und einen PR öffnet – das ist sein eigentlicher
Zweck (vom Nutzer explizit so gewünscht). Frage nur nach, wenn du wirklich
blockiert bist (unsauberer Git-Status, fehlgeschlagene Tests, die du nicht
reparieren kannst, o. Ä.).

## Vorbedingungen prüfen

1. `git status` – Arbeitsbaum muss sauber sein. Falls nicht: stoppen und den
   Nutzer fragen, was mit den vorhandenen Änderungen passieren soll (nicht
   einfach verwerfen).
2. Stelle sicher, dass du auf `main` bist und `main` aktuell ist
   (`git pull` falls ein Remote-Tracking existiert).

## 1. Feature frei wählen

Wähle **ein** kleines, gut abgegrenztes Feature, das:

- zur bestehenden App passt (Daily-Standup-Sprecher-Auswahl, deutsches UI,
  offline-fähig, keine Abhängigkeiten für die App selbst),
- sich überwiegend in **reiner Logik** ausdrücken lässt (State-Funktionen
  ohne DOM-Zwang), damit es sich mit den Node-Tests sinnvoll abdecken lässt,
  auch wenn UI drumherum entsteht,
- nicht bereits existiert (kurz in `index.html` / README.md gegenprüfen).

Beispielhafte Kategorien (keine feste Liste, nur Orientierung): kleine
Verbesserungen an Rundenlogik, Persistenz, Statistik/Anzeige, Bedienbarkeit
(Tastatur, Undo), Export/Import. Vermeide große Refaktorierungen oder
Abweichungen vom „Single-File, kein Build, keine Abhängigkeiten"-Prinzip aus
`CLAUDE.md`.

## 2. Implementieren

- Alles in `index.html` (HTML + CSS + Vanilla JS), passend zum bestehenden
  Stil.
- **Fallstrick beachten:** Innerhalb von `"…"`-JS-Strings ausschließlich
  typografische Anführungszeichen (`„` `"`) verwenden, nie ASCII `"`.
- Neue reine Logik-Funktionen (State-Mutation/-Abfrage ohne zwingenden
  DOM-Zugriff) sind bevorzugt, damit sie testbar sind.

## 3. Tests schreiben (Node, ohne Build-Schritt, ohne Abhängigkeiten)

Das Projekt hat keinen Build-Schritt und keine App-Abhängigkeiten – das gilt
weiterhin für die App selbst. Für Tests gilt die einmal etablierte,
schlanke Konvention (siehe `tests/`):

- `tests/dom-stub.mjs` – minimaler Fake-DOM/`localStorage`, damit sich das
  in `index.html` eingebettete `<script>` in Node ausführen lässt.
- `tests/load-app.mjs` – extrahiert das `<script>` aus `index.html` und
  führt es via `node:vm` in einem sandboxed Kontext aus; liefert das
  Test-Hook-Objekt zurück (`__aussprecherTestHooks__`, aktiviert nur wenn
  `globalThis.__AUSSPRECHER_TEST__` gesetzt ist – kein Effekt im Browser).
- `tests/*.test.mjs` – eigentliche Tests mit `node:test` +
  `node:assert/strict` (Node-Bordmittel, keine externen Pakete).

Wenn dein Feature neue Funktionen einführt, die getestet werden sollen,
erweitere den Test-Hook-Block am Ende des `<script>`-Tags in `index.html`
um die neuen Funktionen (gleiches Muster wie die bestehenden Einträge).
Schreib dann neue `test(...)`-Fälle bzw. erweitere eine bestehende Datei.

## 4. Tests prüfen

```bash
node --test
```

Alle Tests müssen grün sein, bevor du weitermachst. Bei Fehlern: Ursache
beheben (Implementierung oder Test), erneut prüfen. Nicht mit roten Tests
weitermachen.

## 5. Kurze manuelle Sichtprüfung (passend zur Projekt-Konvention)

Da `CLAUDE.md` für UI-Verhalten manuelle Browser-Verifikation vorschreibt:

```bash
python3 -m http.server 8000   # Hintergrund, danach wieder stoppen
```

Kurz per Chrome-Automation öffnen, Feature antesten, DevTools-Konsole auf
Fehler prüfen. Server danach beenden.

## 6. Doku aktualisieren, falls zutreffend

- `README.md` (Nutzerdoku): kurzer Eintrag, falls das Feature
  UI-sichtbar/bedienbar ist.
- `CLAUDE.md`: aktualisieren, falls sich Zustandsmodell, Rundenlogik oder
  die Test-Story (z. B. „keine Tests" ist nach dem ersten Lauf dieses
  Skills nicht mehr korrekt) ändert.

## 7. Commit, Push, PR

Nur wenn Schritt 4 grün war:

1. Neuer Branch ab `main`, sprechender Name (`feature/<kurzbeschreibung>`).
2. Commit mit Co-Authored-By-Trailer (siehe globale Git-Konventionen).
3. Push des Branches.
4. `gh pr create` mit Titel + Beschreibung (Was, Warum, Testplan inkl.
   `node --test tests/`-Ergebnis).
5. PR-Link an den Nutzer melden.

Bei rotem Test-Ergebnis: **keinen PR öffnen**, Branch/Änderungen für die
manuelle Nachschau stehen lassen und den Fehlschlag klar berichten.

## Leitplanken

- Nie direkt auf `main` committen oder pushen.
- Kein `--force`, keine Hooks überspringen.
- Ein Lauf = ein Feature = ein PR (klein und review-freundlich bleiben).
- Keine Build-Tools/Frameworks für die App selbst einführen.
