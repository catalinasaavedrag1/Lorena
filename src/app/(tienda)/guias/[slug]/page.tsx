import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { ArticleView } from "@/features/content/article-view";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.guides;
export const metadata = { title: "Guía para medir", description: "Guía paso a paso con diagramas para tomar medidas antes de confeccionar." };

export default function GuidePage(props: PageProps<"/guias/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <ArticleView params={props.params} section="guias" />
    </Suspense>
  );
}
