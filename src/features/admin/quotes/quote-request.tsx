"use client";

import Link from "next/link";
import { useState } from "react";
import type { ConfigValues, Quote, QuoteRequestItem } from "@/domain";
import { MediaImage } from "@/components/art/media-image";
import { Dialog } from "@/components/ui/dialog";
import { Badge, Notice } from "@/components/ui/feedback";
import { LOGISTICS_OPTIONS, QUOTE_KIND_LABELS } from "@/data/vocabulary";
import { useDb } from "@/hooks/use-store";
import { formatCLP, formatDate, formatMeters } from "@/lib/format";
import { Facts, SectionTitle } from "./fields";

const CHANNEL_LABELS: Record<Quote["request"]["channel"], string> = { web: "Sitio web", empresas: "Portal empresas", asesor: "Asesor", telefono: "Teléfono" };
const logisticsLabel = (v: string) => LOGISTICS_OPTIONS.find((o) => o.value === v)?.label ?? v;

/** Solicitud original del cliente: contacto, ítems, fotos, preferencias y logística. */
export function QuoteRequestPanel({ quote }: { quote: Quote }) {
  const db = useDb();
  const { request } = quote;
  const customer = db.customers.find((c) => c.id === quote.customerId);
  const company = db.companies.find((c) => c.id === (quote.companyId ?? request.companyId));
  const project = request.projectId ? db.projects.find((p) => p.id === request.projectId) : undefined;
  const configurations = db.configurations.filter((c) => c.quoteId === quote.id);
  const estimate = request.items.reduce((s, i) => s + (i.estimate?.total ?? 0), 0);
  const needsReview = request.items.flatMap((i) => i.estimate?.reviewReasons ?? []);

  return (
    <div className="space-y-9">
      <section aria-labelledby="req-contact">
        <SectionTitle id="req-contact">Contacto</SectionTitle>
        <Facts
          items={[
            {
              label: "Cliente",
              value: customer ? (
                <Link href={`/admin/clientes/${customer.id}`} className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                  {request.contact.name}
                </Link>
              ) : (
                request.contact.name
              ),
            },
            { label: "Correo", value: <a href={`mailto:${request.contact.email}`} className="hover:underline">{request.contact.email}</a> },
            { label: "Teléfono", value: request.contact.phone },
            { label: "Ubicación", value: [request.contact.address, request.contact.comuna, request.contact.region].filter(Boolean).join(", ") },
            company && {
              label: "Empresa",
              value: (
                <Link href={`/admin/empresas/${company.id}`} className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                  {company.name}
                </Link>
              ),
            },
            project && { label: "Proyecto", value: project.name },
            { label: "Canal", value: CHANNEL_LABELS[request.channel] },
            { label: "Tipo", value: QUOTE_KIND_LABELS[request.kind] },
            { label: "Recibida", value: formatDate(quote.createdAt) },
          ]}
        />
      </section>

      <section aria-labelledby="req-items">
        <SectionTitle id="req-items">
          {request.items.length === 1 ? "Ítem solicitado" : `${request.items.length} ítems solicitados`}
        </SectionTitle>
        <ul className="space-y-6">
          {request.items.map((item, i) => (
            <RequestItem key={item.id} item={item} index={i} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="req-prefs" className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 id="req-prefs" className="mb-2 font-serif text-lg">
            Preferencias y comentarios
          </h2>
          {request.preferences && <p className="text-sm leading-relaxed">{request.preferences}</p>}
          {request.comments ? <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink-soft">“{request.comments}”</p> : !request.preferences && <p className="text-sm text-ink-soft">Sin comentarios adicionales.</p>}
        </div>
        <div>
          <h2 className="mb-2 font-serif text-lg">Logística</h2>
          {request.logistics.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {request.logistics.map((l) => (
                <li key={l}>
                  <Badge tone="olive">{logisticsLabel(l)}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">No indicó preferencias de retiro o despacho.</p>
          )}
        </div>
      </section>

      {(estimate > 0 || needsReview.length > 0) && (
        <section aria-labelledby="req-estimate">
          <SectionTitle id="req-estimate">Precio referencial calculado</SectionTitle>
          {estimate > 0 && (
            <p className="text-sm">
              Estimación del configurador al momento de la solicitud: <span className="font-medium tabular-nums">{formatCLP(estimate)}</span> (IVA incluido). Es referencial: el presupuesto final se define en el editor.
            </p>
          )}
          {needsReview.length > 0 && (
            <Notice tone="warning" title="Motivos de revisión técnica" className="mt-3">
              <ul className="list-disc pl-4">
                {[...new Set(needsReview)].map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </Notice>
          )}
        </section>
      )}

      {configurations.length > 0 && (
        <section aria-labelledby="req-configs">
          <SectionTitle id="req-configs">Configuración vinculada</SectionTitle>
          <ul className="space-y-4">
            {configurations.map((c) => {
              const schema = db.configurators.find((s) => s.id === c.configuratorId);
              return (
                <li key={c.id} className="rounded-md border border-line p-4">
                  <p className="text-sm font-medium">
                    {c.name} <span className="font-normal text-ink-soft">· {schema?.name ?? c.configuratorId} · esquema v{c.schemaVersion}</span>
                  </p>
                  <p className="text-[13px] text-ink-soft">Guardada {formatDate(c.updatedAt)} · copia de los valores al momento de cotizar</p>
                  {c.items.map((values, idx) => (
                    <ValuesList key={idx} title={c.items.length > 1 ? `Ítem ${idx + 1}` : undefined} values={{ ...c.shared, ...values }} />
                  ))}
                  {c.price && (
                    <p className="mt-2 text-sm">
                      Precio {c.price.isEstimate ? "referencial" : "calculado"}: <span className="font-medium tabular-nums">{formatCLP(c.price.total)}</span>
                      {c.price.range && (
                        <span className="text-ink-soft">
                          {" "}
                          (rango {formatCLP(c.price.range.min)} – {formatCLP(c.price.range.max)})
                        </span>
                      )}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function RequestItem({ item, index }: { item: QuoteRequestItem; index: number }) {
  const db = useDb();
  const [zoom, setZoom] = useState<string | null>(null);
  const fabricValue = item.values?.fabric as { fabricId?: string; variantId?: string } | null | undefined;
  const fabric = fabricValue?.fabricId ? db.fabrics.find((f) => f.id === fabricValue.fabricId) : undefined;
  const variant = fabric?.variants.find((v) => v.id === fabricValue?.variantId);
  const product = item.productId ? db.products.find((p) => p.id === item.productId) : undefined;
  const zoomed = item.photos.find((p) => p.id === zoom);
  return (
    <li className="border-t border-line pt-4 first:border-0 first:pt-0">
      <p className="text-[15px] font-medium">
        {index + 1}. {item.title} {item.quantity > 1 && <span className="text-ink-soft">× {item.quantity}</span>}
      </p>
      {product && <p className="text-[13px] text-ink-soft">Producto base: {product.name}</p>}
      <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {item.summary.map((s) => (
          <div key={s.label} className="flex gap-2">
            <dt className="shrink-0 text-ink-soft">{s.label}:</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>
      {fabric && variant && (
        <p className="mt-2 flex items-center gap-2 text-[13px] text-ink-soft">
          <span className="inline-block size-4 rounded-full border border-ink/15" style={{ background: variant.hex }} aria-hidden />
          Tela elegida: {fabric.code} · {fabric.name} · {variant.name} ({formatCLP(fabric.pricePerMeter)}/m)
        </p>
      )}
      {item.estimate && (
        <p className="mt-2 text-[13px] text-ink-soft">
          Estimación: <span className="tabular-nums text-ink">{formatCLP(item.estimate.total)}</span>
          {item.estimate.consumption[0] && ` · consumo ${formatMeters(item.estimate.consumption[0].meters)}`}
          {item.estimate.requiresReview && " · requiere revisión"}
        </p>
      )}
      {item.photos.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={`Fotografías de ${item.title}`}>
          {item.photos.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setZoom(p.id)} className="group block cursor-pointer text-left" aria-label={`Ampliar foto ${p.slot}`}>
                <MediaImage mediaRef={p.mediaId} alt={`Foto ${p.slot} de ${item.title}`} className="size-24 rounded-sm sm:size-28" />
                <span className="mt-1 block text-[11px] text-ink-soft capitalize">{p.slot}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[13px] text-ink-faint">Sin fotografías adjuntas.</p>
      )}
      {item.photos.length > 0 && <p className="mt-1 text-[12px] text-ink-faint">Las fotos las revisa el equipo; el sistema no analiza imágenes.</p>}
      <Dialog open={!!zoomed} onOpenChange={(o) => !o && setZoom(null)} title={zoomed ? `Foto ${zoomed.slot}` : "Foto"} description={item.title} size="lg">
        {zoomed && <MediaImage mediaRef={zoomed.mediaId} alt={`Foto ${zoomed.slot} de ${item.title}`} className="aspect-[4/3] w-full rounded-sm" />}
      </Dialog>
    </li>
  );
}

const pretty = (v: unknown): string => {
  if (v == null || v === "") return "—";
  if (Array.isArray(v)) return v.map(pretty).join(", ");
  if (typeof v === "boolean") return v ? "Sí" : "No";
  if (typeof v === "object") return Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k}: ${pretty(x)}`).join(" · ");
  return String(v).replace(/-/g, " ");
};

function ValuesList({ values, title }: { values: ConfigValues; title?: string }) {
  const entries = Object.entries(values).filter(([, v]) => v != null && v !== "");
  if (!entries.length) return null;
  return (
    <div className="mt-2">
      {title && <p className="text-[12px] font-medium text-ink-soft">{title}</p>}
      <dl className="grid gap-x-6 gap-y-0.5 text-[13px] sm:grid-cols-2">
        {entries.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="shrink-0 text-ink-soft">{k}:</dt>
            <dd className="min-w-0 break-words">{pretty(v)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
