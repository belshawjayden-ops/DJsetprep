import { camelotHue, type CamelotKey } from "@/lib/music/camelot";
import { cn } from "@/lib/utils";

/**
 * Camelot key chip, colour-coded round the wheel so harmonic neighbours
 * look related at a glance. Renders an explicit "No key" state when the key
 * is unknown instead of guessing.
 */
export function KeyBadge({
  camelot,
  className,
}: {
  camelot: CamelotKey | null;
  className?: string;
}) {
  if (!camelot) {
    return (
      <span
        className={cn(
          "inline-flex h-5 min-w-9 items-center justify-center rounded-xs border border-dashed border-ink-500 px-1 font-mono text-[10px] text-fg-subtle",
          className,
        )}
        title="Key unknown"
      >
        n/a
      </span>
    );
  }
  const hue = camelotHue(camelot);
  const minor = camelot.endsWith("A");
  return (
    <span
      className={cn(
        "tnum inline-flex h-5 min-w-9 items-center justify-center rounded-xs px-1 font-mono text-[11px] font-semibold",
        className,
      )}
      style={{
        color: `hsl(${hue} 85% ${minor ? 72 : 80}%)`,
        backgroundColor: `hsl(${hue} 70% 50% / ${minor ? 0.14 : 0.2})`,
        boxShadow: `inset 0 0 0 1px hsl(${hue} 70% 55% / 0.35)`,
      }}
    >
      {camelot}
    </span>
  );
}
