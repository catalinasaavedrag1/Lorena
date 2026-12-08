import { AlertTriangle, CheckCircle2, Info, OctagonAlert, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import type { Tone } from "@/data/vocabulary";
import { cn } from "@/lib/cn";

const TONES: Record<Tone, string> = {
  neutral: "bg-linen text-ink-soft",
  info: "bg-[color-mix(in_oklab,var(--brand-info)_12%,white)] text-info",
  success: "bg-[color-mix(in_oklab,var(--brand-success)_13%,white)] text-success",
  warning: "bg-[color-mix(in_oklab,var(--brand-warning)_14%,white)] text-warning",
  danger: "bg-[color-mix(in_oklab,var(--brand-danger)_12%,white)] text-danger",
  accent: "bg-terracotta-soft text-terracotta-deep",
  olive: "bg-olive-soft text-olive-deep",
};

export function Badge({ tone = "neutral", children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-xs px-2 py-0.5 text-[12px] leading-5 font-medium whitespace-nowrap", TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

const NOTICE_ICON: Record<"info" | "success" | "warning" | "danger" | "demo", ReactNode> = {
  info: <Info aria-hidden />,
  success: <CheckCircle2 aria-hidden />,
  warning: <AlertTriangle aria-hidden />,
  danger: <OctagonAlert aria-hidden />,
  demo: <Sparkles aria-hidden />,
};

export function Notice({ tone = "info", title, children, className, action }: { tone?: "info" | "success" | "warning" | "danger" | "demo"; title?: ReactNode; children?: ReactNode; className?: string; action?: ReactNode }) {
  const toneClass = tone === "demo" ? "border-sand bg-sand-soft/50 text-ink" : cn("border-transparent", TONES[tone]);
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-md border px-3.5 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0", toneClass, className)}>
      {NOTICE_ICON[tone]}
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn("leading-relaxed", title && "mt-0.5", tone !== "demo" ? "text-ink-soft" : "text-ink-soft")}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}

/** Aviso estándar para funciones simuladas. */
export function DemoNotice({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <Notice tone="demo" title="Función demostrativa" className={className}>
      {children ?? "Esta acción se simula localmente en tu navegador. No se realizan cobros, envíos ni conexiones externas."}
    </Notice>
  );
}

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon && <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-linen text-ink-soft [&_svg]:size-6">{icon}</div>}
      <p className="font-serif text-xl text-ink">{title}</p>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton-shimmer rounded-sm", className)} />;
}

export function Spinner({ className, label = "Cargando" }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn("inline-flex items-center gap-2 text-sm text-ink-soft", className)}>
      <span className="size-4 animate-spin rounded-full border-2 border-line-strong border-r-ink" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Esqueleto de página genérico mientras se hidratan los datos locales. */
export function PageSkeleton({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("container-page py-10", className)} aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando contenido…</span>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-4 h-9 w-2/3 max-w-lg" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: rows * 4 }, (_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[4/5] w-full" />
            <Skeleton className="mt-3 h-4 w-3/4" />
            <Skeleton className="mt-2 h-4 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
