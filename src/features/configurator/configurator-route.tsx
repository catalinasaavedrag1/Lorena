"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { use } from "react";
import { SearchX } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { useQuery } from "@/hooks/use-store";
import { formatDays } from "@/lib/format";
import { ConfiguratorScreen } from "./configurator-screen";

/** Página /a-medida/[id]: configurador guiado por el esquema del id. */
export function ConfiguratorRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const search = useSearchParams();
  const schema = useQuery((db) => db.configurators.find((c) => c.id === id || c.slug === id), [id]);

  if (!schema || !schema.active || schema.multiItem) {
    const upholstery = schema?.multiItem;
    return (
      <div className="container-page py-10">
        <EmptyState
          icon={<SearchX aria-hidden />}
          title={upholstery ? "La tapicería se cotiza con su propio asistente" : schema ? "Este configurador no está disponible" : "No encontramos este configurador"}
          description={upholstery ? "Para retapizar muebles usa el cotizador de tapicería: puedes incluir varios muebles en una misma solicitud." : "Revisa los configuradores a medida disponibles o explora nuestras telas."}
          action={
            <>
              {upholstery ? (
                <Link href="/tapiceria/cotizar" className={buttonClass("primary")}>
                  Cotizar tapicería
                </Link>
              ) : (
                <Link href="/a-medida" className={buttonClass("primary")}>
                  Ver configuradores
                </Link>
              )}
              <Link href="/telas" className={buttonClass("secondary")}>
                Explorar telas
              </Link>
              <Link href="/tapiceria" className={buttonClass("ghost")}>
                Servicio de tapicería
              </Link>
            </>
          }
        />
      </div>
    );
  }

  const params2 = {
    config: search.get("config"),
    editar: search.get("editar"),
    tela: search.get("tela"),
    variante: search.get("variante"),
    medida: search.get("medida"),
    producto: search.get("producto"),
  };

  return (
    <div className="container-page">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "A medida", href: "/a-medida" }, { label: schema.name }]}
        eyebrow="Confección a medida"
        title={schema.name}
        description={
          <>
            {schema.description}
            <span className="mt-1 block text-[13px] text-ink-faint">Plazo de confección {formatDays(schema.leadTime)} · precio estimado al instante · telas del catálogo maestro</span>
          </>
        }
        className="pb-6 md:pb-8"
      />
      <ConfiguratorScreen key={`${schema.id}:${search.toString()}`} schema={schema} params={params2} />
    </div>
  );
}
