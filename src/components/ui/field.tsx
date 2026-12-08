import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-sm border border-line-strong bg-white px-3 text-[15px] text-ink placeholder:text-ink-faint transition-colors hover:border-ink-faint focus-visible:border-olive-deep focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-olive-deep/30 disabled:bg-linen disabled:text-ink-faint aria-[invalid=true]:border-danger";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { suffix?: ReactNode; prefixNode?: ReactNode }>(function Input({ className, suffix, prefixNode, ...props }, ref) {
  if (!suffix && !prefixNode) return <input ref={ref} className={cn(control, "h-10", className)} {...props} />;
  return (
    <div className="relative">
      {prefixNode && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-ink-faint">{prefixNode}</span>}
      <input ref={ref} className={cn(control, "h-10", prefixNode && "pl-8", suffix && "pr-11", className)} {...props} />
      {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-faint">{suffix}</span>}
    </div>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, rows = 3, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={cn(control, "min-h-20 py-2 leading-relaxed", className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(control, "h-10 cursor-pointer appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
    </div>
  );
});

export function Label({ htmlFor, children, className, optional }: { htmlFor?: string; children: ReactNode; className?: string; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-1.5 block text-[13px] font-medium text-ink", className)}>
      {children}
      {optional && <span className="ml-1 font-normal text-ink-faint">(opcional)</span>}
    </label>
  );
}

export function FieldMessage({ id, error, help }: { id?: string; error?: string; help?: ReactNode }) {
  if (error)
    return (
      <p id={id} role="alert" className="mt-1.5 text-[13px] text-danger">
        {error}
      </p>
    );
  if (help)
    return (
      <p id={id} className="mt-1.5 text-[13px] leading-snug text-ink-soft">
        {help}
      </p>
    );
  return null;
}

/** Campo con etiqueta, ayuda y error accesibles. `children` recibe los atributos aria. */
export function Field({
  label,
  help,
  error,
  optional,
  className,
  children,
  id: idProp,
}: {
  label: ReactNode;
  help?: ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  id?: string;
  children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const msgId = `${id}-msg`;
  return (
    <div className={className}>
      <Label htmlFor={id} optional={optional}>
        {label}
      </Label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error || help ? msgId : undefined })}
      <FieldMessage id={msgId} error={error} help={help} />
    </div>
  );
}
