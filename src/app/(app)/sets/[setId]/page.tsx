import type { Metadata } from "next";
import { Suspense } from "react";
import { SetBuilder } from "@/components/app/sets/set-builder";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Set builder" };

// Sets live in the browser (local mode), so the page reads the id on the client.
export default function SetBuilderPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <SetBuilder />
    </Suspense>
  );
}
