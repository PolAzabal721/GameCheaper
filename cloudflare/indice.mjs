// Construye el índice compacto que usa el Worker para buscar y filtrar sin que el navegador descargue el catálogo entero.
// Prepara los datos EXACTAMENTE como la portada al cargarlos (usa su propio validar(), copiado de index.html) y guarda solo lo
// que hace falta para decidir qué sale, en columnas: así cabe en la memoria de un Worker (128 MB).
// Uso: node cloudflare/indice.mjs <carpeta _site> <salida> [región…]   (sin regiones: todas)
//   → <salida>/<variante>.bin.gz  (variante: es, de, fr, it, pt, be, nl, uk, us, latam, latam-MX, latam-AR…)
//   → <salida>/<variante>.juegos/<n>.json.gz  (juegos completos en 512 trozos, para pintar las tarjetas)
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { crearNucleo } from "./src/nucleo.js";

export const TROZOS = 128;
export const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
export const PAISES = ["MX", "AR", "BR", "CL", "CO", "PE", "VE", "PY"];
export const REGIONES = ["es", "de", "fr", "it", "pt", "be", "nl", "uk", "us", "latam"];

async function leer(f) { return JSON.parse(await readFile(f, "utf8")); }

export async function construir(SITE, region, pais) {
  const dir = region === "es" ? SITE : join(SITE, region);
  if (!existsSync(join(dir, "precios.json"))) return null;
  const f = { formato: "todos", estado: "todos", plats: [], fuera: [], calOff: [], revOff: [], mkt: true, part: true, imp: true, stock: false, pmax: null, q: "", tipo: "todos", orden: "populares" };
  const N = crearNucleo({ f, tiendaPorId: {}, datos: null, REGION: region, PAIS: pais, HOY: "", HACE_30: "" });
  // Igual que la web: primero el archivo principal (validar + fotos de los «Servidor de…»), luego el resto (validar y unir)
  const d = N.validar(await leer(join(dir, "precios.json")));
  const porT = {}; d.juegos.forEach((j) => { if (j.img) porT[N.norm(j.titulo)] = j; });
  d.juegos.forEach((j) => { const m = !j.img && /^Servidor de (.+?)(?: \(.*\))?$/.exec(j.titulo || ""); const b = m && porT[N.norm(m[1])]; if (b) { j.img = b.img; j.cov = j.cov || b.cov; } });
  if (d.resto && existsSync(join(SITE, d.resto))) {
    const r = await leer(join(SITE, d.resto));
    const v = N.validar({ juegos: r.juegos || [], tiendas: [], prefijos: r.prefijos });
    const porId = {}; d.tiendas.forEach((t) => { porId[t.id] = t; });
    v.tiendas.forEach((t) => { if (!porId[t.id]) { d.tiendas.push(t); porId[t.id] = t; } });
    const ya = {}; d.juegos.forEach((j) => { ya[j.id] = 1; });
    v.juegos.forEach((j) => { if (!ya[j.id]) d.juegos.push(j); });
  }
  N.poner("datos", d);
  const tiendaPorId = {}; d.tiendas.forEach((t) => { tiendaPorId[t.id] = t; }); N.poner("tiendaPorId", tiendaPorId);

  // Diccionarios
  const dic = (arr) => { const m = new Map(); arr.forEach((x, i) => m.set(x, i)); return m; };
  const tiendas = d.tiendas.map((t) => t.id), dT = dic(tiendas);
  const plats = [...new Set(d.juegos.flatMap((j) => [...j.plataformas, ...j.ofertas.map((o) => o.plataforma)]))].filter((p) => p != null), dP = dic(plats);
  const cals = [null, "Como nuevo", "Muy bueno", "Bueno", "Aceptable", "Usado"], dC = dic(cals);
  const tipos = [...new Set(d.juegos.map((j) => j.tipo))], dTi = dic(tipos);
  const nJ = d.juegos.length, nOf = d.juegos.reduce((s, j) => s + j.ofertas.length, 0), nPl = d.juegos.reduce((s, j) => s + j.plataformas.length, 0);
  // Columnas numéricas (typed arrays) y textos juntos con su posición (sin un objeto por juego: así cabe en 128 MB)
  const C = {
    tipo: new Uint8Array(nJ), pop: new Float64Array(nJ), prem: new Float64Array(nJ), pvp: new Float64Array(nJ), flags: new Uint8Array(nJ), of: new Uint32Array(nJ + 1), pl: new Uint32Array(nJ + 1), plv: new Uint8Array(nPl),
    hid: new Uint32Array(nJ), hcu: new Uint32Array(nJ), goff: new Float64Array(nJ), glen: new Uint32Array(nJ), ot: new Uint16Array(nOf), op: new Int16Array(nOf), ofl: new Uint8Array(nOf), ocal: new Uint8Array(nOf), oprecio: new Float64Array(nOf), oenvio: new Float64Array(nOf), oregular: new Float64Array(nOf),
  };
  const T = { id: [], titulo: [], lanz: [], marca: [], idx: [], nb: [] };
  let k = 0, kp = 0;
  d.juegos.forEach((j, n) => {
    T.id.push(j.id); T.titulo.push(j.titulo); T.lanz.push(j.lanzamiento || ""); T.marca.push(j.marca || ""); T.idx.push(N.indiceBusq(j.titulo).join(" ")); T.nb.push(N.normBusq(j.titulo));
    C.prem[n] = N.premio(j) ? N.puntosPremio(j) : -1;   // premios (para «Premiados»): -1 = ninguno
    C.hid[n] = fnv(j.id); C.hcu[n] = fnv(N.claveUnir(j.titulo));   // para encontrar un juego por id o por título (búsqueda en vivo)
    C.tipo[n] = dTi.get(j.tipo); C.pop[n] = j.pop == null ? -1 : j.pop; C.pvp[n] = j.pvp || 0;
    // reserva, sorpresa, valor, tiene foto (para los destacados), servidor de juegos, y si pop/pvp vienen vacíos
    C.flags[n] = (j.reserva ? 1 : 0) | (j.sorpresa ? 2 : 0) | (j.valor ? 4 : 0) | ((N.urlsImagen(j, false) || []).length ? 8 : 0) | (N.claseSw(j) === "srv" ? 16 : 0) | (j.pvp == null ? 32 : 0);
    C.pl[n] = kp; j.plataformas.forEach((p) => { C.plv[kp++] = dP.get(p); });
    C.of[n] = k;
    for (const o of j.ofertas) {
      C.ot[k] = dT.get(o.tienda); C.op[k] = o.plataforma == null ? -1 : dP.get(o.plataforma);
      C.ofl[k] = (o.formato === "fisico" ? 1 : 0) | (o.estado === "usado" ? 2 : 0) | (o.stock ? 4 : 0) | (o.imp ? 8 : 0) | (o.envio ? 16 : 0) | (o.regular == null ? 32 : 0);
      C.ocal[k] = dC.get(N.calidadDe(o)) || 0; C.oprecio[k] = o.precio; C.oenvio[k] = o.envio || 0; C.oregular[k] = o.regular == null ? 0 : o.regular;
      k++;
    }
  });
  C.of[nJ] = k; C.pl[nJ] = kp;
  // Lo que la portada calcula con el catálogo entero para sus controles (contadores de tiendas, plataformas, precio máximo, subpestañas)
  const info = { porTienda: {}, plats: [], max: 10, sw: { seg: 0, vpn: 0, win: 0, srv: 0, otro: 0 }, tj: { mon: 0, saldo: 0, sus: 0 } };
  for (const j of d.juegos) {
    j.plataformas.forEach((p) => { if (p !== "Tarjeta regalo" && info.plats.indexOf(p) < 0) info.plats.push(p); });
    j.ofertas.forEach((o) => { info.porTienda[o.tienda] = (info.porTienda[o.tienda] || 0) + 1; if (N.total(o) > info.max) info.max = N.total(o); });
    if (j.tipo === "software") info.sw[N.claseSw(j)]++;
    if (j.tipo === "tarjeta") info.tj[N.claseTj(j)]++;
  }
  // Pestaña «Skins» de la tira: las 10 más rebajadas de todo el catálogo (mismo cálculo que pintarDestacados)
  let sk = [];
  d.juegos.forEach((j) => { if (j.tipo !== "skins" || !j.ofertas.length) return; const m = j.ofertas.reduce((a, o) => N.total(o) < N.total(a) ? o : a); sk.push({ j, m, dto: m.regular > m.precio ? Math.round(100 - m.precio / m.regular * 100) : 0 }); });
  info.skins = sk.sort((a, b) => b.dto - a.dto || N.total(a.m) - N.total(b.m)).slice(0, 10).map((x) => x.j.id);
  // Claves sorpresa: la portada usa la foto del juego del que es la sorpresa («X or Mystery»); se guarda con el juego para pintarla igual
  const porTit = {}; d.juegos.forEach((x) => { if (!x.sorpresa) { const k = N.normBusq(x.titulo); if (!porTit[k]) porTit[k] = x; } });
  d.juegos.forEach((j) => { if (!j.sorpresa) return; const m = String(j.titulo).match(/^(.+?)\s+or\s+mystery\b/i); const b = m && porTit[N.normBusq(m[1])]; if (b) j._base = { titulo: b.titulo, img: b.img, cov: b.cov }; });
  const cab = { v: 2, region, pais, nJ, nOf, tiendas, tipoTienda: tiendas.map((t) => tiendaPorId[t].tipo), plats, cals, tipos, columnas: [], textos: [] };
  // Juegos completos (para pintar las tarjetas) en un solo archivo: cada juego comprimido por separado y su posición en el índice.
  // Así el Worker lee de R2 solo los bytes de los juegos que se ven (lectura por rangos), sin abrir trozos enteros.
  const blobs = []; let pos = 0;
  d.juegos.forEach((j, n) => { const g = gzipSync(JSON.stringify(j), { level: 9 }); C.goff[n] = pos; C.glen[n] = g.length; pos += g.length; blobs.push(g); });
  return { region, pais, juegos: d.juegos, info, binario: empaquetar(cab, C, T), juegosBin: Buffer.concat(blobs) };
}

// Formato: [4 bytes: largo de la cabecera][cabecera JSON][columnas alineadas a 8 bytes][textos en UTF-8, separados por \n]
function empaquetar(cab, C, T) {
  const partes = []; let pos = 0;
  const alinear = () => { const r = pos % 8; if (r) { partes.push(Buffer.alloc(8 - r)); pos += 8 - r; } };
  const cuerpo = [];
  for (const [nombre, arr] of Object.entries(C)) { cab.columnas.push([nombre, arr.constructor.name, arr.length]); }
  for (const [nombre, lista] of Object.entries(T)) { const b = Buffer.from(lista.join("\n"), "utf8"); cab.textos.push([nombre, b.length]); cuerpo.push(b); }
  const cj = Buffer.from(JSON.stringify(cab), "utf8"), largo = Buffer.alloc(4); largo.writeUInt32LE(cj.length);
  partes.push(largo, cj); pos = 4 + cj.length;
  for (const arr of Object.values(C)) { alinear(); const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); partes.push(b); pos += b.length; }
  for (const b of cuerpo) { partes.push(b); pos += b.length; }
  return Buffer.concat(partes);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [SITE, SAL, ...pedidas] = process.argv.slice(2);
  await mkdir(SAL, { recursive: true });
  const variantes = [];
  for (const r of pedidas.length ? pedidas : REGIONES) {
    if (r === "latam") { variantes.push(["latam", "TODO"]); PAISES.forEach((p) => variantes.push(["latam", p])); } else variantes.push([r, "TODO"]);
  }
  for (const [r, p] of variantes) {
    const t0 = Date.now();
    const x = await construir(SITE, r, p); if (!x) { console.log(`${r}: sin datos`); continue; }
    const nombre = p === "TODO" ? r : `${r}-${p}`;
    const gz = gzipSync(x.binario, { level: 9 });
    await writeFile(join(SAL, nombre + ".bin.gz"), gz);
    await writeFile(join(SAL, nombre + ".juegos.bin"), x.juegosBin);
    console.log(`${nombre}: ${x.juegos.length} productos, ${(gz.length / 1048576).toFixed(1)} MB · binario ${(x.binario.length / 1048576).toFixed(1)} MB · ${Math.round((Date.now() - t0) / 1000)} s`);
  }
}
