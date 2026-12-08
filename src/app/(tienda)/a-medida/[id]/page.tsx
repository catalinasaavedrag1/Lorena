import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { ConfiguratorRoute } from "@/features/configurator/configurator-route";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.configurators;
export const metadata = { title: "Configurador a medida", description: "Configura tu confección a medida con vista previa, cálculo de tela y precio estimado." };

export default function Page(props: PageProps<"/a-medida/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <ConfiguratorRoute params={props.params} />
    </Suspense>
  );
}
