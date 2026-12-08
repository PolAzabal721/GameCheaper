// Comprobador: lanza muchas combinaciones de búsqueda y filtros en la portada REAL (index.html en Chromium, con el catálogo entero
// cargado como ahora) y en el motor del Worker, y compara: juegos en el mismo orden, número de resultados y de ofertas, «parecidos»
// y chollos destacados. Uso: node cloudflare/comprobar.mjs <carpeta web con index.html instrumentado y precios> <índice .bin.gz> [n]
import http from "node:http"; import { readFileSync, existsSync } from "node:fs"; import { join, extname } from "node:path"; import { gunzipSync } from "node:zlib";
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { abrirIndice, consultar } from "./src/motor.js";

const [WEB, IDX, NUM = "300"] = process.argv.slice(2);
http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(WEB, p);
  if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": { ".json": "application/json", ".js": "text/javascript", ".html": "text/html" }[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); }).listen(8123);

const b0 = gunzipSync(readFileSync(IDX)), I = abrirIndice(b0.buffer.slice(b0.byteOffset, b0.byteOffset + b0.byteLength));
const nav = await chromium.launch(); const pg = await nav.newPage();
pg.on("pageerror", (e) => console.log("ERROR EN LA PÁGINA", e.message));
await pg.goto("http://127.0.0.1:8123/", { waitUntil: "load" });
await pg.waitForFunction(() => window.__T && window.__T.resto() === false, null, { timeout: 300000 });
console.log("Portada real cargada con el catálogo entero");

// Combinaciones
const BASE = await pg.evaluate(() => JSON.parse(JSON.stringify(window.__T.f())));
const TIENDAS = I.cab.tiendas, PLATS = I.cab.plats.filter((p) => p !== "Tarjeta regalo");
const BUSQ = ["", "", "", "gta", "elden ring", "fifa", "minecraft", "zelda", "call of duty", "the witcher 3", "god of war", "pokemon", "spiderman", "resident evil 4", "gta5", "ff7", "cod bo7",
  "red dead", "zelfa breth of te wild", "metro egzodus", "asdkjhqwe", "tarjeta playstation", "netflix", "windows 11", "nordvpn", "steam 20", "skin", "mario kart", "fc 26", "battlefield"];
const ORDEN = ["populares", "populares", "barato", "descuento", "recientes", "proximos", "premiados", "skins", "sorpresa"];
const azar = (a) => a[Math.floor(Math.random() * a.length)];
function combinacion(i) {
  const f = JSON.parse(JSON.stringify(BASE));
  if (i === 0) return { f };
  f.q = azar(BUSQ); f.orden = azar(ORDEN);
  if (Math.random() < .35) f.tipo = azar(["juego", "dlc", "tarjeta", "software", "edicion"]);
  if (Math.random() < .3) f.plats = [azar(PLATS)].concat(Math.random() < .3 ? [azar(PLATS)] : []);
  if (Math.random() < .2) f.formato = azar(["digital", "fisico"]);
  if (Math.random() < .2) f.estado = azar(["nuevo", "usado"]);
  if (Math.random() < .2) f.fuera = [azar(TIENDAS), azar(TIENDAS)];
  if (Math.random() < .2) f.revOff = [azar(TIENDAS), azar(TIENDAS)];
  if (Math.random() < .1) f.mkt = false; if (Math.random() < .1) f.part = false; if (Math.random() < .1) f.imp = false;
  if (Math.random() < .15) f.stock = true; if (Math.random() < .2) f.pmax = azar([5, 10, 20, 35, 60]);
  if (Math.random() < .1) f.calOff = ["Aceptable"];
  const sub = f.tipo === "tarjeta" && Math.random() < .5 ? [azar(["mon", "saldo", "sus"]), ""] : f.tipo === "software" && Math.random() < .5 ? ["", azar(["seg", "vpn", "win", "srv", "otro"])] : ["", ""];
  return { f, TJ_SUB: sub[0], SW_SUB: sub[1] };
}

let bien = 0, mal = 0; const ejemplos = [];
for (let i = 0; i < +NUM; i++) {
  const c = combinacion(i);
  const real = await pg.evaluate((c) => {
    var T = window.__T, f = T.f(); for (var k in c.f) T.poner(k, c.f[k]); T.subs(c.TJ_SUB || "", c.SW_SUB || "");
    window.__ULT = null; window.__DEST = null; T.pintar(); return { u: window.__ULT, d: window.__DEST, f: JSON.parse(JSON.stringify(T.f())), vc: !!(T.vivo && T.vivo().cargando), nv: (T.vivo && T.vivo().juegos || []).length };
  }, c);
  c.f = real.f;   // la portada ajusta el orden según el tipo (ajustarOrden): se usa el mismo f
  // la portada no enseña «parecidos» mientras la búsqueda en vivo está cargando: el motor recibe lo mismo (en la web va en vc=1)
  const nuevo = consultar(I, { f: c.f, TJ_SUB: c.TJ_SUB, SW_SUB: c.SW_SUB, todos: true, vivoCargando: real.vc, hayVivoFilas: real.nv > 0 });
  if (!real.u) { continue; }   // packs u otras vistas que no pasan por la lista
  const ri = real.u.ids, ni = nuevo.ids;
  const difOrden = ri.length !== ni.length || ri.some((x, k) => x[0] !== ni[k][0] || x[1] !== ni[k][1]);
  const difDest = real.d !== null && JSON.stringify(real.d) !== JSON.stringify(nuevo.dest);
  if (real.u.n === nuevo.n && real.u.nOf === nuevo.nOf && real.u.par === nuevo.parecidos && !difOrden && !difDest) bien++;
  else {
    mal++;
    if (ejemplos.length < 8) {
      const sr = new Set(ri.map((x) => x[0])), sn = new Set(ni.map((x) => x[0]));
      ejemplos.push({ filtros: JSON.stringify({ q: c.f.q, orden: c.f.orden, tipo: c.f.tipo, plats: c.f.plats, formato: c.f.formato, estado: c.f.estado, fuera: c.f.fuera, revOff: c.f.revOff, mkt: c.f.mkt, part: c.f.part, imp: c.f.imp, stock: c.f.stock, pmax: c.f.pmax, tj: c.TJ_SUB, sw: c.SW_SUB }),
        real: `${real.u.n} / ${real.u.nOf}`, nuevo: `${nuevo.n} / ${nuevo.nOf}`, soloReal: [...sr].filter((x) => !sn.has(x)).slice(0, 5), soloNuevo: [...sn].filter((x) => !sr.has(x)).slice(0, 5),
        primerDistinto: ri.findIndex((x, k) => !ni[k] || x[0] !== ni[k][0] || x[1] !== ni[k][1]), dest: difDest });
      const k0 = Math.max(0, ejemplos[ejemplos.length - 1].primerDistinto - 1); ejemplos[ejemplos.length - 1].alrededor = { real: ri.slice(k0, k0 + 4).map((x) => x[0]), nuevo: ni.slice(k0, k0 + 4).map((x) => x[0]) };
    }
  }
}
console.log(`COINCIDEN ${bien} de ${bien + mal} combinaciones`);
ejemplos.forEach((e) => console.log("DISTINTO", JSON.stringify(e)));
await nav.close(); process.exit(0);
