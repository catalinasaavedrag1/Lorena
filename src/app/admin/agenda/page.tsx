import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { AgendaView } from "@/features/admin/agenda/agenda-view";

export const metadata = { title: "Agenda" };

export default function Page() {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <AgendaView />
    </Suspense>
  );
}
