"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

export async function toggleBusySlotAction(
  calendarId: string,
  isoStart: string,
  isoEnd: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  const start = new Date(isoStart);
  const end = new Date(isoEnd);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    return { ok: false, error: "Invalid time range." };
  }

  const startIso = start.toISOString();
  const endIso = end.toISOString();

  const { data: existing, error: selErr } = await supabase
    .from("busy_slots")
    .select("id")
    .eq("calendar_id", calendarId)
    .eq("user_id", user.id)
    .eq("start_at", startIso)
    .eq("end_at", endIso)
    .maybeSingle();

  if (selErr) return { ok: false, error: selErr.message };

  if (existing) {
    const { error } = await supabase.from("busy_slots").delete().eq("id", existing.id);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase.from("busy_slots").insert({
      calendar_id: calendarId,
      user_id: user.id,
      start_at: startIso,
      end_at: endIso,
    });
    if (error) return { ok: false, error: error.message };
  }

  revalidatePath(`/calendars/${calendarId}`);
  return { ok: true };
}

export async function setBusyBatchAction(
  calendarId: string,
  adds: Array<{ start: string; end: string }>,
  removeIds: string[],
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  if (removeIds.length > 0) {
    const { error } = await supabase
      .from("busy_slots")
      .delete()
      .in("id", removeIds)
      .eq("user_id", user.id);
    if (error) return { ok: false, error: error.message };
  }

  if (adds.length > 0) {
    const rows = adds.map((a) => ({
      calendar_id: calendarId,
      user_id: user.id,
      start_at: new Date(a.start).toISOString(),
      end_at: new Date(a.end).toISOString(),
    }));
    const { error } = await supabase.from("busy_slots").insert(rows);
    if (error) return { ok: false, error: error.message };
  }

  revalidatePath(`/calendars/${calendarId}`);
  return { ok: true };
}

export async function computeFreeWindowsAction(
  calendarId: string,
  rangeStart: string,
  rangeEnd: string,
  memberIds: string[],
): Promise<ActionResult<Array<{ start_at: string; end_at: string }>>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("free_windows", {
    cid: calendarId,
    range_start: rangeStart,
    range_end: rangeEnd,
    member_ids: memberIds,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: data ?? [] };
}

export async function updateCalendarAction(
  calendarId: string,
  formData: FormData,
): Promise<ActionResult> {
  const title = String(formData.get("title") ?? "").trim();
  const windowStart = String(formData.get("window_start") ?? "");
  const windowEnd = String(formData.get("window_end") ?? "");

  if (!title || !windowStart || !windowEnd) {
    return { ok: false, error: "All fields are required." };
  }
  if (new Date(windowEnd) < new Date(windowStart)) {
    return { ok: false, error: "End date must be on or after start date." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("calendars")
    .update({ title, window_start: windowStart, window_end: windowEnd })
    .eq("id", calendarId);

  if (error) return { ok: false, error: error.message };
  revalidatePath(`/calendars/${calendarId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteCalendarAction(calendarId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("calendars").delete().eq("id", calendarId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function leaveCalendarAction(calendarId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  const { error } = await supabase
    .from("calendar_members")
    .delete()
    .eq("calendar_id", calendarId)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function removeMemberAction(
  calendarId: string,
  targetUserId: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_member", {
    cid: calendarId,
    target_user: targetUserId,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/calendars/${calendarId}`);
  return { ok: true };
}
