"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Toast = {
  id: number;
  title: string;
  description?: string;
  variant: "default" | "success" | "error";
};

type Ctx = {
  toast: (t: Omit<Toast, "id" | "variant"> & { variant?: Toast["variant"] }) => void;
};

const ToastContext = createContext<Ctx | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

let idCounter = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback<Ctx["toast"]>((t) => {
    const id = idCounter++;
    setToasts((all) => [...all, { id, variant: "default", ...t }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    requestAnimationFrame(() => setOpen(true));
  }, []);

  const variantClass =
    toast.variant === "success"
      ? "border-[color:var(--color-success)]/30 bg-[color:color-mix(in_oklab,var(--color-success)_10%,var(--color-surface))]"
      : toast.variant === "error"
        ? "border-[color:var(--color-danger)]/30 bg-[color:color-mix(in_oklab,var(--color-danger)_10%,var(--color-surface))]"
        : "border-app bg-surface";

  return (
    <div
      className={cn(
        "pointer-events-auto rounded-lg border px-4 py-3 shadow-pop transition duration-200",
        variantClass,
        open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
      )}
      role="status"
    >
      <div className="text-sm font-medium">{toast.title}</div>
      {toast.description ? (
        <div className="mt-0.5 text-xs text-fg-muted">{toast.description}</div>
      ) : null}
    </div>
  );
}
