import { Suspense } from "react";
import { PortalGate, PortalHeader, PortalNav, PortalNavActive } from "@/features/b2b/portal-shell";

export const metadata = { title: "Portal empresas (demo)" };

export default function PortalLayout({ children }: LayoutProps<"/empresas/portal">) {
  return (
    <div className="container-page pb-16 lg:pb-24">
      <PortalGate>
        <PortalHeader />
        <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
          <aside className="lg:sticky lg:top-40 lg:self-start">
            <Suspense fallback={<PortalNav />}>
              <PortalNavActive />
            </Suspense>
          </aside>
          <div className="min-w-0 pt-6 lg:pt-0">{children}</div>
        </div>
      </PortalGate>
    </div>
  );
}
