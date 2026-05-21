"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconTrash, IconLogout } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { leaveCalendarAction, removeMemberAction } from "./actions";
import type { Member } from "./calendar-shell";

export function MembersCard({
  calendarId,
  ownerId,
  currentUserId,
  members,
  selected,
  onToggle,
  onSelectAll,
  onSelectNone,
}: {
  calendarId: string;
  ownerId: string;
  currentUserId: string;
  members: Member[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
}) {
  const isOwner = currentUserId === ownerId;
  const router = useRouter();
  const { toast } = useToast();
  const [busy, startTransition] = useTransition();

  function handleRemove(m: Member) {
    if (!confirm(`Remove ${m.displayName} from this calendar? Their busy times will also be deleted.`)) return;
    startTransition(async () => {
      const res = await removeMemberAction(calendarId, m.id);
      if (!res.ok) toast({ title: "Couldn't remove", description: res.error, variant: "error" });
      else {
        toast({ title: "Removed", description: m.displayName, variant: "success" });
        router.refresh();
      }
    });
  }

  function handleLeave() {
    if (!confirm("Leave this calendar? Your busy times will be deleted.")) return;
    startTransition(async () => {
      const res = await leaveCalendarAction(calendarId);
      if (res && !res.ok) toast({ title: "Couldn't leave", description: res.error, variant: "error" });
    });
  }

  return (
    <Card>
      <CardBody>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Members</h3>
          <span className="text-xs text-fg-muted">
            {selected.size}/{members.length} selected
          </span>
        </div>
        <p className="mt-1 text-xs text-fg-muted">
          Toggle who&apos;s included in the free-window search.
        </p>

        <div className="mt-2 flex gap-2 text-xs">
          <button
            type="button"
            onClick={onSelectAll}
            className="text-brand hover:underline"
          >
            Select all
          </button>
          <span className="text-fg-subtle">·</span>
          <button
            type="button"
            onClick={onSelectNone}
            className="text-fg-muted hover:text-fg"
          >
            None
          </button>
        </div>

        <ul className="mt-3 space-y-1">
          {members.map((m) => {
            const isSelected = selected.has(m.id);
            const isMe = m.id === currentUserId;
            const isCalOwner = m.id === ownerId;
            return (
              <li
                key={m.id}
                className="group flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface-2"
              >
                <input
                  id={`m-${m.id}`}
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggle(m.id)}
                  className="h-4 w-4 accent-[color:var(--color-brand)]"
                />
                <Avatar name={m.displayName} size="sm" />
                <label
                  htmlFor={`m-${m.id}`}
                  className="flex-1 cursor-pointer truncate text-sm"
                >
                  {m.displayName}
                </label>
                {isCalOwner ? <Badge variant="brand">Owner</Badge> : null}
                {isMe && !isCalOwner ? <Badge variant="muted">You</Badge> : null}
                {isOwner && !isCalOwner ? (
                  <button
                    type="button"
                    onClick={() => handleRemove(m)}
                    disabled={busy}
                    aria-label={`Remove ${m.displayName}`}
                    className="opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>

        {!isOwner ? (
          <div className="mt-4 border-t border-app pt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={handleLeave}
              disabled={busy}
              className="w-full"
            >
              <IconLogout className="h-4 w-4" />
              Leave calendar
            </Button>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
