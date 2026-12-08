"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronsUpDown, Inbox } from "lucide-react";
import { useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { normalize } from "@/lib/text";
import { FilterBar, type FilterOption } from "./filter-bar";

/** Definición de una columna. */
export interface DataColumn<T> {
  id: string;
  /** Encabezado (texto breve). */
  header: string;
  /** Contenido de la celda. */
  cell: (row: T) => ReactNode;
  /** Valor para ordenar; si existe, la columna es ordenable. */
  sortValue?: (row: T) => string | number | boolean | null | undefined;
  align?: "left" | "right" | "center";
  /** Clases extra para encabezado y celdas (ancho, etc.). */
  className?: string;
  /** Columna principal: lleva el enlace de la fila y es el título en la vista de lista (móvil). */
  primary?: boolean;
  /** No mostrar en la vista de lista (móvil). */
  hideOnMobile?: boolean;
  /** Ocultar el encabezado visualmente (columnas de acciones). */
  hideHeader?: boolean;
}

/** Filtro por chips (selección múltiple) o select (una opción). */
export interface DataFilter<T> {
  id: string;
  label: string;
  kind?: "chips" | "select";
  /** Opciones; si se omite `count`, se calcula sobre todas las filas. */
  options: Array<{ value: string; label: string }>;
  /** true si la fila cumple con el valor seleccionado. */
  predicate: (row: T, value: string) => boolean;
}

export type SortState = { id: string; dir: "asc" | "desc" } | null;

export interface DataTableProps<T> {
  rows: T[];
  columns: DataColumn<T>[];
  getRowId: (row: T) => string;
  /** Nombre accesible de la tabla (p. ej. "Productos"). */
  label: string;
  /** Búsqueda de texto libre: `text` devuelve el texto indexado de la fila. */
  search?: { placeholder?: string; text: (row: T) => string };
  filters?: DataFilter<T>[];
  /** Filtros iniciales (id del filtro → valores). */
  initialFilters?: Record<string, string[]>;
  initialSort?: SortState;
  /** Filas por página (0 = sin paginación). Por defecto 25. */
  pageSize?: number;
  /** Convierte cada fila en enlace (la columna principal lleva el `<Link>`). */
  rowHref?: (row: T) => string;
  /** Alternativa a `rowHref`: abre la fila con una acción (p. ej. un diálogo). La columna principal lleva un botón. */
  onRowOpen?: (row: T) => void;
  /** Habilita casillas de selección. */
  selectable?: boolean;
  /** Acciones sobre la selección (recibe ids y una función para limpiarla). */
  bulkActions?: (ids: string[], clear: () => void) => ReactNode;
  /** Estado vacío cuando no hay filas en absoluto. */
  empty?: ReactNode;
  /** Acciones extra a la derecha de la barra de filtros. */
  toolbar?: ReactNode;
  /** Muestra filas esqueleto. */
  loading?: boolean;
  rowClassName?: (row: T) => string | undefined;
  /** Contenido alternativo para la vista de lista (móvil). */
  mobileRow?: (row: T) => ReactNode;
  className?: string;
}

const INTERACTIVE = "a,button,input,select,textarea,label,[role=checkbox],[role=switch],[data-row-ignore]";

function compare(a: unknown, b: unknown) {
  const empty = (v: unknown) => v === null || v === undefined || v === "";
  if (empty(a) && empty(b)) return 0;
  if (empty(a)) return 1;
  if (empty(b)) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return String(a).localeCompare(String(b), "es", { numeric: true, sensitivity: "base" });
}

/** Aplica búsqueda, filtros y orden (exportado para pruebas y reutilización). */
export function applyTable<T>(rows: T[], opts: { q?: string; search?: (row: T) => string; filters?: DataFilter<T>[]; values?: Record<string, string[]>; sort?: SortState; columns?: DataColumn<T>[] }) {
  const tokens = opts.q ? normalize(opts.q).split(" ").filter(Boolean) : [];
  let out = rows.filter((row) => {
    if (tokens.length && opts.search) {
      const hay = normalize(opts.search(row));
      if (!tokens.every((t) => hay.includes(t))) return false;
    }
    for (const f of opts.filters ?? []) {
      const selected = opts.values?.[f.id] ?? [];
      if (selected.length && !selected.some((v) => f.predicate(row, v))) return false;
    }
    return true;
  });
  const col = opts.sort && opts.columns?.find((c) => c.id === opts.sort!.id);
  if (col?.sortValue) {
    const dir = opts.sort!.dir === "asc" ? 1 : -1;
    const get = col.sortValue;
    out = [...out].sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      const empty = (v: unknown) => v === null || v === undefined || v === "";
      if (empty(va) !== empty(vb)) return empty(va) ? 1 : -1; // vacíos siempre al final
      return dir * compare(va, vb);
    });
  }
  return out;
}

function RowCheckbox({ checked, onChange, label, indeterminate }: { checked: boolean; onChange: (v: boolean) => void; label: string; indeterminate?: boolean }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      ref={(el) => {
        if (el) el.indeterminate = !!indeterminate;
      }}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
      className="size-4 cursor-pointer accent-[var(--brand-olive-deep)]"
    />
  );
}

/**
 * Tabla de datos genérica del panel: búsqueda, filtros (chips/select), orden por
 * columna, paginación, selección opcional y filas-enlace. En pantallas
 * pequeñas se muestra como lista.
 */
export function DataTable<T>({
  rows,
  columns,
  getRowId,
  label,
  search,
  filters,
  initialFilters,
  initialSort = null,
  pageSize = 25,
  rowHref,
  onRowOpen,
  selectable,
  bulkActions,
  empty,
  toolbar,
  loading,
  rowClassName,
  mobileRow,
  className,
}: DataTableProps<T>) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [values, setValues] = useState<Record<string, string[]>>(initialFilters ?? {});
  const [sort, setSort] = useState<SortState>(initialSort);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => applyTable(rows, { q, search: search?.text, filters, values, sort, columns }), [rows, q, search, filters, values, sort, columns]);
  const pages = pageSize > 0 ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
  const current = Math.min(page, pages);
  const visible = pageSize > 0 ? filtered.slice((current - 1) * pageSize, current * pageSize) : filtered;
  const primary = columns.find((c) => c.primary) ?? columns[0]!;

  const filterControls = (filters ?? []).map((f) => ({
    id: f.id,
    label: f.label,
    kind: f.kind,
    options: f.options.map((o): FilterOption => ({ ...o, count: rows.filter((r) => f.predicate(r, o.value)).length })),
    value: values[f.id] ?? [],
    onChange: (v: string[]) => {
      setValues((s) => ({ ...s, [f.id]: v }));
      setPage(1);
    },
  }));

  const toggleSort = (col: DataColumn<T>) => {
    if (!col.sortValue) return;
    setSort((s) => (s?.id !== col.id ? { id: col.id, dir: "asc" } : s.dir === "asc" ? { id: col.id, dir: "desc" } : null));
    setPage(1);
  };

  const selectedIds = [...selected].filter((id) => rows.some((r) => getRowId(r) === id));
  const visibleIds = visible.map(getRowId);
  const allVisible = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const someVisible = visibleIds.some((id) => selected.has(id));
  const clear = () => setSelected(new Set());
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const onRowClick = (e: MouseEvent<HTMLElement>, row: T) => {
    if (!rowHref && !onRowOpen) return;
    if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
    if (window.getSelection()?.toString()) return;
    if (rowHref) router.push(rowHref(row));
    else onRowOpen?.(row);
  };

  const hasRows = rows.length > 0;
  const showToolbar = !!search || !!filters?.length || !!toolbar;
  const primaryContent = (row: T) =>
    rowHref ? (
      <Link href={rowHref(row)} className="font-medium text-ink hover:underline hover:underline-offset-4">
        {primary.cell(row)}
      </Link>
    ) : onRowOpen ? (
      <button type="button" onClick={() => onRowOpen(row)} className="cursor-pointer text-left font-medium text-ink hover:underline hover:underline-offset-4">
        {primary.cell(row)}
      </button>
    ) : (
      primary.cell(row)
    );

  return (
    <div className={cn("space-y-3", className)}>
      {showToolbar && (
        <FilterBar
          search={
            search
              ? {
                  value: q,
                  onChange: (v) => {
                    setQ(v);
                    setPage(1);
                  },
                  placeholder: search.placeholder,
                  label: "Buscar en " + label.toLowerCase(),
                }
              : undefined
          }
          filters={filterControls}
          onClear={() => {
            setQ("");
            setValues({});
            setPage(1);
          }}
        >
          {toolbar}
        </FilterBar>
      )}

      {selectable && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-sm bg-ink px-3 py-1.5 text-[13px] text-white" role="region" aria-label="Acciones sobre la selección">
          <span>{selectedIds.length} seleccionados</span>
          <div className="flex flex-wrap items-center gap-1.5 [&_button]:text-white">{bulkActions?.(selectedIds, clear)}</div>
          <button type="button" onClick={clear} className="ml-auto cursor-pointer text-[12.5px] text-white/80 underline-offset-4 hover:underline">
            Quitar selección
          </button>
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {loading ? "Cargando" : `${filtered.length} resultados`}
      </p>

      {loading ? (
        <div className="space-y-1.5" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      ) : !hasRows ? (
        (empty ?? <EmptyState icon={<Inbox />} title="Aún no hay registros" className="rounded-md border border-dashed border-line-strong py-10" />)
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox />}
          title="Sin resultados"
          description="Ningún registro coincide con la búsqueda o los filtros."
          className="rounded-md border border-dashed border-line-strong py-10"
          action={
            <button
              type="button"
              onClick={() => {
                setQ("");
                setValues({});
              }}
              className="cursor-pointer text-[13px] text-olive-deep underline underline-offset-4"
            >
              Limpiar filtros
            </button>
          }
        />
      ) : (
        <>
          {/* Tabla (tablet y escritorio) */}
          <div className="hidden overflow-x-auto rounded-md border border-line bg-surface md:block">
            <table className="w-full border-collapse text-left text-[13px]" aria-label={label}>
              <thead>
                <tr className="border-b border-line bg-linen/50">
                  {selectable && (
                    <th scope="col" className="w-9 px-3 py-2">
                      <RowCheckbox
                        checked={allVisible}
                        indeterminate={!allVisible && someVisible}
                        onChange={(on) => setSelected((s) => {
                          const next = new Set(s);
                          for (const id of visibleIds) {
                            if (on) next.add(id);
                            else next.delete(id);
                          }
                          return next;
                        })}
                        label="Seleccionar todas las filas visibles"
                      />
                    </th>
                  )}
                  {columns.map((col) => {
                    const active = sort?.id === col.id;
                    return (
                      <th
                        key={col.id}
                        scope="col"
                        aria-sort={active ? (sort!.dir === "asc" ? "ascending" : "descending") : col.sortValue ? "none" : undefined}
                        className={cn("px-3 py-2 text-[12px] font-medium whitespace-nowrap text-ink-soft", col.align === "right" && "text-right", col.align === "center" && "text-center", col.className)}
                      >
                        {col.hideHeader ? (
                          <span className="sr-only">{col.header}</span>
                        ) : col.sortValue ? (
                          <button type="button" onClick={() => toggleSort(col)} className={cn("-mx-1 inline-flex cursor-pointer items-center gap-1 rounded-xs px-1 hover:text-ink", active && "text-ink")}>
                            {col.header}
                            {active ? sort!.dir === "asc" ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden /> : <ChevronsUpDown className="size-3 opacity-40" aria-hidden />}
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => {
                  const id = getRowId(row);
                  return (
                    <tr
                      key={id}
                      onClick={(e) => onRowClick(e, row)}
                      className={cn("border-b border-line last:border-b-0", (rowHref || onRowOpen) && "cursor-pointer hover:bg-white", selected.has(id) && "bg-olive-soft/30", rowClassName?.(row))}
                    >
                      {selectable && (
                        <td className="w-9 px-3 py-2 align-middle">
                          <RowCheckbox checked={selected.has(id)} onChange={(on) => toggle(id, on)} label={`Seleccionar fila ${id}`} />
                        </td>
                      )}
                      {columns.map((col) => (
                        <td key={col.id} className={cn("px-3 py-2 align-middle", col.align === "right" && "text-right tabular-nums", col.align === "center" && "text-center", col.className)}>
                          {col === primary ? primaryContent(row) : col.cell(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Lista (móvil) */}
          <ul className="divide-y divide-line rounded-md border border-line bg-surface md:hidden" aria-label={label}>
            {visible.map((row) => {
              const id = getRowId(row);
              const rest = columns.filter((c) => c !== primary && !c.hideOnMobile);
              return (
                <li key={id} onClick={(e) => onRowClick(e, row)} className={cn("flex gap-3 px-3 py-2.5", (rowHref || onRowOpen) && "cursor-pointer active:bg-white", selected.has(id) && "bg-olive-soft/30")}>
                  {selectable && (
                    <div className="pt-0.5">
                      <RowCheckbox checked={selected.has(id)} onChange={(on) => toggle(id, on)} label={`Seleccionar fila ${id}`} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 text-[13px]">
                    {mobileRow ? (
                      mobileRow(row)
                    ) : (
                      <>
                        <div>{primaryContent(row)}</div>
                        {rest.length > 0 && (
                          <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-ink-soft">
                            {rest.map((c) => (
                              <div key={c.id} className="flex items-center gap-1">
                                {!c.hideHeader && <dt className="text-ink-faint">{c.header}:</dt>}
                                <dd className="text-ink">{c.cell(row)}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-soft">
            <span>
              {pageSize > 0 && filtered.length > pageSize
                ? `Mostrando ${(current - 1) * pageSize + 1}–${Math.min(current * pageSize, filtered.length)} de ${filtered.length}`
                : `${filtered.length} ${filtered.length === 1 ? "registro" : "registros"}`}
              {filtered.length !== rows.length && ` (de ${rows.length})`}
            </span>
            <Pagination page={current} pages={pages} onPage={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
