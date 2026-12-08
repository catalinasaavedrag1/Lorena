"use client";

import { memo, useMemo } from "react";
import type { ConfigValues, ConfiguratorSchema } from "@/domain";
import { ProductArt } from "@/components/art/product-art";
import { useDb } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { str } from "@/services/configurator/schema";
import { upholsteryRender } from "../lib/values";
import { BeddingPreview } from "./bedding-preview";
import { lookFor, type PreviewLook } from "./common";
import { CurtainPreview } from "./curtain-preview";
import { CushionPreview } from "./cushion-preview";
import { FurniturePreview } from "./furniture-preview";
import { TableclothPreview } from "./tablecloth-preview";

/**
 * Vista previa ilustrada según el `previewKind` del esquema. Reacciona a los
 * valores y pinta la tela elegida (color, diseño y textura).
 */
export const ConfiguratorPreview = memo(function ConfiguratorPreview({ schema, values, className, svgClassName, caption = true }: { schema: ConfiguratorSchema; values: ConfigValues; className?: string; svgClassName?: string; caption?: boolean }) {
  const db = useDb();
  const looks = useMemo(() => {
    const out: Record<string, PreviewLook> = {};
    for (const step of schema.steps) for (const f of step.fields) if (f.kind === "fabric") out[f.id] = lookFor(db, values, f.id);
    return out;
  }, [db, schema, values]);
  const svgClass = cn("mx-auto block h-auto w-full", svgClassName);
  const props = { values, looks, className: svgClass };
  const mainLook = Object.values(looks).find((l) => l.name) ?? Object.values(looks)[0];
  let content;
  switch (schema.previewKind) {
    case "curtain":
      content = <CurtainPreview {...props} />;
      break;
    case "tablecloth":
      content = <TableclothPreview {...props} />;
      break;
    case "bedding":
      content = <BeddingPreview {...props} />;
      break;
    case "furniture":
      content = <FurniturePreview {...props} />;
      break;
    case "cushion":
      content = <CushionPreview {...props} />;
      break;
    default: {
      const look = mainLook ?? { hex: "#D8CDBB" };
      content = <ProductArt render={upholsteryRender(str(values.furniture))} hex={look.hex} accentHex={look.accentHex} pattern={look.pattern} texture={look.texture} ratio="square" title="Ilustración del mueble" className="aspect-square" />;
    }
  }
  return (
    <figure className={cn("overflow-hidden rounded-md bg-linen", className)}>
      {content}
      {caption && (
        <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-t border-line bg-surface px-3 py-2 text-[12px] text-ink-soft">
          <span>{mainLook?.name ? `Tela: ${mainLook.name}` : "Tela neutra de referencia (aún no eliges)"}</span>
          <span className="text-ink-faint">Ilustración aproximada</span>
        </figcaption>
      )}
    </figure>
  );
});
