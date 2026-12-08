"use client";

/** Acciones de tela con retroalimentación (toast). Escriben solo a través de servicios. */
import type { Fabric, FabricVariant } from "@/domain";
import { toast } from "@/components/ui/toast";
import { formatCLP, formatMeters } from "@/lib/format";
import { addFabricMeters, addSampleToCart, removeFromCart } from "@/services/cart";
import { COMPARE_MAX, toggleCompare } from "@/services/preferences";
import { getSession } from "@/store/session-store";

/** Agrega una muestra y avisa si es sin costo o pagada. */
export function requestSample(fabric: Fabric, variant: FabricVariant) {
  const r = addSampleToCart(fabric.id, variant.id);
  if (!r.ok) {
    toast({ title: "No pudimos agregar la muestra", description: r.error, tone: "error", action: { label: "Ver muestras", href: "/telas/muestras" } });
    return false;
  }
  const price = getSession().cart.find((i) => i.id === r.item?.id)?.unitPrice ?? 0;
  toast({ title: "Muestra agregada", description: `${fabric.name} · ${variant.name} — ${price === 0 ? "sin costo" : formatCLP(price)}`, action: { label: "Ver mis muestras", href: "/telas/muestras" } });
  return true;
}

export function sampleItemFor(variantId: string) {
  return getSession().cart.find((i) => i.kind === "sample" && i.fabricVariantId === variantId);
}

/** Quita la muestra de un color (si está en el carro). */
export function removeSample(variantId: string, name?: string) {
  const item = sampleItemFor(variantId);
  if (!item) return;
  removeFromCart(item.id);
  toast({ title: "Muestra quitada", description: name ?? item.title, tone: "info" });
}

export function toggleSample(fabric: Fabric, variant: FabricVariant) {
  if (sampleItemFor(variant.id)) removeSample(variant.id, `${fabric.name} · ${variant.name}`);
  else requestSample(fabric, variant);
}

/** Agrega metros de tela al carro (mínimo 0,5 m). */
export function buyMeters(fabric: Fabric, variant: FabricVariant, meters: number) {
  const r = addFabricMeters(fabric.id, variant.id, meters);
  if (!r.ok) {
    toast({ title: "No pudimos agregar la tela", description: r.error, tone: "error" });
    return false;
  }
  toast({ title: "Tela agregada al carro", description: `${formatMeters(meters)} de ${fabric.name} · ${variant.name}`, action: { label: "Ver carro", href: "/carrito" } });
  return true;
}

/** Alterna una tela en el comparador (máximo 4). */
export function toggleFabricCompare(fabric: Fabric) {
  const r = toggleCompare("fabrics", fabric.id);
  if (!r.ok) {
    toast({ title: `Puedes comparar hasta ${COMPARE_MAX} telas`, description: "Quita una para agregar otra.", tone: "error", action: { label: "Ver comparación", href: "/telas/comparar" } });
    return false;
  }
  return r.on;
}
