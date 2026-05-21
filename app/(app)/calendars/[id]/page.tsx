import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { format, parseISO, differenceInCalendarDays } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { IconArrowLeft, IconUsers, IconCalendar } from "@/components/ui/icons";
import { CalendarShell } from "./calendar-shell";

export default async function CalendarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data: calendar } = await supabase
    .from("calendars")
    .select("id, title, share_token, window_start, window_end, owner_id")
    .eq("id", id)
    .maybeSingle();

  if (!calendar) notFound();

  const { data: memberRows } = await supabase
    .from("calendar_members")
    .select("user_id")
    .eq("calendar_id", id);

  const memberIds = new Set((memberRows ?? []).map((m) => m.user_id));
  memberIds.add(calendar.owner_id);
  const memberIdArr = Array.from(memberIds);

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", memberIdArr);

  const { data: busySlots } = await supabase
    .from("busy_slots")
    .select("id, user_id, start_at, end_at")
    .eq("calendar_id", id)
    .order("start_at", { ascending: true });

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto =
    hdrs.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const shareUrl = `${proto}://${host}/join/${calendar.share_token}`;

  const days =
    differenceInCalendarDays(parseISO(calendar.window_end), parseISO(calendar.window_start)) + 1;

  const isOwner = calendar.owner_id === user.id;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"
        >
          <IconArrowLeft className="h-3.5 w-3.5" />
          Dashboard
        </Link>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{calendar.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
              <span className="inline-flex items-center gap-1.5">
                <IconCalendar className="h-4 w-4" />
                {format(parseISO(calendar.window_start), "MMM d")} →{" "}
                {format(parseISO(calendar.window_end), "MMM d, yyyy")} · {days} day
                {days === 1 ? "" : "s"}
              </span>
              <span className="text-fg-subtle">·</span>
              <span className="inline-flex items-center gap-1.5">
                <IconUsers className="h-4 w-4" />
                {memberIdArr.length} member{memberIdArr.length === 1 ? "" : "s"}
              </span>
              {isOwner ? <Badge variant="brand">Owner</Badge> : <Badge variant="muted">Member</Badge>}
            </div>
          </div>
        </div>
      </div>

      <CalendarShell
        calendar={{
          id: calendar.id,
          title: calendar.title,
          windowStart: calendar.window_start,
          windowEnd: calendar.window_end,
          ownerId: calendar.owner_id,
        }}
        currentUserId={user.id}
        members={(profiles ?? []).map((p) => ({ id: p.id, displayName: p.display_name }))}
        busySlots={(busySlots ?? []).map((s) => ({
          id: s.id,
          userId: s.user_id,
          startAt: s.start_at,
          endAt: s.end_at,
        }))}
        shareUrl={shareUrl}
      />
    </div>
  );
}
