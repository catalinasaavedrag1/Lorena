import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { CompaniesList } from "@/features/admin/companies/companies-list";

export const metadata = { title: "Empresas" };

export default function Page() {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <CompaniesList />
    </Suspense>
  );
}
