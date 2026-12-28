// Verbindung zur Datenbank.
// modus "demo":  nichts wird gespeichert, Beispielcode TEST-TEST-2345
// modus "live":  Supabase-Projekt in Frankfurt, url und schluessel eintragen
// Der "publishable key" darf öffentlich sein. Den "secret key" hier niemals eintragen.
window.PILOT_CONFIG = {
  modus: 'demo',
  url: '',          // z. B. https://abcdefgh.supabase.co
  schluessel: '',   // sb_publishable_…
  textversion: 'entwurf-2026-12-28.2'   // bei jeder Änderung an Hinweis oder Einwilligung hochzählen
};
