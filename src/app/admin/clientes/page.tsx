import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { CustomersList } from "@/features/admin/customers/customers-list";

export const metadata = { title: "Clientes" };

export default function Page() {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <CustomersList />
    </Suspense>
  );
}
