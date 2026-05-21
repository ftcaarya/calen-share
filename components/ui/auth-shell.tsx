import Link from "next/link";
import { IconCalendar } from "@/components/ui/icons";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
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
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-fg-muted">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </main>
  );
}
