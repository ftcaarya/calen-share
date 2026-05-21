"use client";

import { useState, useTransition } from "react";
import { addDays, format, parseISO, startOfDay, isWeekend } from "date-fns";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { IconClock, IconCopy, IconSparkles } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { computeFreeWindowsAction } from "./actions";

type Window = { start_at: string; end_at: string };

export function FreeWindowsCard({
  calendarId,
  windowStart,
  windowEnd,
  selectedMemberIds,
  disabled,
}: {
  calendarId: string;
  windowStart: string;
  windowEnd: string;
  selectedMemberIds: string[];
  disabled: boolean;
}) {
  const { toast } = useToast();
  const [windows, setWindows] = useState<Window[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Filters
  const [minMinutes, setMinMinutes] = useState(60);
  const [dayStart, setDayStart] = useState(9);
  const [dayEnd, setDayEnd] = useState(21);
  const [weekdaysOnly, setWeekdaysOnly] = useState(false);

  function run() {
    setError(null);
    const rangeStart = startOfDay(parseISO(windowStart)).toISOString();
    const rangeEnd = addDays(startOfDay(parseISO(windowEnd)), 1).toISOString();
    startTransition(async () => {
      const res = await computeFreeWindowsAction(
        calendarId,
        rangeStart,
        rangeEnd,
        selectedMemberIds,
      );
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setWindows(res.data);
    });
  }

  const filtered = windows
    ? windows
        .flatMap((w) => splitByTimeOfDay(w, dayStart, dayEnd))
        .filter((w) => durationMinutes(w) >= minMinutes)
        .filter((w) => !weekdaysOnly || !isWeekend(parseISO(w.start_at)))
    : null;

  function copyResults() {
    if (!filtered || filtered.length === 0) return;
    const text = filtered
      .map(
        (w) =>
          `• ${format(parseISO(w.start_at), "EEE MMM d, h:mm a")} – ${format(parseISO(w.end_at), "h:mm a")}`,
      )
      .join("\n");
    navigator.clipboard.writeText(text).then(
      () => toast({ title: "Copied to clipboard", variant: "success" }),
      () => toast({ title: "Couldn't copy", variant: "error" }),
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">Free windows</h2>
          <p className="mt-0.5 text-xs text-fg-muted">
            Windows that work for every selected member.
          </p>
        </div>
        <Button onClick={run} disabled={disabled || pending}>
          <IconSparkles className="h-4 w-4" />
          {pending ? "Computing…" : windows ? "Recompute" : "Find free times"}
        </Button>
      </div>

      <CardBody className="space-y-4">
        <FilterBar
          minMinutes={minMinutes}
          dayStart={dayStart}
          dayEnd={dayEnd}
          weekdaysOnly={weekdaysOnly}
          onMin={setMinMinutes}
          onDayStart={setDayStart}
          onDayEnd={setDayEnd}
          onWeekdaysOnly={setWeekdaysOnly}
        />

        {error ? (
          <p className="rounded-md border border-[color:var(--color-danger)]/30 bg-[color:color-mix(in_oklab,var(--color-danger)_10%,transparent)] px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}

        {filtered === null ? (
          <p className="text-sm text-fg-muted">
            Pick members and click <span className="font-medium text-fg">Find free times</span>.
          </p>
        ) : filtered.length === 0 ? (
          <div className="dotted rounded-lg border border-dashed border-app p-6 text-center text-sm text-fg-muted">
            No windows match these filters. Try a shorter minimum or wider time-of-day.
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs text-fg-muted">
                {filtered.length} window{filtered.length === 1 ? "" : "s"} found
              </p>
              <Button size="sm" variant="ghost" onClick={copyResults}>
                <IconCopy className="h-3.5 w-3.5" />
                Copy list
              </Button>
            </div>
            <ul className="divide-y divide-[color:var(--color-border)]">
              {groupByDay(filtered).map(([day, items]) => (
                <li key={day} className="py-3 first:pt-0 last:pb-0">
                  <div className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                    {format(parseISO(day), "EEEE, MMM d")}
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {items.map((w, i) => (
                      <li
                        key={i}
                        className="flex items-center justify-between rounded-md bg-surface-2 px-3 py-2 text-sm"
                      >
                        <span className="inline-flex items-center gap-2">
                          <IconClock className="h-3.5 w-3.5 text-fg-muted" />
                          {format(parseISO(w.start_at), "h:mm a")} –{" "}
                          {format(parseISO(w.end_at), "h:mm a")}
                        </span>
                        <Badge variant="muted">{humanDuration(durationMinutes(w))}</Badge>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardBody>
    </Card>
  );
}

function FilterBar({
  minMinutes,
  dayStart,
  dayEnd,
  weekdaysOnly,
  onMin,
  onDayStart,
  onDayEnd,
  onWeekdaysOnly,
}: {
  minMinutes: number;
  dayStart: number;
  dayEnd: number;
  weekdaysOnly: boolean;
  onMin: (n: number) => void;
  onDayStart: (n: number) => void;
  onDayEnd: (n: number) => void;
  onWeekdaysOnly: (b: boolean) => void;
}) {
  return (
    <div className="grid gap-3 rounded-lg border border-app bg-surface-2 p-3 sm:grid-cols-[1fr_1fr_auto]">
      <label className="text-xs">
        <span className="font-medium text-fg-muted">Minimum duration</span>
        <select
          value={minMinutes}
          onChange={(e) => onMin(Number(e.target.value))}
          className="mt-1 h-9 w-full rounded-md border border-app bg-surface px-2 text-sm"
        >
          <option value={30}>30 minutes</option>
          <option value={60}>1 hour</option>
          <option value={90}>1.5 hours</option>
          <option value={120}>2 hours</option>
          <option value={180}>3 hours</option>
          <option value={240}>4 hours</option>
          <option value={480}>8 hours</option>
        </select>
      </label>
      <label className="text-xs">
        <span className="font-medium text-fg-muted">Time of day</span>
        <div className="mt-1 flex items-center gap-2">
          <select
            value={dayStart}
            onChange={(e) => onDayStart(Number(e.target.value))}
            className="h-9 w-full rounded-md border border-app bg-surface px-2 text-sm"
            aria-label="From hour"
          >
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                {formatHour(h)}
              </option>
            ))}
          </select>
          <span className="text-fg-subtle">→</span>
          <select
            value={dayEnd}
            onChange={(e) => onDayEnd(Number(e.target.value))}
            className="h-9 w-full rounded-md border border-app bg-surface px-2 text-sm"
            aria-label="To hour"
          >
            {Array.from({ length: 25 }, (_, h) => (
              <option key={h} value={h}>
                {h === 24 ? "12 am" : formatHour(h)}
              </option>
            ))}
          </select>
        </div>
      </label>
      <label className="flex items-end gap-2 text-xs">
        <input
          type="checkbox"
          checked={weekdaysOnly}
          onChange={(e) => onWeekdaysOnly(e.target.checked)}
          className="h-4 w-4 accent-[color:var(--color-brand)]"
        />
        <span className="pb-2">Weekdays only</span>
      </label>
    </div>
  );
}

function splitByTimeOfDay(w: Window, dayStart: number, dayEnd: number): Window[] {
  if (dayStart === 0 && dayEnd === 24) return [w];
  const out: Window[] = [];
  let cur = parseISO(w.start_at);
  const end = parseISO(w.end_at);
  while (cur < end) {
    const dayMidnight = startOfDay(cur);
    const dayWindowStart = new Date(dayMidnight);
    dayWindowStart.setHours(dayStart, 0, 0, 0);
    const dayWindowEnd = new Date(dayMidnight);
    if (dayEnd >= 24) {
      dayWindowEnd.setDate(dayWindowEnd.getDate() + 1);
      dayWindowEnd.setHours(0, 0, 0, 0);
    } else {
      dayWindowEnd.setHours(dayEnd, 0, 0, 0);
    }

    const segStart = cur > dayWindowStart ? cur : dayWindowStart;
    const segEnd = end < dayWindowEnd ? end : dayWindowEnd;
    if (segEnd > segStart) {
      out.push({ start_at: segStart.toISOString(), end_at: segEnd.toISOString() });
    }
    // Move to next day midnight.
    cur = addDays(startOfDay(cur), 1);
  }
  return out;
}

function durationMinutes(w: Window) {
  return Math.round((parseISO(w.end_at).getTime() - parseISO(w.start_at).getTime()) / 60000);
}

function humanDuration(mins: number) {
  if (mins < 60) return `${mins}m`;
  const h = mins / 60;
  if (h < 24) return h % 1 === 0 ? `${h}h` : `${h.toFixed(1)}h`;
  const d = h / 24;
  return d % 1 === 0 ? `${d}d` : `${d.toFixed(1)}d`;
}

function formatHour(h: number) {
  const d = new Date();
  d.setHours(h, 0, 0, 0);
  return format(d, "h a").toLowerCase();
}

function groupByDay(windows: Window[]): Array<[string, Window[]]> {
  const m = new Map<string, Window[]>();
  for (const w of windows) {
    const key = startOfDay(parseISO(w.start_at)).toISOString();
    if (!m.has(key)) m.set(key, []);
    m.get(key)!.push(w);
  }
  return Array.from(m.entries()).sort(([a], [b]) => a.localeCompare(b));
}

