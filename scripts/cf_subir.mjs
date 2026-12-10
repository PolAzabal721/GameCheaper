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
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";

const GRANDE = 20 * 1024 * 1024, POR_PAQUETE = 100;
// Cada región tiene sus propios paquetes (así, cuando se actualiza Francia, solo cambian los paquetes de /fr/): grupo = primera carpeta si es
// una región o país (de, fr, latam, mx…) y si no, «es». Paquete = grupo + fnv1a(ruta) % (número de paquetes de ese grupo)
const REGIONES = new Set(["de", "fr", "it", "pt", "be", "nl", "uk", "us", "latam", "mx", "ar", "br", "cl", "co", "pe", "ve", "py"]);
export const grupoDe = (ruta) => { const g = ruta.split("/")[0]; return REGIONES.has(g) ? g : "es"; };
const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
const huella = (b) => createHash("sha1").update(b).digest("hex").slice(0, 20);
async function* archivos(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) yield* archivos(p); else yield p; }
}

async function preparar(SITE, ASSETS, R2) {
  const t0 = Date.now();
  const porGrupo = {};   // grupo → rutas (solo las rutas: cada paquete se lee y comprime de uno en uno, con poca memoria)
  const grandes = {}; let nHtml = 0, nFijos = 0;
  await rm(ASSETS, { recursive: true, force: true }); await rm(R2, { recursive: true, force: true });
  await mkdir(join(R2, "p"), { recursive: true }); await mkdir(join(R2, "f"), { recursive: true }); await mkdir(ASSETS, { recursive: true });
  for await (const f of archivos(SITE)) {
    const ruta = relative(SITE, f).split("\\").join("/");
    if (ruta === ".nojekyll") continue;
    if (ruta.endsWith(".html")) { (porGrupo[grupoDe(ruta)] ||= []).push(ruta); nHtml++; continue; }
    if ((await stat(f)).size > GRANDE) { grandes[ruta] = f; continue; }
    await mkdir(dirname(join(ASSETS, ruta)), { recursive: true }); await copyFile(f, join(ASSETS, ruta)); nFijos++;
  }
  // Misma caché en el navegador que daba GitHub Pages (10 minutos); logos e iconos, una semana; .js y .css, una hora (y mientras se renuevan, la copia guardada)
  // Las letras llevan su huella en el nombre (si cambian, cambia el nombre): se guardan un año en el navegador
  await writeFile(join(ASSETS, "_headers"), "/*\n  Cache-Control: public, max-age=600\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: SAMEORIGIN\n  Strict-Transport-Security: max-age=31536000\n  Referrer-Policy: strict-origin-when-cross-origin\n/ultima-act.txt\n  ! Cache-Control\n  Cache-Control: no-cache\n/*/ultima-act.txt\n  ! Cache-Control\n  Cache-Control: no-cache\n/fonts/*.woff2\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n/app-*.js\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n/logos/*\n  ! Cache-Control\n  Cache-Control: public, max-age=604800, stale-while-revalidate=86400\n/icono-*\n  ! Cache-Control\n  Cache-Control: public, max-age=604800\n/idiomas.js\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n/banners.js\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n/aviso-ficha.js\n  ! Cache-Control\n  Cache-Control: public, max-age=3600, stale-while-revalidate=86400\n/paginas.css\n  ! Cache-Control\n  Cache-Control: public, max-age=3600, stale-while-revalidate=86400\n");
  const man = { v: new Date().toISOString(), packs: {}, big: {} };
  let nPaq = 0;
  for (const [g, rutas] of Object.entries(porGrupo)) {
    const n = Math.max(8, Math.ceil(rutas.length / POR_PAQUETE)), paquetes = Array.from({ length: n }, () => []);
    for (const r of rutas) paquetes[fnv(r) % n].push(r);
    man.packs[g] = [];
    for (let k = 0; k < n; k++) {
      // Paquete «.bin»: cabecera (4 bytes con su largo + índice JSON ruta → [inicio, largo]) y detrás cada página comprimida por separado.
      // El Worker lee de R2 solo la cabecera y los bytes de la página que le piden (lectura por rangos), en vez de descomprimir y leer
      // el paquete entero (~100 páginas): mucho menos tiempo de procesador por visita, que es lo que cuenta en la factura de Cloudflare
      const idx = {}, trozos = []; let off = 0;
      for (const ruta of paquetes[k].sort()) { const gz = gzipSync(await readFile(join(SITE, ruta)), { level: 9 }); idx[ruta] = [off, gz.length]; trozos.push(gz); off += gz.length; }
      const cab = Buffer.from(JSON.stringify(idx)), largo = Buffer.alloc(4); largo.writeUInt32BE(cab.length);
      const bin = Buffer.concat([largo, cab, ...trozos]);
      const clave = `p/${huella(bin)}.bin`; man.packs[g].push(clave);
      await writeFile(join(R2, clave), bin);
    }
    nPaq += n;
  }
  for (const [ruta, f] of Object.entries(grandes)) {
    const gz = gzipSync(await readFile(f), { level: 6 });
    const clave = `f/${huella(gz)}.gz`; man.big[ruta] = clave;
    await writeFile(join(R2, clave), gz);
  }
  // Índices de búsqueda (uno por región y por país de Latinoamérica) y los juegos completos en trozos, para la portada
  const { construir, REGIONES: REGS, PAISES } = await import("../cloudflare/indice.mjs");
  man.idx = {}; await mkdir(join(R2, "i"), { recursive: true }); await mkdir(join(R2, "g"), { recursive: true });
  for (const r of REGS) for (const p of r === "latam" ? ["TODO", ...PAISES] : ["TODO"]) {
    const x = await construir(SITE, r, p); if (!x) continue;
    const nombre = p === "TODO" ? r : `${r}-${p}`;
    const gz = gzipSync(x.binario, { level: 9 }), ki = `i/${huella(gz)}.bin.gz`; await writeFile(join(R2, ki), gz);
    const kg = `g/${huella(x.juegosBin)}.bin`; await writeFile(join(R2, kg), x.juegosBin);
    man.idx[nombre] = { i: ki, g: kg, n: x.juegos.length, info: x.info };
  }
  // Huella del código del Worker: con ella y la de cada índice, las respuestas de la búsqueda guardadas en la caché de Cloudflare
  // siguen valiendo tras una publicación que no cambia ni los datos de esa región ni el código (antes se tiraban todas en cada publicación)
  try { man.cod = huella(Buffer.concat(await Promise.all(["index.js", "nucleo.js", "motor.js"].map((f) => readFile(join(dirname(fileURLToPath(import.meta.url)), "..", "cloudflare", "src", f)).catch(() => Buffer.alloc(0)))))); } catch {}
  await writeFile(join(R2, "manifest.json"), JSON.stringify(man));
  console.log(`Web: ${nHtml} páginas en ${nPaq} paquetes (${Object.keys(porGrupo).length} grupos), ${nFijos} archivos fijos, ${Object.keys(grandes).length} archivos grandes · preparada en ${Math.round((Date.now() - t0) / 1000)} s (versión ${man.v})`);
}

async function limpiar(nuevo, viejo, lista) {
  const usadas = new Set();
  for (const f of [nuevo, viejo]) {
    if (!existsSync(f)) continue;
    const m = JSON.parse(await readFile(f, "utf8"));
    Object.values(m.packs || {}).flat().forEach((k) => usadas.add(k)); Object.values(m.idx || {}).forEach((x) => { usadas.add(x.i); if (x.g) usadas.add(x.g); }); Object.values(m.big || {}).forEach((k) => usadas.add(k));
  }
  const hay = (await readFile(lista, "utf8")).split("\n").map((s) => s.trim()).filter((k) => /^(p|f|i|g)\//.test(k));
  const sobran = hay.filter((k) => !usadas.has(k));
  // Comprobación: todo lo que pide el manifiesto nuevo tiene que estar en R2
  const mn = JSON.parse(await readFile(nuevo, "utf8")), set = new Set(hay);
  const faltan = [...Object.values(mn.packs).flat(), ...Object.values(mn.big || {}), ...Object.values(mn.idx || {}).flatMap((x) => [x.i, x.g])].filter((k) => !set.has(k));
  if (faltan.length) { console.error(`FALTAN EN R2 ${faltan.length} paquetes: ${faltan.slice(0, 5).join(", ")}`); process.exit(1); }
  // En tandas de 1.000 (lo máximo que acepta R2 por petición de borrado)
  for (let i = 0; i < sobran.length; i += 1000) await writeFile(`borrar-${i / 1000}.json`, JSON.stringify({ Objects: sobran.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true }));
  console.log(`Paquetes en R2: ${hay.length} · en uso: ${hay.length - sobran.length} · para borrar: ${sobran.length}`);
}

const [modo, ...a] = process.argv.slice(2);
(modo === "preparar" ? preparar(...a) : limpiar(...a)).catch((e) => { console.error(e); process.exit(1); });
