"use client";

import { Heart } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { toggleFavorite, type ListKind } from "@/services/preferences";

/** Botón de favorito (productos o telas). */
export function FavoriteButton({ kind, id, name, className, variant = "overlay" }: { kind: ListKind; id: string; name: string; className?: string; variant?: "overlay" | "inline" }) {
  const on = useSession((s) => s.favorites[kind].includes(id));
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={variant === "overlay" ? (on ? `Quitar ${name} de favoritos` : `Guardar ${name} en favoritos`) : undefined}
      title={on ? "Quitar de favoritos" : "Guardar en favoritos"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const now = toggleFavorite(kind, id);
        toast({ title: now ? "Guardado en favoritos" : "Quitado de favoritos", description: name, action: now ? { label: "Ver favoritos", href: "/favoritos" } : undefined });
      }}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center transition-colors",
        variant === "overlay" ? "size-9 rounded-full bg-surface/90 text-ink shadow-soft backdrop-blur hover:bg-white" : "h-11 gap-2 rounded-sm border border-line-strong px-4 text-sm hover:border-ink",
        className,
      )}
    >
      <Heart className={cn("size-[17px]", on && "fill-terracotta text-terracotta")} aria-hidden />
      {variant === "inline" && (
        <span>
          {on ? "Guardado" : "Favorito"}
          <span className="sr-only">{on ? `: quitar ${name} de favoritos` : `: guardar ${name} en favoritos`}</span>
        </span>
      )}
    </button>
  );
}
