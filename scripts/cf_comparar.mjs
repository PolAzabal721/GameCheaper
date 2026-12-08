// Compara la web servida por el Worker con la carpeta _site generada (byte a byte), y las redirecciones y el 404.
// Uso: node scripts/cf_comparar.mjs _site https://pillao-web.xxx.workers.dev [cuántas páginas al azar]
import { readdir, readFile } from "node:fs/promises"; import { join, relative } from "node:path"; import { createHash } from "node:crypto";
const [SITE, BASE, NUM = "400"] = process.argv.slice(2);
const h = (b) => createHash("sha1").update(b).digest("hex");
async function* archivos(d) { for (const e of await readdir(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) yield* archivos(p); else yield p; } }
const todos = []; for await (const f of archivos(SITE)) { const r = relative(SITE, f); if (r !== ".nojekyll") todos.push(r); }
const html = todos.filter((r) => r.endsWith(".html")), otros = todos.filter((r) => !r.endsWith(".html"));
const muestra = [...new Set([...html.filter((r) => !r.includes("/") || /^(de|fr|us|latam|mx|br|uk)\/index\.html$/.test(r)), ...Array.from({ length: +NUM }, () => html[Math.floor(Math.random() * html.length)]), ...otros])];
let bien = 0, mal = 0; const fallos = [];
// Las páginas (direcciones acabadas en /) tienen un límite de 30 cada 10 s por IP en Cloudflare: se piden a 2 por segundo
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
await Promise.all(Array.from({ length: 16 }, async (_, i) => {
  for (let k = i; k < muestra.length; k += 16) {
    const r = muestra[k], url = BASE + "/" + r.replace(/index\.html$/, "");
    if (url.endsWith("/")) await espera(8000);
    try {
      const res = await fetch(url, { redirect: "manual", headers: { "sec-fetch-site": "same-origin" } });   // como la propia web (los precios*.json solo son para ella) const b = Buffer.from(await res.arrayBuffer());
      if (res.status === 200 && h(b) === h(await readFile(join(SITE, r)))) bien++; else { mal++; fallos.push(`${res.status} ${r} (${b.length} B)`); }
    } catch (e) { mal++; fallos.push(`ERROR ${r} ${e.message}`); }
  }
}));
console.log(`Iguales byte a byte: ${bien} de ${muestra.length}`); fallos.slice(0, 30).forEach((f) => console.log("  DISTINTO " + f));
const j = html.find((r) => r.startsWith("juego/"));
const sin = await fetch(BASE + "/" + j.replace(/\/index\.html$/, ""), { redirect: "manual" });
console.log(`Sin barra final: ${sin.status} → ${sin.headers.get("location")}`);
const no = await fetch(BASE + "/esto-no-existe/", { redirect: "manual" }); console.log(`Página inexistente: ${no.status}`);
// Protección del catálogo: desde fuera, los precios*.json y el buscador dan 403
for (const r of ["precios.json", "precios-resto.json", "de/precios-resto.json", "api/lista?r=es"]) { const x = await fetch(BASE + "/" + r); await x.arrayBuffer(); console.log(`Desde fuera ${r}: ${x.status}`); }
for (const r of ["", "juego/" + j.split("/")[1] + "/", "idiomas.js", "precios-resto.json"]) {
  const t0 = Date.now(); const x = await fetch(BASE + "/" + r, { headers: { "sec-fetch-site": "same-origin" } }); await x.arrayBuffer();
  console.log(`Tiempo ${r || "/"}: ${Date.now() - t0} ms · ${x.status} · ${x.headers.get("content-type")} · cache ${x.headers.get("cache-control")} · ${x.headers.get("content-encoding") || "sin comprimir"}`);
}
