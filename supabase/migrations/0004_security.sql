-- Production hardening: profile-visibility scoping, owner-as-member trigger,
-- abuse caps, share-token regeneration.

------------------------------------------------------------------------------
-- 1. Tighten profile SELECT: only profiles of users you share a calendar
--    with (or your own). Stops random authenticated users from enumerating
--    every profile in the database.
------------------------------------------------------------------------------

drop policy if exists "profiles are readable by authenticated users" on public.profiles;

create policy "users can read profiles of co-members"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.calendar_members me
      join public.calendar_members other
        on other.calendar_id = me.calendar_id
      where me.user_id = auth.uid()
        and other.user_id = public.profiles.id
    )
  );

------------------------------------------------------------------------------
-- 2. Always add the owner to calendar_members on calendar creation.
--    Belt-and-suspenders so the profile-visibility policy works for owners
--    even if app code forgets to insert the membership row.
------------------------------------------------------------------------------

create or replace function public.add_owner_as_member()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.calendar_members (calendar_id, user_id)
  values (new.id, new.owner_id)
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_calendar_created on public.calendars;
create trigger on_calendar_created
  after insert on public.calendars
  for each row execute function public.add_owner_as_member();

------------------------------------------------------------------------------
-- 3. Calendar window length cap (max one year). Stops a calendar from
--    spanning 1000 years and forcing huge free-window computations.
------------------------------------------------------------------------------

alter table public.calendars
  drop constraint if exists calendars_window_length_check;

alter table public.calendars
  add constraint calendars_window_length_check
  check (window_end - window_start <= 366);

------------------------------------------------------------------------------
-- 4. Per-user calendar ownership cap.
------------------------------------------------------------------------------

create or replace function public.enforce_owned_calendar_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.calendars where owner_id = new.owner_id) >= 100 then
    raise exception 'maximum 100 owned calendars per user';
  end if;
  return new;
end;
$$;

drop trigger if exists calendar_owner_limit on public.calendars;
create trigger calendar_owner_limit
  before insert on public.calendars
  for each row execute function public.enforce_owned_calendar_limit();

------------------------------------------------------------------------------
-- 5. Members-per-calendar cap.
------------------------------------------------------------------------------

create or replace function public.enforce_member_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.calendar_members where calendar_id = new.calendar_id) >= 200 then
    raise exception 'maximum 200 members per calendar';
  end if;
  return new;
end;
$$;

drop trigger if exists member_count_limit on public.calendar_members;
create trigger member_count_limit
  before insert on public.calendar_members
  for each row execute function public.enforce_member_limit();

------------------------------------------------------------------------------
-- 6. Busy-slot cap per user per calendar.
------------------------------------------------------------------------------

create or replace function public.enforce_busy_slot_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.busy_slots
       where calendar_id = new.calendar_id and user_id = new.user_id) >= 5000 then
    raise exception 'maximum 5000 busy slots per user per calendar';
  end if;
  return new;
end;
$$;

drop trigger if exists busy_slot_count_limit on public.busy_slots;
create trigger busy_slot_count_limit
  before insert on public.busy_slots
  for each row execute function public.enforce_busy_slot_limit();

------------------------------------------------------------------------------
-- 7. Display-name length cap (defense in depth — app validates too).
------------------------------------------------------------------------------

alter table public.profiles
  drop constraint if exists profiles_display_name_length_check;

alter table public.profiles
  add constraint profiles_display_name_length_check
  check (char_length(display_name) between 1 and 60);

alter table public.calendars
  drop constraint if exists calendars_title_length_check;

alter table public.calendars
  add constraint calendars_title_length_check
  check (char_length(title) between 1 and 120);

------------------------------------------------------------------------------
-- 8. Share-token rotation. If a link leaks, the owner can invalidate it.
------------------------------------------------------------------------------

create or replace function public.regenerate_share_token(cid uuid)
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  new_token text;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  if not public.is_calendar_owner(cid) then
    raise exception 'only the calendar owner can regenerate the share token';
  end if;

  new_token := replace(replace(replace(
    encode(gen_random_bytes(18), 'base64'),
    '+', '-'), '/', '_'), '=', '');

  update public.calendars set share_token = new_token where id = cid;
  return new_token;
end;
$$;

revoke all on function public.regenerate_share_token(uuid) from public;
grant execute on function public.regenerate_share_token(uuid) to authenticated;
