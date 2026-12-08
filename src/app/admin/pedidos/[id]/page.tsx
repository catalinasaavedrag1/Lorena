import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { OrderDetailView } from "@/features/admin/orders/order-detail";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.orders;
export const metadata = { title: "Pedido" };

export default function Page(props: PageProps<"/admin/pedidos/[id]">) {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <OrderDetailView params={props.params} />
    </Suspense>
  );
}
