"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import type { Fabric, Product } from "@/domain";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/disclosure";
import { useHydrated, useQuery, useSession } from "@/hooks/use-store";
import { productById } from "@/services/catalog";
import { fabricById } from "@/services/fabrics";
import { FabricCard } from "./fabric-card";
import { ProductCard } from "./product-card";

/** Favoritos del visitante (productos y telas), guardados en este navegador. */
export function FavoritesView() {
  const hydrated = useHydrated();
  const fav = useSession((s) => s.favorites);
  const data = useQuery(
    (db) => ({
      products: fav.products.map((id) => productById(db, id)).filter((p): p is Product => !!p && p.active),
      fabrics: fav.fabrics.map((id) => fabricById(db, id)).filter((f): f is Fabric => !!f && f.active),
    }),
    [fav],
  );
  if (!hydrated) return <PageSkeleton />;
  const empty = (what: string, href: string, cta: string) => (
    <EmptyState
      icon={<Heart />}
      title={`Aún no guardas ${what}`}
      description="Toca el corazón en cualquier producto o tela para guardarlo aquí."
      action={
        <Link href={href} className={buttonClass("primary")}>
          {cta}
        </Link>
      }
    />
  );
  return (
    <div className="container-page pb-10">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Favoritos" }]}
        title="Favoritos"
        description="Se guardan en este navegador. También puedes organizarlos en tableros de inspiración."
        actions={
          <Link href="/tableros" className={buttonClass("secondary")}>
            Mis tableros
          </Link>
        }
      />
      <Tabs
        defaultValue="productos"
        tabs={[
          {
            id: "productos",
            label: `Productos (${data.products.length})`,
            content: data.products.length ? (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-10 pt-6 md:grid-cols-3 lg:grid-cols-4">
                {data.products.map((p) => (
                  <li key={p.id}>
                    <ProductCard product={p} />
                  </li>
                ))}
              </ul>
            ) : (
              empty("productos", "/buscar", "Explorar productos")
            ),
          },
          {
            id: "telas",
            label: `Telas (${data.fabrics.length})`,
            content: data.fabrics.length ? (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-10 pt-6 md:grid-cols-3 lg:grid-cols-5">
                {data.fabrics.map((f) => (
                  <li key={f.id}>
                    <FabricCard fabric={f} />
                  </li>
                ))}
              </ul>
            ) : (
              empty("telas", "/telas", "Explorar telas")
            ),
          },
        ]}
      />
    </div>
  );
}
