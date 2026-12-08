import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { SearchView } from "@/features/catalog/search-view";

export const metadata: Metadata = { title: "Buscar", description: "Busca productos, telas, servicios e ideas de decoración." };

export default function SearchPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SearchView />
    </Suspense>
  );
}
