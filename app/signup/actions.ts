"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signupAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim();
  const redirectTo = String(formData.get("redirect") ?? "/dashboard");

  if (!email || !password || !displayName) {
    redirect(`/signup?error=${encodeURIComponent("All fields are required.")}`);
  }

  const supabase = await createClient();
  const { error, data } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });

  if (error) {
    redirect(`/signup?error=${encodeURIComponent(error.message)}&redirect=${encodeURIComponent(redirectTo)}`);
  }

  // If email confirmation is required, no session is returned yet.
  if (!data.session) {
    redirect(`/signup?info=${encodeURIComponent("Check your email to confirm your account, then log in.")}`);
  }

  redirect(redirectTo);
}
