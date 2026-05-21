import Link from "next/link";
import { signupAction } from "./actions";
import { AuthShell } from "@/components/ui/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; info?: string; redirect?: string }>;
}) {
  const { error, info, redirect } = await searchParams;

  return (
    <AuthShell title="Create your account" subtitle="Two minutes and you're sharing time.">
      <Card className="p-6">
        <form action={signupAction} className="space-y-4">
          <input type="hidden" name="redirect" value={redirect ?? "/dashboard"} />

          <div className="space-y-1.5">
            <Label htmlFor="display_name">Display name</Label>
            <Input
              id="display_name"
              name="display_name"
              required
              placeholder="How friends will see you"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
            />
            <p className="text-xs text-fg-subtle">6 characters minimum.</p>
          </div>

          {error ? (
            <p className="rounded-md border border-[color:var(--color-danger)]/30 bg-[color:color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-sm text-danger">
              {error}
            </p>
          ) : null}
          {info ? (
            <p className="rounded-md border border-[color:var(--color-success)]/30 bg-[color:color-mix(in_oklab,var(--color-success)_10%,transparent)] px-3 py-2 text-sm text-[color:var(--color-success)]">
              {info}
            </p>
          ) : null}

          <Button type="submit" size="lg" className="w-full">
            Create account
          </Button>
        </form>
      </Card>

      <p className="mt-4 text-center text-sm text-fg-muted">
        Already have an account?{" "}
        <Link
          href={`/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
          className="font-medium text-fg hover:text-brand"
        >
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
