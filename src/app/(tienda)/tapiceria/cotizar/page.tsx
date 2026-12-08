import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { UpholsteryQuoteRoute } from "@/features/upholstery/upholstery-quote-route";

export const metadata = {
  title: "Cotizar tapicería",
  description: "Solicita una cotización de tapicería para uno o varios muebles: medidas, fotos, trabajo deseado y logística.",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <UpholsteryQuoteRoute />
    </Suspense>
  );
}
