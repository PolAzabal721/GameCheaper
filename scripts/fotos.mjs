// Fotos comprimidas: cada foto nueva de un juego (de cualquier tienda o del catálogo) se baja una vez, se pasa a WebP
// de como mucho 460 px y calidad 70, y se sirve desde pillaojuegos.com/img/<huella>.webp (R2, guardada un año en el navegador).
// Así la web no carga fotos de 100-300 KB de las tiendas, sino de 10-25 KB, y siempre del mismo sitio.
// Uso (en «Publicar web», antes de construir): node scripts/fotos.mjs
// - .fotos/mapa.json: foto original → huella ("" si no se pudo bajar; se reintenta pasados 7 días).
// - .fotos/img/<huella>.webp: las comprimidas en esta ejecución (las sube scripts/cf_r2.sh a R2, carpeta img/; las de antes ya están allí).
// Solo trabaja FOTOS_MIN minutos como mucho (por defecto 6): lo que no le da tiempo, en la próxima publicación.
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { claveTarjeta, svgTarjeta } from "./tarjetas_img.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(RAIZ, ".fotos"), IMG = join(DIR, "img"), MAPA = join(DIR, "mapa.json");
const FIN = Date.now() + (+(process.env.FOTOS_MIN || 6)) * 60000;
const ANCHO = 460, CALIDAD = 70, A_LA_VEZ = 16, REINTENTO = 7 * 86400000;

let sharp; try { sharp = (await import("sharp")).default; } catch { console.log("Fotos: sin «sharp», no se comprime nada esta vez"); process.exit(0); }

// Microsoft ya se pide pequeña a su servidor: esa no se toca. Steam («s:», «sc:») va aparte, con sus dos versiones (urlsSteam)
export function urlFoto(v) {
  if (!v || !/^https:\/\//.test(v) || /pillaojuegos\.com\/img\/|steamstatic\.com|store-images\.s-microsoft\.com/.test(v)) return null;
  return v;
}

// Steam: las mismas direcciones que prueba la web (index.html, urlsDe), en el mismo orden. Clave en el mapa: «s:…|v2» (vertical; «|v» era la primera versión, más pequeña) o «s:…|h»
const STEAM_IMG = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";
export function urlsSteam(v, vertical) {
  if (v.startsWith("sc:")) {
    const ap = v.slice(3).split("/")[0];
    if (!vertical && /\/capsule_616x353\.jpg/.test(v)) return [STEAM_IMG + ap + "/header.jpg", STEAM_IMG + v.slice(3)];
    return [STEAM_IMG + v.slice(3), STEAM_IMG + ap + (vertical ? "/library_600x900.jpg" : "/header.jpg"), STEAM_IMG + ap + "/header.jpg"];
  }
  if (v.startsWith("s:")) { const id = v.slice(2), h = STEAM_IMG + id + "/header.jpg"; return vertical ? [STEAM_IMG + id + "/library_600x900.jpg", h] : [h]; }
  return [];
}
const esSteam = (v) => typeof v === "string" && /^sc?:\d/.test(v);
// Carátula vertical: en la lista se ve en una caja de 112×168 px (recortada para llenarla): basta con 360 px de alto.
// Se limita sobre todo el alto (caja 640×360): si la foto es horizontal, no se queda en 240 px de ancho y borrosa al recortarla
const CAJA_V = { width: 640, height: 360 };

await mkdir(IMG, { recursive: true });
let mapa = {}; try { mapa = JSON.parse(await readFile(MAPA, "utf8")); } catch {}
// Las ya comprimidas están en R2 (las sube cf_r2.sh); aquí solo se guarda el mapa (caché de Actions), y en .fotos/img quedan las nuevas de esta vez
const hechas = new Set(Object.values(mapa).filter((h) => /^[0-9a-f]{16}$/.test(h)));

// Todas las fotos de todos los países (archivo a archivo, para no llenar la memoria), las más buscadas primero
const pend = new Map(), TJ_SVG = new Map();
const archivos = (await readdir(RAIZ)).filter((f) => /^precios(-[a-z]+)?(-\d+)?\.json$/.test(f)).sort();
for (const f of archivos) {
  let d; try { d = JSON.parse(await readFile(join(RAIZ, f), "utf8")); } catch { continue; }
  for (const j of d.juegos || []) {
    const claves = [j.img, j.cov];
    if (esSteam(j.cov)) claves.push(j.cov + "|v2"); else if (!j.cov && esSteam(j.img)) claves.push(j.img + "|v2");
    if (esSteam(j.img)) claves.push(j.img + "|h");
    // Tarjetas regalo sin foto: su dibujo (se hace aquí, sin bajar nada)
    let kt = null; try { kt = claveTarjeta(j); } catch {}
    if (kt && !TJ_SVG.has(kt)) TJ_SVG.set(kt, svgTarjeta(j));
    if (kt) claves.push(kt);
    for (const v of claves) {
      if (!v) continue;
      if (pend.has(v)) { pend.set(v, Math.min(pend.get(v), j.pop || 99999)); continue; }   // la más buscada en cualquier país manda
      const m = mapa[v];
      if (m && hechas.has(m)) continue;                                   // ya está
      if (m && m.startsWith("x") && Date.now() - +m.slice(1) < REINTENTO) continue;   // falló hace poco
      if (urlFoto(v) || /\|(v2|h)$/.test(v) || TJ_SVG.has(v)) pend.set(v, j.pop || 99999);
    }
  }
}
const cola = [...pend.entries()].sort((a, b) => a[1] - b[1]).map((x) => x[0]);
console.log(`Fotos: ${Object.keys(mapa).length} conocidas, ${hechas.size} comprimidas, ${cola.length} nuevas por hacer`);

let ok = 0, mal = 0, antes = 0, despues = 0;
const bajar = async (u) => {
  const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; Pillao-fotos/1.0; +https://pillaojuegos.com)" }, signal: AbortSignal.timeout(15000) });
  if (!r.ok || !/^image\//.test(r.headers.get("content-type") || "image/")) throw new Error("HTTP " + r.status);
  return Buffer.from(await r.arrayBuffer());
};
async function una(v) {
  const sv = /\|(v2|h)$/.exec(v), vertical = sv && v.endsWith("|v2");
  try {
    let buf = null;
    if (TJ_SVG.has(v)) {   // tarjeta regalo: el dibujo a WebP cuadrado (800×800)
      const out = await sharp(Buffer.from(TJ_SVG.get(v))).webp({ quality: 80, effort: 4 }).toBuffer();
      const h = createHash("sha1").update(out).digest("hex").slice(0, 16);
      if (!hechas.has(h)) { await writeFile(join(IMG, h + ".webp"), out); hechas.add(h); }
      mapa[v] = h; ok++; despues += out.length; return;
    }
    if (sv) { for (const u of urlsSteam(v.slice(0, -sv[0].length), vertical)) { try { buf = await bajar(u); break; } catch {} } if (!buf) throw new Error("Steam"); }
    else buf = await bajar(urlFoto(v));
    const caja = vertical ? CAJA_V : { width: ANCHO, height: ANCHO };
    const out = await sharp(buf, { failOn: "none" }).rotate().resize({ ...caja, fit: "inside", withoutEnlargement: true }).webp({ quality: CALIDAD, effort: 4 }).toBuffer();
    const h = createHash("sha1").update(out).digest("hex").slice(0, 16);
    if (!hechas.has(h)) { await writeFile(join(IMG, h + ".webp"), out); hechas.add(h); }
    mapa[v] = h; ok++; antes += buf.length; despues += out.length;
  } catch { mapa[v] = "x" + Date.now(); mal++; }
}
// Primero las tarjetas regalo (se dibujan aquí, sin bajar nada), con un tercio del tiempo como mucho; luego las fotos de las tiendas
const colaT = cola.filter((v) => TJ_SVG.has(v)), colaF = cola.filter((v) => !TJ_SVG.has(v));
const FIN_T = Math.min(FIN, Date.now() + (FIN - Date.now()) / 3);
for (let i = 0; i < colaT.length && Date.now() < FIN_T; i += 4) await Promise.all(colaT.slice(i, i + 4).map(una));
for (let i = 0; i < colaF.length && Date.now() < FIN; i += A_LA_VEZ) await Promise.all(colaF.slice(i, i + A_LA_VEZ).map(una));

await writeFile(MAPA, JSON.stringify(mapa));
console.log(`Fotos: ${ok} comprimidas (${Math.round(antes / 1024)} KB → ${Math.round(despues / 1024)} KB), ${mal} sin poder bajar, ${Math.max(0, cola.length - ok - mal)} para la próxima`);
