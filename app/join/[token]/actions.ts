"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function joinAction(token: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/signup?redirect=${encodeURIComponent(`/join/${token}`)}`);
  }

  const { data, error } = await supabase.rpc("join_calendar_by_token", { token });
  if (error || !data) {
    redirect(`/join/${token}?error=${encodeURIComponent(error?.message ?? "Could not join.")}`);
  }

  redirect(`/calendars/${data}`);
}
