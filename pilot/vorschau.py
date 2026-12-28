"""Baut aus den Dateien in diesem Ordner eine einzelne HTML-Datei als Vorschau (App und Auswertung, nur Beispieldaten).
Aufruf: python3 vorschau.py ziel.html"""
import base64, pathlib, re, sys

hier = pathlib.Path(__file__).parent
lies = lambda n: (hier / n).read_text('utf-8')
css = re.sub(r'url\((fonts/[^)]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((hier / m[1]).read_bytes()).decode() + ')', lies('styles.css'))
seite = lies('index.html')
seite = re.sub(r'<title>.*?</title>', '<title>Pilot Finanzen Vorschau</title>\n<meta name="claude:search" content="Klickbare Vorschau eines Online-Kurses zu Geld für junge Menschen: Anmeldung mit Zugangscode, Einwilligung, Einstieg und Modul 1 mit Selbsttest. Ein Schalter oben wechselt zur Auswertung mit Beispieldaten. Farben Apricot, Aubergine und Hellblau.">', seite)
seite = seite.replace('<link rel="icon" type="image/svg+xml" href="favicon.svg">\n', '').replace('<link rel="stylesheet" href="styles.css">', '<style>' + css + '''
.wechsel{display:flex;justify-content:center;gap:.5rem;flex-wrap:wrap;background:var(--sky);padding:0 1rem .75rem}
.wechsel button{min-height:2.75rem;padding:0 1.25rem;border-radius:2rem;border:2px solid var(--night);background:none;color:var(--night);font:700 1rem/1 var(--display);cursor:pointer}
.wechsel button[aria-pressed=true]{background:var(--night);color:var(--white)}</style>''')
seite = seite.replace('<header class="oben">', '<div class="wechsel" role="group" aria-label="Ansicht"><button type="button" id="sicht-app" aria-pressed="true">App für Testnutzer:innen</button><button type="button" id="sicht-auswertung" aria-pressed="false">Auswertung für Ana</button></div>\n<header class="oben">', 1)
seite = seite.replace('<footer class="unten">', '<main id="auswertung" hidden></main>\n<footer class="unten">', 1)
konfig = re.sub(r"modus: '\w+'", "modus: 'demo'", lies('config.js'))
skripte = [konfig] + [lies(n) for n in ('inhalte.js', 'tresor.js', 'api.js', 'app.js', 'auswertung.js')] + ['''
(function(){var a=document.getElementById('sicht-app'),b=document.getElementById('sicht-auswertung');
function sicht(x){document.getElementById('app').hidden=x;document.querySelector('.oben').hidden=x;document.getElementById('auswertung').hidden=!x;a.setAttribute('aria-pressed',!x);b.setAttribute('aria-pressed',x);if(x)window.PILOT_AUSWERTUNG();window.scrollTo(0,0);}
a.onclick=function(){sicht(false)};b.onclick=function(){sicht(true)};window.addEventListener('hashchange',function(){sicht(false)});})();''']
seite = re.sub(r'(<script src="[^"]+"></script>\n)+', lambda m: ''.join('<script>' + s + '</script>\n' for s in skripte), seite)
pathlib.Path(sys.argv[1]).write_text(seite, 'utf-8')
