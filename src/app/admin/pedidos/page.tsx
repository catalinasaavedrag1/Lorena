import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { OrdersList } from "@/features/admin/orders/orders-list";

export const metadata = { title: "Pedidos", description: "Pedidos de la tienda, abonos y confecciones." };

export default function Page() {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <OrdersList />
    </Suspense>
  );
}
