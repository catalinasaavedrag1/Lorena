import type { Metadata } from "next";
import { FavoritesView } from "@/features/catalog/favorites-view";

export const metadata: Metadata = { title: "Favoritos" };

export default function FavoritesPage() {
  return <FavoritesView />;
}
