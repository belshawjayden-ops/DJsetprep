import type { Metadata } from "next";
import { FileUp } from "lucide-react";
import { StagePending } from "@/components/app/stage-pending";

export const metadata: Metadata = { title: "Import" };

export default function ImportPage() {
  return (
    <StagePending
      title="Rekordbox import"
      description="Bring your collection in from a Rekordbox XML export."
      stage={3}
      icon={FileUp}
      plannedFeatures={[
        "Upload a Rekordbox XML export",
        "Parse title, artist, BPM, key and duration",
        "Convert keys to Camelot notation",
        "Flag duplicates before import",
        "Preview and confirm before saving",
        "Clear errors for invalid files",
      ]}
    />
  );
}
