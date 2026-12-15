import type { Metadata } from "next";
import { QuickRate } from "@/components/app/library/quick-rate";

export const metadata: Metadata = { title: "Quick rate energy" };

export default function QuickRatePage() {
  return <QuickRate />;
}
