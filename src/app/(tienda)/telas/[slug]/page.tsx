import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { FabricDetailView } from "@/features/fabrics/fabric-detail";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.fabrics;
export const metadata = { title: "Tela", description: "Ficha de tela: colores, disponibilidad, compra por metro, muestras y ficha técnica." };

export default function FabricPage(props: PageProps<"/telas/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <FabricDetailView params={props.params} />
    </Suspense>
  );
}
