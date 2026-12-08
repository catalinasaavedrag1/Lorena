import { ConfiguratorList } from "@/features/admin/configurators/configurator-list";

export const metadata = { title: "Configuradores", description: "Esquemas de los configuradores a medida (administración demo)." };

export default function Page() {
  return <ConfiguratorList />;
}
