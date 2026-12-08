import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { buildSeedDb } from "@/data/seed";
import { CategoryView } from "@/features/catalog/category-view";

const seed = buildSeedDb();

export function generateStaticParams() {
  return seed.categories.filter((c) => c.active && c.kind !== "fabrics" && !c.configuratorId).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata(props: PageProps<"/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const category = seed.categories.find((c) => c.slug === slug);
  return category ? { title: category.name, description: category.description } : { title: "Categoría" };
}

export default function CategoryPage(props: PageProps<"/categoria/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CategoryView params={props.params} />
    </Suspense>
  );
}
