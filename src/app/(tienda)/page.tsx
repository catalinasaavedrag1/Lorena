import type { Metadata } from "next";
import { HomeView } from "@/features/home/home-view";

export const metadata: Metadata = {
  title: { absolute: "Casa Trama · Textiles, confección a medida y tapicería" },
  description: "Textiles para el hogar, cortinas, mantelería y sábanas a medida, telas por metro y tapicería. Tienda demostrativa.",
};

export default function HomePage() {
  return <HomeView />;
}
