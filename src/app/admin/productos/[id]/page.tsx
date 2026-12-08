import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { ProductEditorView } from "@/features/admin/products/product-editor";

export const metadata = { title: "Producto" };

export default function Page(props: PageProps<"/admin/productos/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton rows={1} />}>
      <ProductEditorView params={props.params} />
    </Suspense>
  );
}
