import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { ReportsView } from "@/features/admin/reports/reports-view";

export const metadata = { title: "Reportes" };

export default function Page() {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <ReportsView />
    </Suspense>
  );
}
