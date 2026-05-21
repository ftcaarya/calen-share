"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { IconTrash } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { deleteCalendarAction, updateCalendarAction } from "./actions";
import type { Calendar } from "./calendar-shell";

export function SettingsModal({
  open,
  onClose,
  calendar,
}: {
  open: boolean;
  onClose: () => void;
  calendar: Calendar;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [saving, startSaving] = useTransition();
  const [deleting, startDeleting] = useTransition();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  function handleSave(formData: FormData) {
    startSaving(async () => {
      const res = await updateCalendarAction(calendar.id, formData);
      if (!res.ok) {
        toast({ title: "Couldn't save", description: res.error, variant: "error" });
        return;
      }
      toast({ title: "Calendar updated", variant: "success" });
      router.refresh();
      onClose();
    });
  }

  function handleDelete() {
    startDeleting(async () => {
      const res = await deleteCalendarAction(calendar.id);
      if (res && !res.ok) {
        toast({ title: "Couldn't delete", description: res.error, variant: "error" });
      }
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Calendar settings"
      description="Rename, change the date window, or delete this calendar."
    >
      <form action={handleSave} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="s-title">Title</Label>
          <Input id="s-title" name="title" defaultValue={calendar.title} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="s-start">Start</Label>
            <Input
              id="s-start"
              name="window_start"
              type="date"
              defaultValue={calendar.windowStart}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-end">End</Label>
            <Input
              id="s-end"
              name="window_end"
              type="date"
              defaultValue={calendar.windowEnd}
              required
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>

      <div className="mt-6 border-t border-app pt-4">
        <h4 className="text-sm font-semibold text-danger">Danger zone</h4>
        <p className="mt-1 text-xs text-fg-muted">
          Deleting removes the calendar, all busy times, and member access. This cannot be undone.
        </p>
        {confirmingDelete ? (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-[color:var(--color-danger)]/30 bg-[color:color-mix(in_oklab,var(--color-danger)_8%,transparent)] p-3">
            <span className="text-xs text-fg">Sure? This deletes everything.</span>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="danger"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting…" : "Delete"}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setConfirmingDelete(true)}
            className="mt-3 text-danger"
          >
            <IconTrash className="h-4 w-4" />
            Delete calendar
          </Button>
        )}
      </div>
    </Modal>
  );
}
