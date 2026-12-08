import { Slot } from "radix-ui";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const VARIANTS = {
  primary: "bg-olive-deep text-white hover:bg-ink active:bg-ink",
  accent: "bg-terracotta-deep text-white hover:bg-ink",
  secondary: "border border-line-strong bg-surface text-ink hover:border-ink hover:bg-white",
  ghost: "text-ink hover:bg-linen",
  subtle: "bg-linen text-ink hover:bg-sand-soft",
  danger: "bg-danger text-white hover:bg-ink",
  link: "h-auto px-0 text-olive-deep underline decoration-line-strong underline-offset-4 hover:decoration-olive-deep",
} as const;

const SIZES = {
  sm: "h-8 gap-1.5 px-3 text-[13px]",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-12 gap-2 px-6 text-[15px]",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
  asChild?: boolean;
  loading?: boolean;
  block?: boolean;
}

export const buttonClass = (variant: ButtonVariant = "primary", size: keyof typeof SIZES = "md", extra?: string) =>
  cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm font-medium tracking-[0.01em] whitespace-nowrap transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
    VARIANTS[variant],
    variant !== "link" && SIZES[size],
    extra,
  );

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", asChild, loading, block, className, children, disabled, type, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp ref={ref} type={asChild ? undefined : (type ?? "button")} className={buttonClass(variant, size, cn(block && "w-full", className))} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {asChild ? (
        children
      ) : (
        <>
          {loading && <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
          {children}
        </>
      )}
    </Comp>
  );
});

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: "sm" | "md"; tone?: "plain" | "outline" | "solid" }>(function IconButton(
  { label, size = "md", tone = "plain", className, children, type, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      aria-label={label}
      title={label}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-[18px]",
        size === "sm" ? "size-8" : "size-10",
        tone === "plain" && "hover:bg-linen",
        tone === "outline" && "border border-line-strong bg-surface hover:border-ink",
        tone === "solid" && "bg-surface shadow-soft hover:bg-white",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
