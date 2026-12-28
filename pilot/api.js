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
      stand: function (c) { return rpc('pilot_stand', { p_code: c }); },
      einwilligen: function (c, g) { return rpc('pilot_einwilligen', { p_code: c, p_textversion: C.textversion, p_mindestens_16: true, p_auswertung: true, p_gespraech: g }); },
      einheit: function (c, id, fertig) { return rpc('pilot_einheit', { p_code: c, p_einheit: id, p_fertig: fertig }); },
      antworten: function (c, wann, a) { return rpc('pilot_antworten', { p_code: c, p_zeitpunkt: wann, p_antworten: a }); },
      loeschen: function (c) { return rpc('pilot_loeschen', { p_code: c }); },
      adminAnmelden: function (mail, passwort) {
        return ruf('/auth/v1/token?grant_type=password', { email: mail, password: passwort }).then(function (j) { token = j.access_token; });
      },
      adminAbmelden: function () { var t = token; token = null; return ruf('/auth/v1/logout', {}, t).catch(function () {}); },
      adminUebersicht: function () { return rpc('pilot_admin_uebersicht', {}, true); },
      adminCodes: function (n) { return rpc('pilot_admin_codes', { p_anzahl: n }, true); },
      adminLoeschen: function (nr) { return rpc('pilot_admin_loeschen', { p_nr: nr }, true); }
    };
  }

  function demo() {
    var ids = []; window.PILOT_INHALTE.module.forEach(function (m) { m.einheiten.forEach(function (e) { ids.push(e.id); }); });
    var richtig = { notgroschen: 2, spaeterzahlen: 3, schufa: 1, ausbildung: 2, inflation: 3, streuung: 2 };
    function norm(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function vor(tage) { return new Date(Date.now() - tage * 864e5).toISOString(); }
    // Beispielpersonen: [abgeschlossen, begonnen, Antworten in der Reihenfolge von "richtig", Tage seit Aktivität, Gespräch]
    var leute = [
      [0, 0, null, null, false, 'TESTTEST2345'],
      [5, 5, [2, 3, 9, 2, 3, 9], 0.2, true], [5, 5, [2, 3, 1, 2, 3, 2], 1, false], [4, 5, [2, 3, 9, 9, 3, 9], 2, true], [3, 4, [1, 3, 1, 2, 3, 1], 1, false],
      [3, 3, [9, 3, 9, 1, 3, 9], 8, true], [2, 3, [2, 1, 2, 9, 1, 2], 3, false], [5, 5, [2, 3, 1, 2, 3, 2], 4, true], [1, 2, [3, 3, 9, 1, 9, 9], 9, false],
      [1, 1, [2, 3, 9, 1, 3, 9], 11, true], [4, 4, [2, 3, 1, 9, 3, 2], 2, false], [0, 1, null, 6, false], [0, 0, null, null, false]
    ].map(function (l, i) {
      var p = { nr: i + 1, code: l[5] || ('X' + i), einwilligung: null, letzte: null, fortschritt: {}, antworten: [] };
      if (l[3] !== null) {
        p.einwilligung = { textversion: C.textversion, zugestimmt_am: vor(12), mindestens_16: true, auswertung: true, gespraech: l[4] };
        p.letzte = vor(l[3]);
        ids.forEach(function (id, k) { if (k < l[1]) p.fortschritt[id] = { begonnen: vor(12 - k), fertig: k < l[0] ? vor(12 - k) : null }; });
      }
      if (l[2]) Object.keys(richtig).forEach(function (f, k) { p.antworten.push({ zeitpunkt: 'vorher', frage: f, antwort: l[2][k], am: vor(12) }); });
      return p;
    });
    var naechste = leute.length + 1;
    function finde(c) { return leute.filter(function (p) { return p.code === norm(c); })[0]; }
    function mit(c) { var p = finde(c); if (!p || !p.einwilligung) throw Fehler('kein_zugang'); return p; }
    function spaeter(f) { return function () { var a = arguments; return new Promise(function (ok, nein) { setTimeout(function () { try { ok(f.apply(null, a)); } catch (e) { nein(e); } }, 120); }); }; }
    var jetzt = function () { return new Date().toISOString(); };
    return {
      stand: spaeter(function (c) {
        var p = finde(c); if (!p) return { gueltig: false };
        return { gueltig: true, einwilligung: p.einwilligung, letzte_aktivitaet: p.letzte, antworten: p.antworten.slice(),
          fortschritt: Object.keys(p.fortschritt).map(function (id) { return { einheit: id, begonnen: p.fortschritt[id].begonnen, fertig: p.fortschritt[id].fertig }; }) };
      }),
      einwilligen: spaeter(function (c, g) { var p = finde(c); if (!p) throw Fehler('kein_zugang'); p.einwilligung = p.einwilligung || { textversion: C.textversion, zugestimmt_am: jetzt(), mindestens_16: true, auswertung: true, gespraech: g }; }),
      einheit: spaeter(function (c, id, fertig) { var p = mit(c), f = p.fortschritt[id] = p.fortschritt[id] || { begonnen: jetzt(), fertig: null }; if (fertig && !f.fertig) f.fertig = jetzt(); p.letzte = jetzt(); }),
      antworten: spaeter(function (c, wann, a) { var p = mit(c); Object.keys(a).forEach(function (f) { if (!p.antworten.some(function (x) { return x.zeitpunkt === wann && x.frage === f; })) p.antworten.push({ zeitpunkt: wann, frage: f, antwort: a[f], am: jetzt() }); }); p.letzte = jetzt(); }),
      loeschen: spaeter(function (c) { var p = finde(c); if (!p) throw Fehler('kein_zugang'); leute.splice(leute.indexOf(p), 1); }),
      adminAnmelden: spaeter(function () {}), adminAbmelden: spaeter(function () {}),
      adminUebersicht: spaeter(function () {
        return leute.map(function (p) {
          var alle = Object.keys(p.fortschritt);
          return { nr: p.nr, zugestimmt_am: p.einwilligung && p.einwilligung.zugestimmt_am, gespraech: !!(p.einwilligung && p.einwilligung.gespraech), letzte_aktivitaet: p.letzte,
            begonnen: alle, fertig: alle.filter(function (id) { return p.fortschritt[id].fertig; }),
            antworten: p.antworten.map(function (a) { return { zeitpunkt: a.zeitpunkt, frage: a.frage, antwort: a.antwort, richtig: richtig[a.frage] === a.antwort }; }) };
        });
      }),
      adminCodes: spaeter(function (n) {
        var z = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', aus = [];
        while (n--) {
          var c = ''; while (c.length < 12) { var b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) c += z[b % 31]; }
          leute.push({ nr: naechste, code: c, einwilligung: null, letzte: null, fortschritt: {}, antworten: [] });
          aus.push({ nr: naechste++, code: c.replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3') });
        }
        return aus;
      }),
      adminLoeschen: spaeter(function (nr) { leute = leute.filter(function (p) { return p.nr !== nr; }); })
    };
  }

  if (C.modus === 'live' && !(C.url && C.schluessel)) throw new Error('config.js: url und schluessel fehlen');
  window.PILOT_API = C.modus === 'live' ? live() : demo();
})();
