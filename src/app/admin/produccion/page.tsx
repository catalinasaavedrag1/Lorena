import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { ProductionBoard } from "@/features/admin/production/production-board";

export const metadata = { title: "Producción", description: "Órdenes de trabajo: kanban, lista y calendario." };

export default function Page() {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <ProductionBoard />
    </Suspense>
  );
}
