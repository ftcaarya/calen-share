import Link from "next/link";
import { format, parseISO, differenceInCalendarDays } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { IconCalendar, IconPlus, IconUsers } from "@/components/ui/icons";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: calendars } = await supabase
    .from("calendars")
    .select("id, title, window_start, window_end, owner_id, created_at")
    .order("created_at", { ascending: false });

  const list = calendars ?? [];

  // Member counts and busy-slot counts for each calendar.
  const ids = list.map((c) => c.id);
  const [memberCounts, busyCounts] = await Promise.all([
    ids.length
      ? supabase.from("calendar_members").select("calendar_id").in("calendar_id", ids)
      : Promise.resolve({ data: [] as { calendar_id: string }[] }),
    ids.length
      ? supabase.from("busy_slots").select("calendar_id").in("calendar_id", ids)
      : Promise.resolve({ data: [] as { calendar_id: string }[] }),
  ]);

  const memberMap = countBy((memberCounts.data ?? []).map((r) => r.calendar_id));
  const busyMap = countBy((busyCounts.data ?? []).map((r) => r.calendar_id));

  const owned = list.filter((c) => c.owner_id === user!.id);
  const joined = list.filter((c) => c.owner_id !== user!.id);

  return (
    <div className="space-y-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Your calendars</h1>
          <p className="mt-1.5 text-sm text-fg-muted">
            {list.length === 0
              ? "Start by creating one — or join a friend's via their share link."
              : `${list.length} calendar${list.length === 1 ? "" : "s"} · ${owned.length} owned, ${joined.length} joined`}
          </p>
        </div>
        <Link href="/calendars/new">
          <Button>
            <IconPlus className="h-4 w-4" />
            New calendar
          </Button>
        </Link>
      </div>

      {list.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <Section
            title="Owned by you"
            items={owned}
            memberMap={memberMap}
            busyMap={busyMap}
            currentUserId={user!.id}
            emptyHint="You haven't created any calendars yet."
          />
          <Section
            title="Joined"
            items={joined}
            memberMap={memberMap}
            busyMap={busyMap}
            currentUserId={user!.id}
            emptyHint="No shared calendars yet — open a friend's link to join."
          />
        </>
      )}
    </div>
  );
}

function countBy(values: string[]) {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
}

type Cal = {
  id: string;
  title: string;
  window_start: string;
  window_end: string;
  owner_id: string;
};

function Section({
  title,
  items,
  memberMap,
  busyMap,
  currentUserId,
  emptyHint,
}: {
  title: string;
  items: Cal[];
  memberMap: Map<string, number>;
  busyMap: Map<string, number>;
  currentUserId: string;
  emptyHint: string;
}) {
  return (
    <section>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
        {title}
      </h2>
      {items.length === 0 ? (
        <div className="mt-3 dotted rounded-xl border border-dashed border-app p-8 text-center text-sm text-fg-muted">
          {emptyHint}
        </div>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <li key={c.id}>
              <CalendarCard
                cal={c}
                members={memberMap.get(c.id) ?? 0}
                busy={busyMap.get(c.id) ?? 0}
                isOwner={c.owner_id === currentUserId}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CalendarCard({
  cal,
  members,
  busy,
  isOwner,
}: {
  cal: Cal;
  members: number;
  busy: number;
  isOwner: boolean;
}) {
  const start = parseISO(cal.window_start);
  const end = parseISO(cal.window_end);
  const days = differenceInCalendarDays(end, start) + 1;

  return (
    <Link
      href={`/calendars/${cal.id}`}
      className="group block rounded-xl border border-app bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-strong hover:shadow-card"
    >
      <div className="flex items-center justify-between">
        <span className="grid h-8 w-8 place-items-center rounded-md bg-brand-soft text-brand">
          <IconCalendar className="h-4 w-4" />
        </span>
        {isOwner ? <Badge variant="brand">Owner</Badge> : <Badge variant="muted">Member</Badge>}
      </div>
      <h3 className="mt-4 text-base font-semibold tracking-tight group-hover:text-brand">
        {cal.title}
      </h3>
      <p className="mt-1 text-xs text-fg-muted">
        {format(start, "MMM d")} → {format(end, "MMM d, yyyy")} · {days} day{days === 1 ? "" : "s"}
      </p>
      <div className="mt-4 flex items-center gap-4 border-t border-app pt-3 text-xs text-fg-muted">
        <span className="inline-flex items-center gap-1">
          <IconUsers className="h-3.5 w-3.5" />
          {members} {members === 1 ? "member" : "members"}
        </span>
        <span className="inline-flex items-center gap-1">
          <IconCalendar className="h-3.5 w-3.5" />
          {busy} busy slot{busy === 1 ? "" : "s"}
        </span>
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="dotted rounded-2xl border border-dashed border-app p-12 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-brand-soft text-brand">
        <IconCalendar className="h-6 w-6" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">No calendars yet</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-fg-muted">
        Create your first shared calendar, send the link to your group, and
        find the windows that work for everyone.
      </p>
      <div className="mt-6">
        <Link href="/calendars/new">
          <Button>
            <IconPlus className="h-4 w-4" />
            Create your first calendar
          </Button>
        </Link>
      </div>
    </div>
  );
}
