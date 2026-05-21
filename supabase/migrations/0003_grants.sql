-- Explicit grants for the auth roles. Supabase normally applies these via
-- default privileges, but they don't always kick in depending on who created
-- the tables. RLS still constrains *which rows* each role can touch.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.profiles to anon;

grant select, insert, update, delete on public.calendars to authenticated;

grant select, insert, update, delete on public.calendar_members to authenticated;

grant select, insert, update, delete on public.busy_slots to authenticated;

-- Future-proof: any tables we add later in the public schema get the same grants
-- automatically (when created by postgres, which is what the SQL editor uses).
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

alter default privileges in schema public
  grant select on tables to anon;
