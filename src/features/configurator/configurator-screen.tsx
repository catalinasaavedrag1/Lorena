"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { ConfiguratorSchema } from "@/domain";
import { Skeleton } from "@/components/ui/feedback";
import { useHydrated } from "@/hooks/use-store";
import { getDb } from "@/store/db-store";
import { getSession } from "@/store/session-store";
import { ConfiguratorEngine } from "./engine/configurator-engine";
import { clearDraft } from "./lib/drafts";
import { type ConfiguratorParams, resolveInit } from "./lib/init";

export function EngineSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-12" aria-busy="true">
      <span className="sr-only">Cargando configurador…</span>
      <Skeleton className="aspect-[10/11] w-full" />
      <div className="space-y-4">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
    </div>
  );
}

function EngineLoader({ schema, params, useDraft, onRestart }: { schema: ConfiguratorSchema; params: ConfiguratorParams; useDraft: boolean; onRestart: () => void }) {
  // El estado inicial se resuelve una sola vez, con los datos persistidos ya cargados.
  const [init] = useState(() => resolveInit(getDb(), getSession().cart, schema, params, { useDraft }));
  return <ConfiguratorEngine schema={schema} init={init} onRestart={onRestart} />;
}

/**
 * Configurador listo para usar: espera la carga de los datos locales (sesión,
 * carrito, borradores) y resuelve el estado inicial desde la URL.
 */
export function ConfiguratorScreen({ schema, params }: { schema: ConfiguratorSchema; params: ConfiguratorParams }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const pathname = usePathname();
  const [run, setRun] = useState({ key: 0, fresh: false });
  if (!hydrated) return <EngineSkeleton />;
  const hasParams = Object.values(params).some(Boolean);
  return (
    <EngineLoader
      key={`${schema.id}-${run.key}`}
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
