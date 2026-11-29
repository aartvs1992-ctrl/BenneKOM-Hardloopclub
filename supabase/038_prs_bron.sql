-- 038: bron van een PR. 'strava' = automatisch overgenomen (wordt bijgewerkt als Strava iets snellers vindt),
-- 'manual' = zelf ingevuld of aangepast (de app komt er dan nooit meer aan).
alter table personal_records add column if not exists source text not null default 'manual';
