-- 036: wedstrijduitslagen van leden. Automatisch uit Strava (bij een wedstrijd waarvoor je je aanmeldde) of zelf ingevuld.
-- Plak dit in Supabase → SQL Editor → New query → Run. Veilig om vaker te draaien.
create table if not exists race_results (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  event_id text not null,
  distance int not null,        -- officiële afstand in meters (bijv. 10000)
  seconds int not null,         -- eindtijd
  activity_id bigint,           -- Strava-activiteit (als hij uit Strava komt)
  source text not null default 'manual', -- 'strava' of 'manual'
  created_at timestamptz default now(),
  unique (device_id, event_id)
);
create index if not exists race_results_event on race_results (event_id);
alter table race_results enable row level security;
