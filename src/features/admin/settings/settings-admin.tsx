"use client";

import { Tabs } from "@/components/ui/disclosure";
import { PageSkeleton } from "@/components/ui/feedback";
import { AdminPage } from "@/features/admin/ui";
import { SamplesForm } from "@/features/admin/pricing/pricing-admin";
import { useDb, useHydrated } from "@/hooks/use-store";
import { BusinessSettings, RatesSettings, ShippingSettings } from "./business-settings";
import { DemoDataSettings } from "./demo-data";
import { IdentitySettings } from "./identity-settings";
import { PipelinesSettings, RolesSettings } from "./roles-settings";

/** Ruta /admin/configuracion. Todo es demostrativo y local al navegador. */
export function SettingsAdmin() {
  const hydrated = useHydrated();
  const db = useDb();
  return (
    <AdminPage title="Configuración" description="Identidad, datos del negocio, despacho, muestras, pagos, roles y flujos de la demostración. Los cambios se guardan sólo en este navegador.">
      {!hydrated ? (
        <PageSkeleton rows={2} />
      ) : (
        <Tabs
          listClassName="gap-5"
          tabs={[
            { id: "identidad", label: "Identidad", content: <IdentitySettings db={db} /> },
            { id: "negocio", label: "Negocio", content: <BusinessSettings db={db} /> },
            { id: "despacho", label: "Despacho", content: <ShippingSettings db={db} /> },
            {
              id: "muestras",
              label: "Muestras",
              content: (
                <div className="max-w-2xl">
                  <SamplesForm samples={db.settings.samples} />
                </div>
              ),
            },
            { id: "pagos", label: "Pagos e impuestos", content: <RatesSettings db={db} /> },
            { id: "roles", label: "Roles", content: <RolesSettings db={db} /> },
            { id: "flujos", label: "Flujos de producción", content: <PipelinesSettings db={db} /> },
            { id: "datos", label: "Datos de demostración", content: <DemoDataSettings db={db} /> },
          ]}
        />
      )}
    </AdminPage>
  );
}
