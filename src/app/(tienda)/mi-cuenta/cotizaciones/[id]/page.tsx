import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { QuoteView } from "@/features/quotes-client/quote-view";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.quotes;
export const metadata = { title: "Cotización" };

export default function QuotePage(props: PageProps<"/mi-cuenta/cotizaciones/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <QuoteView params={props.params} />
    </Suspense>
  );
}
