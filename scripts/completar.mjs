import { unificar, unificarNombres, unificarSuscripciones } from "./unificar.mjs";
// Lectura de precios.json para todos los scripts.
// 1. Partido en dos archivos para no pasar del límite de 100 MB de GitHub: precios.json (los más populares, con «parte2»)
//    y precios-2.json (el resto). Aquí se juntan.
// 2. Las ofertas se guardan sin los valores más comunes: sin «formato» es "digital", sin «estado» es "nuevo",
//    sin «stock» es true y sin «fuente» es la propia tienda. Aquí se reponen.
import { readFileSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
export const MAX_PARTE = 60e6;   // bytes por archivo: deja sitio de sobra hasta los 100 MB

export function limpiarTitulo(t) {
  const antes = t;
  t = t.replace(/\s*\(valid until [^)]*\)/gi, " ").replace(/\s*\(\s*(?:without|excl\.?|excluding)\s*\)/gi, " ")
    .replace(/\s+(?:PC|Mac|Linux)?\s*(?:Steam|GOG|Epic Games|Origin|EA App|Ubisoft Connect|Uplay|Battle\.net|Rockstar)\s+(?:CD\s+)?Key\s*$/i, "")
    // Solo los restos (con el hueco que deja lo borrado): «( Series X)», «( Mac)», «( )». «(PS5)» o «learn()» se quedan
    .replace(/\(\s+(?:Series(?: X(?:\|S)?| S)?|One|Mac|PC|Steam|Windows(?: 10)?|\/|&|,)?\s*\)|\((?:Series(?: X(?:\|S)?| S)?|One|Mac|\/|&|,)?\s+\)/gi, " ")
    .replace(/\(\s+/g, "(").replace(/\s+\)/g, ")")
    .replace(/(?:\s+[-–]|\s*[:&,])+\s*$/, "").replace(/\s{2,}/g, " ").trim();
  return t.length >= 2 ? t : antes;
}

export function completar(d, parte2) {
  // Varias partes («partes»: precios-de-2.json, precios-de-3.json…)
  if (d && Array.isArray(d.partes) && !d._juntado) {
    for (const nombre of d.partes) { try { const p = JSON.parse(readFileSync(join(RAIZ, nombre), "utf8")); if (p && Array.isArray(p.juegos)) d.juegos = (d.juegos || []).concat(p.juegos); } catch {} }
    d._juntado = true;
  }
  if (d && d.parte2 && !d._juntado) {
    try { const p = parte2 !== undefined ? parte2 : JSON.parse(readFileSync(join(RAIZ, d.parte2), "utf8")); if (p && Array.isArray(p.juegos)) d.juegos = (d.juegos || []).concat(p.juegos); } catch {}
    d._juntado = true;
  }
  // Tiendas que tenemos directas (con nuestra comisión) y que IsThereAnyDeal también trae (sin comisión): si en un juego están las dos, fuera la de ITAD
  const DIRECTAS = ["nuuvem", "dreamgame", "voidu", "gamebillet", "gamersgate", "gamesporium", "ubisoft"];
  for (const j of (d && d.juegos) || []) {
    if (!j.ofertas || !j.ofertas.some((o) => o.tienda && o.tienda.startsWith("itad-"))) continue;
    const ts = new Set(j.ofertas.map((o) => o.tienda));
    // Gamesplanet: en ITAD sale por tiendas (itad-gamesplanetde, …fr, …uk, …us); con la nuestra (gamesplanet) sobran todas
    if (ts.has("gamesplanet")) j.ofertas = j.ofertas.filter((o) => !/^itad-gamesplanet/.test(o.tienda || ""));
    if (DIRECTAS.some((t) => ts.has(t) && ts.has("itad-" + t))) j.ofertas = j.ofertas.filter((o) => !(o.tienda.startsWith("itad-") && ts.has(o.tienda.slice(5)) && DIRECTAS.includes(o.tienda.slice(5))));
  }
  // Títulos con restos de limpiar la plataforma en las tiendas («(Xbox Series X)» → «( Series X)», «(PC)» → «( )»), fechas de caducidad
  // de la clave («(valid until May 2027)») y coletillas («PC Steam CD Key»): fuera, para que la ficha y el título de Google salgan limpios
  for (const j of (d && d.juegos) || []) if (typeof j.titulo === "string") j.titulo = limpiarTitulo(j.titulo);
  for (const j of (d && d.juegos) || []) for (const o of j.ofertas || []) {
    if (o.formato === undefined) o.formato = "digital";
    if (o.estado === undefined) o.estado = "nuevo";
    if (o.stock === undefined) o.stock = true;
    if (!o.fuente) o.fuente = o.tienda;
    // CJS CD Keys: su .com está caído (dic. 2026) y piden enlazar a .net (mismas rutas y etiquetas)
    if (o.url && o.url.includes("//www.cjs-cdkeys.net/")) o.url = o.url.replace("//www.cjs-cdkeys.net/", "//www.cjs-cdkeys.com/");
    // K4G sin nuestro código (ofertas antiguas que quedaron con el enlace directo): por el enlace profundo de Awin (programa 131686)
    if (o.tienda === "k4g" && o.url && /^https:\/\/(www\.)?k4g\.com\//.test(o.url)) o.url = "https://www.awin1.com/cread.php?awinmid=131686&awinaffid=3149016&ued=" + encodeURIComponent(o.url);
  }
  return d;
}
export function compactar(o) {
  const r = { ...o };
  if (r.fuente === r.tienda) delete r.fuente;
  if (r.formato === "digital") delete r.formato;
  if (r.estado === "nuevo") delete r.estado;
  if (r.stock === true) delete r.stock;
  return r;
}
// Reparte los juegos (ya en orden de popularidad) entre precios.json y precios-2.json
export function partir(salida) {
  const juegos = salida.juegos, tam = juegos.map((j) => JSON.stringify(j).length + 1);
  let acum = JSON.stringify({ ...salida, juegos: [] }).length, corte = juegos.length;
  for (let i = 0; i < juegos.length; i++) { acum += tam[i]; if (acum > MAX_PARTE) { corte = i; break; } }
  if (corte >= juegos.length) return { principal: salida, segunda: { juegos: [] } };
  return { principal: { ...salida, parte2: "precios-2.json", juegos: juegos.slice(0, corte) }, segunda: { juegos: juegos.slice(corte) } };
}

// Guarda un catálogo en una o varias partes de como mucho MAX_PARTE bytes (GitHub no deja subir archivos de más de 100 MB):
// base.json (los más populares, con «partes») y base-2.json, base-3.json… Borra las partes que sobren de la vez anterior.
export const MAX_PARTES = 6;
// Una sola «Ubisoft Store» con nuestro enlace de Daisycon en todas las regiones: la que llega por IsThereAnyDeal se pasa a «ubisoft»,
// siguiendo su enlace hasta la ficha del juego en store.ubisoft.com (guardado en data/ubisoft-enlaces.json para no repetirlo)
export async function ubisoftNuestra(juegos, tiendas) {
  // La tienda también tiene que estar en la lista de tiendas del país (si no, las fichas la enseñan como «ubisoft» y fuera de su grupo)
  if (Array.isArray(tiendas) && (juegos || []).some((j) => j.ofertas && j.ofertas.some((o) => o.tienda === "itad-ubisoftstore" || o.tienda === "ubisoft")) && !tiendas.some((t) => t.id === "ubisoft"))
    tiendas.push({ id: "ubisoft", nombre: "Ubisoft Store", tipo: "oficial", formatos: ["digital"] });
  const ruta = join(RAIZ, "data", "ubisoft-enlaces.json");
  let cache = {}; try { cache = JSON.parse(readFileSync(ruta, "utf8")); } catch {}
  const aUbi = (u) => "https://lt45.net/c/?si=14538&li=1633178&wi=448219&dl=" + encodeURIComponent("c/1418078/1945243/12050?u=" + encodeURIComponent(u) + "&intsrc=CATF_15704") + "&ws=";
  const pend = [];
  for (const j of juegos || []) {
    if (!j.ofertas || !j.ofertas.some((o) => o.tienda === "itad-ubisoftstore")) continue;
    const ya = j.ofertas.some((o) => o.tienda === "ubisoft");
    j.ofertas = j.ofertas.filter((o) => !(ya && o.tienda === "itad-ubisoftstore"));
    for (const o of j.ofertas) if (o.tienda === "itad-ubisoftstore") { o.tienda = "ubisoft"; o.fuente = "itad-ubisoftstore"; pend.push(o); }
  }
  let bien = 0;
  for (let i = 0; i < pend.length; i += 10) await Promise.all(pend.slice(i, i + 10).map(async (o) => {
    const clave = String(o.url).replace(/[?#].*$/, "");
    let ficha = cache[clave];
    if (!ficha) try {
      const r = await fetch(o.url, { redirect: "follow", signal: AbortSignal.timeout(15000) });
      const m = /^(https:\/\/store\.ubisoft\.com\/[a-z]{2}(?:-[a-z]{2})?\/[^?#]+\.html)/i.exec(r.url);
      if (m) ficha = cache[clave] = m[1];
    } catch {}
    if (ficha) { o.url = aUbi(ficha); bien++; }
  }));
  try { writeFileSync(ruta, JSON.stringify(cache)); } catch {}
  if (pend.length) console.log(`Ubisoft Store: ${pend.length} ofertas de IsThereAnyDeal pasadas a la nuestra (${bien} con nuestro enlace)`);
}

export function guardarPartes(archivo, salida) {
  // Tarjetas de saldo y packs de monedas con nombres distintos según la tienda: una sola ficha
  const reg = (archivo.match(/precios-(de|fr|us|latam)\.json/) || [])[1] || "es";
  if (salida.juegos) { const u = unificar(salida.juegos, reg); salida = { ...salida, juegos: u.juegos }; console.log(`${archivo}: ${u.juntadas} tarjetas y packs de monedas juntados en su ficha`);
    const v = unificarNombres(salida.juegos); salida = { ...salida, juegos: v.juegos }; console.log(`${archivo}: ${v.juntadas} fichas repetidas (mismo juego con otra coletilla) juntadas`); 
    // Suscripciones (Spotify, TIDAL, Game Pass…): una ficha por servicio + plan + duración, con el nombre en el idioma del país
    const pais = (archivo.match(/precios-([a-z]+)\.json/) || [])[1] || "es";
    const lang = { de: "de", fr: "fr", be: "fr", it: "it", pt: "pt", nl: "nl", uk: "en", us: "en" }[pais] || "es";
    const w = unificarSuscripciones(salida.juegos, pais, lang); salida = { ...salida, juegos: w.juegos }; console.log(`${archivo}: ${w.renombradas} suscripciones (${w.juntadas} fichas repetidas juntadas)`); }
  const base = archivo.replace(/\.json$/, "");
  const juegos = salida.juegos || [], trozos = [[]];
  let acum = JSON.stringify({ ...salida, juegos: [], partes: [] }).length + 200;
  for (const j of juegos) {
    const t = JSON.stringify(j).length + 1;
    if (acum + t > MAX_PARTE && trozos[trozos.length - 1].length) { trozos.push([]); acum = 50; }
    trozos[trozos.length - 1].push(j); acum += t;
  }
  if (trozos.length > MAX_PARTES) throw new Error(`${archivo}: harían falta ${trozos.length} partes (máximo ${MAX_PARTES})`);
  const partes = trozos.slice(1).map((_, i) => `${base}-${i + 2}.json`);
  const { _juntado, parte2, ...limpia } = salida;
  writeFileSync(join(RAIZ, archivo), JSON.stringify({ ...limpia, ...(partes.length ? { partes } : {}), juegos: trozos[0] }) + "\n");
  partes.forEach((nombre, i) => writeFileSync(join(RAIZ, nombre), JSON.stringify({ juegos: trozos[i + 1] }) + "\n"));
  for (let i = partes.length + 2; i <= MAX_PARTES + 1; i++) { const f = join(RAIZ, `${base}-${i}.json`); if (existsSync(f)) unlinkSync(f); }
  return [archivo, ...partes];
}
