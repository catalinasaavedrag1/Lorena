"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { ArrowRight, Clock, Search, TrendingUp, X } from "lucide-react";
import { ItemThumb } from "@/components/art/item-thumb";
import { useDb, useSession } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { POPULAR_SEARCHES, SEARCH_GROUP_LABELS, search, type SearchHit } from "@/services/search";
import { clearSearches, forgetSearch, rememberSearch } from "@/services/preferences";
import { withBasePath } from "@/lib/base-path";

/**
 * Buscador predictivo (combobox accesible). Muestra resultados agrupados,
 * búsquedas recientes y sugerencias. Enter abre la página de resultados.
 */
export function SearchBox({ className, autoFocus, onNavigate, size = "md" }: { className?: string; autoFocus?: boolean; onNavigate?: () => void; size?: "md" | "lg" }) {
  const db = useDb();
  const router = useRouter();
  const recent = useSession((s) => s.recentSearches);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const deferred = useDeferredValue(query);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => search(db, deferred, 4), [db, deferred]);
  const hasQuery = deferred.trim().length >= 2;
  const options: Array<{ key: string; href: string; label: string; hit?: SearchHit; term?: string }> = useMemo(() => {
    if (hasQuery) {
      const hits = results.groups.flatMap((g) => g.hits.map((h) => ({ key: `${h.group}-${h.id}`, href: h.href, label: h.title, hit: h })));
      return [...hits, { key: "all", href: `/buscar?q=${encodeURIComponent(deferred.trim())}`, label: `Ver todos los resultados para “${deferred.trim()}”`, term: deferred.trim() }];
    }
    const terms = recent.length ? recent : POPULAR_SEARCHES;
    return terms.map((t) => ({ key: `t-${t}`, href: `/buscar?q=${encodeURIComponent(t)}`, label: t, term: t }));
  }, [hasQuery, results, deferred, recent]);

  const go = (href: string, term?: string) => {
    if (term) rememberSearch(term);
    else if (query.trim()) rememberSearch(query.trim());
    setOpen(false);
    setActive(-1);
    setQuery("");
    onNavigate?.();
    router.push(href);
  };

  const submit = () => {
    const q = query.trim();
    if (active >= 0 && options[active]) return go(options[active].href, options[active].term);
    if (!q) return;
    go(`/buscar?q=${encodeURIComponent(q)}`, q);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setActive(-1);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  const optionId = (i: number) => `${listId}-o${i}`;
  let index = -1;
  const optionProps = (i: number) => ({
    id: optionId(i),
    role: "option" as const,
    "aria-selected": active === i,
    onMouseEnter: () => setActive(i),
    onMouseDown: (e: MouseEvent) => e.preventDefault(),
    onClick: (e: MouseEvent) => {
      e.preventDefault();
      go(options[i]!.href, options[i]!.term);
    },
  });

  return (
    <div
      ref={wrapRef}
      className={cn("relative", className)}
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className={cn("flex items-center gap-2 rounded-full border border-line bg-surface px-4 transition-colors focus-within:border-olive", size === "lg" ? "h-12" : "h-10")}
      >
        <Search className="size-4 shrink-0 text-ink-soft" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Busca cortinas, telas, manteles…"
          aria-label="Buscar en la tienda"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-faint [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button type="button" onClick={() => (setQuery(""), inputRef.current?.focus())} className="rounded-full p-1 text-ink-soft hover:bg-linen" aria-label="Borrar búsqueda">
            <X className="size-3.5" />
          </button>
        )}
      </form>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Sugerencias de búsqueda"
          className="absolute top-[calc(100%+0.5rem)] right-0 left-0 z-40 max-h-[min(34rem,70dvh)] min-w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-md border border-line bg-surface py-2 shadow-lift animate-rise"
        >
          {!hasQuery && (
            <div className="px-2">
              <div className="flex items-center justify-between px-2 pt-1 pb-1.5">
                <p className="eyebrow">{recent.length ? "Búsquedas recientes" : "Lo más buscado"}</p>
                {recent.length > 0 && (
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => clearSearches()} className="text-xs text-ink-soft underline-offset-2 hover:underline">
                    Borrar historial
                  </button>
                )}
              </div>
              <ul className="flex flex-col">
                {options.map((o, i) => (
                  <li key={o.key} className="group flex items-center">
                    <a href={withBasePath(o.href)} {...optionProps(i)} className={cn("flex flex-1 items-center gap-3 rounded-sm px-2 py-2 text-sm", active === i && "bg-linen")}>
                      {recent.length ? <Clock className="size-4 text-ink-faint" aria-hidden /> : <TrendingUp className="size-4 text-ink-faint" aria-hidden />}
                      {o.label}
                    </a>
                    {recent.length > 0 && (
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => forgetSearch(o.label)} className="mr-1 rounded-sm p-1.5 text-ink-faint hover:bg-linen hover:text-ink" aria-label={`Quitar “${o.label}” del historial`}>
                        <X className="size-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {recent.length > 0 && (
                <p className="px-2 pt-2 text-xs text-ink-soft">
                  Prueba también:{" "}
                  {POPULAR_SEARCHES.slice(0, 3).map((t, i) => (
                    <span key={t}>
                      {i > 0 && " · "}
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(`/buscar?q=${encodeURIComponent(t)}`, t)} className="underline-offset-2 hover:underline">
                        {t}
                      </button>
                    </span>
                  ))}
                </p>
              )}
            </div>
          )}

          {hasQuery && results.total === 0 && (
            <div className="px-4 py-3 text-sm">
              <p className="font-medium">Sin resultados para “{deferred.trim()}”</p>
              <p className="mt-1 text-ink-soft">Revisa la ortografía o prueba con un término más general. También puedes:</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ["Ver telas", "/telas"],
                    ["Confección a medida", "/a-medida"],
                    ["Cotizar tapicería", "/tapiceria/cotizar"],
                  ] as const
                ).map(([l, h]) => (
                  <li key={h}>
                    <Link href={h} onClick={() => (setOpen(false), onNavigate?.())} className="inline-flex rounded-full border border-line px-3 py-1 text-xs hover:border-olive">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
              {/* Opción "ver todos" sigue disponible con Enter */}
              <span className="sr-only">
                <a href={withBasePath(options[0]?.href ?? "/buscar")} {...optionProps(0)}>
                  {options[0]?.label}
                </a>
              </span>
            </div>
          )}

          {hasQuery &&
            results.groups.map((g) => (
              <div key={g.group} role="group" aria-label={SEARCH_GROUP_LABELS[g.group]} className="px-2 pb-1">
                <p className="eyebrow px-2 pt-2 pb-1">{SEARCH_GROUP_LABELS[g.group]}</p>
                {g.hits.map((h) => {
                  index++;
                  const i = index;
                  return (
                    <a key={h.id} href={withBasePath(h.href)} {...optionProps(i)} className={cn("flex items-center gap-3 rounded-sm px-2 py-1.5", active === i && "bg-linen")}>
                      {h.visual ? (
                        <ItemThumb visual={h.group === "telas" ? { ...h.visual, render: "swatch" } : h.visual} className="size-10 shrink-0 overflow-hidden rounded-sm" />
                      ) : (
                        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-sm bg-linen text-ink-soft">
                          <ArrowRight className="size-4" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{h.title}</span>
                        {h.subtitle && <span className="block truncate text-xs text-ink-soft">{h.subtitle}</span>}
                      </span>
                      {h.price && <span className="shrink-0 text-xs text-ink-soft tabular-nums">{h.price}</span>}
                    </a>
                  );
                })}
              </div>
            ))}

          {hasQuery && results.total > 0 && (
            <div className="border-t border-line px-2 pt-2">
              <a href={withBasePath(options.at(-1)?.href ?? "/buscar")} {...optionProps(options.length - 1)} className={cn("flex items-center justify-between rounded-sm px-2 py-2 text-sm font-medium", active === options.length - 1 && "bg-linen")}>
                Ver los {results.total} resultados
                <ArrowRight className="size-4" aria-hidden />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
