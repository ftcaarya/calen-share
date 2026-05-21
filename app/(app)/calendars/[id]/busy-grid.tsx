"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  addDays,
  addMinutes,
  format,
  isSameDay,
  parseISO,
  startOfDay,
  startOfWeek,
} from "date-fns";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IconChevron } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { setBusyBatchAction } from "./actions";
import type { BusySlot, Member } from "./calendar-shell";
import { cn } from "@/lib/utils";

const SLOT_MIN = 30;
const SLOTS_PER_HOUR = 60 / SLOT_MIN;
const VISIBLE_HOURS = { start: 0, end: 24 };

type CellKey = string; // ISO start

export function BusyGrid({
  calendarId,
  windowStart,
  windowEnd,
  currentUserId,
  members,
  selectedMemberIds,
  busySlots,
  onChanged,
}: {
  calendarId: string;
  windowStart: string;
  windowEnd: string;
  currentUserId: string;
  members: Member[];
  selectedMemberIds: Set<string>;
  busySlots: BusySlot[];
  onChanged: () => void;
}) {
  const { toast } = useToast();

  const winStart = useMemo(() => startOfDay(parseISO(windowStart)), [windowStart]);
  const winEnd = useMemo(() => startOfDay(parseISO(windowEnd)), [windowEnd]);

  // Anchor weeks on the calendar's window_start (its weekday).
  const weeks = useMemo(() => {
    const out: Date[] = [];
    let cur = startOfWeek(winStart, { weekStartsOn: weekdayOf(winStart) });
    while (cur <= winEnd) {
      out.push(cur);
      cur = addDays(cur, 7);
    }
    return out;
  }, [winStart, winEnd]);

  const [weekIdx, setWeekIdx] = useState(0);
  const weekStart = weeks[Math.min(weekIdx, weeks.length - 1)];

  // The 7 days for the current week (clipped to window).
  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).filter(
      (d) => d >= winStart && d <= winEnd,
    );
  }, [weekStart, winStart, winEnd]);

  const serverMyBusy = useMemo(() => {
    const s = new Set<CellKey>();
    for (const slot of busySlots) {
      if (slot.userId !== currentUserId) continue;
      const cells = cellsForSlot(slot.startAt, slot.endAt);
      cells.forEach((iso) => s.add(iso));
    }
    return s;
  }, [busySlots, currentUserId]);

  // Map from cellIso → Set<userId> (only selected, non-current users)
  const otherBusyByCell = useMemo(() => {
    const m = new Map<CellKey, Set<string>>();
    for (const slot of busySlots) {
      if (slot.userId === currentUserId) continue;
      if (!selectedMemberIds.has(slot.userId)) continue;
      const cells = cellsForSlot(slot.startAt, slot.endAt);
      for (const iso of cells) {
        if (!m.has(iso)) m.set(iso, new Set());
        m.get(iso)!.add(slot.userId);
      }
    }
    return m;
  }, [busySlots, currentUserId, selectedMemberIds]);

  // Per-slot id index so we can build a remove list when erasing.
  const myBusySlotIdsByCell = useMemo(() => {
    const m = new Map<CellKey, Set<string>>();
    for (const slot of busySlots) {
      if (slot.userId !== currentUserId) continue;
      const cells = cellsForSlot(slot.startAt, slot.endAt);
      for (const iso of cells) {
        if (!m.has(iso)) m.set(iso, new Set());
        m.get(iso)!.add(slot.id);
      }
    }
    return m;
  }, [busySlots, currentUserId]);

  // Optimistic overlay: cells the user just painted before server confirms.
  const [pending, setPending] = useState<Map<CellKey, "add" | "remove">>(() => new Map());
  const [isSaving, startSaving] = useTransition();

  function cellIsMine(iso: CellKey) {
    const p = pending.get(iso);
    if (p === "add") return true;
    if (p === "remove") return false;
    return serverMyBusy.has(iso);
  }

  // Drag-to-paint state.
  const paintMode = useRef<"add" | "remove" | null>(null);
  const visited = useRef<Set<CellKey>>(new Set());

  function beginPaint(iso: CellKey) {
    paintMode.current = cellIsMine(iso) ? "remove" : "add";
    visited.current = new Set();
    applyPaint(iso);
  }

  function applyPaint(iso: CellKey) {
    if (!paintMode.current) return;
    if (visited.current.has(iso)) return;
    visited.current.add(iso);
    setPending((prev) => {
      const next = new Map(prev);
      next.set(iso, paintMode.current!);
      return next;
    });
  }

  useEffect(() => {
    function onUp() {
      if (!paintMode.current) return;
      paintMode.current = null;
      commitPainted();
    }
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function commitPainted() {
    if (pending.size === 0) return;
    // Snapshot the pending map; collapse contiguous 30-min cells into ranges.
    const adds: Array<{ start: string; end: string }> = [];
    const removeIdSet = new Set<string>();

    const sortedAdds: string[] = [];
    const sortedRemoves: string[] = [];
    for (const [iso, mode] of pending) {
      if (mode === "add" && !serverMyBusy.has(iso)) sortedAdds.push(iso);
      if (mode === "remove" && serverMyBusy.has(iso)) sortedRemoves.push(iso);
    }
    sortedAdds.sort();
    sortedRemoves.sort();

    // Merge contiguous adds into single inserts.
    let i = 0;
    while (i < sortedAdds.length) {
      const startIso = sortedAdds[i];
      let endTime = addMinutes(parseISO(startIso), SLOT_MIN).toISOString();
      let j = i + 1;
      while (j < sortedAdds.length && sortedAdds[j] === endTime) {
        endTime = addMinutes(parseISO(sortedAdds[j]), SLOT_MIN).toISOString();
        j++;
      }
      adds.push({ start: startIso, end: endTime });
      i = j;
    }

    // For removes: collect every busy_slot.id that overlaps the erased cells.
    for (const iso of sortedRemoves) {
      const ids = myBusySlotIdsByCell.get(iso);
      if (ids) ids.forEach((id) => removeIdSet.add(id));
    }

    if (adds.length === 0 && removeIdSet.size === 0) {
      setPending(new Map());
      return;
    }

    startSaving(async () => {
      const res = await setBusyBatchAction(calendarId, adds, Array.from(removeIdSet));
      if (!res.ok) {
        toast({ title: "Couldn't save", description: res.error, variant: "error" });
        setPending(new Map());
        return;
      }
      onChanged();
      setPending(new Map());
    });
  }

  const otherSelectedCount = useMemo(() => {
    let n = 0;
    selectedMemberIds.forEach((id) => {
      if (id !== currentUserId) n++;
    });
    return n;
  }, [selectedMemberIds, currentUserId]);

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">Your availability</h2>
          <p className="mt-0.5 text-xs text-fg-muted">
            Drag to paint. Cells are 30 minutes. Heatmap shows other selected members&apos; busy times.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            disabled={weekIdx === 0}
            onClick={() => setWeekIdx((i) => Math.max(0, i - 1))}
            aria-label="Previous week"
          >
            <IconChevron className="h-4 w-4 rotate-180" />
          </Button>
          <span className="min-w-[140px] text-center text-sm font-medium">
            {format(weekStart, "MMM d")} – {format(addDays(weekStart, 6), "MMM d")}
          </span>
          <Button
            variant="ghost"
            size="icon"
            disabled={weekIdx >= weeks.length - 1}
            onClick={() => setWeekIdx((i) => Math.min(weeks.length - 1, i + 1))}
            aria-label="Next week"
          >
            <IconChevron className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <CardBody className="p-0">
        <div className="overflow-x-auto">
          <div
            className="min-w-[640px] select-none p-4"
            onPointerLeave={() => {
              // keep paintMode; pointerup outside will commit
            }}
          >
            {/* Column headers: day names */}
            <div className="grid grid-cols-[56px_repeat(7,1fr)] gap-px">
              <div />
              {Array.from({ length: 7 }, (_, i) => {
                const d = addDays(weekStart, i);
                const inWindow = d >= winStart && d <= winEnd;
                const isToday = isSameDay(d, new Date());
                return (
                  <div
                    key={i}
                    className={cn(
                      "px-1 pb-2 text-center text-[11px] font-medium uppercase tracking-wide",
                      inWindow ? "text-fg-muted" : "text-fg-subtle/40",
                      isToday && "text-brand",
                    )}
                  >
                    <div>{format(d, "EEE")}</div>
                    <div className="mt-0.5 text-base font-semibold text-fg">
                      {format(d, "d")}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Hour rows */}
            <div className="mt-1 grid grid-cols-[56px_repeat(7,1fr)] gap-px">
              {Array.from({ length: VISIBLE_HOURS.end - VISIBLE_HOURS.start }, (_, hRel) => {
                const hour = VISIBLE_HOURS.start + hRel;
                return (
                  <HourRow
                    key={hour}
                    hour={hour}
                    weekStart={weekStart}
                    winStart={winStart}
                    winEnd={winEnd}
                    cellIsMine={cellIsMine}
                    otherBusyByCell={otherBusyByCell}
                    otherSelectedCount={otherSelectedCount}
                    beginPaint={beginPaint}
                    applyPaint={applyPaint}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app px-5 py-3 text-xs text-fg-muted">
          <Legend />
          {isSaving ? <span className="text-fg-muted">Saving…</span> : null}
        </div>
      </CardBody>
    </Card>
  );
}

function HourRow({
  hour,
  weekStart,
  winStart,
  winEnd,
  cellIsMine,
  otherBusyByCell,
  otherSelectedCount,
  beginPaint,
  applyPaint,
}: {
  hour: number;
  weekStart: Date;
  winStart: Date;
  winEnd: Date;
  cellIsMine: (iso: string) => boolean;
  otherBusyByCell: Map<string, Set<string>>;
  otherSelectedCount: number;
  beginPaint: (iso: string) => void;
  applyPaint: (iso: string) => void;
}) {
  return (
    <>
      <div className="pr-2 text-right text-[10px] text-fg-subtle">
        {hour === 0 ? "" : `${formatHour(hour)}`}
      </div>
      {Array.from({ length: 7 }, (_, dayIdx) => {
        const day = addDays(weekStart, dayIdx);
        const inWindow = day >= winStart && day <= winEnd;
        return (
          <div
            key={dayIdx}
            className={cn(
              "relative h-12 rounded-sm",
              inWindow ? "bg-surface-2" : "bg-transparent",
            )}
          >
            {inWindow
              ? Array.from({ length: SLOTS_PER_HOUR }, (_, sub) => {
                  const cellDate = new Date(day);
                  cellDate.setHours(hour, sub * SLOT_MIN, 0, 0);
                  const iso = cellDate.toISOString();
                  return (
                    <Cell
                      key={sub}
                      iso={iso}
                      sub={sub}
                      mine={cellIsMine(iso)}
                      othersBusy={otherBusyByCell.get(iso)?.size ?? 0}
                      otherSelectedCount={otherSelectedCount}
                      beginPaint={beginPaint}
                      applyPaint={applyPaint}
                    />
                  );
                })
              : null}
          </div>
        );
      })}
    </>
  );
}

function Cell({
  iso,
  sub,
  mine,
  othersBusy,
  otherSelectedCount,
  beginPaint,
  applyPaint,
}: {
  iso: string;
  sub: number;
  mine: boolean;
  othersBusy: number;
  otherSelectedCount: number;
  beginPaint: (iso: string) => void;
  applyPaint: (iso: string) => void;
}) {
  // Heatmap intensity: 0..1 based on share of other selected members.
  const intensity = otherSelectedCount === 0 ? 0 : othersBusy / otherSelectedCount;
  const heatBg =
    intensity === 0
      ? undefined
      : intensity <= 0.2
        ? "var(--color-heat-1)"
        : intensity <= 0.4
          ? "var(--color-heat-2)"
          : intensity <= 0.6
            ? "var(--color-heat-3)"
            : intensity <= 0.8
              ? "var(--color-heat-4)"
              : "var(--color-heat-5)";

  return (
    <button
      type="button"
      data-iso={iso}
      onPointerDown={(e) => {
        e.preventDefault();
        beginPaint(iso);
      }}
      onPointerEnter={() => applyPaint(iso)}
      aria-label={`${format(parseISO(iso), "EEE MMM d, h:mm a")} — ${mine ? "busy" : "free"}`}
      aria-pressed={mine}
      className={cn(
        "absolute left-0 right-0 transition-colors",
        sub === 0 ? "top-0 h-1/2" : "top-1/2 h-1/2",
        mine
          ? "bg-[color:var(--color-busy)] ring-0"
          : "hover:ring-1 hover:ring-[color:var(--color-brand)]/50",
      )}
      style={!mine && heatBg ? { backgroundColor: heatBg } : undefined}
    />
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-4 rounded-sm bg-[color:var(--color-busy)]" />
        You busy
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-4 rounded-sm bg-[color:var(--color-heat-1)]" />
        <span className="h-3 w-4 rounded-sm bg-[color:var(--color-heat-3)]" />
        <span className="h-3 w-4 rounded-sm bg-[color:var(--color-heat-5)]" />
        Others busy
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-4 rounded-sm bg-surface-2 border border-app" />
        Free
      </span>
    </div>
  );
}

function formatHour(h: number) {
  const d = new Date();
  d.setHours(h, 0, 0, 0);
  return format(d, "ha").toLowerCase();
}

function weekdayOf(d: Date): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  return d.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

function cellsForSlot(startIso: string, endIso: string): string[] {
  const out: string[] = [];
  let t = parseISO(startIso).getTime();
  const end = parseISO(endIso).getTime();
  const step = SLOT_MIN * 60 * 1000;
  // Snap start down to slot boundary (defensive).
  const remainder = t % step;
  if (remainder !== 0) t -= remainder;
  while (t < end) {
    out.push(new Date(t).toISOString());
    t += step;
  }
  return out;
}

