-- 039: applaus in de clubfeed. Eén rij per lid per feedbericht (key = bijv. 'race:<id>' of 'pr:<handle>:10000:2405').
-- Plak dit in Supabase → SQL Editor → New query → Run. Veilig om vaker te draaien.
create table if not exists feed_claps (
  key text not null,
  device_id text not null,
  created_at timestamptz default now(),
  primary key (key, device_id)
);
create index if not exists feed_claps_key on feed_claps (key);
alter table feed_claps enable row level security;
