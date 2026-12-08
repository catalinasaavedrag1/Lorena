#!/usr/bin/env node
/**
 * Sirve la exportación estática (`out/`) imitando a GitHub Pages: prefijo del
 * repositorio, `index.html` por carpeta, redirección a la barra final y
 * `404.html` con estado 404 para lo que no existe. Las rutas sin prefijo se
 * redirigen al prefijo (comodidad para las pruebas de punta a punta).
 *
 *   PAGES_BASE_PATH=/Lorena PORT=3300 node scripts/serve-static.mjs [carpeta]
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? "out");
const port = Number(process.env.PORT ?? 3300);
const base = (process.env.PAGES_BASE_PATH ?? "").replace(/\/$/, "");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

const fileAt = (p) => {
  const stat = fs.statSync(p, { throwIfNoEntry: false });
  return stat?.isFile() ? p : undefined;
};

function send(res, status, file) {
  res.writeHead(status, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream", "Cache-Control": "no-cache" });
  fs.createReadStream(file).pipe(res);
}

function redirect(res, location) {
  res.writeHead(301, { Location: location });
  res.end();
}

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return send(res, 400, path.join(root, "404.html"));
    }
    if (base && pathname !== base && !pathname.startsWith(`${base}/`)) return redirect(res, `${base}${pathname}${url.search}`);
    if (base && pathname === base) return redirect(res, `${base}/${url.search}`);

    const target = path.join(root, pathname.slice(base.length));
    if (target !== root && !target.startsWith(root + path.sep)) return send(res, 404, path.join(root, "404.html"));

    const stat = fs.statSync(target, { throwIfNoEntry: false });
    if (stat?.isDirectory()) {
      if (!pathname.endsWith("/")) return redirect(res, `${pathname}/${url.search}`);
      const index = fileAt(path.join(target, "index.html"));
      if (index) return send(res, 200, index);
    }
    const file = fileAt(target) ?? fileAt(`${target}.html`);
    if (file) return send(res, 200, file);
    send(res, 404, path.join(root, "404.html"));
  })
  .listen(port, () => console.log(`Exportación estática en http://localhost:${port}${base}/ (carpeta ${root})`));
