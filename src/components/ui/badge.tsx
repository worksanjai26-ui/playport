import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* Quiet, square-ish chips: no outline, sentence-case text. Status variants carry a small
   coloured dot instead of tinting the whole chip, so a row of them stays calm. */
const dot = "before:size-1.5 before:shrink-0 before:rounded-full before:content-['']";
const badgeVariants = cva(
  "inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-black/5 text-zinc-700",
        accent: "badge-accent bg-brand-tint text-[#B33C00]",
        success: `bg-black/5 text-zinc-700 ${dot} before:bg-emerald-500`,
        warning: `bg-black/5 text-zinc-700 ${dot} before:bg-amber-500`,
        danger: `bg-black/5 text-zinc-700 ${dot} before:bg-rose-500`,
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}

/** "PENDING_PAYMENT" -> "Pending payment" for status chips. */
export function formatStatus(status: string) {
  const text = status.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
