import Link from "next/link";
import { format, parseISO } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { joinAction } from "./actions";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { IconCalendar, IconSparkles, IconUsers } from "@/components/ui/icons";

export default async function JoinPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: preview } = await supabase
    .rpc("calendar_preview_by_token", { token })
    .maybeSingle();

  const join = joinAction.bind(null, token);

  return (
    <main className="relative min-h-screen overflow-hidden bg-app">
      <div className="pointer-events-none absolute inset-0 -z-10 noise opacity-30" />
      <div className="pointer-events-none absolute -left-32 top-20 -z-10 h-[400px] w-[400px] rounded-full bg-brand/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-20 -z-10 h-[400px] w-[400px] rounded-full bg-[color:var(--color-accent)]/20 blur-3xl" />

      <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
        <Link href="/" className="flex items-center gap-2 text-base font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-brand text-brand-fg">
            <IconCalendar className="h-4 w-4" />
          </span>
          Calen-Share
        </Link>

        <div className="flex flex-1 items-center">
          <div className="w-full">
            {!preview ? (
              <Card>
                <CardBody className="text-center">
                  <h1 className="text-xl font-semibold">This link doesn&apos;t work</h1>
                  <p className="mt-2 text-sm text-fg-muted">
                    The share link is invalid or has been removed.
                  </p>
                  <Link href="/" className="mt-4 inline-block">
                    <Button variant="outline">Back to home</Button>
                  </Link>
                </CardBody>
              </Card>
            ) : (
              <Card>
                <CardBody>
                  <Badge variant="brand">
                    <IconSparkles className="h-3 w-3" />
                    You&apos;re invited
                  </Badge>

                  <div className="mt-4 flex items-center gap-3">
                    <Avatar name={preview.owner_display_name} size="lg" />
                    <div>
                      <p className="text-xs text-fg-muted">From</p>
                      <p className="text-sm font-semibold">{preview.owner_display_name}</p>
                    </div>
                  </div>

                  <h1 className="mt-5 text-2xl font-semibold tracking-tight">
                    {preview.title}
                  </h1>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-fg-muted">
                    <IconCalendar className="h-3.5 w-3.5" />
                    {format(parseISO(preview.window_start), "MMM d")} →{" "}
                    {format(parseISO(preview.window_end), "MMM d, yyyy")}
                  </p>

                  {error ? (
                    <p className="mt-4 rounded-md border border-[color:var(--color-danger)]/30 bg-[color:color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-sm text-danger">
                      {error}
                    </p>
                  ) : null}

                  {user ? (
                    <form action={join} className="mt-6">
                      <Button type="submit" size="lg" className="w-full">
                        <IconUsers className="h-4 w-4" />
                        Join this calendar
                      </Button>
                    </form>
                  ) : (
                    <div className="mt-6 space-y-2">
                      <Link href={`/signup?redirect=${encodeURIComponent(`/join/${token}`)}`}>
                        <Button size="lg" className="w-full">
                          Sign up to join
                        </Button>
                      </Link>
                      <Link href={`/login?redirect=${encodeURIComponent(`/join/${token}`)}`}>
                        <Button size="lg" variant="outline" className="w-full">
                          I already have an account
                        </Button>
                      </Link>
                    </div>
                  )}
                </CardBody>
              </Card>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
