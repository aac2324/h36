/* Monitoring für Ana: wer ist wie weit, wo steigen Leute aus, was kam beim Startcheck heraus.
   Zeigt nur Nummern (P01 …). Welche Person dahintersteckt, steht nur in Anas eigener Liste. */
(function () {
  'use strict';
  var C = window.PILOT_CONFIG, API = window.PILOT_API, wurzel = document.getElementById('auswertung');
  var einheiten = []; window.PILOT_INHALTE.module.forEach(function (m) { m.einheiten.forEach(function (e) { einheiten.push(e); }); });
  function h(tag, attr) {
    var el = document.createElement(tag), a = attr || {};
    Object.keys(a).forEach(function (k) {
      if (k === 'class') el.className = a[k]; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), a[k]);
      else if (a[k] === true) el.setAttribute(k, ''); else if (a[k] !== false && a[k] != null) el.setAttribute(k, a[k]);
    });
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c != null && c !== false) el.append(c); });
    return el;
  }
  function name(nr) { return 'P' + String(nr).padStart(2, '0'); }
  function text(e) { return e && e.art === 'kein_zugang' ? 'Anmeldung abgelaufen oder ohne Zugriff. Lade die Seite neu und melde dich noch mal an.' : e && e.art === 'netz' ? 'Keine Verbindung zur Datenbank. Im Gratis-Tarif pausiert sie nach einer Woche ohne Nutzung.' : 'Das hat nicht geklappt. Versuch es noch mal.'; }
  function her(iso) {
    if (!iso) return '–';
    var t = Math.floor((Date.now() - new Date(iso)) / 864e5);
    return t < 1 ? 'in den letzten 24 Std.' : t === 1 ? 'vor 1 Tag' : 'vor ' + t + ' Tagen';
  }

  function anmelden(hinweis) {
    var mail = h('input', { id: 'mail', type: 'email', autocomplete: 'username', required: true }), pw = h('input', { id: 'passwort', type: 'password', autocomplete: 'current-password', required: true });
    var info = h('p', { class: 'fehler', role: 'alert' }, hinweis || '');
    wurzel.replaceChildren(h('div', { class: 'wrap schmal seite' }, h('h1', null, 'Anmelden'),
      h('form', { class: 'formular', onsubmit: function (ev) {
        ev.preventDefault(); info.textContent = '';
        API.adminAnmelden(mail.value, pw.value).then(laden).catch(function (e) { info.textContent = e.art === 'netz' ? text(e) : 'E-Mail oder Passwort stimmt nicht.'; });
      } }, h('label', { for: 'mail' }, 'E-Mail'), mail, h('label', { for: 'passwort' }, 'Passwort'), pw, info, h('button', { class: 'btn btn-primary', type: 'submit' }, 'Anmelden'))));
  }

  function laden() { return API.adminUebersicht().then(zeichnen); }

  function zeichnen(alle) {
    var dabei = alle.filter(function (p) { return p.zugestimmt_am; }), n = dabei.length;
    function zahl(feld, id) { return dabei.filter(function (p) { return p[feld].indexOf(id) >= 0; }).length; }
    var durch = dabei.filter(function (p) { return p.fertig.length === einheiten.length; }).length;
    var still = dabei.filter(function (p) { return p.fertig.length < einheiten.length && p.letzte_aktivitaet && Date.now() - new Date(p.letzte_aktivitaet) > 7 * 864e5; });
    var fragen = {}, angaben = []; einheiten.forEach(function (e) { e.bausteine.forEach(function (b) { if (b.typ === 'frage' && !b.thema) fragen[b.id] = b.kurz; if (b.thema) angaben.push(b); }); });
    var getestet = dabei.filter(function (p) { return p.antworten.some(function (a) { return a.zeitpunkt === 'vorher'; }); });
    function kachel(w, t) { return h('div', { class: 'kachel' }, h('strong', null, String(w)), h('span', null, t)); }
    function balken(a, b, von) {
      var x = h('span', { class: 'fertig' }), y = h('span', { class: 'offen' });
      x.style.setProperty('--wert', (von ? a / von * 100 : 0) + '%'); y.style.setProperty('--wert', (von ? b / von * 100 : 0) + '%');
      return h('div', { class: 'stapel', 'aria-hidden': 'true' }, x, y);
    }
    var info = h('p', { class: 'fehler', role: 'alert' }), codes = h('div', { class: 'neue-codes' });
    var anzahl = h('input', { id: 'anzahl', type: 'number', min: '1', max: '30', value: '5' });

    wurzel.replaceChildren(h('div', { class: 'wrap seite auswertung' },
      h('div', { class: 'titelzeile' }, h('h1', null, 'So läuft der Pilot'),
        h('button', { class: 'btn btn-ghost', type: 'button', onclick: function () { laden().catch(function (e) { info.textContent = text(e); }); } }, 'Aktualisieren')),
      C.modus === 'demo' && h('p', { class: 'klein' }, 'Beispieldaten. P01 bist du, wenn du in dieser Vorschau den Testcode benutzt.'), info,
      h('div', { class: 'kacheln' }, kachel(alle.length, 'Codes vergeben'), kachel(n, 'haben zugestimmt'), kachel(durch, 'mit allem durch'), kachel(still.length, 'seit über 7 Tagen still')),
      still.length ? h('p', null, 'Nachfragen lohnt sich bei ' + still.map(function (p) { return name(p.nr) + (p.gespraech ? ' (Gespräch erlaubt)' : ''); }).join(', ') + '.') : null,

      h('h2', null, 'Wo Leute aussteigen'),
      h('p', { class: 'klein' }, 'Von ' + n + ' Personen mit Einwilligung. Dunkel: abgeschlossen, hell: nur angefangen.'),
      h('div', { class: 'verlauf' }, einheiten.map(function (e) {
        var f = zahl('fertig', e.id), b = zahl('begonnen', e.id);
        return h('div', { class: 'verlauf-zeile' }, h('span', null, 'Modul ' + e.modul_nr + ' · ' + e.titel), balken(f, b - f, n), h('span', { class: 'wertzahl' }, f + ' fertig' + (b - f ? ', ' + (b - f) + ' offen' : '')));
      })),

      h('h2', null, 'Wer mitmacht und was gebraucht wird'),
      h('p', { class: 'klein' }, 'Aus dem Startcheck von ' + getestet.length + ' Personen. Antworten, die niemand gewählt hat, fehlen hier.'),
      angaben.map(function (b) {
        var gruppen = b.optionen.map(function (o) {
          return [o[1], getestet.filter(function (p) { return p.antworten.some(function (a) { return a.zeitpunkt === 'vorher' && a.frage === b.id && a.antwort === o[0]; }); }).length];
        }).filter(function (g) { return g[1]; });
        if (b.id !== 'sicherheit') gruppen.sort(function (x, y) { return y[1] - x[1]; });
        return h('section', { class: 'angabe' }, h('h3', null, b.kurz), h('div', { class: 'verlauf' }, gruppen.map(function (g) {
          return h('div', { class: 'verlauf-zeile' }, h('span', null, g[0]), balken(g[1], 0, getestet.length), h('span', { class: 'wertzahl' }, String(g[1])));
        })));
      }),

      h('h2', null, 'Was sie schon wissen'),
      h('p', { class: 'klein' }, getestet.length + ' Personen haben die Wissensfragen beantwortet. Bei so wenigen zählen die absoluten Zahlen, nicht Prozente.'),
      h('div', { class: 'verlauf' }, Object.keys(fragen).map(function (f) {
        var a = getestet.map(function (p) { return p.antworten.filter(function (x) { return x.zeitpunkt === 'vorher' && x.frage === f; })[0]; }).filter(Boolean);
        var r = a.filter(function (x) { return x.richtig; }).length, w = a.filter(function (x) { return x.antwort === 9; }).length;
        return h('div', { class: 'verlauf-zeile' }, h('span', null, fragen[f]), balken(r, 0, getestet.length), h('span', { class: 'wertzahl' }, r + ' richtig, ' + w + ' „Weiß ich nicht“'));
      })),

      h('h2', null, 'Alle Codes'),
      h('div', { class: 'tabelle' }, h('table', null,
        h('thead', null, h('tr', null, ['Code', 'Fortschritt', 'Zuletzt aktiv', 'Wissen', 'Gespräch', ''].map(function (t) { return h('th', { scope: 'col' }, t || h('span', { class: 'nur-vorlesen' }, 'Löschen')); }))),
        h('tbody', null, alle.map(function (p) {
          var v = p.antworten.filter(function (a) { return a.zeitpunkt === 'vorher'; });
          var weg = h('button', { class: 'textknopf', type: 'button', 'aria-label': name(p.nr) + ' löschen', onclick: function () {
            if (!weg.dataset.sicher) { weg.dataset.sicher = '1'; weg.textContent = 'Endgültig löschen?'; setTimeout(function () { delete weg.dataset.sicher; weg.textContent = 'Löschen'; }, 5000); return; }
            API.adminLoeschen(p.nr).then(laden).catch(function (e) { info.textContent = text(e); info.scrollIntoView(); });
          } }, 'Löschen');
          return h('tr', null, h('th', { scope: 'row' }, name(p.nr)),
            h('td', null, p.zugestimmt_am ? h('span', { class: 'punkte', role: 'img', 'aria-label': p.fertig.length + ' von ' + einheiten.length + ' fertig' }, einheiten.map(function (e) { return h('span', { class: p.fertig.indexOf(e.id) >= 0 ? 'fertig' : p.begonnen.indexOf(e.id) >= 0 ? 'offen' : '' }); })) : 'noch nicht zugestimmt'),
            h('td', null, her(p.letzte_aktivitaet)), h('td', null, v.length ? v.filter(function (a) { return a.richtig; }).length + ' von ' + Object.keys(fragen).length : '–'), h('td', null, p.zugestimmt_am ? (p.gespraech ? 'ja' : 'nein') : '–'), h('td', null, weg));
        })))),
      h('p', { class: 'klein' }, 'Fehlt eine Nummer, hat die Person ihre Daten gelöscht. Dann lösch sie bitte auch aus deiner Liste mit Namen und Nummern. Hat jemand den Code verloren, lösch die Nummer und gib einen neuen Code aus. Die Person fängt dann von vorn an.'),

      h('h2', null, 'Neue Codes'),
      h('form', { class: 'codes-form', onsubmit: function (ev) {
        ev.preventDefault();
        API.adminCodes(Number(anzahl.value)).then(function (neu) {
          var feld = h('textarea', { id: 'neue-codes', readonly: true, rows: String(Math.min(neu.length, 12)), 'aria-label': 'Neue Codes' }, neu.map(function (c) { return name(c.nr) + '\t' + c.code; }).join('\n'));
          codes.replaceChildren(h('p', null, h('strong', null, 'Gib jeder Person ihren Code und notier dir nur Name und Nummer.'), ' Bewahr die Codes danach nicht auf, denn mit ihnen lassen sich die persönlichen Einträge lesen. Sie werden nur dieses eine Mal angezeigt.'), feld);
          feld.select();
        }).catch(function (e) { codes.replaceChildren(h('p', { class: 'fehler' }, text(e))); });
      } }, h('label', { for: 'anzahl' }, 'Anzahl'), anzahl, h('button', { class: 'btn btn-primary', type: 'submit' }, 'Codes erzeugen')), codes));
  }
  window.PILOT_INHALTE.module.forEach(function (m) { m.einheiten.forEach(function (e) { e.modul_nr = m.nr; }); });
  window.PILOT_AUSWERTUNG = function () { return (C.modus === 'demo' ? laden() : Promise.resolve(anmelden())); };
  if (!document.getElementById('app')) window.PILOT_AUSWERTUNG();
})();
