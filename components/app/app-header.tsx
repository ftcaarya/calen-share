"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { Avatar } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { IconCalendar, IconChevron, IconLogout, IconSettings } from "@/components/ui/icons";

export function AppHeader({
  displayName,
  email,
}: {
  displayName: string;
  email: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-app bg-app/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-brand text-brand-fg">
            <IconCalendar className="h-4 w-4" />
          </span>
          Calen-Share
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div ref={ref} className="relative">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="flex items-center gap-2 rounded-full border border-app py-1 pl-1 pr-3 text-sm text-fg-muted transition hover:bg-surface-2 hover:text-fg"
            >
              <Avatar name={displayName} size="sm" />
              <span className="font-medium">{displayName}</span>
              <IconChevron className="h-3.5 w-3.5 rotate-90" />
            </button>

            {open ? (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-lg border border-app bg-surface shadow-pop">
                <div className="border-b border-app px-3 py-2.5 text-xs">
                  <div className="font-medium text-fg">{displayName}</div>
                  <div className="truncate text-fg-subtle">{email}</div>
                </div>
                <Link
                  href="/profile"
                  className="flex items-center gap-2 px-3 py-2 text-sm text-fg hover:bg-surface-2"
                  onClick={() => setOpen(false)}
                >
                  <IconSettings className="h-4 w-4" />
                  Profile settings
                </Link>
                <form action="/auth/logout" method="post">
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 border-t border-app px-3 py-2 text-left text-sm text-fg hover:bg-surface-2"
                  >
                    <IconLogout className="h-4 w-4" />
                    Log out
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
