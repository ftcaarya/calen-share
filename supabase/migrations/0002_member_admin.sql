-- Owner can remove a member from a calendar (and clean their busy slots).
create or replace function public.remove_member(
  cid uuid,
  target_user uuid
)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  if not public.is_calendar_owner(cid) then
    raise exception 'only the calendar owner can remove members';
  end if;

  if target_user = (select owner_id from public.calendars where id = cid) then
    raise exception 'cannot remove the calendar owner';
  end if;

  delete from public.busy_slots
    where calendar_id = cid and user_id = target_user;

  delete from public.calendar_members
    where calendar_id = cid and user_id = target_user;
end;
$$;

revoke all on function public.remove_member(uuid, uuid) from public;
grant execute on function public.remove_member(uuid, uuid) to authenticated;

-- Cascade busy_slots cleanup when a member leaves on their own.
create or replace function public.cleanup_busy_on_leave()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  delete from public.busy_slots
    where calendar_id = old.calendar_id and user_id = old.user_id;
  return old;
end;
$$;

drop trigger if exists on_calendar_member_delete on public.calendar_members;
create trigger on_calendar_member_delete
  before delete on public.calendar_members
  for each row execute function public.cleanup_busy_on_leave();
