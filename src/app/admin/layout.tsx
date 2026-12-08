import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/shell/admin-shell";

export const metadata: Metadata = {
  title: { default: "Panel de administración", template: "%s · Administración" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminShell>{children}</AdminShell>;
}
