# 🎙️ Aussprecher

Kleine Web-App zur Unterstützung des Daily-Standups: Sie wählt per Zufall aus, **wer als Nächstes dran ist**, und markiert die letzte Person mit dem **„Wort zum Sonntag"** (dem Schlusswort – bitte kein Wetter-Talk!).

Reines Frontend, **kein Backend, kein Build-Schritt, kein Internet nötig**. Alles steckt in einer einzigen `index.html`.

## Starten

Wähle eine Variante:

- **Doppelklick:** `index.html` einfach im Browser öffnen (`file://`).
- **Lokaler Static-Server** (empfohlen, damit die Sprachausgabe zuverlässig funktioniert):

  ```bash
  # Python (überall vorhanden)
  python3 -m http.server 8000
  # dann im Browser öffnen:
  # http://localhost:8000
  ```

  ```bash
  # oder mit Node
  npx serve .
  ```

## Bedienung

| Aktion | So geht's |
| --- | --- |
| Teilnehmer hinzufügen | Name eintippen, **Enter** oder **＋ Hinzufügen** |
| Umbenennen | **Doppelklick** auf den Namen (oder ✏️), Enter bestätigt, Esc bricht ab |
| Entfernen | 🗑️ |
| Abwesend markieren | Checkbox links am Namen abwählen (bleibt gespeichert, wird aber nicht gezogen) |
| Für diese Runde überspringen | ⏭️ neben dem Namen (z. B. wenn jemand kurz nicht am Platz ist) – ↩️ nimmt wieder auf |
| Nächste Person ziehen | **🎲 Wer ist dran?** |
| Neue Runde | **↺ Runde zurücksetzen** |
| Audio an/aus | 🔊-Schalter oben rechts |
| Liste aus Datei laden | **📂 Datei importieren** (beliebige `.txt`) |
| `teilnehmer.txt` neu laden | **↻ teilnehmer.txt** (nur mit Web-Server) |
| Liste als Datei speichern | **💾 Export .txt** |

## Teilnehmerliste konfigurieren (`teilnehmer.txt`)

Die Standard-Teilnehmerliste liegt als einfache Textdatei **`teilnehmer.txt`** neben der App – eine Person pro Zeile:

```
# Kommentarzeilen (#) und Leerzeilen werden ignoriert
Alice
Bob
Charlie
...
```

- **Beim ersten Start** (leerer Browser-Speicher) lädt die App die Namen automatisch aus `teilnehmer.txt` – vorausgesetzt, sie wird über einen Web-Server ausgeliefert (siehe *Starten*). Danach liegt die Arbeitsliste im `localStorage` und bleibt persistent.
- **`teilnehmer.txt` bearbeiten** und im UI **↻ teilnehmer.txt** klicken, um die Datei neu einzulesen (überschreibt die aktuelle Liste).
- Alternativ per **📂 Datei importieren** eine beliebige `.txt` wählen – funktioniert auch beim direkten Öffnen via `file://`.
- **💾 Export .txt** lädt die aktuelle Liste als `teilnehmer.txt` herunter; damit kannst du die Datei im Projektordner überschreiben und die Konfiguration versionieren/teilen.

> Hinweis: Beim Öffnen per Doppelklick (`file://`) kann der Browser `teilnehmer.txt` aus Sicherheitsgründen nicht automatisch lesen – dann greift die eingebaute Standardliste, und du kannst die Datei über **📂 Datei importieren** laden. Mit einem lokalen Web-Server klappt das automatische Laden.

## Funktionsweise

- **Faire Runde:** Innerhalb einer Runde wird jede aktive Person **genau einmal** gezogen (kein doppeltes Ziehen). Wenn alle dran waren, erscheint „✅ Runde beendet".
- **Überspringen:** Eine für die laufende Runde übersprungene Person zählt nicht als „dran" und wird nicht gezogen, bleibt aber Teil der Teilnehmerliste. Mit „Runde zurücksetzen" ist sie automatisch wieder dabei.
- **Wort zum Sonntag:** Die zuletzt gezogene Person einer vollständigen Runde bekommt automatisch das Schlusswort (🎤 + eigener Sprach-Hinweis).
- **Persistenz:** Die Teilnehmerliste und die Audio-Einstellung werden im `localStorage` des Browsers gespeichert und bleiben nach einem Reload erhalten.
- **Audio:** Nutzt die Web Speech API (`speechSynthesis`) mit deutscher Stimme, falls der Browser eine anbietet. Ist der Browser ohne Sprachunterstützung, funktioniert alles Übrige normal weiter.

## Technik

- HTML + CSS + Vanilla JavaScript, eine einzige Datei.
- Keine externen Abhängigkeiten / kein CDN → voll offline lauffähig.
- Responsives, kontrastreiches Layout, gut lesbar auf einem geteilten Meeting-Bildschirm.
