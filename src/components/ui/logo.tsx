import { cn } from "@/lib/utils";

/** Brand mark: a platter with a cue marker, plus wordmark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-6", className)} aria-hidden>
      <rect x="0.5" y="0.5" width="23" height="23" rx="5" fill="#0f1217" stroke="#2f353e" />
      <circle cx="12" cy="12" r="7" fill="none" stroke="#2f86ff" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="3.6" fill="none" stroke="#414854" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="1.2" fill="#f1f3f6" />
      <path d="M12 5v3.2" stroke="#f1f3f6" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight text-fg">
        DJ Set<span className="text-accent">Prep</span>
      </span>
    </span>
  );
}
