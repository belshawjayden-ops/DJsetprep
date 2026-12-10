import type { Metadata } from "next";
import { Disc3 } from "lucide-react";
import { StagePending } from "@/components/app/stage-pending";

export const metadata: Metadata = { title: "Sets" };

export default function SetsPage() {
  return (
    <StagePending
      title="Sets"
      description="Plan running orders, check transitions and export prep sheets."
      stage={4}
      icon={Disc3}
      plannedFeatures={[
        "Create and name sets",
        "Target duration and BPM range",
        "Drag-and-drop running order",
        "Planned and remaining time",
        "Multiple saved versions",
        "Transition and energy analysis (stage 5)",
      ]}
    />
  );
}
