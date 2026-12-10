import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "accent" | "excellent" | "experimental" | "risk";

const tones: Record<Tone, string> = {
  neutral: "border-ink-600 bg-ink-800 text-fg-muted",
  accent: "border-accent-line bg-accent-soft text-accent-hover",
  excellent: "border-excellent/30 bg-excellent/10 text-excellent",
  experimental: "border-experimental/30 bg-experimental/10 text-experimental",
  risk: "border-risk/30 bg-risk/10 text-risk",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] font-medium leading-none",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
