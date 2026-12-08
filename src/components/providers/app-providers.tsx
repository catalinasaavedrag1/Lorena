"use client";

import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toast";
import { tokensToCss } from "@/design-system/tokens";
import { useDb } from "@/hooks/use-store";
import { hydrateDb, useDbStore } from "@/store/db-store";
import { hydrateSession } from "@/store/session-store";

/** Colores de marca editados desde administración (se aplican en vivo). */
function BrandStyle() {
  const colors = useDb().settings.brandColors;
  const hydrated = useDbStore((s) => s.hydrated);
  if (!hydrated || !colors || Object.keys(colors).length === 0) return null;
  return <style data-brand-overrides>{tokensToCss(colors)}</style>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    hydrateDb();
    hydrateSession();
  }, []);
  return (
    <>
      {children}
      <BrandStyle />
      <Toaster />
    </>
  );
}
