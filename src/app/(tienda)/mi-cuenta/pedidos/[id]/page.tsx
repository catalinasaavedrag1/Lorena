import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { OrderDetail } from "@/features/tracking/order-detail";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.orders;
export const metadata = { title: "Detalle del pedido" };

export default function OrderPage(props: PageProps<"/mi-cuenta/pedidos/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <OrderDetail params={props.params} />
    </Suspense>
  );
}
