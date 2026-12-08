"use client";

import Link from "next/link";
import { GitCompareArrows, Plus, X } from "lucide-react";
import { useState } from "react";
import type { Fabric } from "@/domain";
import { FabricSwatchArt } from "@/components/art/product-art";
import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonClass } from "@/components/ui/button";
import { Switch } from "@/components/ui/choice";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { useHydrated, useQuery, useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { fabricById } from "@/services/fabrics";
import { COMPARE_MAX, clearCompare, toggleCompare } from "@/services/preferences";
import { SampleButton } from "./fabric-quick-actions";
import { compareRows } from "./lib";

/** Comparador de hasta 4 telas lado a lado, con diferencias resaltadas. */
export function FabricCompareView() {
  const hydrated = useHydrated();
  const ids = useSession((s) => s.compare.fabrics);
  const fabrics = useQuery((db) => ids.map((id) => fabricById(db, id)).filter((f): f is Fabric => !!f && f.active), [ids]);
  const rows = useQuery((db) => compareRows(db, fabrics), [fabrics]);
  const [onlyDiff, setOnlyDiff] = useState(false);

  const header = (
    <PageHeader
      breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Telas", href: "/telas" }, { label: "Comparar" }]}
      eyebrow="Comparador"
      title="Compara telas"
      description={`Hasta ${COMPARE_MAX} telas lado a lado: precio, resistencia, composición y usos recomendados.`}
    />
  );

  if (!hydrated) return <PageSkeleton rows={1} />;
  if (fabrics.length === 0)
    return (
      <div className="container-page pb-16">
        {header}
        <EmptyState
          icon={<GitCompareArrows />}
          title="Aún no hay telas para comparar"
          description="En el catálogo, usa el botón de comparar en cada tela para agregar hasta cuatro."
          action={
            <Link href="/telas" className={buttonClass("primary")}>
              Explorar telas
            </Link>
          }
        />
      </div>
    );

  const visible = onlyDiff ? rows.filter((r) => r.differs) : rows;
  const cols = fabrics.length;
  return (
    <div className="container-page pb-20">
      {header}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="w-64">
          <Switch checked={onlyDiff} onCheckedChange={setOnlyDiff} label="Mostrar solo diferencias" disabled={cols < 2} />
        </div>
        <div className="flex items-center gap-2">
          {cols < COMPARE_MAX && (
            <Link href="/telas" className={buttonClass("secondary", "sm")}>
              <Plus aria-hidden /> Agregar tela
            </Link>
          )}
          <Button variant="ghost" size="sm" onClick={() => clearCompare("fabrics")}>
            Vaciar comparación
          </Button>
        </div>
      </div>
      {cols < 2 && <p className="mb-5 text-sm text-ink-soft">Agrega al menos otra tela para ver las diferencias.</p>}

      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[40rem] table-fixed border-collapse text-sm">
          <caption className="sr-only">Comparación de {cols} telas. Las filas con valores distintos están marcadas.</caption>
          <colgroup>
            <col className="w-36 sm:w-48" />
            {fabrics.map((f) => (
              <col key={f.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td className="sticky left-0 z-10 bg-canvas" />
              {fabrics.map((f) => (
                <th key={f.id} scope="col" className="px-2 pb-4 text-left align-top font-normal sm:px-3">
                  <div className="relative">
                    <Link href={`/telas/${f.slug}`} className="block aspect-[4/3] overflow-hidden rounded-sm" tabIndex={-1} aria-hidden>
                      <FabricSwatchArt hex={f.variants[0]!.hex} accentHex={f.variants[0]!.accentHex} pattern={f.pattern} texture={f.texture} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare("fabrics", f.id)}
                      className="absolute top-2 right-2 flex size-8 cursor-pointer items-center justify-center rounded-full bg-surface/95 text-ink shadow-soft hover:bg-white"
                      aria-label={`Quitar ${f.name} de la comparación`}
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  <p className="mt-3 text-[11px] tracking-wider text-ink-soft uppercase">{f.code}</p>
                  <Link href={`/telas/${f.slug}`} className="font-serif text-[17px] leading-snug hover:text-olive-deep">
                    {f.name}
                  </Link>
                  <div className="mt-1.5 flex flex-wrap gap-0.5" role="img" aria-label={`${f.variants.length} colores`}>
                    {f.variants.slice(0, 8).map((v) => (
                      <span key={v.id} title={v.name} className="size-3.5 rounded-full border border-ink/15" style={{ background: v.hex }} />
                    ))}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id} className={cn("border-t border-line", r.differs && "bg-sand-soft/35")}>
                <th scope="row" className={cn("sticky left-0 z-10 py-3 pr-3 pl-2 text-left align-top text-[13px] font-medium", r.differs ? "bg-[color-mix(in_oklab,var(--brand-sand-soft)_35%,var(--brand-ivory))]" : "bg-canvas")}>
                  {r.label}
                  {r.differs && (
                    <span className="mt-0.5 block text-[11px] font-normal text-terracotta-deep">
                      Diferente<span className="sr-only"> entre las telas</span>
                    </span>
                  )}
                </th>
                {r.values.map((v, i) => (
                  <td key={fabrics[i]!.id} className={cn("px-2 py-3 align-top sm:px-3", r.best.includes(i) && r.differs && "font-medium text-olive-deep")}>
                    {v}
                    {r.best.includes(i) && r.differs && <span className="ml-1.5 rounded-xs bg-olive-soft px-1.5 py-px text-[11px] text-olive-deep">{r.id === "precio" ? "Menor precio" : "Más resistente"}</span>}
                  </td>
                ))}
              </tr>
            ))}
            {onlyDiff && visible.length === 0 && (
              <tr>
                <td colSpan={cols + 1} className="py-6 text-center text-ink-soft">
                  Estas telas no tienen diferencias en los atributos comparados.
                </td>
              </tr>
            )}
            <tr className="border-t border-line">
              <td className="sticky left-0 z-10 bg-canvas" />
              {fabrics.map((f) => (
                <td key={f.id} className="px-2 pt-4 align-top sm:px-3">
                  <div className="flex flex-col gap-2">
                    <Link href={`/telas/${f.slug}`} className={buttonClass("primary", "sm", "w-full")}>
                      Ver tela
                    </Link>
                    <SampleButton fabric={f} block />
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-6 text-[12px] text-ink-faint">Valores técnicos demostrativos. La resistencia Martindale es orientativa: valida la ficha del proveedor para usos comerciales.</p>
    </div>
  );
}
