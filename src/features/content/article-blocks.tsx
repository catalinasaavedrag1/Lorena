"use client";

import { Check, Copy, Lightbulb } from "lucide-react";
import { useState } from "react";
import type { Article, ArticleBlock } from "@/domain";
import { backdropFor } from "@/components/art/fabric-fill";
import { ItemThumb } from "@/components/art/item-thumb";
import { ProductArt } from "@/components/art/product-art";
import { toast } from "@/components/ui/toast";
import { AddToBoardButton } from "@/features/boards/add-to-board-button";
import { diagramKindFor, MeasureDiagram } from "@/features/configurator/diagrams/measure-diagram";
import { cn } from "@/lib/cn";

/** Portada de artículo: escena de ambiente o ilustración de producto. */
export function ArticleCover({ article, className, ratio = "landscape", decorative }: { article: Article; className?: string; ratio?: "landscape" | "square" | "portrait"; decorative?: boolean }) {
  const { cover } = article;
  const title = decorative ? undefined : `Ilustración: ${article.title}`;
  const box = ratio === "landscape" ? "aspect-[25/16]" : ratio === "square" ? "aspect-square" : "aspect-[4/5]";
  if (cover.render === "room")
    return (
      <div className={cn("overflow-hidden rounded-sm bg-linen", box, className)}>
        <ItemThumb visual={{ render: "room", hex: cover.hex, roomId: cover.roomId }} title={title} className="h-full w-full" />
      </div>
    );
  // La ilustración de producto conserva su proporción (5:4) centrada sobre su color de fondo.
  return (
    <div className={cn("flex justify-center overflow-hidden rounded-sm", box, className)} style={{ background: backdropFor(cover.hex) }}>
      <div className={ratio === "landscape" ? "aspect-[5/4] h-full" : "h-full w-full"}>
        <ProductArt render={cover.render} hex={cover.hex} ratio={ratio} bare={ratio === "landscape"} title={title} />
      </div>
    </div>
  );
}

function PaletteSwatch({ hex, name }: { hex: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error("sin portapapeles");
      await navigator.clipboard.writeText(hex.toUpperCase());
      setCopied(true);
      toast({ title: `Copiado ${hex.toUpperCase()}`, description: name, tone: "info" });
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast({ title: "No pudimos copiar el color", description: `Código: ${hex.toUpperCase()}`, tone: "error" });
    }
  };
  return (
    <li>
      <button type="button" onClick={copy} className="group block w-full cursor-pointer text-left" aria-label={`Copiar color ${name}, código ${hex.toUpperCase()}`}>
        <span className="relative block aspect-[4/3] rounded-sm border border-ink/10 transition-transform group-hover:-translate-y-0.5" style={{ background: hex }}>
          <span className="absolute right-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-surface/90 text-ink opacity-0 shadow-soft transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          </span>
        </span>
      </button>
      <div className="mt-2 flex items-start justify-between gap-2">
        <span>
          <span className="block text-sm">{name}</span>
          <span className="block font-mono text-[12px] text-ink-soft uppercase">{copied ? "Copiado" : hex}</span>
        </span>
        <AddToBoardButton item={{ kind: "color", hex, label: name }} label={`color ${name}`} className="-mt-1 -mr-1" />
      </div>
    </li>
  );
}

function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case "p":
      return <p className="text-[16.5px] leading-[1.75] text-ink">{block.text}</p>;
    case "h":
      return <h2 className="text-heading pt-4">{block.text}</h2>;
    case "list":
      return (
        <ul className="space-y-2.5 text-[16px] leading-relaxed">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3">
              <span aria-hidden className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-terracotta" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "tip":
      return (
        <aside className="flex gap-3 rounded-md border-l-2 border-olive-deep bg-olive-soft/40 px-4 py-3.5">
          <Lightbulb className="mt-0.5 size-[18px] shrink-0 text-olive-deep" aria-hidden />
          <p className="text-[15px] leading-relaxed">
            <span className="font-medium">Consejo: </span>
            {block.text}
          </p>
        </aside>
      );
    case "palette":
      return (
        <figure>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {block.colors.map((c) => (
              <PaletteSwatch key={c.hex + c.name} hex={c.hex} name={c.name} />
            ))}
          </ul>
          <figcaption className="mt-2 text-[12.5px] text-ink-soft">Toca un color para copiar su código.</figcaption>
        </figure>
      );
    case "diagram": {
      const kind = diagramKindFor(block.diagram);
      return (
        <figure className="rounded-md border border-line bg-surface p-4">
          {kind ? <MeasureDiagram kind={kind} className="mx-auto max-w-xl" /> : null}
          <figcaption className={cn("text-[13px] text-ink-soft", kind && "mt-3 text-center")}>{block.caption}</figcaption>
        </figure>
      );
    }
    default:
      return null;
  }
}

/** Renderizador de bloques de artículo (p, h, list, tip, palette, diagram). */
export function ArticleBody({ blocks, className }: { blocks: ArticleBlock[]; className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      {blocks.map((b, i) => (
        <Block key={i} block={b} />
      ))}
    </div>
  );
}
