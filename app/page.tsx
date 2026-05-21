import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Badge } from "@/components/ui/badge";
import {
  IconArrowLeft,
  IconCalendar,
  IconShare,
  IconSparkles,
  IconUsers,
} from "@/components/ui/icons";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen">
      <Nav user={!!user} />
      <Hero user={!!user} />
      <Features />
      <Walkthrough />
      <CTA user={!!user} />
      <Footer />
    </main>
  );
}

function Nav({ user }: { user: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-app bg-app/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <Link href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-brand text-brand-fg">
            <IconCalendar className="h-4 w-4" />
          </span>
          Calen-Share
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <ThemeToggle />
          {user ? (
            <Link href="/dashboard">
              <Button size="sm">Open dashboard</Button>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-fg-muted hover:text-fg"
              >
                Log in
              </Link>
              <Link href="/signup">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function Hero({ user }: { user: boolean }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 noise opacity-40" />
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 mx-auto h-[500px] w-[900px] max-w-full rounded-full bg-gradient-to-tr from-[color:var(--color-brand)]/30 via-[color:var(--color-accent)]/20 to-transparent blur-3xl" />

      <div className="mx-auto max-w-5xl px-6 pt-20 pb-24 text-center">
        <Badge variant="brand" className="mx-auto">
          <IconSparkles className="h-3 w-3" />
          Group scheduling without the group chat
        </Badge>
        <h1 className="mx-auto mt-6 max-w-3xl text-5xl font-semibold tracking-tight text-balance sm:text-6xl">
          Find when your friends are{" "}
          <span className="bg-gradient-to-br from-[color:var(--color-brand)] to-[color:var(--color-accent)] bg-clip-text text-transparent">
            actually free
          </span>
          .
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-fg-muted text-balance">
          Make a shared calendar, send the link or scan the QR. Everyone marks
          their busy hours. Toggle who matters and see the windows that work.
        </p>
        <div className="mt-10 flex items-center justify-center gap-3">
          <Link href={user ? "/dashboard" : "/signup"}>
            <Button size="lg" className="px-7">
              {user ? "Open dashboard" : "Create your first calendar"}
            </Button>
          </Link>
          <Link href="#how">
            <Button size="lg" variant="outline">
              How it works
            </Button>
          </Link>
        </div>
        <p className="mt-6 text-xs text-fg-subtle">
          Free to use · No credit card · Built on Supabase
        </p>
      </div>
    </section>
  );
}

function Features() {
  const items = [
    {
      icon: <IconCalendar className="h-5 w-5" />,
      title: "Just a date range",
      body: "Pick the window you care about. Days, weeks, anything in between.",
    },
    {
      icon: <IconShare className="h-5 w-5" />,
      title: "One link or one scan",
      body: "Share a URL, drop a QR code in a group chat. Friends join with their own account.",
    },
    {
      icon: <IconUsers className="h-5 w-5" />,
      title: "Pick who matters",
      body: "Toggle members on and off. The free windows update for that exact subset.",
    },
  ];
  return (
    <section className="border-y border-app bg-surface-2/40">
      <div className="mx-auto grid max-w-5xl gap-4 px-6 py-16 sm:grid-cols-3">
        {items.map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-app bg-surface p-5 shadow-soft"
          >
            <div className="grid h-9 w-9 place-items-center rounded-md bg-brand-soft text-brand">
              {f.icon}
            </div>
            <h3 className="mt-4 font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-fg-muted">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Walkthrough() {
  const steps = [
    {
      n: "01",
      title: "Create a calendar",
      body: "Name it, pick a date window. You get a private link and QR code.",
    },
    {
      n: "02",
      title: "Friends join and paint busy",
      body: "They click the link, sign up, and drag across the hours they can't make it.",
    },
    {
      n: "03",
      title: "See windows that work",
      body: "Toggle members on and off. Set a minimum duration or time-of-day. Done.",
    },
  ];
  return (
    <section id="how" className="mx-auto max-w-5xl px-6 py-20">
      <div className="text-center">
        <h2 className="text-3xl font-semibold tracking-tight">
          Made for finding 3 free hours, not arguing about them
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-fg-muted">
          The whole flow is three steps. No invites, no syncing other calendars,
          no permission games.
        </p>
      </div>
      <ol className="mt-12 grid gap-4 sm:grid-cols-3">
        {steps.map((s) => (
          <li
            key={s.n}
            className="relative rounded-xl border border-app bg-surface p-6 shadow-soft"
          >
            <span className="text-xs font-semibold text-brand">{s.n}</span>
            <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-fg-muted">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function CTA({ user }: { user: boolean }) {
  return (
    <section className="mx-auto max-w-5xl px-6 pb-24">
      <div className="relative overflow-hidden rounded-2xl border border-app bg-gradient-to-br from-brand-soft to-surface p-10 text-center shadow-card">
        <h2 className="text-3xl font-semibold tracking-tight">
          Plan the next thing in two minutes.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-fg-muted">
          {user
            ? "Spin up a new calendar and drop the link in your group chat."
            : "Sign up free, make a calendar, share the link, pick a time."}
        </p>
        <div className="mt-6">
          <Link href={user ? "/calendars/new" : "/signup"}>
            <Button size="lg" className="px-7">
              {user ? "New calendar" : "Get started — it's free"}
              <IconArrowLeft className="h-4 w-4 rotate-180" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-app">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-xs text-fg-subtle">
        <span>© Calen-Share</span>
        <span>Built with Next.js + Supabase</span>
      </div>
    </footer>
  );
}
