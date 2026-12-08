"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SearchX } from "lucide-react";
import type { ConfiguratorSchema } from "@/domain";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { useHydrated, useQuery } from "@/hooks/use-store";
import { formatDays } from "@/lib/format";
import { getDb } from "@/store/db-store";
import { getSession } from "@/store/session-store";
import { clearDraft } from "@/features/configurator/lib/drafts";
import { resolveUpholsteryInit, type UpholsteryParams } from "./lib/quote";
import { UpholsteryQuote } from "./upholstery-quote";

function QuoteSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <span className="sr-only">Cargando cotizador…</span>
      <Skeleton className="h-2 w-full" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-12">
        <div className="space-y-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-72 w-full" />
        </div>
        <Skeleton className="hidden h-80 w-full lg:block" />
      </div>
    </div>
  );
}

function QuoteLoader({ schema, params, useDraft, onRestart }: { schema: ConfiguratorSchema; params: UpholsteryParams; useDraft: boolean; onRestart: () => void }) {
  // Estado inicial resuelto una vez, con los datos locales (borrador, sesión) ya cargados.
  const [init] = useState(() => resolveUpholsteryInit(getDb(), schema, params, { useDraft, customerId: getSession().customerId }));
  return <UpholsteryQuote schema={schema} init={init} onRestart={onRestart} />;
}

/** Estado del asistente; se reinicia al cambiar los parámetros de la URL. */
function QuoteScreen({ schema, params }: { schema: ConfiguratorSchema; params: UpholsteryParams }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const [run, setRun] = useState({ key: 0, fresh: false });
  if (!hydrated) return <QuoteSkeleton />;
  const hasParams = Object.values(params).some(Boolean);
  return (
    <QuoteLoader
      key={run.key}
      schema={schema}
      params={run.fresh ? {} : params}
      useDraft={!run.fresh}
      onRestart={() => {
        clearDraft(schema.id);
        setRun((r) => ({ key: r.key + 1, fresh: true }));
        if (hasParams && pathname) router.replace(pathname, { scroll: false });
        window.scrollTo?.({ top: 0 });
      }}
    />
  );
}

/** Página /tapiceria/cotizar: cotizador multi-ítem guiado por el esquema "tapiceria". */
export function UpholsteryQuoteRoute() {
  const search = useSearchParams();
  const schema = useQuery((db) => db.configurators.find((c) => c.id === "tapiceria"));

  if (!schema || !schema.active) {
    return (
      <div className="container-page py-10">
        <EmptyState
          icon={<SearchX aria-hidden />}
          title="El cotizador de tapicería no está disponible"
          description="Puedes revisar nuestros servicios de tapicería o escribirnos desde la página de ayuda."
          action={
            <>
              <Link href="/tapiceria" className={buttonClass("primary")}>
                Ver servicios de tapicería
              </Link>
              <Link href="/ayuda/contacto" className={buttonClass("secondary")}>
                Contacto
              </Link>
            </>
          }
        />
      </div>
    );
  }

  const params: UpholsteryParams = { producto: search.get("producto"), tela: search.get("tela"), variante: search.get("variante"), medida: search.get("medida") };

  return (
    <div className="container-page">
      <PageHeader
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Tapicería", href: "/tapiceria" }, { label: "Cotizar" }]}
        eyebrow="Taller de tapicería"
        title="Cotiza tu tapicería"
        description={
          <>
            Incluye uno o varios muebles con medidas y fotos. Te respondemos con un presupuesto con alternativas de tela y trabajo.
            <span className="mt-1 block text-[13px] text-ink-faint">Plazo de taller {formatDays(schema.leadTime)} desde la aprobación · rango de precio referencial · sin cobro por cotizar</span>
          </>
        }
        className="pb-6 md:pb-8"
      />
      <QuoteScreen key={search.toString()} schema={schema} params={params} />
    </div>
  );
}
