import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-9 w-full rounded-md border border-ink-600 bg-ink-850 px-3 text-[13px] text-fg placeholder:text-fg-subtle transition-colors hover:border-ink-500 focus:border-accent focus:outline-none aria-[invalid=true]:border-risk/70";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClass, className)} {...props} />;
}

const CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23626a77' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";

export function Select({ className, children, style, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(inputClass, "cursor-pointer appearance-none bg-no-repeat pr-8", className)}
      style={{
        backgroundImage: CHEVRON,
        backgroundPosition: "right 10px center",
        backgroundSize: "12px",
        ...style,
      }}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[12px] font-medium text-fg-muted">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-[12px] text-risk">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-fg-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

export function Checkbox({
  className,
  indeterminate,
  ...props
}: ComponentProps<"input"> & { indeterminate?: boolean }) {
  return (
    <input
      type="checkbox"
      ref={(el) => {
        if (el) el.indeterminate = Boolean(indeterminate);
      }}
      className={cn("size-4 cursor-pointer rounded-xs accent-[#2f86ff]", className)}
      {...props}
    />
  );
}
