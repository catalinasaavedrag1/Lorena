"use client";

import { Download, RotateCcw, Upload } from "lucide-react";
import { useRef, useState } from "react";
import type { Db } from "@/domain";
import { APP } from "@/config/app";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";
import { KeyValueList, Panel } from "@/features/admin/ui";
import { exportDbJson, importDbJson } from "@/services/admin/settings";
import { resetDemo } from "@/services/demo";

/** Pestaña "Datos de demostración": restablecer, exportar e importar la base local. */
export function DemoDataSettings({ db }: { db: Db }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ name: string; text: string } | null>(null);
  const [importError, setImportError] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);

  const download = () => {
    const blob = new Blob([exportDbJson(db)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `demo-datos-v${APP.dbVersion}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: "Exportación lista", description: "Se descargó un archivo JSON con los datos de esta demo." });
  };

  const onFile = async (file: File | undefined) => {
    setImportError(undefined);
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) return setImportError("El archivo supera 15 MB.");
    const text = await file.text();
    setPendingImport({ name: file.name, text });
  };

  return (
    <div className="space-y-4">
      <Notice tone="demo" title="Datos locales de demostración">
        Todo lo que ves en la tienda y en el panel se guarda sólo en este navegador (localStorage e IndexedDB). No hay servidor ni base de datos real.
      </Notice>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Estado actual">
          <KeyValueList
            columns={1}
            items={[
              { label: "Versión del esquema", value: `v${db.version}` },
              { label: "Productos", value: db.products.length },
              { label: "Telas", value: db.fabrics.length },
              { label: "Pedidos", value: db.orders.length },
              { label: "Cotizaciones", value: db.quotes.length },
              { label: "Órdenes de trabajo", value: db.workOrders.length },
            ]}
          />
        </Panel>
        <Panel title="Exportar e importar" description="Respalda la demo o compártela entre navegadores. Las fotos subidas (IndexedDB) no se incluyen.">
          <div className="space-y-2">
            <Button variant="secondary" size="sm" onClick={download} className="w-full justify-start">
              <Download /> Exportar JSON
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => {
                const input = e.currentTarget;
                void onFile(input.files?.[0]).finally(() => {
                  input.value = "";
                });
              }} />
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} className="w-full justify-start">
              <Upload /> Importar JSON…
            </Button>
            <p className="text-[12px] text-ink-soft">Sólo se aceptan archivos exportados con la versión v{APP.dbVersion} del esquema. Importar reemplaza todos los datos actuales.</p>
            {importError && (
              <p role="alert" className="text-[12.5px] text-danger">
                {importError}
              </p>
            )}
          </div>
        </Panel>
        <Panel title="Restablecer la demo" description="Vuelve a los datos iniciales: catálogo, pedidos, cotizaciones, contenido y configuración. Se borran las fotos subidas y los cambios hechos en este navegador.">
          <Button variant="secondary" size="sm" className="border-danger/40 text-danger hover:bg-danger/5" onClick={() => setConfirmReset(true)}>
            <RotateCcw /> Restablecer datos de demostración
          </Button>
        </Panel>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        tone="danger"
        title="¿Restablecer la demostración?"
        description="Se perderán todos los cambios hechos en este navegador (productos, pedidos, contenido, configuración e imágenes subidas). Tu sesión de equipo se mantiene."
        confirmLabel="Restablecer"
        onConfirm={async () => {
          await resetDemo({ keepStaff: true });
          toast({ title: "Demo restablecida", description: "Se cargaron los datos iniciales." });
        }}
      />
      <ConfirmDialog
        open={!!pendingImport}
        onOpenChange={(o) => !o && setPendingImport(null)}
        tone="danger"
        title="¿Importar y reemplazar los datos?"
        description={pendingImport ? `Se reemplazarán todos los datos actuales por los de «${pendingImport.name}». Te recomendamos exportar antes un respaldo.` : undefined}
        confirmLabel="Importar"
        onConfirm={() => {
          if (!pendingImport) return;
          const res = importDbJson(pendingImport.text);
          setPendingImport(null);
          if (!res.ok) {
            setImportError(res.error);
            toast.error("No se pudo importar", res.error);
            return;
          }
          toast({ title: "Datos importados", description: `${res.value.products.length} productos cargados.` });
        }}
      />
    </div>
  );
}
