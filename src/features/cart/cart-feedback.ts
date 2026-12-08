import { toast } from "@/components/ui/toast";
import type { CartResult } from "@/services/cart";

/** Muestra el resultado de una acción de carrito (éxito con acceso al carro o error). */
export function notifyCart(result: CartResult, title = "Agregado al carro") {
  if (result.ok) toast({ title, description: result.item?.title, tone: "success", action: { label: "Ver carro", href: "/carrito" } });
  else toast({ title: "No se pudo agregar", description: result.error, tone: "error" });
  return result.ok;
}
