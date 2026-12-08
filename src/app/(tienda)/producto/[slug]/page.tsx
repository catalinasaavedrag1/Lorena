import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { buildSeedDb } from "@/data/seed";
import { ProductView } from "@/features/product/product-view";
import { displayPrice } from "@/services/catalog";

/**
 * Las fichas del catálogo inicial se prerenderizan (SEO); los productos creados
 * en Administración existen sólo en el navegador y se renderizan en el cliente.
 */
const seed = buildSeedDb();

export function generateStaticParams() {
  return seed.products.filter((p) => p.active).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = seed.products.find((p) => p.slug === slug);
  if (!product) return { title: "Producto" };
  return { title: product.name, description: product.shortDescription, openGraph: { title: product.name, description: product.shortDescription, type: "website" } };
}

async function JsonLd(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const product = seed.products.find((p) => p.slug === slug);
  if (!product) return null;
  const price = displayPrice(product);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.shortDescription,
    ...(price.amount ? { offers: { "@type": "Offer", priceCurrency: "CLP", price: price.amount } } : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export default function ProductPage(props: PageProps<"/producto/[slug]">) {
  return (
    <>
      <Suspense>
        <JsonLd params={props.params} />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <ProductView params={props.params} />
      </Suspense>
    </>
  );
}
