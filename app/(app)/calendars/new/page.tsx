import Link from "next/link";
import { format, addDays } from "date-fns";
import { createCalendarAction } from "./actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IconArrowLeft } from "@/components/ui/icons";

export default async function NewCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const today = new Date();
  const defaultEnd = addDays(today, 14);

  return (
    <div className="mx-auto max-w-lg">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"
      >
        <IconArrowLeft className="h-3.5 w-3.5" />
        Dashboard
      </Link>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>New calendar</CardTitle>
          <CardDescription>
            Name it and pick the date window you&apos;re scheduling inside.
          </CardDescription>
        </CardHeader>
        <CardBody>
          <form action={createCalendarAction} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                name="title"
                required
                placeholder="Weekend trip planning"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="window_start">Start date</Label>
                <Input
                  id="window_start"
                  name="window_start"
                  type="date"
                  required
                  defaultValue={format(today, "yyyy-MM-dd")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="window_end">End date</Label>
                <Input
                  id="window_end"
                  name="window_end"
                  type="date"
                  required
                  defaultValue={format(defaultEnd, "yyyy-MM-dd")}
                />
              </div>
            </div>

            {error ? (
              <p className="rounded-md border border-[color:var(--color-danger)]/30 bg-[color:color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-sm text-danger">
                {error}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <Link href="/dashboard">
                <Button type="button" variant="ghost">
                  Cancel
                </Button>
              </Link>
              <Button type="submit">Create calendar</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
