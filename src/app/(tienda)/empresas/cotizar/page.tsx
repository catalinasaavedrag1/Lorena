import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/ui/feedback";
import { CompanyRequestForm } from "@/features/b2b/company-request-form";

export const metadata = {
  title: "Cotización para empresas",
  description: "Solicita una cotización para tu proyecto: espacios, cantidades, telas de interés, plazos y fotos o planos.",
};

export default function Page() {
  return (
    <div className="container-page pb-20">
      <PageHeader
        eyebrow="Empresas y proyectos"
        title="Solicitud de cotización para empresas"
        breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Empresas", href: "/empresas" }, { label: "Cotizar" }]}
        description="Cuéntanos sobre tu empresa y el proyecto. Con los espacios y cantidades preparamos un presupuesto con alternativas."
      />
      <Suspense fallback={<PageSkeleton rows={4} />}>
        <CompanyRequestForm />
      </Suspense>
    </div>
  );
}
