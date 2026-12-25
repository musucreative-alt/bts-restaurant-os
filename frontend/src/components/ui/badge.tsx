import * as React from "react";
import { cn } from "../../lib/cn";

type BadgeVariant =
  | "default"
  | "secondary"
  | "success"
  | "warning"
  | "destructive"
  | "outline";

const badgeVariants: Record<BadgeVariant, string> = {
  default: "border-slate-700 bg-slate-800 text-slate-300",
  secondary: "border-slate-700 bg-slate-700 text-slate-400",
  success: "border-emerald-900/40 bg-emerald-900/20 text-emerald-400",
  warning: "border-amber-900/40 bg-amber-900/20 text-amber-400",
  destructive: "border-red-900/40 bg-red-900/20 text-red-400",
  outline: "border-slate-700 bg-transparent text-slate-400",
};

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}
export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}
