import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2, OctagonAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Indicador (KPI) compacto.
 * - `label`: qué mide (sin dos puntos).
 * - `value`: cifra ya formateada.
 * - `hint`: contexto breve (período, unidad).
 * - `delta`: variación vs. un período nombrado; `deltaGood` indica si subir es bueno.
 * - `status`: marca de atención (icono + texto, nunca sólo color).
 * - `href`: convierte la tarjeta en enlace a la lista correspondiente.
 */
export function StatTile({
  label,
  value,
  hint,
  delta,
  deltaLabel,
  deltaGood = true,
  status,
  href,
  icon,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  delta?: number;
  deltaLabel?: string;
  deltaGood?: boolean;
  status?: { tone: "warning" | "danger" | "success"; label: string };
  href?: string;
  icon?: ReactNode;
  className?: string;
}) {
  const up = (delta ?? 0) >= 0;
  const positive = up === deltaGood;
  const body = (
    <>
      <p className="flex items-center gap-1.5 text-[12.5px] text-ink-soft [&_svg]:size-3.5 [&_svg]:text-ink-faint">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-[1.3rem] leading-none font-semibold tracking-[-0.01em] text-ink tabular-nums sm:text-[1.6rem]">{value}</p>
      <div className="mt-1.5 flex min-h-[18px] flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-ink-soft">
        {delta != null && (
          <span className={cn("inline-flex items-center gap-0.5 font-medium", positive ? "text-success" : "text-danger")}>
            {up ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
            {up ? "+" : "−"}
            {Math.abs(Math.round(delta * 100))} %<span className="sr-only">{positive ? " (favorable)" : " (desfavorable)"}</span>
          </span>
        )}
        {deltaLabel && <span>{deltaLabel}</span>}
        {status && (
          <span className={cn("inline-flex items-center gap-1 font-medium", status.tone === "danger" ? "text-danger" : status.tone === "warning" ? "text-warning" : "text-success")}>
            {status.tone === "danger" ? <OctagonAlert className="size-3.5" aria-hidden /> : status.tone === "warning" ? <AlertTriangle className="size-3.5" aria-hidden /> : <CheckCircle2 className="size-3.5" aria-hidden />}
            {status.label}
          </span>
        )}
        {hint && <span>{hint}</span>}
      </div>
    </>
  );
  const cls = cn("block min-w-0 rounded-md border border-line bg-surface px-3 py-2.5 sm:px-4 sm:py-3", className);
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:border-line-strong hover:bg-white")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
