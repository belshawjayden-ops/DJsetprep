import type { Metadata } from "next";
import { Library } from "lucide-react";
import { StagePending } from "@/components/app/stage-pending";

export const metadata: Metadata = { title: "Library" };

export default function LibraryPage() {
  return (
    <StagePending
      title="Music library"
      description="Every track you can plan with, organised by BPM, key and energy."
      stage={2}
      icon={Library}
      plannedFeatures={[
        "Search by title and artist",
        "Sort by BPM and Camelot key",
        "Filter by genre and energy",
        "Add and edit tracks manually",
        "Bulk select and delete",
        "Energy and rating editing",
      ]}
    />
  );
}
