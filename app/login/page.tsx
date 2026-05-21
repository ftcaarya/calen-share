import Link from "next/link";
import { loginAction } from "./actions";
import { AuthShell } from "@/components/ui/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; redirect?: string }>;
}) {
  const { error, redirect } = await searchParams;

  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your calendars.">
      <Card className="p-6">
        <form action={loginAction} className="space-y-4">
          <input type="hidden" name="redirect" value={redirect ?? "/dashboard"} />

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
              autoComplete="current-password"
              minLength={6}
            />
          </div>

          {error ? (
            <p className="rounded-md border border-[color:var(--color-danger)]/30 bg-[color:color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-sm text-danger">
              {error}
            </p>
          ) : null}

          <Button type="submit" size="lg" className="w-full">
            Log in
          </Button>
        </form>
      </Card>

      <p className="mt-4 text-center text-sm text-fg-muted">
        No account?{" "}
        <Link
          href={`/signup${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
          className="font-medium text-fg hover:text-brand"
        >
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}
