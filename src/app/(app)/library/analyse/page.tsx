import type { Metadata } from "next";
import { AnalyseAudio } from "@/components/app/library/analyse-audio";

export const metadata: Metadata = { title: "Measure energy from audio" };

export default function AnalyseAudioPage() {
  return <AnalyseAudio />;
}
