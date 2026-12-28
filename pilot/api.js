/* Zugriff auf die Pilotdaten. Zwei Varianten mit denselben Funktionen:
   live = Supabase-Funktionen aus supabase/schema.sql, demo = nur im Speicher dieser Seite. */
(function () {
  'use strict';
  var C = window.PILOT_CONFIG;

  function Fehler(art) { var e = new Error(art); e.art = art; return e; }

  function live() {
    var token = null;   // Admin-Anmeldung, nur im Arbeitsspeicher
    function ruf(pfad, daten, bearer) {
      var kopf = { 'Content-Type': 'application/json', apikey: C.schluessel };
      if (bearer) kopf.Authorization = 'Bearer ' + bearer;
      return fetch(C.url + pfad, { method: 'POST', headers: kopf, body: JSON.stringify(daten), credentials: 'omit', referrerPolicy: 'no-referrer' })
        .catch(function () { throw Fehler('netz'); })
        .then(function (r) {
          return r.text().then(function (t) {
            var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { /* leer */ }
            if (r.ok) return j;
            if (r.status === 401 || (j && j.message === 'kein_zugang')) throw Fehler('kein_zugang');
            throw Fehler(r.status === 400 && pfad.indexOf('/auth/') === 0 ? 'kein_zugang' : 'server');
          });
        });
    }
    function rpc(name, daten, admin) { return ruf('/rest/v1/rpc/' + name, daten || {}, admin ? token : null); }
    return {
      stand: function (c) { return rpc('pilot_stand', { p_anmeldung: c }); },
      einwilligen: function (c, g) { return rpc('pilot_einwilligen', { p_anmeldung: c, p_textversion: C.textversion, p_mindestens_18: true, p_auswertung: true, p_gespraech: g }); },
      einheit: function (c, id, fertig) { return rpc('pilot_einheit', { p_anmeldung: c, p_einheit: id, p_fertig: fertig }); },
      antworten: function (c, wann, a) { return rpc('pilot_antworten', { p_anmeldung: c, p_zeitpunkt: wann, p_antworten: a }); },
      eintraege: function (c, inhalt) { return rpc('pilot_eintraege', { p_anmeldung: c, p_inhalt: inhalt }); },
      loeschen: function (c) { return rpc('pilot_loeschen', { p_anmeldung: c }); },
      adminAnmelden: function (mail, passwort) {
        return ruf('/auth/v1/token?grant_type=password', { email: mail, password: passwort }).then(function (j) { token = j.access_token; });
      },
      adminAbmelden: function () { var t = token; token = null; return ruf('/auth/v1/logout', {}, t).catch(function () {}); },
      adminUebersicht: function () { return rpc('pilot_admin_uebersicht', {}, true); },
      adminZugaenge: function (a) { return rpc('pilot_admin_zugaenge', { p_anmeldungen: a }, true); },
      adminLoeschen: function (nr) { return rpc('pilot_admin_loeschen', { p_nr: nr }, true); }
    };
  }

  function demo() {
    var ids = []; window.PILOT_INHALTE.module.forEach(function (m) { m.einheiten.forEach(function (e) { ids.push(e.id); }); });
    var richtig = { situation: null, geldquelle: null, bedarf: null, sicherheit: null, notgroschen: 2, spaeterzahlen: 3, gehalt: 1, inflation: 3 };
    function vor(tage) { return new Date(Date.now() - tage * 864e5).toISOString(); }
    // Beispielpersonen: [abgeschlossen, begonnen, Antworten in der Reihenfolge von "richtig", Tage seit Aktivität, Gespräch]
    var leute = [
      [0, 0, null, null, false],
      [5, 5, [2, 1, 3, 2, 2, 3, 9, 3], 0.2, true], [5, 5, [3, 3, 7, 3, 2, 3, 1, 3], 1, false], [4, 5, [1, 2, 4, 1, 2, 3, 9, 3], 2, true], [3, 4, [3, 2, 1, 2, 1, 3, 1, 3], 1, false],
      [3, 3, [1, 3, 3, 1, 9, 3, 9, 3], 8, true], [2, 3, [2, 1, 1, 2, 2, 1, 2, 1], 3, false], [5, 5, [3, 4, 3, 3, 2, 3, 1, 3], 4, true], [1, 2, [4, 6, 2, 0, 3, 3, 9, 9], 9, false],
      [1, 1, [3, 3, 5, 2, 2, 3, 9, 3], 11, true], [4, 4, [2, 1, 3, 2, 2, 3, 1, 3], 2, false], [0, 1, null, 6, false], [0, 0, null, null, false]
    ].map(function (l, i) {
      var p = { nr: i + 1, code: 'X' + i, einwilligung: null, letzte: null, fortschritt: {}, antworten: [], eintraege: null };
      if (l[3] !== null) {
        p.einwilligung = { textversion: C.textversion, zugestimmt_am: vor(12), mindestens_18: true, auswertung: true, gespraech: l[4] };
        p.letzte = vor(l[3]);
        ids.forEach(function (id, k) { if (k < l[1]) p.fortschritt[id] = { begonnen: vor(12 - k), fertig: k < l[0] ? vor(12 - k) : null }; });
      }
      if (l[2]) Object.keys(richtig).forEach(function (f, k) { p.antworten.push({ zeitpunkt: 'vorher', frage: f, antwort: l[2][k], am: vor(12) }); });
      return p;
    });
    var bereit = window.PILOT_TRESOR.ausCode('TEST-TEST-2345').then(function (z) { leute[0].code = z.anmeldung; });
    var naechste = leute.length + 1;
    function finde(c) { return leute.filter(function (p) { return p.code === c; })[0]; }
    function mit(c) { var p = finde(c); if (!p || !p.einwilligung) throw Fehler('kein_zugang'); return p; }
    function spaeter(f) { return function () { var a = arguments; return bereit.then(function () { return new Promise(function (ok, nein) { setTimeout(function () { try { ok(f.apply(null, a)); } catch (e) { nein(e); } }, 120); }); }); }; }
    var jetzt = function () { return new Date().toISOString(); };
    return {
      stand: spaeter(function (c) {
        var p = finde(c); if (!p) return { gueltig: false };
        return { gueltig: true, einwilligung: p.einwilligung, letzte_aktivitaet: p.letzte, antworten: p.antworten.slice(), eintraege: p.eintraege,
          fortschritt: Object.keys(p.fortschritt).map(function (id) { return { einheit: id, begonnen: p.fortschritt[id].begonnen, fertig: p.fortschritt[id].fertig }; }) };
      }),
      einwilligen: spaeter(function (c, g) { var p = finde(c); if (!p) throw Fehler('kein_zugang'); p.einwilligung = p.einwilligung || { textversion: C.textversion, zugestimmt_am: jetzt(), mindestens_18: true, auswertung: true, gespraech: g }; }),
      einheit: spaeter(function (c, id, fertig) { var p = mit(c), f = p.fortschritt[id] = p.fortschritt[id] || { begonnen: jetzt(), fertig: null }; if (fertig && !f.fertig) f.fertig = jetzt(); p.letzte = jetzt(); }),
      antworten: spaeter(function (c, wann, a) { var p = mit(c); Object.keys(a).forEach(function (f) { if (!p.antworten.some(function (x) { return x.zeitpunkt === wann && x.frage === f; })) p.antworten.push({ zeitpunkt: wann, frage: f, antwort: a[f], am: jetzt() }); }); p.letzte = jetzt(); }),
      eintraege: spaeter(function (c, inhalt) { mit(c).eintraege = inhalt; }),
      loeschen: spaeter(function (c) { var p = finde(c); if (!p) throw Fehler('kein_zugang'); leute.splice(leute.indexOf(p), 1); }),
      adminAnmelden: spaeter(function () {}), adminAbmelden: spaeter(function () {}),
      adminUebersicht: spaeter(function () {
        return leute.map(function (p) {
          var alle = Object.keys(p.fortschritt);
          return { nr: p.nr, zugestimmt_am: p.einwilligung && p.einwilligung.zugestimmt_am, gespraech: !!(p.einwilligung && p.einwilligung.gespraech), letzte_aktivitaet: p.letzte,
            begonnen: alle, fertig: alle.filter(function (id) { return p.fortschritt[id].fertig; }),
            antworten: p.antworten.map(function (a) { return { zeitpunkt: a.zeitpunkt, frage: a.frage, antwort: a.antwort, richtig: richtig[a.frage] == null ? null : richtig[a.frage] === a.antwort }; }) };
        });
      }),
      adminZugaenge: spaeter(function (a) {
        return a.map(function (x) { leute.push({ nr: naechste, code: x, einwilligung: null, letzte: null, fortschritt: {}, antworten: [], eintraege: null }); return naechste++; });
      }),
      adminLoeschen: spaeter(function (nr) { leute = leute.filter(function (p) { return p.nr !== nr; }); })
    };
  }

  if (C.modus === 'live' && !(C.url && C.schluessel)) throw new Error('config.js: url und schluessel fehlen');
  var api = window.PILOT_API = C.modus === 'live' ? live() : demo();
  // Codes entstehen hier im Browser. Die Datenbank bekommt nur die Anmeldewerte.
  api.adminCodes = function (n) {
    var codes = []; while (codes.length < n) codes.push(window.PILOT_TRESOR.neuerCode());
    return Promise.all(codes.map(window.PILOT_TRESOR.ausCode))
      .then(function (z) { return api.adminZugaenge(z.map(function (x) { return x.anmeldung; })); })
      .then(function (nrn) { return nrn.map(function (nr, i) { return { nr: nr, code: codes[i] }; }); });
  };
})();
