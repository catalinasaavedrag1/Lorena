"use client";

import { Tabs } from "@/components/ui/disclosure";
import { PageSkeleton } from "@/components/ui/feedback";
import { AdminPage } from "@/features/admin/ui";
import { useDb, useHydrated } from "@/hooks/use-store";
import { ArticlesEditor } from "./articles-editor";
import { FaqEditor } from "./faq-editor";
import { GalleryEditor } from "./gallery-editor";
import { HelpPagesEditor } from "./help-pages-editor";
import { HomeBlocksEditor } from "./home-blocks";
import { AnnouncementsEditor, NavigationEditor } from "./navigation-editor";

/** Ruta /admin/contenido: contenido editorial de la tienda, por pestañas. */
export function ContentAdmin() {
  const hydrated = useHydrated();
  const db = useDb();
  return (
    <AdminPage
      title="Contenido"
      description="Textos y bloques editoriales de la tienda. Los cambios se reflejan de inmediato (sólo en este navegador)."
    >
      {!hydrated ? (
        <PageSkeleton rows={2} />
      ) : (
        <Tabs
          listClassName="gap-5"
          tabs={[
            { id: "inicio", label: "Inicio", content: <HomeBlocksEditor db={db} /> },
            { id: "anuncios", label: "Anuncios", content: <AnnouncementsEditor db={db} /> },
            { id: "navegacion", label: "Navegación", content: <NavigationEditor db={db} /> },
            { id: "articulos", label: `Artículos y guías (${db.content.articles.length})`, content: <ArticlesEditor db={db} /> },
            { id: "faq", label: `Preguntas frecuentes (${db.content.faqs.length})`, content: <FaqEditor db={db} /> },
            { id: "ayuda", label: "Páginas de ayuda", content: <HelpPagesEditor db={db} /> },
            { id: "galeria", label: "Galería antes/después", content: <GalleryEditor db={db} /> },
          ]}
        />
      )}
    </AdminPage>
  );
}
