-- 037: all-time PR's per lid (1 km t/m marathon), eventueel met link naar de Strava-activiteit.
-- Plak dit in Supabase → SQL Editor → New query → Run. Veilig om vaker te draaien.
create table if not exists personal_records (
  device_id text not null,
  distance int not null,      -- meters: 1000, 1609, 5000, 10000, 15000, 16093, 21097, 42195
  seconds int not null,
  run_date date,              -- wanneer gelopen (optioneel)
  strava_url text,            -- link naar de Strava-activiteit (optioneel)
  updated_at timestamptz default now(),
  primary key (device_id, distance)
);
alter table personal_records enable row level security;
