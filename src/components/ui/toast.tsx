"use client";

import Link from "next/link";
import { CheckCircle2, Info, OctagonAlert, X } from "lucide-react";
import { useEffect } from "react";
import { create } from "zustand";
import { cn } from "@/lib/cn";

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: "success" | "info" | "error";
  action?: { label: string; href: string };
}

const useToasts = create<{ items: ToastItem[] }>(() => ({ items: [] }));
let seq = 0;

export function toast(input: Omit<ToastItem, "id" | "tone"> & { tone?: ToastItem["tone"] }) {
  const id = ++seq;
  useToasts.setState((s) => ({ items: [...s.items.slice(-2), { tone: "success", ...input, id }] }));
  return id;
}
toast.error = (title: string, description?: string) => toast({ title, description, tone: "error" });
toast.info = (title: string, description?: string) => toast({ title, description, tone: "info" });

const dismiss = (id: number) => useToasts.setState((s) => ({ items: s.items.filter((t) => t.id !== id) }));

function ToastView({ item }: { item: ToastItem }) {
  useEffect(() => {
    const timer = setTimeout(() => dismiss(item.id), item.tone === "error" ? 6500 : 4200);
    return () => clearTimeout(timer);
  }, [item.id, item.tone]);
  const Icon = item.tone === "error" ? OctagonAlert : item.tone === "info" ? Info : CheckCircle2;
  return (
    <div className="pointer-events-auto flex w-full items-start gap-3 rounded-md border border-line bg-surface p-3.5 shadow-lift animate-rise sm:w-96">
      <Icon className={cn("mt-0.5 size-[18px] shrink-0", item.tone === "error" ? "text-danger" : item.tone === "info" ? "text-info" : "text-success")} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{item.title}</p>
        {item.description && <p className="mt-0.5 text-[13px] leading-snug text-ink-soft">{item.description}</p>}
        {item.action && (
          <Link href={item.action.href} onClick={() => dismiss(item.id)} className="mt-2 inline-block text-[13px] font-medium text-olive-deep underline underline-offset-4">
            {item.action.label}
          </Link>
        )}
      </div>
      <button type="button" onClick={() => dismiss(item.id)} className="-m-1 cursor-pointer rounded-sm p-1 text-ink-faint hover:text-ink" aria-label="Cerrar aviso">
        <X className="size-4" />
      </button>
    </div>
  );
}

export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div aria-live="polite" aria-relevant="additions" className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5">
      {items.map((t) => (
        <ToastView key={t.id} item={t} />
      ))}
    </div>
  );
}
