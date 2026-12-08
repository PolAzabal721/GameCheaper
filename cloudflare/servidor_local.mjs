// Prueba en local del «modo servidor» de la portada, sin Cloudflare: sirve index.html y los archivos de la web desde la raíz
// del repo, el catálogo partido (precios.json + precios-resto.json) desde una carpeta tipo _site, y responde /api/* con el
// mismo motor que el Worker (cloudflare/src/motor.js). Solo región España.
// Uso: node --max-old-space-size=6000 cloudflare/servidor_local.mjs <carpeta _site> [puerto]
//   y abrir http://127.0.0.1:<puerto>/?api=1   (sin ?api=1 la portada funciona como siempre, con el catálogo entero)
import http from "node:http"; import { readFileSync, existsSync, statSync } from "node:fs"; import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url"; import { gunzipSync } from "node:zlib";
import { construir, fnv } from "./indice.mjs";
import { abrirIndice, consultarRapido, idsDeClaves } from "./src/motor.js";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), ".."), [SITE, PUERTO = "8130"] = process.argv.slice(2);
const t0 = Date.now(); const x = await construir(SITE, "es", "");
const I = abrirIndice(x.binario.buffer.slice(x.binario.byteOffset, x.binario.byteOffset + x.binario.byteLength));
const porId = new Map(x.juegos.map((j) => [j.id, j]));
console.log(`Índice listo: ${x.juegos.length} productos en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
const TIPOS = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const json = (r, o, st = 200) => { r.writeHead(st, { "content-type": "application/json; charset=utf-8" }); r.end(JSON.stringify(o)); };
let peticiones = 0;
http.createServer((q, r) => {
  const url = new URL(q.url, "http://x"), sp = url.searchParams; let p = decodeURIComponent(url.pathname);
  if (p.startsWith("/api/")) {
    peticiones++;
    if (p === "/api/info") return json(r, { v: "local", info: x.info });
    if (p === "/api/juegos") { const ids = (sp.get("ids") || "").split(",").filter(Boolean).slice(0, 60); const o = {}; ids.forEach((id) => { if (porId.has(id)) o[id] = porId.get(id); }); return json(r, { v: "local", juegos: o }); }
    if (p === "/api/unir") { let k = []; try { k = JSON.parse(sp.get("k") || "[]"); } catch {} const o = {}; idsDeClaves(I, k.map(String)).forEach((id) => { if (porId.has(id)) o[id] = porId.get(id); }); return json(r, { v: "local", juegos: o }); }
    if (p === "/api/lista") {
      let f; try { f = JSON.parse(sp.get("f") || "{}"); } catch { return json(r, { error: "Filtros no válidos" }, 400); }
      const BASE = { q: "", formato: "todos", estado: "todos", plats: [], fuera: [], revOff: [], tipo: "todos", mkt: true, part: true, imp: true, stock: false, pmax: null, orden: "populares", calOff: [] };
      f = Object.assign(BASE, f); ["plats", "fuera", "revOff", "calOff"].forEach((k) => { if (!Array.isArray(f[k])) f[k] = []; });
      let vivo = [], ov = {}; try { vivo = JSON.parse(sp.get("vivo") || "[]"); ov = JSON.parse(sp.get("ov") || "{}"); } catch {}
      const t = Date.now();
      const out = consultarRapido(I, { f, TJ_SUB: sp.get("tj") || "", SW_SUB: sp.get("sw") || "", vivo, ov, desde: +sp.get("desde") || 0, cuantos: Math.min(1500, +sp.get("n") || 30), vivoCargando: sp.get("vc") === "1", hayVivoFilas: +sp.get("nv") > 0 });
      out.v = "local"; out.ms = Date.now() - t; out.juegos = {};
      [...new Set([...out.ids.map((i) => i[0]), ...out.dest])].forEach((id) => { if (porId.has(id)) out.juegos[id] = porId.get(id); });
      return json(r, out);
    }
    return json(r, { error: "No existe" }, 404);
  }
  if (p.endsWith("/")) p += "index.html";
  let f = join(SITE, p); if (!existsSync(f) || !statSync(f).isFile()) f = join(RAIZ, p);
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end("No encontrado"); }
  r.writeHead(200, { "content-type": TIPOS[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f));
}).listen(+PUERTO, () => console.log(`Abrir http://127.0.0.1:${PUERTO}/?api=1`));
process.on("SIGTERM", () => { console.log("peticiones a la API:", peticiones); process.exit(0); });
