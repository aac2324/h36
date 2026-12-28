# H36 Websites

Statische Seiten, ohne Build-Schritt:

| Ordner   | Domain           |
|----------|------------------|
| `h36/`   | h36.group        |
| `lernen/`| lernen.h36.group |
| `pilot/` | pilot.h36.group (noch nicht eingerichtet, siehe `pilot/README.md`) |

## Hosting auf Vercel

Für jede Seite ein eigenes Vercel-Projekt aus diesem Repo:

1. Vercel → Add New → Project → dieses Repo importieren.
2. **Root Directory**: `h36` (bzw. `lernen`), Framework Preset: *Other*, kein Build Command.
3. Settings → Domains: `h36.group` und `www.h36.group` (bzw. `lernen.h36.group`) eintragen.
4. Die DNS-Einträge, die Vercel anzeigt, beim DNS-Anbieter der Domain setzen.

Jeder Push auf `main` geht automatisch live.

Schriften (Bricolage Grotesque, Inter; SIL Open Font License) liegen in `lernen/fonts/`, es wird nichts von Google geladen.
