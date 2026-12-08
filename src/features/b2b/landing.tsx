import Link from "next/link";
import { ArrowRight, Building2, ClipboardList, Layers, Ruler, Scissors, SwatchBook, Truck } from "lucide-react";
import { ProductArt } from "@/components/art/product-art";
import { buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback";
import { TechnicalFabrics } from "./technical-fabrics";

const SEGMENTS = [
  {
    title: "Hotelería y hospedaje",
    text: "Cortinas blackout y visillos por habitación, ropa de cama y retapizado de sitiales, respaldos y banquetas.",
    art: { render: "bed-set", hex: "#E9E2D6" },
  },
  {
    title: "Restaurantes y eventos",
    text: "Mantelería a medida, servilletas y tapizado de sillas y banquetas con telas de trama cerrada y antimanchas.",
    art: { render: "tablecloth", hex: "#D9CFC1" },
  },
  {
    title: "Oficinas",
    text: "Cortinas y visillos a medida para controlar la luz en salas y estaciones de trabajo, y tapizado de sillas y sofás de espera.",
    art: { render: "curtain", hex: "#C8B597" },
  },
  {
    title: "Arquitectura y decoración",
    text: "Especificación de telas con datos técnicos, muestras para presentar a tus clientes y cotización por proyecto y por espacio.",
    art: { render: "wingchair", hex: "#5C6343" },
  },
] as const;

const OFFER = [
  { icon: Layers, title: "Volumen y proyectos por espacio", text: "Cotiza habitaciones, salones o pisos completos en una sola solicitud, con cantidades por espacio y alternativas de tela." },
  { icon: SwatchBook, title: "Telas para uso intensivo", text: "Filtra por resistencia a la abrasión, antimanchas, blackout o uso exterior. Cada tela muestra su ficha técnica." },
  { icon: Scissors, title: "Muestras de tela", text: "Pide muestras para validar color y textura antes de aprobar, o para presentarlas a tus clientes." },
  { icon: Ruler, title: "Medidas y visita técnica", text: "Coordinamos la toma de medidas cuando el proyecto lo requiere, para evitar errores en la confección." },
  { icon: Truck, title: "Instalación y logística", text: "Planificamos entregas e instalación por etapas. Los traslados fuera de la Región Metropolitana se cotizan aparte." },
  { icon: ClipboardList, title: "Seguimiento en el portal", text: "Revisa presupuestos, aprueba en línea, paga el abono y sigue la producción de cada pedido." },
] as const;

const PROCESS = [
  { title: "Solicitud", text: "Nos cuentas los espacios, cantidades, telas de interés y plazos. Puedes adjuntar fotos o planos." },
  { title: "Visita técnica", text: "Si hace falta, coordinamos una visita para medir y revisar los muebles o ventanas." },
  { title: "Presupuesto con alternativas", text: "Recibes un presupuesto con alternativas por tela o terminación y su vigencia." },
  { title: "Aprobación y abono", text: "Apruebas en línea la alternativa elegida y pagas el abono para iniciar." },
  { title: "Producción por etapas", text: "Confeccionamos y tapizamos por lotes; ves el avance de cada orden de trabajo." },
  { title: "Entrega e instalación", text: "Despachamos o instalamos en terreno según lo acordado en el presupuesto." },
] as const;

/** Página pública de empresas y proyectos (contenido estático + telas del catálogo). */
export function B2BLanding() {
  return (
    <div className="pb-20">
      <section className="container-page grid gap-10 pt-8 pb-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:pt-14 lg:pb-20">
        <div>
          <nav aria-label="Ruta de navegación" className="mb-6 text-[13px] text-ink-soft">
            <Link href="/" className="hover:text-ink">
              Inicio
            </Link>{" "}
            / <span className="text-ink">Empresas</span>
          </nav>
          <p className="eyebrow mb-3">Empresas y proyectos</p>
          <h1 className="text-display font-serif text-ink">Textiles y tapicería para tus proyectos</h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-soft">
            Confeccionamos cortinas, mantelería, ropa de cama y tapicería a medida para hoteles, restaurantes, oficinas y estudios de arquitectura y decoración. Un solo equipo coordina medidas, producción e instalación.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/empresas/cotizar" className={buttonClass("primary", "lg")}>
              Solicitar cotización
            </Link>
            <Link href="/empresas/portal" className={buttonClass("secondary", "lg")}>
              <Building2 aria-hidden /> Portal empresas (demo)
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3" aria-hidden>
          <div className="row-span-2 overflow-hidden rounded-md bg-linen">
            <ProductArt render="curtain" hex="#D9CFC1" />
          </div>
          <div className="aspect-square overflow-hidden rounded-md bg-linen">
            <ProductArt render="tablecloth" hex="#EDE6DA" ratio="square" />
          </div>
          <div className="aspect-square overflow-hidden rounded-md bg-linen">
            <ProductArt render="armchair" hex="#9A6B4F" ratio="square" />
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface py-14 lg:py-20" aria-labelledby="b2b-segments">
        <div className="container-page">
          <h2 id="b2b-segments" className="text-title max-w-2xl font-serif">
            Para quién trabajamos
          </h2>
          <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {SEGMENTS.map((s) => (
              <li key={s.title}>
                <div className="aspect-[4/3] overflow-hidden rounded-sm bg-linen" aria-hidden>
                  <ProductArt render={s.art.render} hex={s.art.hex} ratio="landscape" />
                </div>
                <h3 className="mt-4 font-serif text-lg text-ink">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{s.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page py-14 lg:py-20" aria-labelledby="b2b-offer">
        <h2 id="b2b-offer" className="text-title max-w-2xl font-serif">
          Qué incluye trabajar con nosotros
        </h2>
        <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {OFFER.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-olive-deep" aria-hidden />
              <div>
                <h3 className="text-[15px] font-medium text-ink">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-line py-14 lg:py-20" aria-labelledby="b2b-fabrics">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 id="b2b-fabrics" className="text-title font-serif">
                Telas para uso intensivo
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">Una selección del catálogo con datos técnicos de cada ficha: resistencia a la abrasión (ciclos Martindale), gramaje, ancho de rollo y atributos.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/telas" className={buttonClass("secondary", "sm")}>
                Ver todas las telas
              </Link>
              <Link href="/telas/muestras" className={buttonClass("ghost", "sm")}>
                Pedir muestras <ArrowRight aria-hidden />
              </Link>
            </div>
          </div>
          <div className="mt-10">
            <TechnicalFabrics />
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-linen/60 py-14 lg:py-20" aria-labelledby="b2b-process">
        <div className="container-page">
          <h2 id="b2b-process" className="text-title max-w-2xl font-serif">
            Cómo trabajamos un proyecto
          </h2>
          <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {PROCESS.map((p, i) => (
              <li key={p.title} className="border-t border-line-strong pt-4">
                <p className="font-serif text-2xl text-terracotta-deep tabular-nums">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-2 text-[15px] font-medium text-ink">{p.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{p.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-[13px] text-ink-soft">Los plazos dependen del volumen, las telas y las terminaciones; cada presupuesto indica su plazo estimado.</p>
        </div>
      </section>

      <section className="container-page grid gap-10 py-14 lg:grid-cols-2 lg:py-20" aria-labelledby="b2b-portal">
        <div>
          <h2 id="b2b-portal" className="text-title font-serif">
            Portal empresas
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">Un espacio para tu equipo: proyectos por espacio, cotizaciones de todas las personas de la empresa, pedidos con su avance, condiciones de tu cuenta y solicitudes de recompra.</p>
          <ul className="mt-5 space-y-2 text-sm text-ink">
            {["Proyectos con espacios, cantidades, archivos y cotizaciones vinculadas", "Aprobación en línea y pago de abonos", "Seguimiento de producción e instalación", "Equipo con varias personas por empresa", "Recompra a partir de pedidos o cotizaciones aprobadas"].map((t) => (
              <li key={t} className="flex gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-olive" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/empresas/portal" className={buttonClass("primary")}>
              Entrar al portal (demo)
            </Link>
            <Link href="/empresas/cotizar" className={buttonClass("secondary")}>
              Solicitar cotización
            </Link>
          </div>
        </div>
        <div className="space-y-4 self-end">
          <Notice tone="demo" title="Condiciones comerciales de demostración">
            Los descuentos por volumen, abonos y plazos se definen en cada cotización y por cuenta. En este sitio de demostración las condiciones son ficticias: no hay clientes, contratos ni ofertas reales.
          </Notice>
          <Notice tone="info">El ingreso al portal es simulado (sin contraseñas) y sus restricciones de acceso son solo visuales, no seguridad real.</Notice>
        </div>
      </section>
    </div>
  );
}
