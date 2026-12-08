import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { CustomerDetailView } from "@/features/admin/customers/customer-detail";

export const metadata = { title: "Cliente" };

export default function Page(props: PageProps<"/admin/clientes/[id]">) {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <CustomerDetailView params={props.params} />
    </Suspense>
  );
}
