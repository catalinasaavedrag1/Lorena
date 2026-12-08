import type { ConfigurationStatus } from "@/domain";
import type { Tone } from "@/data/vocabulary";

export const CONFIG_STATUS: Record<ConfigurationStatus, { label: string; tone: Tone }> = {
  draft: { label: "Borrador", tone: "neutral" },
  saved: { label: "Guardada", tone: "info" },
  in_cart: { label: "En el carro", tone: "accent" },
  quoted: { label: "Cotizada", tone: "olive" },
  ordered: { label: "Pedida", tone: "success" },
};
