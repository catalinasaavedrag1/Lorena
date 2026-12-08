import type { Metadata } from "next";
import { defaultBrand } from "@/config/brand";
import { HomeView } from "@/features/home/home-view";

export const metadata: Metadata = {
  title: { absolute: `${defaultBrand.name} · ${defaultBrand.tagline}` },
  description: "Textiles para el hogar, cortinas, mantelería y sábanas a medida, telas por metro y tapicería. Tienda demostrativa.",
};

export default function HomePage() {
  return <HomeView />;
}
