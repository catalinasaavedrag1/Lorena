import { AccountOverview } from "@/features/account/overview";

export const metadata = { title: "Mi cuenta", description: "Resumen de tus pedidos, cotizaciones, citas y configuraciones guardadas." };

export default function AccountPage() {
  return <AccountOverview />;
}
