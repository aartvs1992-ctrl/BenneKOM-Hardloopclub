-- 040: kaartjesmarkt. Leden bieden een startbewijs aan of zoeken er een (bijv. voor een uitverkochte wedstrijd).
-- Plak dit in Supabase → SQL Editor → New query → Run. Veilig om vaker te draaien.
create table if not exists ticket_posts (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  kind text not null check (kind in ('offer', 'want')), -- offer = aangeboden, want = gezocht
  event_id text,               -- wedstrijd uit de clubagenda (of leeg bij een andere wedstrijd)
  title text not null,         -- naam van de wedstrijd
  race_date date,
  distance text default '',
  price numeric(7,2),          -- alleen bij aanbieden; maximaal wat je zelf betaalde
  note text default '',
  status text not null default 'open' check (status in ('open', 'gone')),
  created_at timestamptz default now()
);
create index if not exists ticket_posts_open on ticket_posts (status, race_date);
alter table ticket_posts enable row level security;
