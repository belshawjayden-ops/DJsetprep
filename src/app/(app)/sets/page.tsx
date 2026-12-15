import type { Metadata } from "next";
import { SetsView } from "@/components/app/sets/sets-view";

export const metadata: Metadata = { title: "Sets" };

export default function SetsPage() {
  return <SetsView />;
}
