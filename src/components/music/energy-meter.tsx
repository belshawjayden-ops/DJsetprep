import { cn } from "@/lib/utils";

/** Colour ramp from cool (low energy) to hot (peak). */
export function energyColour(level: number): string {
  if (level <= 3) return "#3aa3ff";
  if (level <= 5) return "#2fd1c4";
  if (level <= 7) return "#f5c524";
  if (level <= 8) return "#f58a24";
  return "#f2555a";
}

/** 10-segment LED-style meter, like a channel level on a mixer. */
export function EnergyMeter({
  value,
  unset = false,
  showValue = true,
  className,
}: {
  value: number;
  /** Energy was never provided: show an explicit "not set" state */
  unset?: boolean;
  showValue?: boolean;
  className?: string;
}) {
  if (unset) {
    return (
      <span
        className={cn("inline-flex items-center gap-2", className)}
        title="Energy not set. Edit the track to rate it."
        aria-label="Energy not set"
      >
        <span className="flex items-end gap-[2px]">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="h-2.5 w-[3px] rounded-[1px] border border-dashed border-ink-600" />
          ))}
        </span>
        {showValue ? <span className="font-mono text-[10px] text-fg-subtle">n/a</span> : null}
      </span>
    );
  }
  const v = Math.round(Math.min(10, Math.max(1, value)));
  return (
    <span
      className={cn("inline-flex items-center gap-2", className)}
      role="meter"
      aria-valuemin={1}
      aria-valuemax={10}
      aria-valuenow={v}
      aria-label={`Energy ${v} of 10`}
    >
      <span className="flex items-end gap-[2px]">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className="h-2.5 w-[3px] rounded-[1px]"
            style={{ backgroundColor: i < v ? energyColour(i + 1) : "#232830" }}
          />
        ))}
      </span>
      {showValue ? (
        <span className="tnum w-4 font-mono text-[11px] text-fg-muted">{v}</span>
      ) : null}
    </span>
  );
}
