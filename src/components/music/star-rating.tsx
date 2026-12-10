import { Star } from "lucide-react";

export function StarRating({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-[1px]" aria-label={`${value} of 5 stars`} role="img">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={i < value ? "size-3 fill-fg-muted text-fg-muted" : "size-3 text-ink-600"}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}
