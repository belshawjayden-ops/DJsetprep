import type { ReactNode } from "react";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="w-full max-w-[400px] rounded-lg border border-ink-700 bg-ink-900 p-7">
      <h1 className="text-xl font-semibold tracking-tight text-fg">{title}</h1>
      {subtitle ? <p className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">{subtitle}</p> : null}
      <div className="mt-6">{children}</div>
      {footer ? (
        <div className="mt-6 border-t border-ink-700 pt-5 text-center text-[13px] text-fg-subtle">{footer}</div>
      ) : null}
    </div>
  );
}

export function FormMessage({ tone, children }: { tone: "error" | "success" | "info"; children: ReactNode }) {
  const cls =
    tone === "error"
      ? "border-risk/30 bg-risk/10 text-fg"
      : tone === "success"
        ? "border-excellent/30 bg-excellent/10 text-fg"
        : "border-accent-line bg-accent-soft text-fg-muted";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-md border p-3 text-[13px] leading-relaxed ${cls}`}
    >
      {children}
    </div>
  );
}
