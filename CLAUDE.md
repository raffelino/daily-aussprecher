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

Es gibt keine Tests, keinen Linter und keine CI. Verifikation erfolgt manuell im Browser — DevTools-Konsole auf Fehler prüfen ist Teil der Akzeptanzkriterien (siehe README).

## Zustandsmodell (wichtig zu verstehen)

Zwei getrennte Persistenzquellen mit klarer Rollenverteilung:

- **`localStorage["aussprecher.people.v1"]`** ist die *Laufzeit-Wahrheit*: die aktuelle Liste inkl. Umbenennungen und Aktiv/Abwesend-Status. Überlebt Reloads.
- **`teilnehmer.txt`** ist die *Roster-Konfiguration*: nur Namen, eine pro Zeile (`#` und Leerzeilen werden ignoriert). Wird **nur** gelesen, wenn `localStorage` leer ist (Erststart) oder der Nutzer explizit „↻ teilnehmer.txt" bzw. „📂 Datei importieren" auslöst. Beim Import/Reload wird die Laufzeitliste komplett ersetzt und die Runde zurückgesetzt.

Folge daraus: Eine Änderung an `teilnehmer.txt` wirkt sich **nicht** automatisch auf einen Browser aus, der die App schon einmal geladen hat — dort muss neu geladen/importiert werden. Aktiv/Abwesend-Status wird bewusst nicht in die Textdatei geschrieben (Roster ≠ Tagesanwesenheit).

## Rundenlogik

- `roundOrder` (Array von IDs) hält fest, wer in der laufenden Runde schon dran war. `remainingThisRound()` = aktive Personen minus bereits gezogene → garantiert jede aktive Person genau einmal pro Runde.
- `isClosingPerson(id)` ist true, wenn die Person zuletzt gezogen wurde **und** niemand mehr offen ist → sie bekommt das „Wort zum Sonntag" (🎤). Diese Bedingung steuert Badge, Bühnen-Highlight und die Sprachansage.
- Deaktivieren einer Person entfernt sie aus `roundOrder`; „Runde zurücksetzen" leert `roundOrder`.

## Fallstricke

- **Typografische vs. ASCII-Anführungszeichen in JS-Strings:** Die UI-Texte sind deutsch und nutzen `„…"`. Ein versehentliches ASCII-`"` (U+0022) innerhalb eines mit `"` begrenzten JS-Strings beendet das Literal vorzeitig → `SyntaxError`. Innerhalb von JS-Strings ausschließlich typografische Anführungszeichen (`„` `"`) verwenden.
- Page-Funktionen sind nicht global adressierbar aus einem Extension-„isolated world"; automatisierte Verifikation muss über echte DOM-Events (Klicks, `submit`/`change` dispatchen) laufen, nicht über direkte Funktionsaufrufe.
- Konsolenfehler mit Adresse `0:0` vom Typ „message channel closed" stammen von Browser-Extensions, nicht von der App (der App-Code nutzt keine `chrome.runtime`-APIs).
