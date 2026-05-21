import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { IconArrowLeft } from "@/components/ui/icons";
import { updateProfileAction } from "./actions";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { error, ok } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, created_at")
    .eq("id", user.id)
    .maybeSingle();

  const displayName = profile?.display_name ?? "";

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"
        >
          <IconArrowLeft className="h-3.5 w-3.5" />
          Dashboard
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Profile settings</h1>
        <p className="mt-1 text-sm text-fg-muted">
          How you appear to other members on shared calendars.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar name={displayName || user.email || "?"} size="lg" />
            <div>
              <CardTitle>{displayName}</CardTitle>
              <CardDescription>{user.email}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardBody className="border-t border-app">
          <form action={updateProfileAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="display_name">Display name</Label>
              <Input
                id="display_name"
                name="display_name"
                defaultValue={displayName}
                required
                maxLength={60}
              />
              <p className="text-xs text-fg-subtle">
                Visible on every calendar you join.
              </p>
            </div>

            {error ? (
              <p className="rounded-md border border-[color:var(--color-danger)]/30 bg-[color:color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-sm text-danger">
                {error}
              </p>
            ) : null}
            {ok ? (
              <p className="rounded-md border border-[color:var(--color-success)]/30 bg-[color:color-mix(in_oklab,var(--color-success)_10%,transparent)] px-3 py-2 text-sm text-[color:var(--color-success)]">
                Profile updated.
              </p>
            ) : null}

            <div className="flex justify-end">
              <Button type="submit">Save changes</Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h3 className="text-sm font-semibold">Account</h3>
          <p className="mt-1 text-xs text-fg-muted">
            Logged in as {user.email}.
          </p>
          <form action="/auth/logout" method="post" className="mt-4">
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
