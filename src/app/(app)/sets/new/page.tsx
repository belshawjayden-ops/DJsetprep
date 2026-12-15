import type { Metadata } from "next";
import { NewSetView } from "@/components/app/sets/new-set-view";

export const metadata: Metadata = { title: "New set" };

export default function NewSetPage() {
  return <NewSetView />;
}
