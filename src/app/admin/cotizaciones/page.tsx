import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { QuotesInbox } from "@/features/admin/quotes/quotes-inbox";

export const metadata = { title: "Cotizaciones", description: "Bandeja de solicitudes y presupuestos." };

export default function Page() {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <QuotesInbox />
    </Suspense>
  );
}
