-- 041: richttijd per wedstrijd. Wie meedoet aan een wedstrijd kan zijn afstand en richttijd invullen,
-- zodat lopers met hetzelfde tempo elkaar vinden om samen te lopen of te trainen.
-- Plak dit in Supabase → SQL Editor → New query → Run. Veilig om vaker te draaien.
alter table participants add column if not exists goal_distance text;
alter table participants add column if not exists goal_seconds int;
