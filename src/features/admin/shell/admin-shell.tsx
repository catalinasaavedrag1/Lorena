import { Suspense, type ReactNode } from "react";
import { AdminSidebar, AdminTopbar } from "./admin-chrome";
import { AdminContentSkeleton, AdminGate } from "./admin-gate";

/**
 * Estructura del panel: barra lateral agrupada, barra superior con rol
 * simulado y notificaciones, y la guardia de sección sobre el contenido.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 bg-canvas text-sm print:block print:min-h-0 print:bg-white">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar />
        <main id="contenido" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <Suspense fallback={<AdminContentSkeleton />}>
            <AdminGate>{children}</AdminGate>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
