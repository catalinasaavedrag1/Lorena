import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { CollectionView } from "@/features/collections/collection-view";

export const metadata = { title: "Colección", description: "Paleta, ambiente, productos y telas de la colección." };

export default function CollectionPage(props: PageProps<"/colecciones/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CollectionView params={props.params} />
    </Suspense>
  );
}
