// Precios de PlayStation Store para el catálogo de Pillao
// Uso: node scripts/playstation.mjs     (Node 18+, sin dependencias)
//
// La PS Store no publica un índice de su catálogo y su API interna está vetada a programas en su robots.txt.
// Así que vamos juego a juego, solo por páginas públicas:
//   1. Descubrir: la página del juego en playstation.com (/es-es/games/<nombre>/) enlaza a su ficha de la tienda.
//      Respetamos su Crawl-delay de 5 segundos. Lo descubierto se guarda y no se vuelve a buscar.
//   2. Precio: la ficha de la tienda (store.playstation.com/es-es/concept/…) trae el precio en un bloque JSON-LD.
// Resultado: data/playstation.json, que el actualizador principal mezcla con el resto de precios.

import { completar } from "./completar.mjs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const ENV = process.env;
const DESCUBRIR = +(ENV.PS_DESCUBRIR || 200);   // juegos nuevos a buscar en cada ejecución
const PRECIOS = +(ENV.PS_PRECIOS || 3000);   // todas las fichas si da tiempo: ninguna puede pasar de 3 días
const HILOS = +(ENV.PS_HILOS || 4);           // fichas a la vez en store.playstation.com       // fichas a las que se actualiza el precio en cada ejecución
const REINTENTAR_DIAS = 30;
const INICIO = Date.now(), MIN = (n) => Date.now() - INICIO > n * 60000;   // el flujo corta a los 45 min: paramos antes y guardamos lo hecho
const MIN_PRECIOS = +(ENV.PS_MIN_PRECIOS || 25), MIN_TOTAL = +(ENV.PS_MIN_TOTAL || 38);                      // si no encontramos un juego, volvemos a probar al mes
const CABECERAS = { "User-Agent": "Mozilla/5.0 (compatible; Pillao-comparador/2.0; +https://github.com/PolAzabal721/GameCheaper)", "Accept-Language": "es-ES,es;q=0.9" };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const leer = async (ruta, porDefecto) => { try { return JSON.parse(await readFile(join(RAIZ, ruta), "utf8")); } catch { return porDefecto; } };
const limpiar = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[™®©]/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

async function texto(url) {
  const r = await fetch(url, { headers: CABECERAS, redirect: "follow", signal: AbortSignal.timeout(20000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`HTTP ${r.status} en ${new URL(url).host}`);
  return r.text();
}

// 1. Página del juego en playstation.com → números de ficha de la tienda
// El mapa del sitio (sitemap.xml, permitido) dice qué páginas de juegos existen. Probamos el nombre completo,
// sin subtítulo y la página de la saga («ea-sports-fc-27» → «ea-sports-fc»), que enlaza a la entrega más reciente.
let PAGINAS = null;
async function paginasJuegos() {
  if (PAGINAS) return PAGINAS;
  const xml = (await texto("https://www.playstation.com/es-es/sitemap.xml")) || "";
  PAGINAS = new Set([...xml.matchAll(/\/es-es\/games\/([a-z0-9-]+)\/</g)].map((m) => m[1]));
  console.log(`Páginas de juegos en playstation.com: ${PAGINAS.size}`);
  return PAGINAS;
}
async function descubrir(titulo) {
  const paginas = await paginasJuegos();
  // «Assassin’s Creed Shadows» → «assassins-creed-shadows» (las páginas no separan el apóstrofo)
  const slug = (t) => limpiar(String(t).replace(/['’`´]/g, "")).replace(/ /g, "-");
  const completo = slug(titulo), corto = slug(titulo.split(/[:–-]\s/)[0]);
  // Primero el nombre completo y sin subtítulo (aunque el mapa del sitio no los traiga: no está completo)
  const opciones = [completo, corto];
  // Después, del mapa del sitio: la página que contiene todas las palabras con menos extras
  // («hollow-knight» → «hollow-knight-voidheart-edition») o la de la saga («ea-sports-fc-27» → «ea-sports-fc»)
  const partes = completo.split("-");
  const parecida = [...paginas].filter((p) => { const w = p.split("-"); return w.length - partes.length <= 3 && partes.every((x) => w.includes(x)); })
    .sort((a, b) => a.length - b.length)[0];
  if (parecida) opciones.push(parecida);
  for (let q = 1; q <= 2 && partes.length - q >= 2; q++) { const s = partes.slice(0, partes.length - q).join("-"); if (paginas.has(s)) { opciones.push(s); break; } }
  const validas = opciones.filter((s, i, a) => s && a.indexOf(s) === i).slice(0, 3);
  const ids = new Set();
  for (const s of validas) {
    const html = await texto(`https://www.playstation.com/es-es/games/${s}/`);
    await esperar(5000); // Crawl-delay de playstation.com
    if (!html) continue;
    for (const m of html.matchAll(/store\.playstation\.com\/(?:[a-z]{2}-[a-z]{2}\/)?concept\/(\d+)/g)) ids.add(m[1]);
    for (const m of html.matchAll(/"conceptId"\s*:\s*"?(\d+)/g)) ids.add(m[1]);
    // Fichas de producto europeas (EP…) como alternativa
    for (const m of html.matchAll(/store\.playstation\.com\/(?:[a-z]{2}-[a-z]{2}\/)?product\/(EP[A-Z0-9_-]+)/g)) ids.add(m[1]);
    if (ids.size) break;
  }
  return [...ids].slice(0, 8);
}

// 2. Ficha de la tienda → precio en euros para España
async function precio(titulo, id) {
  const url = `https://store.playstation.com/es-es/${/^\d+$/.test(id) ? "concept" : "product"}/${id}`;
  const html = await texto(url);
  if (!html) return null;
  const m = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  let ld; try { ld = JSON.parse(m[1]); } catch { return null; }
  const oferta = [].concat(ld.offers || [])[0];
  if (!oferta || oferta.priceCurrency !== "EUR" || !(oferta.price > 0)) return null;
  // La ficha tiene que ser de este juego: todas las palabras del título
  const sinAp = (t) => limpiar(String(t).replace(/['’`´]/g, ""));
  const nombre = " " + sinAp(ld.name || "") + " ";
  if (!sinAp(titulo).split(" ").every((p) => nombre.includes(" " + p + " "))) return null;
  // Y no otra edición: una ficha «Ultimate/Deluxe/Gold…» no vale para el juego normal (la de GTA VI daba el precio de la Ultimate)
  const EDICION = /\b(ultimate|deluxe|gold|premium|definitive|complete|collector|vault|cross gen|bundle|pack|season pass|upgrade)\b/;
  const ed = nombre.match(EDICION); if (ed && !(" " + sinAp(titulo) + " ").includes(" " + ed[1] + " ")) return null;
  const plats = (html.match(/"platforms"\s*:\s*\[([^\]]*)\]/) || [])[1] || "";
  const plataformas = ["PS5", "PS4"].filter((p) => plats.includes(`"${p}"`));
  return { precio: Number(oferta.price), plataformas: plataformas.length ? plataformas : ["PS5"], url };
}

async function main() {
  const catalogo = completar(await leer("precios.json", { juegos: [] }));
  const estado = await leer("data/playstation.json", { juegos: {} });
  const ahora = Date.now();
  const cuenta = { descubiertos: 0, sinFicha: 0, precios: 0, fallos: 0, revisados: 0 };
  const avisos = [];

  // Candidatos a descubrir: primero los que ya sabemos que salen en PlayStation (GAME, Instant Gaming, eBay…),
  // luego los más populares. Saltamos los ya buscados (salvo los no encontrados hace más de un mes).
  const pendientes = catalogo.juegos.filter((j) => {
    const e = estado.juegos[j.id];
    return !e || (!e.ids?.length && (e.v !== 3 || ahora - Date.parse(e.buscado || 0) > REINTENTAR_DIAS * 86400000));
  }).sort((a, b) => {
    const pa = (a.plataformas || []).some((p) => /^PS/.test(p)) ? 0 : 1, pb = (b.plataformas || []).some((p) => /^PS/.test(p)) ? 0 : 1;
    return pa - pb || (a.pop || 99999) - (b.pop || 99999);
  }).slice(0, DESCUBRIR);

  // Primero los precios (los que llevan más tiempo sin actualizar), para que nunca se queden viejos
  const conFicha = Object.entries(estado.juegos).filter(([, e]) => e.ids?.length)
    .sort((a, b) => Date.parse(a[1].actualizado || 0) - Date.parse(b[1].actualizado || 0)).slice(0, PRECIOS);
  // Varias fichas a la vez (store.playstation.com aguanta bien 4 peticiones en paralelo), las más antiguas primero
  let sig = 0, sinTiempo = false;
  const trabajar = async () => {
    while (sig < conFicha.length) {
      if (MIN(MIN_PRECIOS)) { sinTiempo = true; return; }
      const [, e] = conFicha[sig++];
      let p = null;
      // Primero los códigos de producto (EP…: una edición concreta) y después las fichas de concepto (agrupan ediciones)
      for (const id of [...e.ids].sort((x, y) => /^\d+$/.test(x) - /^\d+$/.test(y))) {
        try { p = await precio(e.titulo, id); } catch (err) { if (avisos.length < 10) avisos.push(`precio ${e.titulo}: ${err.message}`); }
        await esperar(400);
        if (p) break;
      }
      e.actualizado = new Date().toISOString();
      e.ofertas = p ? p.plataformas.map((plat) => ({ tienda: "psstore", plataforma: plat, formato: "digital", estado: "nuevo", stock: true, precio: p.precio, url: p.url, fuente: "psstore" })) : [];
      cuenta.revisados++; if (p) cuenta.precios++;
    }
  };
  await Promise.all(Array.from({ length: HILOS }, trabajar));
  if (sinTiempo) avisos.push(`sin tiempo: ${cuenta.revisados} de ${conFicha.length} fichas revisadas`);

  // Después, con el tiempo que quede, buscar juegos nuevos
  for (const j of pendientes) {
    if (MIN(MIN_TOTAL)) { avisos.push("sin tiempo para buscar más juegos nuevos"); break; }
    try {
      const ids = await descubrir(j.titulo);
      estado.juegos[j.id] = { titulo: j.titulo, ids, v: 3, buscado: new Date().toISOString(), ofertas: estado.juegos[j.id]?.ofertas || [] };
      ids.length ? cuenta.descubiertos++ : cuenta.sinFicha++;
    } catch (e) { cuenta.fallos++; if (avisos.length < 10) avisos.push(`descubrir ${j.titulo}: ${e.message}`); }
  }

  await mkdir(join(RAIZ, "data"), { recursive: true });
  await writeFile(join(RAIZ, "data/playstation.json"), JSON.stringify(estado) + "\n");
  const total = Object.values(estado.juegos).filter((e) => e.ofertas?.length).length;
  console.log("PlayStation:", JSON.stringify(cuenta), `| juegos con precio de PS Store: ${total}`);
  if (avisos.length) console.warn("Avisos:\n - " + avisos.join("\n - "));
}

main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
