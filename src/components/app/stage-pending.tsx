import { Construction, type LucideIcon } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { PageHeader } from "./page-header";

/**
 * Honest holding state for sections scheduled in a later build stage.
 * Lists what the page will do rather than showing fake UI.
 */
export function StagePending({
  title,
  description,
  stage,
  icon: Icon = Construction,
  plannedFeatures,
}: {
  title: string;
  description: string;
  stage: number;
  icon?: LucideIcon;
  plannedFeatures: string[];
}) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <Panel className="p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="grid size-10 shrink-0 place-items-center rounded-md border border-ink-600 bg-ink-800">
            <Icon className="size-[18px] text-accent" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
              Build stage {stage}
            </p>
            <h2 className="mt-1 text-[15px] font-semibold text-fg">Not built yet</h2>
            <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-fg-muted">
              This section is scheduled for stage {stage}. Nothing here is simulated. When it ships it
              will include:
            </p>
            <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {plannedFeatures.map((f) => (
                <li key={f} className="flex items-center gap-2 text-[13px] text-fg-muted">
                  <span className="size-1 rounded-full bg-ink-500" />
                  {f}
                </li>
              ))}
            </ul>
            <ButtonLink href="/dashboard" variant="secondary" size="sm" className="mt-6">
              Back to dashboard
            </ButtonLink>
          </div>
        </div>
      </Panel>
    </div>
  );
}
