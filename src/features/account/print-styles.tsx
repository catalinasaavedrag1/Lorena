/**
 * Estilos de impresión para vistas imprimibles (cotización, pedido, tablero):
 * oculta el encabezado y pie de la tienda y los controles interactivos.
 */
export function PrintStyles() {
  return (
    <style media="print">{`
      body > header, header.sticky, body footer, #contenido ~ footer, [data-print-hide] { display: none !important; }
      main#contenido { min-height: 0 !important; }
      [data-print-root] { font-size: 12px; }
      [data-print-root] a { text-decoration: none !important; color: inherit !important; }
      @page { margin: 14mm; }
    `}</style>
  );
}
