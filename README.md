# Casa Trama · e-commerce demostrativo de textiles, confección a medida y tapicería

Frontend completo (sin backend) de una tienda de decoración y textiles para el hogar en Chile:
compra directa, confección a medida con configuradores, servicios de tapicería por cotización,
cuenta de cliente, portal de empresas y panel de administración. Español de Chile, precios en CLP
con IVA incluido y medidas en centímetros y metros.

> **Demostración.** Todo funciona en el navegador con datos simulados. No hay servidor, base de
> datos, autenticación real, pagos reales, envío de correos ni inteligencia artificial. Los roles y
> accesos del panel son visuales y **no constituyen seguridad real**. El asesor de decoración usa
> reglas fijas y **no analiza fotografías**. La marca, la dirección, los teléfonos y las personas
> del equipo son ficticios.

## Puesta en marcha

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Compilación y servidor de producción |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` (TypeScript estricto) |
| `npm run lint` | ESLint (Next, React Hooks, a11y) |
| `npm test` | Vitest + Testing Library (servicios, componentes y flujos) |
| `npm run e2e` | Playwright: los 7 flujos de punta a punta (requiere `npm run build`; levanta `next start` en el puerto 3200) |
| `npm run build:pages` | Exportación estática en `out/` para GitHub Pages (usa `PAGES_BASE_PATH`, p. ej. `/lorena`) |
| `npm run preview:pages` | Sirve `out/` imitando a GitHub Pages (`PAGES_BASE_PATH=/lorena PORT=3300`) |
| `npm run e2e:pages` | Los mismos flujos contra la exportación estática (`PAGES_BASE_PATH=/lorena`) |

Datos de prueba: en el checkout hay cupones demo (`BIENVENIDA10`, `TALLER15`, `DEMO5000`); en
**Mi cuenta** se puede entrar como cliente demo; en **/admin** se elige una persona del equipo
demo (sin contraseñas). **Admin → Configuración → Datos de demostración** permite exportar,
importar y restablecer los datos.

## Demo publicada (GitHub Pages)

**https://catalinasaavedrag1.github.io/lorena/**

El workflow `.github/workflows/pages.yml` compila una exportación estática y la publica en cada
push a la rama principal del repositorio (o a mano desde la pestaña *Actions*). Requisito único en
el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

En modo estático no hay servidor: las ~580 páginas del catálogo inicial se prerenderizan y lo que se
crea durante la demo (pedidos, cotizaciones, tableros, productos nuevos) vive en el navegador. Como
esas direcciones no existen en el hosting, GitHub Pages responde con `404.html` y `RouteFallback`
(`src/features/routing`) reconoce la ruta y muestra la vista correspondiente. Funciona igual, aunque
la respuesta HTTP de esas páginas sea 404. Los datos de cada visitante quedan en su navegador.

## Arquitectura

- **Next.js 16 (App Router)** con `cacheComponents` y prerenderizado parcial (en la exportación
  estática se desactivan, porque Next no los admite en ese modo), React 19,
  TypeScript estricto, Tailwind CSS 4 (tokens en `src/app/globals.css`), primitivas accesibles de
  Radix, Lucide, React Hook Form + Zod, Zustand.
- **Fuente única de verdad**: un store Zustand (`src/store/db-store.ts`) con la base simulada
  completa (`Db`, contratos en `src/domain`). Se persiste en `localStorage` (las fotos en
  IndexedDB) y se sincroniza entre pestañas. La sesión (carro, cliente, favoritos, búsquedas,
  personal) vive en `src/store/session-store.ts`.
- **Capa de servicios** (`src/services`): toda lectura derivada y toda escritura pasa por
  funciones de dominio (catálogo, búsqueda, inventario, precios, configuradores, carro, pedidos,
  cotizaciones, producción, agenda, clientes, empresas, tableros, asesor y administración). Las
  funciones asíncronas simulan latencia. La tienda, la cuenta y el admin comparten los mismos
  datos, así que un cambio en el panel se refleja en la tienda y viceversa.
- **Motor de precios centralizado** (`src/services/pricing`): reglas netas por configurador más
  IVA (19 %) y abono configurables; totales de pedidos y cotizaciones; las configuraciones fuera de
  rango pasan a revisión y cotización.
- **Configuradores por esquema** (`src/data/seed/configurators`, `src/features/configurator`):
  pasos, campos, condiciones, validaciones y vista previa se definen como datos y se editan desde
  el admin.
- **Ilustraciones procedurales** (`src/components/art`): productos, telas y ambientes se dibujan
  en SVG a partir de los colores y texturas del catálogo (no hay fotos de stock).
- **Hidratación segura**: el servidor y el primer render usan un seed determinista con fecha fija;
  los datos persistidos se cargan después del montaje (con esqueletos de carga).

```
src/
  app/            rutas (tienda en (tienda)/, panel en admin/)
  components/     ui/ (primitivas), layout/ (encabezado, menú, pie), art/ (SVG)
  features/       pantallas por dominio (catalog, product, cart, checkout, configurator,
                  upholstery, fabrics, rooms, account, quotes-client, tracking, b2b,
                  boards, advisor, content, help, admin/…)
  services/       lógica de negocio y acceso al store
  domain/         contratos TypeScript
  data/           seed, vocabulario y geografía (regiones y comunas)
  store/          stores y persistencia
e2e/              pruebas Playwright de los 7 flujos
```

## Rutas (76 páginas)

**Tienda**: `/`, `/categoria/[slug]`, `/producto/[slug]`, `/buscar`, `/comparar`, `/favoritos`,
`/carrito`, `/checkout`, `/checkout/confirmacion`, `/telas`, `/telas/[slug]`, `/telas/muestras`,
`/telas/comparar`, `/a-medida`, `/a-medida/[id]` (cortinas, manteles, sábanas, fundas, cojines),
`/tapiceria`, `/tapiceria/cotizar`, `/ambientes`, `/ambientes/[slug]`, `/colecciones`,
`/colecciones/[slug]`, `/inspiracion`, `/inspiracion/[slug]`, `/guias`, `/guias/[slug]`,
`/ayuda`, `/ayuda/[slug]`, `/tableros`, `/tableros/[id]`, `/asesor`.

**Cuenta**: `/mi-cuenta` y `pedidos`, `pedidos/[id]`, `cotizaciones`, `cotizaciones/[id]`,
`medidas`, `configuraciones`, `citas`, `datos`, `direcciones`, `muestras`.

**Empresas**: `/empresas`, `/empresas/cotizar`, `/empresas/portal` y `proyectos`,
`cotizaciones`, `pedidos`, `recompra`, `equipo`, `condiciones`.

**Administración**: `/admin` (resumen) y `productos[/id|nuevo]`, `categorias`, `atributos`,
`telas[/id]`, `configuradores[/id]`, `precios`, `colecciones`, `cotizaciones[/id]`,
`pedidos[/id]`, `clientes[/id]`, `empresas[/id]`, `produccion[/id]` (kanban, lista y
calendario), `inventario`, `agenda`, `contenido`, `reportes`, `configuracion`.

## Flujos verificados de punta a punta (Playwright)

1. Compra tradicional: home → categoría → producto → variante → carro → checkout → confirmación → historial.
2. Cortina a medida: tipo → medidas → tela → terminaciones → cálculo → carro → pedido con orden de trabajo (y paso a cotización fuera de rango).
3. Mantel a medida: forma → medidas → caída → medida terminada (180×90 + 25 → 230×140) → tela → precio → carro.
4. y 7. Retapizado: solicitud con fotos y logística → bandeja admin → presupuesto con alternativas A/B → envío → aprobación del cliente → abono simulado → orden de trabajo → avance de producción → seguimiento visible en la cuenta.
5. Muestras: catálogo de telas → comparación → muestras (3 sin costo) → solicitud → confirmación → cuenta.
6. Compra por ambiente: piezas interactivas → compra del look → personalización en el configurador → carro → checkout.

Cada prueba falla si aparece cualquier error de consola o de hidratación.

## Qué es simulado

Inicio de sesión (cliente, empresa y personal), pagos y referencias de pago, envíos de correo y
notificaciones, verificación de RUT de empresas, despacho y seguimiento logístico, análisis de
fotos (no existe), asesor de decoración (reglas fijas), condiciones comerciales B2B, galería de
proyectos antes/después (ilustraciones demo) y todos los datos del catálogo, clientes y pedidos.

## Integraciones futuras sugeridas

Backend y base de datos (API para catálogo, pedidos, cotizaciones y producción), autenticación
real con roles verificados en el servidor, pasarela de pago y facturación electrónica (SII),
cálculo de despacho con transportistas, almacenamiento de imágenes, correo transaccional,
inventario conectado a ERP y analítica.
