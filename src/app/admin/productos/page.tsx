import { ProductList } from "@/features/admin/products/product-list";

export const metadata = { title: "Productos", description: "Catálogo de productos (administración demo)." };

export default function Page() {
  return <ProductList />;
}
