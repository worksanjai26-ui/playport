import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2 text-sm text-black placeholder:text-zinc-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 aria-invalid:border-red-600 aria-invalid:focus:border-red-600 aria-invalid:focus:ring-red-600/15 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";
