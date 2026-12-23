-- 042: Blinde drempel: rondetijden van een training op gevoel, voor de ranglijst.
-- Plak dit in Supabase → SQL Editor → New query → Run. Veilig om vaker te draaien.
create table if not exists pace_game_results (
  id uuid primary key default gen_random_uuid(),
  game_id text not null,      -- datum van de training, bv. 2026-12-29
  device_id text not null,
  name text not null,
  laps int[] not null,        -- rondetijden in seconden; de eerste is de ijkronde
  created_at timestamptz default now(),
  unique (game_id, device_id)
);
alter table pace_game_results enable row level security;
