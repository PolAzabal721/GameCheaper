// Sube a Cloudflare la web que ha generado scripts/paginas.mjs (carpeta _site), sin tocar ni una letra de ninguna página.
// Uso: CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node scripts/cf_subir.mjs _site cloudflare/assets
//  - Páginas .html → 2.048 paquetes comprimidos en R2 (p/<huella>.gz). Cada página va al paquete fnv1a(ruta) % 2048 (igual que el Worker).
//    El nombre de cada paquete es la huella de su contenido: solo se suben los que han cambiado desde la última vez.
//  - Archivos fijos pequeños (css, js, logos, fuentes, json…) → carpeta de «assets» del Worker (los sirve Cloudflare gratis).
//  - Archivos grandes (más de 20 MB, como precios-resto.json) → R2 ya comprimidos (f/<huella>.gz).
//  - Al final se sube manifest.json (el que usa el Worker): el cambio de versión es instantáneo y nunca se ve una web a medias.
//    Se guardan el manifiesto anterior y sus paquetes (por si alguien está a media carga) y se borran los más viejos.
import { readdir, readFile, stat, mkdir, copyFile, rm } from "node:fs/promises";
import { join, relative, dirname } from "node:path";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";

const [SITE, ASSETS] = process.argv.slice(2);
const TK = process.env.CLOUDFLARE_API_TOKEN, AC = process.env.CLOUDFLARE_ACCOUNT_ID, B = process.env.R2_BUCKET || "pillao-web";
const N = 2048, GRANDE = 20 * 1024 * 1024;
const API = `https://api.cloudflare.com/client/v4/accounts/${AC}/r2/buckets/${B}/objects`;
const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
const huella = (b) => createHash("sha1").update(b).digest("hex").slice(0, 20);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function* archivos(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* archivos(p); else yield p;
  }
}

async function pedir(metodo, ruta, cuerpo, tipo) {
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(API + ruta, { method: metodo, headers: { Authorization: `Bearer ${TK}`, ...(tipo ? { "content-type": tipo } : {}) }, body: cuerpo });
      if (r.ok || r.status === 404) return r;
      if (r.status < 500 && r.status !== 429) throw new Error(`${metodo} ${ruta}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    } catch (e) { if (i === 5 || /: 4\d\d /.test(e.message)) throw e; }
    await esperar(1000 * (i + 1) ** 2);
  }
}
const subir = (clave, cuerpo, tipo = "application/octet-stream") => pedir("PUT", "/" + clave, cuerpo, tipo);
const borrar = (clave) => pedir("DELETE", "/" + clave);
async function leerJSON(clave) { const r = await pedir("GET", "/" + clave); return r.status === 404 ? null : r.json(); }
async function listar(prefijo) {
  const out = []; let cursor = "";
  do {
    const r = await (await pedir("GET", `?prefix=${prefijo}&per_page=1000${cursor ? "&cursor=" + encodeURIComponent(cursor) : ""}`)).json();
    for (const o of r.result || []) out.push(o.key);
    cursor = r.result_info && r.result_info.is_truncated ? r.result_info.cursor : "";
  } while (cursor);
  return out;
}
async function enParalelo(tareas, n = 24) {
  let i = 0; const hilos = Array.from({ length: n }, async () => { while (i < tareas.length) { const t = tareas[i++]; await t(); } });
  await Promise.all(hilos);
}

async function main() {
  const t0 = Date.now();
  const paquetes = Array.from({ length: N }, () => []);   // solo las rutas: cada paquete se lee y comprime de uno en uno (poca memoria)
  const grandes = {}, fijos = [];
  let nHtml = 0;
  await rm(ASSETS, { recursive: true, force: true });
  for await (const f of archivos(SITE)) {
    const ruta = relative(SITE, f).split("\\").join("/");
    if (ruta === ".nojekyll") continue;
    if (ruta.endsWith(".html")) { paquetes[fnv(ruta) % N].push(ruta); nHtml++; continue; }
    if ((await stat(f)).size > GRANDE) { grandes[ruta] = f; continue; }
    fijos.push(ruta);
    await mkdir(dirname(join(ASSETS, ruta)), { recursive: true }); await copyFile(f, join(ASSETS, ruta));
  }
  // Misma caché en el navegador que daba GitHub Pages (10 minutos)
  await mkdir(ASSETS, { recursive: true });
  await (await import("node:fs/promises")).writeFile(join(ASSETS, "_headers"), "/*\n  Cache-Control: public, max-age=600\n");
  console.log(`Web: ${nHtml} páginas en ${N} paquetes, ${fijos.length} archivos fijos, ${Object.keys(grandes).length} archivos grandes`);

  const ya = new Set([...(await listar("p/")), ...(await listar("f/"))]);
  const man = { v: new Date().toISOString(), n: N, packs: new Array(N), big: {} };
  const tareas = []; let subidos = 0, bytes = 0;
  for (let k = 0; k < N; k++) {
    const obj = {}; for (const ruta of paquetes[k].sort()) obj[ruta] = await readFile(join(SITE, ruta), "utf8");
    const gz = gzipSync(JSON.stringify(obj), { level: 9 });
    const clave = `p/${huella(gz)}.gz`; man.packs[k] = clave; paquetes[k] = null;
    if (!ya.has(clave)) { tareas.push(async () => { await subir(clave, gz); subidos++; bytes += gz.length; }); }
  }
  for (const [ruta, f] of Object.entries(grandes)) {
    const gz = gzipSync(await readFile(f), { level: 6 });
    const clave = `f/${huella(gz)}.gz`; man.big[ruta] = clave;
    if (!ya.has(clave)) tareas.push(async () => { await subir(clave, gz); subidos++; bytes += gz.length; });
  }
  await enParalelo(tareas);
  console.log(`Subidos ${subidos} paquetes/archivos nuevos (${(bytes / 1048576).toFixed(1)} MB comprimidos); ${N + Object.keys(grandes).length - subidos} sin cambios`);

  // Cambio de versión: el manifiesto anterior pasa a manifest-prev.json y el nuevo entra de golpe
  const viejo = await leerJSON("manifest.json");
  if (viejo) await subir("manifest-prev.json", JSON.stringify(viejo), "application/json");
  await subir("manifest.json", JSON.stringify(man), "application/json");

  // Limpieza: fuera los paquetes que ya no usan ni el manifiesto nuevo ni el anterior (borrar en R2 es gratis)
  const usados = new Set([...man.packs, ...Object.values(man.big), ...(viejo ? [...viejo.packs, ...Object.values(viejo.big || {})] : [])]);
  const sobran = [...ya].filter((k) => !usados.has(k));
  await enParalelo(sobran.map((k) => () => borrar(k)));
  console.log(`Borrados ${sobran.length} paquetes viejos. Hecho en ${Math.round((Date.now() - t0) / 1000)} s (versión ${man.v})`);
}
main().catch((e) => { console.error(e); process.exit(1); });
