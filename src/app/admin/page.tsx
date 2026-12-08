import { AdminDashboard } from "@/features/admin/dashboard/admin-dashboard";

export const metadata = { title: "Resumen", description: "Indicadores y pendientes del negocio (datos demostrativos)." };

export default function Page() {
  return <AdminDashboard />;
}
