import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { CompanyDetailView } from "@/features/admin/companies/company-detail";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.companies;
export const metadata = { title: "Empresa" };

export default function Page(props: PageProps<"/admin/empresas/[id]">) {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <CompanyDetailView params={props.params} />
    </Suspense>
  );
}
