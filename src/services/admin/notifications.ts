/** Notificaciones del panel de administración (simuladas, locales). */
import type { Db } from "@/domain";
import { updateDb } from "@/store/db-store";

export const sortedNotifications = (db: Db) => [...db.notifications].sort((a, b) => b.at.localeCompare(a.at));
export const unreadCount = (db: Db) => db.notifications.filter((n) => !n.read).length;

export function markNotificationRead(id: string, read = true) {
  updateDb((db) => ({ notifications: db.notifications.map((n) => (n.id === id ? { ...n, read } : n)) }));
}

export function markAllNotificationsRead() {
  updateDb((db) => ({ notifications: db.notifications.map((n) => (n.read ? n : { ...n, read: true })) }));
}
