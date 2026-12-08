import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { InventoryView } from "@/features/admin/inventory/inventory-view";

export const metadata = { title: "Inventario", description: "Stock de productos (unidades) y telas (metros, rollos, retazos y reservas)." };

export default function Page() {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <InventoryView />
    </Suspense>
  );
}
