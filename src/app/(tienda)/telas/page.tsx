import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { FabricCatalog } from "@/features/fabrics/fabric-catalog";

export const metadata = {
  title: "Telas",
  description: "Catálogo maestro de telas: lino, algodón, terciopelo, bouclé y telas técnicas para confección, tapicería y compra por metro.",
};

export default function FabricsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FabricCatalog />
    </Suspense>
  );
}
