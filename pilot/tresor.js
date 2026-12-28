/* Aus dem Zugangscode entstehen im Browser zwei getrennte Schlüssel:
     anmeldung  geht an die Datenbank und öffnet nur den Zugang,
     key        verschlüsselt die persönlichen Einträge und verlässt das Gerät nie.
   Aus der Anmeldung lässt sich weder der Code noch der Schlüssel zurückrechnen. */
(function () {
  'use strict';
  var S = window.crypto.subtle, enc = new TextEncoder(), RUNDEN = 600000;
  var ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // 31 Zeichen, ohne 0 O 1 I L
  function hex(b) { return Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
  function vonHex(s) { return new Uint8Array((s.match(/../g) || []).map(function (x) { return parseInt(x, 16); })); }
  function b64(b) { var s = ''; new Uint8Array(b).forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s); }
  function vonB64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function norm(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  var zusatz = enc.encode('pilot-eintraege-v1');

  function ausHaupt(haupt) {
    return S.importKey('raw', vonHex(haupt), 'HKDF', false, ['deriveBits', 'deriveKey']).then(function (k) {
      function p(zweck) { return { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: enc.encode(zweck) }; }
      return Promise.all([S.deriveBits(p('anmeldung'), k, 256), S.deriveKey(p('eintraege'), k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])]);
    }).then(function (r) { return { haupt: haupt, anmeldung: hex(r[0]), key: r[1] }; });
  }
  window.PILOT_TRESOR = {
    // Der Code ist zufällig (31^12), deshalb genügt ein festes Salz.
    ausCode: function (code) {
      return S.importKey('raw', enc.encode(norm(code)), 'PBKDF2', false, ['deriveBits']).then(function (k) {
        return S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('lebensfuehrerschein-pilot-v1'), iterations: RUNDEN }, k, 256);
      }).then(function (b) { return ausHaupt(hex(b)); });
    },
    ausHaupt: ausHaupt,
    zu: function (key, daten) {
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return S.encrypt({ name: 'AES-GCM', iv: iv, additionalData: zusatz }, key, enc.encode(JSON.stringify(daten))).then(function (b) { return b64(iv) + '.' + b64(b); });
    },
    auf: function (key, text) {
      if (!text) return Promise.resolve({});
      var t = text.split('.');
      return S.decrypt({ name: 'AES-GCM', iv: vonB64(t[0]), additionalData: zusatz }, key, vonB64(t[1])).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
    },
    neuerCode: function () {
      var c = '';
      while (c.length < 12) { var b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) c += ZEICHEN[b % 31]; }  // 248 = 8 * 31, daher gleichverteilt
      return c.replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3');
    }
  };
})();
