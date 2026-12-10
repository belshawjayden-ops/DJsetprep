import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { StagePending } from "@/components/app/stage-pending";

export const metadata: Metadata = { title: "New set" };

export default function NewSetPage() {
  return (
    <StagePending
      title="New set"
      description="Start a new running order."
      stage={4}
      icon={Plus}
      plannedFeatures={[
        "Set name and target duration",
        "Starting and ending BPM",
        "Pick tracks from your library",
        "Save as a new version",
      ]}
    />
  );
}
