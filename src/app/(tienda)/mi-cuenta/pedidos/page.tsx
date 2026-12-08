import { OrdersList } from "@/features/tracking/orders-list";

export const metadata = { title: "Mis pedidos", description: "Estado, pagos y seguimiento de tus pedidos." };

export default function OrdersPage() {
  return <OrdersList />;
}
