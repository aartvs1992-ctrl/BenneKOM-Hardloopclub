-- 034: wie staat er op de foto? Leden koppelen aan foto's en video's; je ziet ze terug bij je profiel.
-- Plak dit in Supabase → SQL Editor → New query → Run. Veilig om vaker te draaien.

create table if not exists photo_tags (
  photo_id uuid not null references photos(id) on delete cascade,
  device_id text not null,  -- wie er op de foto staat
  tagged_by text not null,  -- wie de koppeling maakte
  created_at timestamptz default now(),
  primary key (photo_id, device_id)
);
create index if not exists photo_tags_device on photo_tags (device_id);
alter table photo_tags enable row level security;
