"use client";

import type { BeforeAfterProject } from "@/domain";
import { BeforeAfter } from "@/components/ui/before-after";
import { useQuery } from "@/hooks/use-store";
import { fabricById } from "@/services/fabrics";
import { MediaImage } from "./media-image";
import { ProductArt } from "./product-art";

/**
 * Comparador antes/después de un trabajo de tapicería de la galería
 * (db.content.gallery). Usa fotos subidas si existen; si no, ilustraciones.
 */
export function ProjectBeforeAfter({ project, className }: { project: BeforeAfterProject; className?: string }) {
  const fabric = useQuery((db) => fabricById(db, project.fabricId), [project.fabricId]);
  const fv = fabric?.variants.find((v) => v.hex.toLowerCase() === project.afterHex.toLowerCase()) ?? fabric?.variants[0];
  const before = project.beforeMedia ? (
    <MediaImage mediaRef={project.beforeMedia} alt={`${project.title}, antes`} className="h-full w-full" />
  ) : (
    <ProductArt render={project.furniture} hex={project.beforeHex} texture="algodon" pattern="liso" ratio="square" title={`${project.title}, antes (ilustración)`} className="h-full w-full grayscale-[35%]" />
  );
  const after = project.afterMedia ? (
    <MediaImage mediaRef={project.afterMedia} alt={`${project.title}, después`} className="h-full w-full" />
  ) : (
    <ProductArt render={project.furniture} hex={project.afterHex} accentHex={fv?.accentHex} texture={fabric?.texture ?? "lino"} pattern={fabric?.pattern ?? "liso"} ratio="square" title={`${project.title}, después (ilustración)`} className="h-full w-full" />
  );
  return <BeforeAfter before={before} after={after} label={`Comparar antes y después: ${project.title}`} className={className} />;
}
