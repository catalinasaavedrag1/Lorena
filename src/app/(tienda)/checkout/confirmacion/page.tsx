import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { ConfirmationView } from "@/features/checkout/confirmation-view";

export const metadata: Metadata = { title: "Pedido confirmado" };

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ConfirmationView />
    </Suspense>
  );
}
