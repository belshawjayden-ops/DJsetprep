import { Sparkles } from "lucide-react";

/** Marks a Pro feature that everyone can use free during early access. */
export function ProPreviewBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-sm border border-accent-line bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent-hover"
      title="A Pro feature, free for everyone during early access"
    >
      <Sparkles className="size-3" /> Pro preview
    </span>
  );
}
