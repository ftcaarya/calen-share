"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { IconSettings } from "@/components/ui/icons";
import { BusyGrid } from "./busy-grid";
import { ShareCard } from "./share-card";
import { MembersCard } from "./members-card";
import { FreeWindowsCard } from "./free-windows-card";
import { SettingsModal } from "./settings-modal";

export type Member = { id: string; displayName: string };
export type BusySlot = { id: string; userId: string; startAt: string; endAt: string };
export type Calendar = {
  id: string;
  title: string;
  windowStart: string;
  windowEnd: string;
  ownerId: string;
};

export function CalendarShell({
  calendar,
  currentUserId,
  members,
  busySlots,
  shareUrl,
}: {
  calendar: Calendar;
  currentUserId: string;
  members: Member[];
  busySlots: BusySlot[];
  shareUrl: string;
}) {
  const router = useRouter();
  const isOwner = calendar.ownerId === currentUserId;

  // Selected member subset for free-window computation + heatmap overlay.
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(members.map((m) => m.id)),
  );

  const [settingsOpen, setSettingsOpen] = useState(false);

  // Sort members: owner first, then current user, then alphabetical.
  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      if (a.id === calendar.ownerId) return -1;
      if (b.id === calendar.ownerId) return 1;
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [members, calendar.ownerId, currentUserId]);

  return (
    <>
      <div className="flex items-center justify-between">
        <div className="text-xs text-fg-subtle">
          All times shown in your local timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone}).
        </div>
        {isOwner ? (
          <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
            <IconSettings className="h-4 w-4" />
            Settings
          </Button>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <BusyGrid
            calendarId={calendar.id}
            windowStart={calendar.windowStart}
            windowEnd={calendar.windowEnd}
            currentUserId={currentUserId}
            members={sortedMembers}
            selectedMemberIds={selected}
            busySlots={busySlots}
            onChanged={() => router.refresh()}
          />

          <FreeWindowsCard
            calendarId={calendar.id}
            windowStart={calendar.windowStart}
            windowEnd={calendar.windowEnd}
            selectedMemberIds={Array.from(selected)}
            disabled={selected.size === 0}
          />
        </div>

        <aside className="space-y-6">
          <ShareCard shareUrl={shareUrl} />
          <MembersCard
            calendarId={calendar.id}
            ownerId={calendar.ownerId}
            currentUserId={currentUserId}
            members={sortedMembers}
            selected={selected}
            onToggle={(id) => {
              setSelected((s) => {
                const n = new Set(s);
                if (n.has(id)) n.delete(id);
                else n.add(id);
                return n;
              });
            }}
            onSelectAll={() => setSelected(new Set(members.map((m) => m.id)))}
            onSelectNone={() => setSelected(new Set())}
          />
        </aside>
      </div>

      {isOwner ? (
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          calendar={calendar}
        />
      ) : null}
    </>
  );
}
