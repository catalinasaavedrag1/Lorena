import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/dm-sans/opsz.css";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { defaultBrand } from "@/config/brand";
import { tokensToCss } from "@/design-system/tokens";

export const metadata: Metadata = {
  title: { default: `${defaultBrand.name} · ${defaultBrand.tagline}`, template: `%s · ${defaultBrand.name}` },
  description: defaultBrand.description,
  applicationName: defaultBrand.name,
  robots: { index: false, follow: false },
  openGraph: { type: "website", locale: "es_CL", siteName: defaultBrand.name },
};

export const viewport: Viewport = {
  themeColor: "#F5F0E7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CL" className="h-full antialiased" data-scroll-behavior="smooth">
      <head>
        <style dangerouslySetInnerHTML={{ __html: tokensToCss() }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] focus:rounded-sm focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:text-white">
          Saltar al contenido
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
