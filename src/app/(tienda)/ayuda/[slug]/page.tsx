import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { HelpPageView } from "@/features/help/help-page-view";

export const metadata = { title: "Ayuda", description: "Información de despachos, políticas, garantías, cambios, cuidados y contacto." };

export default function HelpArticlePage(props: PageProps<"/ayuda/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <HelpPageView params={props.params} />
    </Suspense>
  );
}
