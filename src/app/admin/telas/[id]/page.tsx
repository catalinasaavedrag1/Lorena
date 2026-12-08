import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { FabricEditorView } from "@/features/admin/fabrics/fabric-editor";
import { staticParams } from "@/data/seed/static-params";

export const generateStaticParams = staticParams.adminFabrics;
export const metadata = { title: "Tela" };

export default function Page(props: PageProps<"/admin/telas/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <FabricEditorView params={props.params} />
    </Suspense>
  );
}
