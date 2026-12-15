"use client";

import { usePlan } from "@/hooks/use-session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/hooks/use-workspace";
import { setActions } from "@/hooks/use-set-actions";
import { PLANS, canCreateSet } from "@/lib/billing/plans";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/app/page-header";
import { SetForm } from "./set-form";

export function NewSetView() {
  const router = useRouter();
  const ws = useWorkspace();
  const plan = usePlan();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="New set" description="Set the target length and the tempo you want to start and finish at." />
      {ws.status !== "ready" ? (
        <Skeleton className="h-96" />
      ) : !canCreateSet(plan, ws.data.sets.length) ? (
        <Panel className="p-6">
          <p className="text-[15px] font-semibold text-fg">You have reached the Free plan limit</p>
          <p className="mt-1 text-[13px] text-fg-muted">
            The Free plan keeps up to {PLANS.free.entitlements.maxSavedSets} sets, including saved versions. Delete a
            set to make room. Pro, with unlimited sets, is coming soon.
          </p>
          <ButtonLink href="/sets" size="sm" variant="secondary" className="mt-4">
            Go to your sets
          </ButtonLink>
        </Panel>
      ) : (
        <Panel>
          <SetForm
            submitLabel="Create set and add tracks"
            footerStart={
              <Link href="/sets" className="text-[13px] text-fg-muted hover:text-fg">
                Cancel
              </Link>
            }
            onSubmit={async (details) => {
              const id = await setActions.create(details);
              if (id) router.push(`/sets/${id}`);
              return id !== null;
            }}
          />
        </Panel>
      )}
    </div>
  );
}
