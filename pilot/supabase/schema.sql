-- Lebensführerschein · Pilot Finanzen
-- Einmal komplett im Supabase SQL Editor ausführen (Projekt in Region Frankfurt, eu-central-1).
--
-- Grundsätze
--  * Alle Tabellen liegen im Schema "pilot". Es ist nicht über die API erreichbar.
--  * Der Browser kann nur die Funktionen unten aufrufen, nie Tabellen direkt lesen.
--  * Der Zugangscode kommt hier nie an. Der Browser berechnet daraus einen Anmeldewert, und auch
--    der liegt nur als SHA-256-Prüfwert vor (siehe tresor.js).
--  * Persönliche Einträge kommen verschlüsselt an. Der Schlüssel entsteht aus dem Code im Browser.
--  * Ohne Einwilligung wird nichts über die Nutzung gespeichert.

create schema if not exists pilot;
revoke all on schema pilot from public, anon, authenticated;

-- ---------- Tabellen ----------

create table pilot.personen (
  id            uuid primary key default gen_random_uuid(),
  nr            int generated always as identity unique,   -- P01, P02 … wird nie neu vergeben
  anmeldung_hash     bytea not null unique,
  angelegt      timestamptz not null default now(),
  letzte_aktivitaet timestamptz
);

create table pilot.einwilligungen (
  person        uuid primary key references pilot.personen on delete cascade,
  textversion   text not null check (textversion ~ '^[0-9a-z.-]{1,40}$'),
  zugestimmt_am timestamptz not null default now(),
  mindestens_18 boolean not null check (mindestens_18),
  auswertung    boolean not null check (auswertung),
  gespraech     boolean not null default false
);

create table pilot.einheiten (id text primary key, reihenfolge int not null unique);
insert into pilot.einheiten values
  ('m0-e1', 1), ('m0-e2', 2), ('m1-e1', 3), ('m1-e2', 4), ('m1-e3', 5);

create table pilot.fortschritt (
  person        uuid not null references pilot.personen on delete cascade,
  einheit       text not null references pilot.einheiten,
  begonnen      timestamptz not null default now(),
  fertig        timestamptz,
  primary key (person, einheit)
);

-- Antworten sind Nummern der Auswahloptionen, nie Text.
-- Wissensfragen (richtig gesetzt): 9 = "Weiß ich nicht". Angaben (richtig leer): 0 = "Möchte ich nicht sagen".
create table pilot.fragen (id text primary key, max_antwort int not null, richtig int);
insert into pilot.fragen values
  ('situation', 7, null), ('geldquelle', 6, null), ('bedarf', 8, null), ('sicherheit', 4, null),
  ('notgroschen', 3, 2), ('spaeterzahlen', 3, 3), ('gehalt', 3, 1), ('inflation', 3, 3),
  ('empfehlung', 10, null);

create table pilot.antworten (
  person        uuid not null references pilot.personen on delete cascade,
  zeitpunkt     text not null check (zeitpunkt in ('vorher', 'nachher')),
  frage         text not null references pilot.fragen,
  antwort       int not null check (antwort between 0 and 10),
  am            timestamptz not null default now(),
  primary key (person, zeitpunkt, frage)
);

-- Persönliche Einträge (Warum, Selbsttest, später Geld-Tagebuch), AES-256-GCM, für uns nicht lesbar
create table pilot.eintraege (
  person        uuid primary key references pilot.personen on delete cascade,
  inhalt        text not null check (length(inhalt) <= 200000 and inhalt ~ '^[A-Za-z0-9+/=]+[.][A-Za-z0-9+/=]+$'),
  geaendert     timestamptz not null default now()
);

create table pilot.admins (nutzer uuid primary key);

-- Zweite Sicherung, falls jemand das Schema später versehentlich freigibt.
alter table pilot.personen       enable row level security;
alter table pilot.einwilligungen enable row level security;
alter table pilot.einheiten      enable row level security;
alter table pilot.fortschritt    enable row level security;
alter table pilot.fragen         enable row level security;
alter table pilot.antworten      enable row level security;
alter table pilot.eintraege      enable row level security;
alter table pilot.admins         enable row level security;

-- ---------- Interne Helfer ----------

create function pilot.pruefwert(p_anmeldung text) returns bytea
language sql immutable set search_path = '' as $$
  select pg_catalog.sha256(pg_catalog.convert_to(coalesce(p_anmeldung, ''), 'UTF8'));
$$;

create function pilot.person(p_anmeldung text) returns uuid
language sql stable set search_path = '' as $$
  select id from pilot.personen where anmeldung_hash = pilot.pruefwert(p_anmeldung);
$$;

-- Person nur, wenn Code gültig und Einwilligung vorhanden
create function pilot.person_mit_einwilligung(p_anmeldung text) returns uuid
language plpgsql stable set search_path = '' as $$
declare v uuid;
begin
  select e.person into v from pilot.einwilligungen e where e.person = pilot.person(p_anmeldung);
  if v is null then raise exception 'kein_zugang' using errcode = 'P0001'; end if;
  return v;
end $$;

create function pilot.nur_admin() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not exists (select 1 from pilot.admins where nutzer = auth.uid()) then
    raise exception 'kein_zugang' using errcode = 'P0001';
  end if;
end $$;

-- ---------- Funktionen für Testnutzer:innen ----------

-- Prüft den Code und liefert den eigenen Stand. Schreibt nichts.
create function public.pilot_stand(p_anmeldung text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := pilot.person(p_anmeldung);
begin
  if v is null then return jsonb_build_object('gueltig', false); end if;
  return jsonb_build_object(
    'gueltig', true,
    'einwilligung', (select jsonb_build_object('textversion', textversion, 'zugestimmt_am', zugestimmt_am,
                       'mindestens_18', mindestens_18, 'auswertung', auswertung, 'gespraech', gespraech)
                     from pilot.einwilligungen where person = v),
    'letzte_aktivitaet', (select letzte_aktivitaet from pilot.personen where id = v),
    'fortschritt', coalesce((select jsonb_agg(jsonb_build_object('einheit', einheit, 'begonnen', begonnen, 'fertig', fertig) order by begonnen)
                     from pilot.fortschritt where person = v), '[]'),
    'antworten', coalesce((select jsonb_agg(jsonb_build_object('zeitpunkt', zeitpunkt, 'frage', frage, 'antwort', antwort, 'am', am) order by am, frage)
                     from pilot.antworten where person = v), '[]'),
    'eintraege', (select inhalt from pilot.eintraege where person = v));
end $$;

create function public.pilot_einwilligen(p_anmeldung text, p_textversion text, p_mindestens_18 boolean,
                                         p_auswertung boolean, p_gespraech boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := pilot.person(p_anmeldung);
begin
  if v is null then raise exception 'kein_zugang' using errcode = 'P0001'; end if;
  if p_mindestens_18 is not true or p_auswertung is not true then
    raise exception 'einwilligung_unvollstaendig' using errcode = 'P0001';
  end if;
  insert into pilot.einwilligungen (person, textversion, mindestens_18, auswertung, gespraech)
  values (v, p_textversion, true, true, coalesce(p_gespraech, false))
  on conflict (person) do nothing;
end $$;

create function public.pilot_einheit(p_anmeldung text, p_einheit text, p_fertig boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := pilot.person_mit_einwilligung(p_anmeldung);
begin
  insert into pilot.fortschritt as f (person, einheit, fertig)
  values (v, p_einheit, case when p_fertig then now() end)
  on conflict (person, einheit) do update set fertig = coalesce(f.fertig, excluded.fertig);
  update pilot.personen set letzte_aktivitaet = now() where id = v;
end $$;

-- p_antworten: {"situation": 2, "inflation": 9}. Die erste Antwort zählt.
create function public.pilot_antworten(p_anmeldung text, p_zeitpunkt text, p_antworten jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := pilot.person_mit_einwilligung(p_anmeldung);
        r record; f pilot.fragen;
begin
  if jsonb_typeof(p_antworten) is distinct from 'object' then
    raise exception 'ungueltige_antwort' using errcode = 'P0001';
  end if;
  for r in select key, value from jsonb_each(p_antworten) loop
    select * into f from pilot.fragen where id = r.key;
    if f.id is null or jsonb_typeof(r.value) <> 'number' or r.value::text !~ '^[0-9]{1,2}$' then
      raise exception 'ungueltige_antwort' using errcode = 'P0001';
    end if;
    if f.richtig is not null and not (r.value::text::int = 9 or r.value::text::int between 1 and f.max_antwort)
       or f.richtig is null and r.value::text::int > f.max_antwort then
      raise exception 'ungueltige_antwort' using errcode = 'P0001';
    end if;
    insert into pilot.antworten (person, zeitpunkt, frage, antwort)
    values (v, p_zeitpunkt, r.key, r.value::text::int)
    on conflict do nothing;
  end loop;
  update pilot.personen set letzte_aktivitaet = now() where id = v;
end $$;

create function public.pilot_eintraege(p_anmeldung text, p_inhalt text) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := pilot.person_mit_einwilligung(p_anmeldung);
begin
  insert into pilot.eintraege (person, inhalt) values (v, p_inhalt)
  on conflict (person) do update set inhalt = excluded.inhalt, geaendert = now();
end $$;

-- Widerruf: löscht alles zu diesem Code. Der Code ist danach ungültig.
create function public.pilot_loeschen(p_anmeldung text) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := pilot.person(p_anmeldung);
begin
  if v is null then raise exception 'kein_zugang' using errcode = 'P0001'; end if;
  delete from pilot.personen where id = v;
end $$;

-- ---------- Funktionen für die Auswertung (nur angemeldete Admins) ----------

create function public.pilot_admin_uebersicht() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform pilot.nur_admin();
  return coalesce((select jsonb_agg(jsonb_build_object(
      'nr', p.nr,
      'zugestimmt_am', e.zugestimmt_am,
      'gespraech', coalesce(e.gespraech, false),
      'letzte_aktivitaet', p.letzte_aktivitaet,
      'begonnen', coalesce((select jsonb_agg(f.einheit) from pilot.fortschritt f where f.person = p.id), '[]'),
      'fertig',   coalesce((select jsonb_agg(f.einheit) from pilot.fortschritt f where f.person = p.id and f.fertig is not null), '[]'),
      'antworten', coalesce((select jsonb_agg(jsonb_build_object('zeitpunkt', a.zeitpunkt, 'frage', a.frage, 'antwort', a.antwort,
                     'richtig', a.antwort = q.richtig))
                     from pilot.antworten a join pilot.fragen q on q.id = a.frage where a.person = p.id), '[]')
    ) order by p.nr)
    from pilot.personen p left join pilot.einwilligungen e on e.person = p.id), '[]');
end $$;

-- Legt neue Zugänge an. Die Codes entstehen im Browser, hier kommen nur die Anmeldewerte an.
create function public.pilot_admin_zugaenge(p_anmeldungen text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ergebnis jsonb := '[]'; a text; n int;
begin
  perform pilot.nur_admin();
  if coalesce(cardinality(p_anmeldungen), 0) not between 1 and 30 then
    raise exception 'ungueltige_anzahl' using errcode = 'P0001';
  end if;
  foreach a in array p_anmeldungen loop
    if a is null or a !~ '^[0-9a-f]{64}$' then raise exception 'ungueltige_anmeldung' using errcode = 'P0001'; end if;
    insert into pilot.personen (anmeldung_hash) values (pilot.pruefwert(a)) returning nr into n;
    ergebnis := ergebnis || to_jsonb(n);
  end loop;
  return ergebnis;
end $$;

create function public.pilot_admin_loeschen(p_nr int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pilot.nur_admin();
  delete from pilot.personen where nr = p_nr;
end $$;

-- ---------- Rechte ----------

revoke all on all tables    in schema pilot from public, anon, authenticated;
revoke all on all functions in schema pilot from public, anon, authenticated;

revoke all on function public.pilot_stand(text)                                       from public, anon, authenticated;
revoke all on function public.pilot_einwilligen(text, text, boolean, boolean, boolean) from public, anon, authenticated;
revoke all on function public.pilot_einheit(text, text, boolean)                      from public, anon, authenticated;
revoke all on function public.pilot_antworten(text, text, jsonb)                      from public, anon, authenticated;
revoke all on function public.pilot_eintraege(text, text)                             from public, anon, authenticated;
revoke all on function public.pilot_loeschen(text)                                    from public, anon, authenticated;
revoke all on function public.pilot_admin_uebersicht()                                from public, anon, authenticated;
revoke all on function public.pilot_admin_zugaenge(text[])                          from public, anon, authenticated;
revoke all on function public.pilot_admin_loeschen(int)                               from public, anon, authenticated;

grant execute on function public.pilot_stand(text)                                       to anon;
grant execute on function public.pilot_einwilligen(text, text, boolean, boolean, boolean) to anon;
grant execute on function public.pilot_einheit(text, text, boolean)                      to anon;
grant execute on function public.pilot_antworten(text, text, jsonb)                      to anon;
grant execute on function public.pilot_eintraege(text, text)                             to anon;
grant execute on function public.pilot_loeschen(text)                                    to anon;
grant execute on function public.pilot_admin_uebersicht()  to authenticated;
grant execute on function public.pilot_admin_zugaenge(text[]) to authenticated;
grant execute on function public.pilot_admin_loeschen(int) to authenticated;
