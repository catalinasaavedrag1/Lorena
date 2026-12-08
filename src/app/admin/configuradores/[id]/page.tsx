import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { ConfiguratorEditorView } from "@/features/admin/configurators/configurator-editor";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.adminConfigurators;
export const metadata = { title: "Configurador" };

export default function Page(props: PageProps<"/admin/configuradores/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <ConfiguratorEditorView params={props.params} />
    </Suspense>
  );
}
