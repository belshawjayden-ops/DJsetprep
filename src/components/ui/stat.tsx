import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Compact stat cell, designed to sit in a divided strip rather than a big card. */
export function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="min-w-0 px-4 py-3.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-fg-subtle">
        <Icon className="size-3.5" strokeWidth={2} />
        {label}
      </div>
      <div className="tnum mt-1.5 font-mono text-[22px] font-medium leading-none text-fg">
        {value}
      </div>
      {hint ? <div className="mt-1.5 truncate text-xs text-fg-subtle">{hint}</div> : null}
    </div>
  );
}
