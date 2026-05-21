import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

type Variant = "default" | "brand" | "muted" | "success" | "warning";

const variants: Record<Variant, string> = {
  default: "bg-surface-2 text-fg",
  brand: "bg-brand-soft text-brand",
  muted: "bg-transparent text-fg-muted border border-app",
  success: "bg-[color:color-mix(in_oklab,var(--color-success)_15%,transparent)] text-[color:var(--color-success)]",
  warning: "bg-[color:color-mix(in_oklab,var(--color-warning)_15%,transparent)] text-[color:var(--color-warning)]",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
