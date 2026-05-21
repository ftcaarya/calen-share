-- Calen-Share initial schema.

create extension if not exists "pgcrypto";

-- profiles: one row per auth user.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create a profile when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'display_name',
      split_part(new.email, '@', 1),
      'Friend'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- calendars: a shareable scheduling window owned by a user.
create table public.calendars (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  share_token text not null unique default replace(replace(replace(encode(gen_random_bytes(12), 'base64'), '+', '-'), '/', '_'), '=', ''),
  window_start date not null,
  window_end date not null,
  created_at timestamptz not null default now(),
  check (window_end >= window_start)
);

alter table public.calendars enable row level security;

-- calendar_members: many-to-many between calendars and users.
create table public.calendar_members (
  calendar_id uuid not null references public.calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (calendar_id, user_id)
);

alter table public.calendar_members enable row level security;

-- Helper: is the current user a member of this calendar?
create or replace function public.is_calendar_member(cid uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.calendar_members
    where calendar_id = cid and user_id = auth.uid()
  );
$$;

-- Helper: does the current user own this calendar?
create or replace function public.is_calendar_owner(cid uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.calendars
    where id = cid and owner_id = auth.uid()
  );
$$;

create policy "members and owners can read calendars"
  on public.calendars for select
  to authenticated
  using (
    owner_id = auth.uid()
    or public.is_calendar_member(id)
  );

create policy "users can create calendars they own"
  on public.calendars for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "owners can update their calendars"
  on public.calendars for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "owners can delete their calendars"
  on public.calendars for delete
  to authenticated
  using (owner_id = auth.uid());

create policy "members can read calendar membership"
  on public.calendar_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_calendar_owner(calendar_id)
    or public.is_calendar_member(calendar_id)
  );

create policy "users can join themselves via direct insert (owners only path)"
  on public.calendar_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and public.is_calendar_owner(calendar_id)
  );

create policy "members can leave themselves"
  on public.calendar_members for delete
  to authenticated
  using (user_id = auth.uid() or public.is_calendar_owner(calendar_id));

-- busy_slots: when a user is unavailable inside a calendar.
create table public.busy_slots (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references public.calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);

create index busy_slots_calendar_user_idx
  on public.busy_slots (calendar_id, user_id, start_at);

alter table public.busy_slots enable row level security;

create policy "calendar members can read busy slots"
  on public.busy_slots for select
  to authenticated
  using (
    public.is_calendar_member(calendar_id)
    or public.is_calendar_owner(calendar_id)
  );

create policy "users manage their own busy slots within calendars they belong to"
  on public.busy_slots for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      public.is_calendar_member(calendar_id)
      or public.is_calendar_owner(calendar_id)
    )
  );

create policy "users can update their own busy slots"
  on public.busy_slots for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "users can delete their own busy slots"
  on public.busy_slots for delete
  to authenticated
  using (user_id = auth.uid());

-- Join via share token: only path for non-owners to become members.
create or replace function public.join_calendar_by_token(token text)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  target_calendar uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  select id into target_calendar
  from public.calendars
  where share_token = token;

  if target_calendar is null then
    raise exception 'invalid share token';
  end if;

  insert into public.calendar_members (calendar_id, user_id)
  values (target_calendar, auth.uid())
  on conflict do nothing;

  return target_calendar;
end;
$$;

revoke all on function public.join_calendar_by_token(text) from public;
grant execute on function public.join_calendar_by_token(text) to authenticated;

-- Lookup a calendar's public metadata by share token (for the join landing
-- page, which renders before the user signs up).
create or replace function public.calendar_preview_by_token(token text)
returns table (
  id uuid,
  title text,
  window_start date,
  window_end date,
  owner_display_name text
)
language sql
stable
security definer set search_path = public
as $$
  select c.id, c.title, c.window_start, c.window_end, p.display_name
  from public.calendars c
  join public.profiles p on p.id = c.owner_id
  where c.share_token = token;
$$;

revoke all on function public.calendar_preview_by_token(text) from public;
grant execute on function public.calendar_preview_by_token(text) to anon, authenticated;

-- Compute free windows for a given calendar, time range, and member subset.
-- Returns intervals where every selected member is free.
-- Algorithm: clip busy_slots to [range_start, range_end), merge overlaps with
-- a window function, then walk the merged list and emit the gaps.
create or replace function public.free_windows(
  cid uuid,
  range_start timestamptz,
  range_end timestamptz,
  member_ids uuid[]
)
returns table (start_at timestamptz, end_at timestamptz)
language plpgsql
stable
security definer set search_path = public
as $$
declare
  busy record;
  cursor_pos timestamptz := range_start;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  if not (public.is_calendar_owner(cid) or public.is_calendar_member(cid)) then
    raise exception 'not a member of this calendar';
  end if;

  if range_end <= range_start then
    return;
  end if;

  if member_ids is null or array_length(member_ids, 1) is null then
    start_at := range_start;
    end_at := range_end;
    return next;
    return;
  end if;

  for busy in
    with clipped as (
      select greatest(start_at, range_start) as s,
             least(end_at, range_end) as e
      from public.busy_slots
      where calendar_id = cid
        and user_id = any(member_ids)
        and start_at < range_end
        and end_at > range_start
    ),
    flagged as (
      select s, e,
             max(e) over (
               order by s, e
               rows between unbounded preceding and 1 preceding
             ) as prev_max_e
      from clipped
    ),
    grouped as (
      select s, e,
             sum(case when prev_max_e is null or s > prev_max_e then 1 else 0 end)
               over (order by s, e rows between unbounded preceding and current row) as grp
      from flagged
    )
    select min(s) as busy_start, max(e) as busy_end
    from grouped
    group by grp
    order by busy_start
  loop
    if busy.busy_start > cursor_pos then
      start_at := cursor_pos;
      end_at := busy.busy_start;
      return next;
    end if;
    if busy.busy_end > cursor_pos then
      cursor_pos := busy.busy_end;
    end if;
  end loop;

  if cursor_pos < range_end then
    start_at := cursor_pos;
    end_at := range_end;
    return next;
  end if;
end;
$$;

revoke all on function public.free_windows(uuid, timestamptz, timestamptz, uuid[]) from public;
grant execute on function public.free_windows(uuid, timestamptz, timestamptz, uuid[]) to authenticated;
