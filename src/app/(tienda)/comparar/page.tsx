import type { Metadata } from "next";
import { CompareView } from "@/features/catalog/compare-view";

export const metadata: Metadata = { title: "Comparar productos" };

export default function ComparePage() {
  return <CompareView />;
}
