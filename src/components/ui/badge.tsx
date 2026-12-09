import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-tight",
  {
    variants: {
      variant: {
        default: "bg-zinc-100 text-zinc-900 border border-zinc-200",
        accent: "bg-[#FF5500]/10 text-[#FF5500] border border-[#FF5500]/20",
        success: "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20",
        warning: "bg-amber-500/10 text-amber-800 border border-amber-500/25",
        danger: "bg-rose-500/10 text-rose-700 border border-rose-500/20",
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
