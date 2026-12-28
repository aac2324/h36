# Pilot Finanzen (pilot.h36.group)

Kurs mit Zugangscode für 10 bis 20 Testnutzer:innen. Bisher fertig: Modul 0 und Modul 1.
Statisch, ohne Framework und Build-Schritt. Der Browser spricht direkt mit Supabase in Frankfurt.

| Datei | Zweck |
|---|---|
| `inhalte.js` | Alle Kurstexte, Fragen und Quellen |
| `app.js` | App für Testnutzer:innen |
| `auswertung.html`, `auswertung.js` | Monitoring und Codes erzeugen, nur mit Anmeldung |
| `tresor.js` | Berechnet aus dem Code Anmeldewert und Schlüssel, verschlüsselt persönliche Einträge |
| `api.js`, `config.js` | Verbindung zur Datenbank, `demo` oder `live` |
| `supabase/schema.sql` | Tabellen, Funktionen und Rechte |
| `vorschau.py` | Baut eine einzelne Vorschau-Datei mit Beispieldaten |

## Einrichten

1. Supabase: neues Projekt in **Central EU (Frankfurt)** anlegen, `supabase/schema.sql` im SQL Editor ausführen.
2. Authentication: Registrierung für neue Nutzer:innen ausschalten. Einen Nutzer für Ana anlegen und freischalten:
   `insert into pilot.admins select id from auth.users where email = '…';`
3. `config.js`: `url` und `schluessel` (publishable key) eintragen, `modus: 'live'`. Niemals den secret key eintragen.
4. Vercel: neues Projekt aus diesem Repo, Root Directory `pilot`, Domain `pilot.h36.group`, DNS-Eintrag bei Porkbun.
5. Unter `/auswertung` anmelden und Codes erzeugen. Sie werden nur einmal angezeigt. Codes nach der Übergabe nicht aufbewahren, nur Name und Nummer notieren.

Neue Einheiten stehen in `inhalte.js` und zusätzlich in der Tabelle `pilot.einheiten`.
Ändert sich Datenschutzhinweis oder Einwilligung, `textversion` in `config.js` hochzählen.

## Nach dem Pilot

Alles löschen: `truncate pilot.personen cascade;` Danach auch die Liste mit Namen und Nummern löschen.
