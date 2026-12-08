import { SettingsAdmin } from "@/features/admin/settings/settings-admin";

export const metadata = { title: "Configuración", description: "Configuración de la demostración (administración)." };

export default function Page() {
  return <SettingsAdmin />;
}
