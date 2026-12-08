import { cn } from "@/lib/cn";

/** Barra de avance accesible (0–1). */
export function ProgressBar({ value, label, className, tone = "olive" }: { value: number; label: string; className?: string; tone?: "olive" | "terracotta" }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={`${pct} %`} className={cn("h-1.5 w-full overflow-hidden rounded-full bg-line", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", tone === "olive" ? "bg-olive-deep" : "bg-terracotta-deep")} style={{ width: `${pct}%` }} />
    </div>
  );
}
