"use client";

import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import { Popover } from "@/components/ui/overlay";
import { useQuery } from "@/hooks/use-store";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { markAllNotificationsRead, markNotificationRead, sortedNotifications } from "@/services/admin/notifications";

/** Campana de notificaciones del panel (datos locales de demostración). */
export function NotificationsBell() {
  const items = useQuery(sortedNotifications);
  const unread = items.filter((n) => !n.read).length;
  const [open, setOpen] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="end"
      className="w-[min(23rem,calc(100vw-1.5rem))] p-0"
      trigger={
        <button type="button" className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-sm text-ink hover:bg-linen" aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ""}`}>
          <Bell className="size-[18px]" aria-hidden />
          {unread > 0 && (
            <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-terracotta px-1 text-[10px] leading-4 font-semibold text-white tabular-nums" aria-hidden>
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      }
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2.5">
        <p className="text-[13px] font-medium text-ink">Notificaciones</p>
        {unread > 0 && (
          <button type="button" onClick={() => markAllNotificationsRead()} className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-olive-deep hover:underline">
            <CheckCheck className="size-3.5" aria-hidden /> Marcar todas como leídas
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="px-3 py-6 text-center text-[13px] text-ink-soft">No hay notificaciones.</p>
      ) : (
        <ul className="max-h-[60dvh] divide-y divide-line overflow-y-auto">
          {items.map((n) => (
            <li key={n.id} className="relative">
              <Link
                href={n.href}
                onClick={() => {
                  markNotificationRead(n.id);
                  setOpen(false);
                }}
                className={cn("block px-3 py-2.5 pr-8 hover:bg-linen", !n.read && "bg-olive-soft/25")}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn("text-[13px] text-ink", !n.read && "font-medium")}>{n.title}</span>
                  <span className="shrink-0 text-[11px] text-ink-faint tabular-nums">{formatDateTime(n.at)}</span>
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-soft">{n.body}</span>
                {!n.read && <span className="sr-only">(sin leer)</span>}
              </Link>
              <button
                type="button"
                onClick={() => markNotificationRead(n.id, !n.read)}
                className="absolute top-2.5 right-2 grid size-5 cursor-pointer place-items-center rounded-full hover:bg-sand-soft"
                aria-label={n.read ? `Marcar "${n.title}" como no leída` : `Marcar "${n.title}" como leída`}
                title={n.read ? "Marcar como no leída" : "Marcar como leída"}
              >
                <span className={cn("size-2 rounded-full", n.read ? "border border-line-strong" : "bg-terracotta")} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Popover>
  );
}
