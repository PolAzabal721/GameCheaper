// Prepara para Cloudflare la web que ha generado scripts/paginas.mjs (carpeta _site), sin tocar ni una letra de ninguna página.
//   node scripts/cf_subir.mjs preparar _site cloudflare/assets _r2
//     - Páginas .html → 2.048 paquetes comprimidos (_r2/p/<huella>.gz). Cada página va al paquete fnv1a(ruta) % 2048 (igual que el Worker).
//       El nombre de cada paquete es la huella de su contenido: al sincronizar con R2 solo se suben los que han cambiado.
//     - Archivos fijos pequeños (css, js, logos, fuentes, json…) → carpeta de «assets» del Worker (los sirve Cloudflare gratis).
//     - Archivos grandes (más de 20 MB, como precios-resto.json) → _r2/f/<huella>.gz ya comprimidos.
//     - _r2/manifest.json: qué paquete toca a cada número y dónde está cada archivo grande (lo lee el Worker).
//   node scripts/cf_subir.mjs limpiar _r2/manifest.json manifest-prev.json lista.txt
//     - Escribe en borrar-0.json, borrar-1.json… las claves de R2 que ya no usan ni el manifiesto nuevo ni el anterior (borrar en R2 es gratis).
import { readdir, readFile, writeFile, stat, mkdir, copyFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";

const N = 2048, GRANDE = 20 * 1024 * 1024;
const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
const huella = (b) => createHash("sha1").update(b).digest("hex").slice(0, 20);
async function* archivos(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) yield* archivos(p); else yield p; }
}

async function preparar(SITE, ASSETS, R2) {
  const t0 = Date.now();
  const paquetes = Array.from({ length: N }, () => []);   // solo las rutas: cada paquete se lee y comprime de uno en uno (poca memoria)
  const grandes = {}; let nHtml = 0, nFijos = 0;
  await rm(ASSETS, { recursive: true, force: true }); await rm(R2, { recursive: true, force: true });
  await mkdir(join(R2, "p"), { recursive: true }); await mkdir(join(R2, "f"), { recursive: true }); await mkdir(ASSETS, { recursive: true });
  for await (const f of archivos(SITE)) {
    const ruta = relative(SITE, f).split("\\").join("/");
    if (ruta === ".nojekyll") continue;
    if (ruta.endsWith(".html")) { paquetes[fnv(ruta) % N].push(ruta); nHtml++; continue; }
    if ((await stat(f)).size > GRANDE) { grandes[ruta] = f; continue; }
    await mkdir(dirname(join(ASSETS, ruta)), { recursive: true }); await copyFile(f, join(ASSETS, ruta)); nFijos++;
  }
  // Misma caché en el navegador que daba GitHub Pages (10 minutos)
  await writeFile(join(ASSETS, "_headers"), "/*\n  Cache-Control: public, max-age=600\n");
  const man = { v: new Date().toISOString(), n: N, packs: new Array(N), big: {} };
  for (let k = 0; k < N; k++) {
    const obj = {}; for (const ruta of paquetes[k].sort()) obj[ruta] = await readFile(join(SITE, ruta), "utf8");
    const gz = gzipSync(JSON.stringify(obj), { level: 9 });
    const clave = `p/${huella(gz)}.gz`; man.packs[k] = clave;
    await writeFile(join(R2, clave), gz);
  }
  for (const [ruta, f] of Object.entries(grandes)) {
    const gz = gzipSync(await readFile(f), { level: 6 });
    const clave = `f/${huella(gz)}.gz`; man.big[ruta] = clave;
    await writeFile(join(R2, clave), gz);
  }
  await writeFile(join(R2, "manifest.json"), JSON.stringify(man));
  console.log(`Web: ${nHtml} páginas en ${N} paquetes, ${nFijos} archivos fijos, ${Object.keys(grandes).length} archivos grandes · preparada en ${Math.round((Date.now() - t0) / 1000)} s (versión ${man.v})`);
}

async function limpiar(nuevo, viejo, lista) {
  const usadas = new Set();
  for (const f of [nuevo, viejo]) {
    if (!existsSync(f)) continue;
    const m = JSON.parse(await readFile(f, "utf8"));
    (m.packs || []).forEach((k) => usadas.add(k)); Object.values(m.big || {}).forEach((k) => usadas.add(k));
  }
  const hay = (await readFile(lista, "utf8")).split("\n").map((s) => s.trim()).filter((k) => /^(p|f)\//.test(k));
  const sobran = hay.filter((k) => !usadas.has(k));
  // Comprobación: todo lo que pide el manifiesto nuevo tiene que estar en R2
  const mn = JSON.parse(await readFile(nuevo, "utf8")), set = new Set(hay);
  const faltan = [...mn.packs, ...Object.values(mn.big || {})].filter((k) => !set.has(k));
  if (faltan.length) { console.error(`FALTAN EN R2 ${faltan.length} paquetes: ${faltan.slice(0, 5).join(", ")}`); process.exit(1); }
  // En tandas de 1.000 (lo máximo que acepta R2 por petición de borrado)
  for (let i = 0; i < sobran.length; i += 1000) await writeFile(`borrar-${i / 1000}.json`, JSON.stringify({ Objects: sobran.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true }));
  console.log(`Paquetes en R2: ${hay.length} · en uso: ${hay.length - sobran.length} · para borrar: ${sobran.length}`);
}

const [modo, ...a] = process.argv.slice(2);
(modo === "preparar" ? preparar(...a) : limpiar(...a)).catch((e) => { console.error(e); process.exit(1); });
