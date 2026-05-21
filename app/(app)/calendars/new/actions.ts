"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createCalendarAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const windowStart = String(formData.get("window_start") ?? "");
  const windowEnd = String(formData.get("window_end") ?? "");

  if (!title || !windowStart || !windowEnd) {
    redirect(`/calendars/new?error=${encodeURIComponent("All fields are required.")}`);
  }

  if (new Date(windowEnd) < new Date(windowStart)) {
    redirect(`/calendars/new?error=${encodeURIComponent("End date must be on or after start date.")}`);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("calendars")
    .insert({
      owner_id: user.id,
      title,
      window_start: windowStart,
      window_end: windowEnd,
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect(`/calendars/new?error=${encodeURIComponent(error?.message ?? "Failed to create calendar.")}`);
  }

  // Owner is implicitly part of every member-subset computation — also add
  // them to calendar_members so the UI lists them like everyone else.
  await supabase
    .from("calendar_members")
    .insert({ calendar_id: data.id, user_id: user.id });

  redirect(`/calendars/${data.id}`);
}
