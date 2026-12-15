# Hinweise für Claude

## Pull Requests
- Pull Requests nach `main` gleich nach dem Anlegen auf automatisches Zusammenführen stellen: `gh pr merge <Nummer> --auto --merge`. GitHub führt sie zusammen, sobald der Pflicht-Test „tests“ grün ist, und löscht den Branch auf GitHub.
- Ist etwas rot: Ursache finden und beheben, den Test nicht mit `--admin` umgehen.

## Zusammenhang mit Rikoschett
- Formklau lädt Aussehen, Menü, Profil und Schriften aus dem Rikoschett-Projekt (`../rikoschett/`). Beide Ordner müssen nebeneinander liegen.
- Die Tests liegen hier in `tests/`, der Testrahmen im Rikoschett-Projekt. Lokal prüfen, im Rikoschett-Ordner: `node tests/alle.mjs formklau`.
