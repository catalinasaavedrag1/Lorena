import { AttributeManager } from "@/features/admin/attributes/attribute-manager";

export const metadata = { title: "Atributos", description: "Atributos y valores de filtro del catálogo (administración demo)." };

export default function Page() {
  return <AttributeManager />;
}
