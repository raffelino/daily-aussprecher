# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Was das ist

**Aussprecher** – eine Single-File-Webapp, die beim Daily-Standup per Zufall auswählt, wer als Nächstes spricht. Die zuletzt gezogene Person einer vollständigen Runde erhält das „Wort zum Sonntag" (Schlusswort).

Der gesamte App-Code (HTML + CSS + Vanilla JS) liegt in **`index.html`**. Kein Build-Schritt, keine Abhängigkeiten, kein Framework, kein CDN — bewusst offline lauffähig. `README.md` ist Nutzerdoku, `teilnehmer.txt` ist die konfigurierbare Standard-Teilnehmerliste.

## Ausführen

```bash
python3 -m http.server 8000   # dann http://localhost:8000
```

**Immer über einen Web-Server testen, nicht per `file://`.** Der Erststart-Import von `teilnehmer.txt` läuft über `fetch()`, das unter `file://` von der Browser-Sicherheitsrichtlinie blockiert wird. Bei `file://` greift dann nur die eingebaute Standardliste (`DEFAULT_NAMES`).

Es gibt keinen Linter und keine CI. Für die App-Logik gibt es einen schlanken, abhängigkeitsfreien Node-Test (`node --test`, siehe „Tests" unten); UI-Verhalten wird weiterhin manuell im Browser verifiziert — DevTools-Konsole auf Fehler prüfen ist Teil der Akzeptanzkriterien (siehe README).

## Zustandsmodell (wichtig zu verstehen)

Zwei getrennte Persistenzquellen mit klarer Rollenverteilung:

- **`localStorage["aussprecher.people.v1"]`** ist die *Laufzeit-Wahrheit*: die aktuelle Liste inkl. Umbenennungen und Aktiv/Abwesend-Status. Überlebt Reloads.
- **`teilnehmer.txt`** ist die *Roster-Konfiguration*: nur Namen, eine pro Zeile (`#` und Leerzeilen werden ignoriert). Wird **nur** gelesen, wenn `localStorage` leer ist (Erststart) oder der Nutzer explizit „↻ teilnehmer.txt" bzw. „📂 Datei importieren" auslöst. Beim Import/Reload wird die Laufzeitliste komplett ersetzt und die Runde zurückgesetzt.

Folge daraus: Eine Änderung an `teilnehmer.txt` wirkt sich **nicht** automatisch auf einen Browser aus, der die App schon einmal geladen hat — dort muss neu geladen/importiert werden. Aktiv/Abwesend-Status wird bewusst nicht in die Textdatei geschrieben (Roster ≠ Tagesanwesenheit).

## Rundenlogik

- `roundOrder` (Array von IDs) hält fest, wer in der laufenden Runde schon dran war. `skippedThisRound` (Array von IDs) hält fest, wer für die laufende Runde übersprungen wurde, ohne gezogen zu sein. `remainingThisRound()` = aktive Personen minus bereits gezogene minus übersprungene → garantiert jede aktive, nicht übersprungene Person genau einmal pro Runde.
- `isClosingPerson(id)` ist true, wenn die Person zuletzt gezogen wurde **und** niemand mehr offen ist → sie bekommt das „Wort zum Sonntag" (🎤). Diese Bedingung steuert Badge, Bühnen-Highlight und die Sprachansage. Übersprungene Personen können nie „closing" sein, da sie nie in `roundOrder` landen.
- Deaktivieren einer Person entfernt sie aus `roundOrder` **und** `skippedThisRound`; Entfernen einer Person räumt beide Arrays ebenfalls auf; „Runde zurücksetzen" leert beide.

## Tests

Zero-Dependency-Node-Tests unter `tests/` (`node --test`, siehe `package.json`):

- `tests/dom-stub.mjs` – minimaler Fake-DOM/`localStorage`.
- `tests/load-app.mjs` – extrahiert das `<script>` aus `index.html` und führt es via `node:vm` gegen den Fake-DOM aus; liefert das Test-Hook-Objekt zurück.
- Der App-Code selbst hängt am Ende seines `<script>`-Blocks einen Test-Hook-Block an (`__aussprecherTestHooks__`), der **nur** aktiv wird, wenn vorher `globalThis.__AUSSPRECHER_TEST__` gesetzt wurde – im normalen Browser-Betrieb ohne Effekt.
- `tests/*.test.mjs` – eigentliche Testfälle mit `node:test` + `node:assert/strict`.
- **Cross-Realm-Falle:** Arrays/Objekte, die aus der vm-Sandbox zurückkommen, haben einen anderen `Array`-Prototyp als der Test-Realm. `assert.deepEqual` schlägt dann trotz inhaltlich gleicher Werte fehl („same structure but are not reference-equal"). Fix: vor dem Vergleich in den Haupt-Realm spreaden (`[...wert]`) oder in ein `Set`/eine Prüfung auf primitive Werte umwandeln.

## Fallstricke

- **Typografische vs. ASCII-Anführungszeichen in JS-Strings:** Die UI-Texte sind deutsch und nutzen `„…"`. Ein versehentliches ASCII-`"` (U+0022) innerhalb eines mit `"` begrenzten JS-Strings beendet das Literal vorzeitig → `SyntaxError`. Innerhalb von JS-Strings ausschließlich typografische Anführungszeichen (`„` `"`) verwenden.
- Page-Funktionen sind nicht global adressierbar aus einem Extension-„isolated world"; automatisierte Verifikation muss über echte DOM-Events (Klicks, `submit`/`change` dispatchen) laufen, nicht über direkte Funktionsaufrufe.
- Konsolenfehler mit Adresse `0:0` vom Typ „message channel closed" stammen von Browser-Extensions, nicht von der App (der App-Code nutzt keine `chrome.runtime`-APIs).
