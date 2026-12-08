import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { ArticleView } from "@/features/content/article-view";

export const metadata = { title: "Inspiración", description: "Artículos y paletas para decorar con textiles." };

export default function ArticlePage(props: PageProps<"/inspiracion/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <ArticleView params={props.params} section="inspiracion" />
    </Suspense>
  );
}
