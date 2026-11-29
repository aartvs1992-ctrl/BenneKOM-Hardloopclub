-- 035: persoonlijke instellingen per lid (bijv. je marathondoel bij 'Op weg naar Rotterdam'), zodat ze bewaard blijven.
-- Plak dit in Supabase → SQL Editor → New query → Run. Veilig om vaker te draaien.
alter table profiles add column if not exists prefs jsonb default '{}'::jsonb;
