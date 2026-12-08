import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { WorkOrderDetailView } from "@/features/admin/production/work-order-detail";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.workOrders;
export const metadata = { title: "Orden de trabajo" };

export default function Page(props: PageProps<"/admin/produccion/[id]">) {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <WorkOrderDetailView params={props.params} />
    </Suspense>
  );
}
