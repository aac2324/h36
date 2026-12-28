/* Pilot Finanzen, App für Testnutzer:innen. Ohne Framework und ohne Build-Schritt.
   Alles wird über h() als Text eingesetzt, nie als HTML. */
(function () {
  'use strict';
  var C = window.PILOT_CONFIG, I = window.PILOT_INHALTE, API = window.PILOT_API;
  var app = document.getElementById('app');
  var einheiten = {}, reihenfolge = [];
  I.module.forEach(function (m) { m.einheiten.forEach(function (e) { e.modul = m; einheiten[e.id] = e; reihenfolge.push(e.id); }); });

  /* ---------- Kleine Helfer ---------- */
  function h(tag, attr) {
    var el = document.createElement(tag), a = attr || {};
    Object.keys(a).forEach(function (k) {
      if (k === 'class') el.className = a[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), a[k]);
      else if (a[k] === true) el.setAttribute(k, '');
      else if (a[k] !== false && a[k] != null) el.setAttribute(k, a[k]);
    });
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c != null && c !== false) el.append(c); });
    return el;
  }
  function p(t) { return h('p', null, t); }
  function datum(iso) { return iso ? new Date(iso).toLocaleString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'noch nie'; }
  var fehlertext = {
    netz: 'Keine Verbindung. Prüf dein Internet und versuch es noch mal.',
    server: 'Das hat gerade nicht geklappt. Versuch es in ein paar Minuten noch mal.',
    kein_zugang: 'Dein Code ist nicht mehr gültig. Schreib uns an kontakt@h36.group.'
  };
  function meldung(e) { return fehlertext[e && e.art] || fehlertext.server; }

  /* ---------- Schlüssel auf dem Gerät ----------
     Nur der Schlüssel aus dem Code liegt im Browser, keine Einträge.
     Ohne Häkchen „angemeldet bleiben“ ist er nach dem Schließen des Tabs weg. */
  var geraet = {
    lies: function () { try { return sessionStorage.getItem('pilot.schluessel') || localStorage.getItem('pilot.schluessel'); } catch (e) { return null; } },
    merke: function (dauerhaft) { try { (dauerhaft ? localStorage : sessionStorage).setItem('pilot.schluessel', zugang.haupt); } catch (e) { /* privater Modus */ } },
    leeren: function () { try { sessionStorage.removeItem('pilot.schluessel'); localStorage.removeItem('pilot.schluessel'); } catch (e) { /* egal */ } }
  };

  /* ---------- Persönliche Einträge, verschlüsselt mit dem Schlüssel aus dem Code ---------- */
  var zugang = null, stand = null, eintraege = {}, geaendert = {};
  function merk(k, v) { eintraege[k] = v; geaendert[k] = true; }
  function sichern() {
    if (!Object.keys(geaendert).length) return Promise.resolve();
    // Erst den aktuellen Stand holen, damit ein zweites Gerät nichts verliert
    return neuLaden().then(function () { return window.PILOT_TRESOR.zu(zugang.key, eintraege); })
      .then(function (t) { return API.eintraege(zugang.anmeldung, t); }).then(function () { geaendert = {}; });
  }
  function status(id) { return stand.fortschritt.filter(function (f) { return f.einheit === id; })[0]; }
  function fertig(id) { var s = status(id); return !!(s && s.fertig); }
  function neuLaden() {
    return API.stand(zugang.anmeldung).then(function (s) {
      if (!s.gueltig) { var e = new Error(); e.art = 'kein_zugang'; throw e; }
      return window.PILOT_TRESOR.auf(zugang.key, s.eintraege).then(function (neu) {
        Object.keys(geaendert).forEach(function (k) { neu[k] = eintraege[k]; });
        eintraege = neu; stand = s;
      });
    });
  }
  function abmelden() { geraet.leeren(); zugang = stand = null; eintraege = {}; geaendert = {}; }

  function zeige() {
    app.replaceChildren.apply(app, arguments);
    window.scrollTo(0, 0);
    var t = app.querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  }
  function geh(ziel) { if (location.hash === '#' + ziel) route(); else location.hash = ziel; }
  // Button, der während des Speicherns gesperrt ist und Fehler direkt darunter zeigt
  function aktion(text, klasse, tu) {
    var info = h('p', { class: 'fehler', role: 'alert' });
    var b = h('button', { class: 'btn ' + klasse, type: 'button', onclick: function () {
      b.disabled = true; info.textContent = '';
      Promise.resolve().then(tu).catch(function (e) { info.textContent = meldung(e); }).then(function () { b.disabled = false; });
    } }, text);
    return h('div', { class: 'aktion' }, b, info);
  }

  /* ---------- Anmeldung ---------- */
  function anmeldung(hinweis) {
    var feld = h('input', { id: 'code', name: 'zugang', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '20', placeholder: 'XXXX-XXXX-XXXX', 'aria-describedby': 'codefehler' });
    feld.addEventListener('input', function () {
      var am = feld.selectionStart === feld.value.length;
      var roh = feld.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
      if (am) feld.value = roh.replace(/(.{4})(?=.)/g, '$1-');
    });
    var bleib = h('input', { id: 'bleib', type: 'checkbox' });
    var info = h('p', { class: 'fehler', id: 'codefehler', role: 'alert' }, hinweis || '');
    var los = h('button', { class: 'btn btn-dark', type: 'submit' }, 'Weiter');
    var form = h('form', { class: 'ausweis', onsubmit: function (ev) {
      ev.preventDefault();
      if (feld.value.replace(/[^A-Za-z0-9]/g, '').length < 12) { info.textContent = 'Der Code hat 12 Zeichen. Schau noch mal nach.'; feld.focus(); return; }
      los.disabled = true; info.textContent = '';
      window.PILOT_TRESOR.ausCode(feld.value).then(function (z) { zugang = z; return neuLaden(); }).then(function () {
        // Erst mit Einwilligung wird etwas auf dem Gerät gemerkt
        if (stand.einwilligung) { geraet.merke(bleib.checked); geh('start'); } else einwilligung(bleib.checked);
      }).catch(function (e) {
        abmelden();
        if (e.art === 'kein_zugang') { info.textContent = 'Diesen Code kennen wir nicht. Prüf ihn noch mal oder schreib uns an kontakt@h36.group.'; feld.focus(); } else info.textContent = meldung(e);
      }).then(function () { los.disabled = false; });
    } },
      h('div', { class: 'ausweis-kopf' }, h('strong', null, 'Lebensführerschein'), h('span', null, 'Pilot Finanzen')),
      h('div', { class: 'ausweis-feld' }, h('label', { for: 'code' }, 'Dein Zugangscode'), feld, info),
      h('label', { class: 'haken' }, bleib, h('span', null, 'Auf diesem Gerät angemeldet bleiben. Nur ankreuzen, wenn es dein eigenes ist.')),
      los);
    zeige(h('section', { class: 'tor' }, h('div', { class: 'wrap schmal' },
      h('h1', null, 'Was dir in der Schule keiner erklärt hat.'),
      h('p', { class: 'lead' }, 'Schön, dass du mittestest. Gib deinen Code ein, dann geht’s los.'),
      form,
      C.modus === 'demo' && h('p', { class: 'demo-code' }, 'Zum Ausprobieren: ', h('button', { type: 'button', class: 'textknopf', onclick: function () { feld.value = 'TEST-TEST-2345'; feld.focus(); } }, 'Code TEST-TEST-2345 einsetzen')),
      h('p', null, 'Name oder E-Mail brauchen wir hier nicht. Was wir speichern, steht im ', h('a', { href: '#datenschutz' }, 'Datenschutzhinweis'), '.'))));
  }

  /* ---------- Einwilligung ---------- */
  function einwilligung(dauerhaft) {
    var alter = h('input', { id: 'ok-alter', type: 'checkbox' }), auswertung = h('input', { id: 'ok-auswertung', type: 'checkbox' }), gespraech = h('input', { id: 'ok-gespraech', type: 'checkbox' });
    var info = h('p', { class: 'fehler', role: 'alert' });
    function haken(feld, text, art) { return h('label', { class: 'haken karte' }, feld, h('span', null, text, ' ', h('em', null, art))); }
    zeige(h('div', { class: 'wrap schmal seite' },
      h('h1', null, 'Bevor du startest'),
      h('p', { class: 'lead' }, 'Du testest den Lebensführerschein als eine der ersten Personen. Damit wir ihn verbessern können, möchten wir sehen, wie du ihn nutzt. Dafür brauchen wir dein Okay.'),
      haken(alter, 'Ich bin mindestens 18 Jahre alt.', '(Pflicht)'),
      haken(auswertung, 'Ich bin einverstanden, dass das Lebensführerschein-Team meinen Lernfortschritt, meine letzte Aktivität, meine Angaben zu meiner Situation und zu meinem Bedarf, meine Testergebnisse und meine Antwort auf die Empfehlungsfrage unter meinem Zugangscode speichert und auswertet, um das Programm zu testen und zu verbessern. Meine persönlichen Einträge werden verschlüsselt gespeichert, das Team kann sie nicht lesen. Ich weiß, dass der Code mir zugeordnet werden kann.', '(Pflicht)'),
      haken(gespraech, 'Ich will für ein kurzes Gespräch über meine Erfahrungen kontaktiert werden.', '(Freiwillig)'),
      h('p', null, 'Mitmachen ist freiwillig. Du kannst deine Einwilligung jederzeit widerrufen, ohne Nachteile: unter „Deine Daten“ oder mit einer Nachricht an kontakt@h36.group. Alle Details stehen im ', h('a', { href: '#datenschutz', onclick: function (e) { e.preventDefault(); rechtstext('datenschutz', function () { app.replaceChildren(hier); window.scrollTo(0, 0); }); } }, 'Datenschutzhinweis'), '.'),
      info,
      h('div', { class: 'knoepfe' },
        h('button', { class: 'btn btn-primary', type: 'button', onclick: function (ev) {
          if (!alter.checked || !auswertung.checked) { info.textContent = 'Für die Teilnahme brauchen wir die ersten beiden Häkchen.'; return; }
          var b = ev.currentTarget; b.disabled = true; info.textContent = '';
          API.einwilligen(zugang.anmeldung, gespraech.checked).then(neuLaden).then(function () { geraet.merke(dauerhaft); geh('start'); })
            .catch(function (e) { info.textContent = meldung(e); b.disabled = false; });
        } }, 'Einverstanden, los geht’s'),
        h('button', { class: 'btn btn-ghost', type: 'button', onclick: function () { abmelden(); anmeldung('Alles klar. Wir haben nichts gespeichert. Falls du es dir anders überlegst, funktioniert dein Code weiter.'); } }, 'Nein, danke'))));
    var hier = app.firstChild;
  }

  /* ---------- Startseite ---------- */
  function start() {
    var naechste = reihenfolge.filter(function (id) { return !fertig(id); })[0], warum = eintraege.warum;
    var n = reihenfolge.filter(fertig).length;
    zeige(
      h('section', { class: 'kopf' }, h('div', { class: 'wrap schmal' },
        h('h1', null, naechste ? (n ? 'Weiter geht’s.' : 'Los geht’s.') : 'Geschafft, für den Moment.'),
        h('div', { class: 'balken', role: 'img', 'aria-label': n + ' von ' + reihenfolge.length + ' Einheiten geschafft' }, reihenfolge.map(function (id) { return h('span', { class: fertig(id) ? 'voll' : '' }); })),
        h('p', null, n + ' von ' + reihenfolge.length + ' Einheiten geschafft'),
        naechste ? h('a', { class: 'btn btn-primary', href: '#' + naechste }, einheiten[naechste].titel + ' · ' + einheiten[naechste].dauer + ' Min.')
          : p('Du bist mit allem durch, was gerade offen ist. Wir sagen dir Bescheid, sobald Modul 2 da ist.'))),
      h('div', { class: 'wrap schmal seite' },
        warum && warum.length && h('div', { class: 'warum' }, h('h2', null, 'Dein Warum'), h('ul', null, warum.map(function (w) { return h('li', null, w); })), nurDu()),
        I.module.map(function (m) {
          return h('section', { class: 'modul' },
            h('h2', null, h('span', { class: 'num', 'aria-hidden': 'true' }, String(m.nr)), m.titel), p(m.ziel),
            h('ul', { class: 'einheiten' }, m.einheiten.map(function (e) {
              var f = fertig(e.id), zu = (f && e.test) || (!f && e.id !== reihenfolge[0] && !fertig(reihenfolge[0]));
              var text = f ? 'Erledigt' : zu ? 'Nach dem Startcheck' : status(e.id) ? 'Angefangen' : e.dauer + ' Min.';
              return h('li', null, h(zu ? 'span' : 'a', { class: 'einheit' + (f ? ' fertig' : zu ? ' zu' : ''), href: zu ? null : '#' + e.id }, h('strong', null, e.titel), h('span', null, text)));
            })));
        }),
        h('section', { class: 'modul' }, h('h2', null, 'Kommt noch'), h('ul', { class: 'spaeter' }, I.spaeter.map(function (s) { return h('li', null, s[0] + ' · ' + s[1]); })))));
  }
  function nurDu() { return h('p', { class: 'geraet' }, 'Verschlüsselt, nur für dich lesbar'); }

  /* ---------- Einheit ---------- */
  function einheit(id) {
    var e = einheiten[id], schritt = 0, antworten = {}, lokal = {};
    if ((e.test && fertig(id)) || (id !== reihenfolge[0] && !fertig(reihenfolge[0]))) { geh('start'); return; }
    // Beginn merken. Ein Fehler hier hält niemanden auf, am Ende wird ohnehin gespeichert.
    if (!status(id)) API.einheit(zugang.anmeldung, id, false).then(neuLaden).catch(function () {});

    function abschluss() {
      return sichern()
        .then(function () { return e.test && API.antworten(zugang.anmeldung, e.test, antworten); })
        .then(function () { return API.einheit(zugang.anmeldung, id, true); }).then(neuLaden).then(function () { geh('start'); });
    }
    function schirm() {
      var b = e.bausteine[schritt], letzter = schritt === e.bausteine.length - 1;
      var weiter = letzter ? aktion('Einheit abschließen', 'btn-primary', abschluss)
        : h('div', { class: 'aktion' }, h('button', { class: 'btn btn-primary', type: 'button', onclick: vor }, 'Weiter'));
      var knopf = weiter.querySelector('button');
      function vor() { schritt++; schirm(); }
      function frei(ja) { knopf.disabled = !ja; }
      zeige(h('div', { class: 'wrap schmal einheit-seite' },
        h('div', { class: 'einheit-kopf' },
          h('button', { class: 'textknopf', type: 'button', onclick: function () { if (schritt) { schritt--; schirm(); } else geh('start'); } }, 'Zurück'),
          h('span', null, e.titel + ' · ' + (schritt + 1) + ' von ' + e.bausteine.length),
          h('a', { href: '#start' }, 'Pause')),
        h('div', { class: 'balken', 'aria-hidden': 'true' }, e.bausteine.map(function (_, i) { return h('span', { class: i <= schritt ? 'voll' : '' }); })),
        h('div', { class: 'baustein' }, h('h1', null, b.titel), typen[b.typ](b, frei)),
        weiter,
        letzter && quellen(e)));
    }
    var typen = {
      text: function (b) {
        return [].concat((b.absaetze || []).map(p), b.liste ? h('dl', { class: 'muster' }, b.liste.map(function (l) { return h('div', null, h('dt', null, l[0]), h('dd', null, l[1])); })) : []);
      },
      frage: function (b, frei) {
        frei(antworten[b.id] != null);
        return [wahl(b.id, b.optionen, antworten[b.id], function (w) { antworten[b.id] = w; frei(true); }), h('p', { class: 'klein' }, 'Diese Antwort speichern wir unter deinem Code.')];
      },
      mythos: function (b, frei) {
        var antwort = h('div', { class: 'aufloesung', role: 'status' }), k = 'mythos' + schritt;
        function zeig(w) {
          antwort.replaceChildren(h('strong', null, w === b.richtig ? 'Genau.' : 'Nicht ganz. Richtig ist: ' + b.optionen[b.richtig] + '.'), p(b.erklaerung));
          if (b.quelle) antwort.append(h('p', { class: 'klein' }, 'Quelle: ', h('a', { href: I.quellen[b.quelle].url, target: '_blank', rel: 'noopener noreferrer' }, I.quellen[b.quelle].titel)));
          frei(true);
        }
        frei(false);
        var f = wahl(k, b.optionen.map(function (o, i) { return [i, o]; }), lokal[k], function (w) { lokal[k] = w; zeig(w); });
        if (lokal[k] != null) zeig(lokal[k]);
        return [h('blockquote', null, b.satz), f, antwort];
      },
      auswahl: function (b, frei) {
        var gewaehlt = (eintraege[b.speicher] || []).slice(), info = h('p', { class: 'klein', role: 'status' });
        frei(gewaehlt.length > 0);
        var felder = b.optionen.map(function (o, i) {
          var f = h('input', { type: 'checkbox', id: b.speicher + i });
          f.checked = gewaehlt.indexOf(o) >= 0;
          f.addEventListener('change', function () {
            if (f.checked && gewaehlt.length >= b.max) { f.checked = false; info.textContent = 'Drei sind das Maximum. Nimm erst eine andere Auswahl weg.'; return; }
            info.textContent = '';
            gewaehlt = f.checked ? gewaehlt.concat(o) : gewaehlt.filter(function (x) { return x !== o; });
            merk(b.speicher, gewaehlt); frei(gewaehlt.length > 0);
          });
          return h('label', { class: 'option' }, f, h('span', null, o));
        });
        return [p(b.hinweis), h('div', { class: 'optionen' }, felder), info, nurDu()];
      },
      selbsttest: function (b, frei) {
        var w = lokal.test = lokal.test || [], ergebnis = h('div', { class: 'ergebnis', role: 'status' });
        function rechne() {
          if (b.saetze.filter(function (_, i) { return w[i] != null; }).length < b.saetze.length) { frei(false); return; }
          var summe = {}; b.saetze.forEach(function (s, i) { summe[s[0]] = (summe[s[0]] || 0) + w[i]; });
          var max = Math.max.apply(null, Object.keys(summe).map(function (k) { return summe[k]; }));
          var oben = max < 3 ? [] : Object.keys(summe).filter(function (k) { return summe[k] === max; });
          merk('muster', { oben: oben, summe: summe });
          ergebnis.replaceChildren(h('h2', null, !oben.length ? 'Keins der Muster sticht heraus' : 'Am ehesten: ' + oben.map(function (k) { return b.muster[k].name; }).join(' und ')));
          Object.keys(b.muster).forEach(function (k) {
            var fuell = h('span'); fuell.style.setProperty('--wert', (summe[k] / 6 * 100) + '%');
            ergebnis.append(h('div', { class: 'wert' }, h('span', null, b.muster[k].name), h('div', { class: 'wert-balken', role: 'img', 'aria-label': summe[k] + ' von 6 Punkten' }, fuell)));
          });
          (oben.length ? oben : []).forEach(function (k) { ergebnis.append(p(b.muster[k].text)); });
          if (!oben.length) ergebnis.append(p('Keiner der Sätze passt besonders gut zu dir. Behalt die vier Muster trotzdem im Kopf, manche zeigen sich erst, wenn es ums eigene Geld geht.'));
          ergebnis.append(h('p', { class: 'klein' }, b.fussnote));
          frei(true);
        }
        var fragen = b.saetze.map(function (s, i) {
          return h('fieldset', { class: 'satz' }, h('legend', null, s[1]), h('div', { class: 'skala' }, b.skala.map(function (t, k) {
            var r = h('input', { type: 'radio', name: 'satz' + i, id: 'satz' + i + '-' + k }); r.checked = w[i] === k;
            r.addEventListener('change', function () { w[i] = k; rechne(); });
            return h('label', null, r, h('span', null, t));
          })));
        });
        rechne();
        return [nurDu(), p('Antworte aus dem Bauch heraus. Deine Antworten und das Ergebnis sehen wir nicht.')].concat(fragen, ergebnis);
      },
      aufgabe: function (b) {
        var teile = [];
        if (b.zeigt === 'warum') teile.push(h('ul', { class: 'gross' }, (eintraege.warum || []).map(function (w) { return h('li', null, w); })));
        if (b.zeigt === 'mustersatz') {
          var test = e.bausteine.filter(function (x) { return x.typ === 'selbsttest'; })[0], m = eintraege.muster;
          var s = m && m.oben.length ? m.oben.map(function (k) { return test.muster[k].satz; }) : ['Ich entscheide selbst, was mir Geld bedeutet.'];
          teile.push(h('ul', { class: 'gross' }, s.map(function (x) { return h('li', null, x); })));
        }
        return teile.concat(b.absaetze.map(p));
      }
    };
    schirm();
  }
  function wahl(name, optionen, vorher, beiWahl) {
    return h('div', { class: 'optionen', role: 'radiogroup', 'aria-label': 'Antworten' }, optionen.map(function (o) {
      var r = h('input', { type: 'radio', name: name, id: name + '-' + o[0] }); r.checked = vorher === o[0];
      r.addEventListener('change', function () { beiWahl(o[0]); });
      return h('label', { class: 'option' }, r, h('span', null, o[1]));
    }));
  }
  function quellen(e) {
    return h('details', { class: 'quellen' }, h('summary', null, 'Quellen'), h('ul', null, e.quellen.map(function (q) { return h('li', null, h('a', { href: I.quellen[q].url, target: '_blank', rel: 'noopener noreferrer' }, I.quellen[q].titel)); })),
      h('p', { class: 'klein' }, 'Stand: ' + I.stand + '. Der Kurs erklärt Finanzthemen allgemein und ist keine Anlage-, Steuer- oder Rechtsberatung.'));
  }

  /* ---------- Deine Daten ---------- */
  function daten() {
    var e = stand.einwilligung, fragen = {};
    einheiten['m0-e1'].bausteine.forEach(function (b) { if (b.typ === 'frage') fragen[b.id] = b; });
    function zeile(a, b) { return h('div', null, h('dt', null, a), h('dd', null, b)); }
    var kopiert = h('span', { role: 'status' });
    var sicher = h('div', { class: 'sicher', hidden: true },
      h('p', null, h('strong', null, 'Wirklich alles löschen?'), ' Dein Fortschritt, deine Antworten, deine Einträge und deine Einwilligung werden sofort gelöscht. Dein Code funktioniert danach nicht mehr. Das lässt sich nicht rückgängig machen.'),
      h('div', { class: 'knoepfe' }, aktion('Ja, alles löschen', 'btn-dark', function () {
        return API.loeschen(zugang.anmeldung).then(function () { abmelden(); history.replaceState(null, '', '#start'); kopfzeile(); anmeldung('Deine Daten sind gelöscht. Danke, dass du dabei warst.'); });
      }), h('button', { class: 'btn btn-ghost', type: 'button', onclick: function () { sicher.hidden = true; } }, 'Abbrechen')));
    zeige(h('div', { class: 'wrap schmal seite' },
      h('h1', null, 'Deine Daten'),
      h('p', { class: 'lead' }, 'Das hier ist alles, was wir unter deinem Code gespeichert haben.'),
      h('dl', { class: 'daten' },
        zeile('Einwilligung', datum(e.zugestimmt_am) + (e.gespraech ? ', Gespräch erlaubt' : ', kein Gespräch')),
        zeile('Letzte Aktivität', datum(stand.letzte_aktivitaet)),
        zeile('Einheiten', stand.fortschritt.length ? h('ul', null, stand.fortschritt.map(function (f) { return h('li', null, einheiten[f.einheit].titel + (f.fertig ? ': abgeschlossen' : ': angefangen')); })) : 'noch keine'),
        zeile('Startcheck', stand.antworten.length ? h('ul', null, stand.antworten.map(function (a) {
          var o = fragen[a.frage] && fragen[a.frage].optionen.filter(function (x) { return x[0] === a.antwort; })[0];
          return h('li', null, (fragen[a.frage] ? fragen[a.frage].titel : a.frage) + ' Deine Antwort: ' + (o ? o[1] : a.antwort));
        })) : 'noch keine')),
      h('h2', null, 'Deine persönlichen Einträge'), nurDu(),
      p('Diese Einträge liegen verschlüsselt in unserer Datenbank. Öffnen lassen sie sich nur mit deinem Code.'),
      h('dl', { class: 'daten' },
        zeile('Dein Warum', eintraege.warum && eintraege.warum.length ? h('ul', null, eintraege.warum.map(function (w) { return h('li', null, w); })) : 'noch nichts'),
        zeile('Selbsttest', musterText())),
      h('div', { class: 'knoepfe' },
        h('button', { class: 'btn btn-ghost', type: 'button', onclick: function () {
          Promise.resolve().then(function () { return navigator.clipboard.writeText(JSON.stringify(Object.assign({}, stand, { eintraege: eintraege }), null, 2)); }).then(function () { kopiert.textContent = 'Kopiert.'; }, function () { kopiert.textContent = 'Kopieren geht in diesem Browser nicht.'; });
        } }, 'Daten kopieren'),
        h('button', { class: 'btn btn-ghost', type: 'button', onclick: function () { abmelden(); geh('start'); } }, 'Abmelden')), kopiert,
      h('p', { class: 'klein' }, 'Nach dem Abmelden brauchst du deinen Code wieder. Heb ihn gut auf: Wir haben keine Kopie und können ihn dir nicht noch mal schicken.'),
      h('h2', null, 'Teilnahme beenden'),
      p('Du kannst jederzeit aufhören, ohne Grund und ohne Nachteile. Danach löscht Ana auch deinen Namen aus der getrennten Liste.'),
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: function () { sicher.hidden = false; sicher.querySelector('button').focus(); } }, 'Teilnahme beenden und Daten löschen'), sicher));
  }

  function musterText() {
    var m = eintraege.muster, test = einheiten['m1-e3'].bausteine[0];
    if (!m) return 'noch nichts';
    return m.oben.length ? 'Am ehesten: ' + m.oben.map(function (k) { return test.muster[k].name; }).join(' und ') : 'Kein Muster sticht heraus';
  }

  /* ---------- Rechtstexte ---------- */
  function rechtstext(id, zurueck) {
    zeige(h('div', { class: 'wrap schmal seite recht' },
      h('button', { class: 'textknopf', type: 'button', onclick: zurueck || function () { geh('start'); } }, 'Zurück'),
      document.getElementById('text-' + id).content.cloneNode(true)));
  }

  /* ---------- Navigation ---------- */
  function kopfzeile() { document.getElementById('link-daten').hidden = !(stand && stand.einwilligung); }
  function route() {
    var ziel = location.hash.slice(1) || 'start';
    if (ziel === 'datenschutz' || ziel === 'impressum') { rechtstext(ziel); return; }
    var haupt = geraet.lies();
    if (!zugang && !haupt) { kopfzeile(); anmeldung(); return; }
    (zugang ? Promise.resolve() : window.PILOT_TRESOR.ausHaupt(haupt).then(function (z) { zugang = z; }))
      .then(function () { return stand ? null : neuLaden(); }).then(function () {
      kopfzeile();
      if (!stand.einwilligung) { einwilligung(false); return; }
      if (einheiten[ziel]) einheit(ziel);
      else if (ziel === 'daten') return neuLaden().then(daten);
      else start();
    }).catch(function (e) {
      if (e.art === 'kein_zugang') { abmelden(); kopfzeile(); anmeldung(fehlertext.kein_zugang); return; }
      zeige(h('div', { class: 'wrap schmal seite' }, h('h1', null, 'Gerade keine Verbindung'), p(meldung(e)), h('button', { class: 'btn btn-primary', type: 'button', onclick: route }, 'Noch mal versuchen')));
    });
  }
  window.addEventListener('hashchange', route);
  document.getElementById('demo-hinweis').hidden = C.modus !== 'demo';
  route();
})();
