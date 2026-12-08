import { CategoryManager } from "@/features/admin/categories/category-manager";

export const metadata = { title: "Categorías", description: "Árbol de categorías del catálogo (administración demo)." };

export default function Page() {
  return <CategoryManager />;
}
