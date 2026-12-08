import { CollectionManager } from "@/features/admin/collections/collection-manager";

export const metadata = { title: "Colecciones", description: "Colecciones editoriales y asignación de productos (administración demo)." };

export default function Page() {
  return <CollectionManager />;
}
