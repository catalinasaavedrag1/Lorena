import { Suspense } from "react";
import { AdminContentSkeleton } from "@/features/admin/shell/admin-gate";
import { QuoteDetailView } from "@/features/admin/quotes/quote-detail";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.quotes;
export const metadata = { title: "Cotización" };

export default function Page(props: PageProps<"/admin/cotizaciones/[id]">) {
  return (
    <Suspense fallback={<AdminContentSkeleton />}>
      <QuoteDetailView params={props.params} />
    </Suspense>
  );
}
