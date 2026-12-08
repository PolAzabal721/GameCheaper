// Compara la portada en sus dos modos con los mismos filtros: el de siempre (catálogo entero en el navegador) y el modo servidor
// (búsqueda en el Worker). Simula /api/* en local con el mismo motor y compara lo que se ve: título de resultados, lista y tira de
// chollos (el HTML tal cual). Uso: node cloudflare/comprobar_modo.mjs <carpeta web> <índice .bin.gz> <juegos .bin> <info .json> [n]
import http from "node:http"; import { readFileSync, existsSync } from "node:fs"; import { join, extname } from "node:path"; import { gunzipSync } from "node:zlib";
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { abrirIndice, consultarRapido, idsDeClaves, nDeId } from "./src/motor.js";

const [WEB, IDX, JBIN, INFO, NUM = "60"] = process.argv.slice(2);
const b0 = gunzipSync(readFileSync(IDX)), I = abrirIndice(b0.buffer.slice(b0.byteOffset, b0.byteOffset + b0.byteLength));
const JB = readFileSync(JBIN), info = JSON.parse(readFileSync(INFO, "utf8"));
const juego = (id) => { const n = nDeId(I, id); if (n === undefined) return null; return JSON.parse(gunzipSync(JB.subarray(I.C.goff[n], I.C.goff[n] + I.C.glen[n])).toString()); };
const juegos = (ids) => { const o = {}; ids.forEach((id) => { const j = juego(id); if (j) o[id] = j; }); return o; };
http.createServer((q, r) => {
  const u = new URL(q.url, "http://x"); const sp = u.searchParams;
  const js = (o) => { r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify(o)); };
  if (u.pathname === "/api/info") return js({ v: "local", info });
  if (u.pathname === "/api/juegos") return js({ v: "local", juegos: juegos((sp.get("ids") || "").split(",").filter(Boolean)) });
  if (u.pathname === "/api/unir") return js({ v: "local", juegos: juegos(idsDeClaves(I, JSON.parse(sp.get("k") || "[]"))) });
  if (u.pathname === "/api/lista") {
    const BASE = { q: "", formato: "todos", estado: "todos", plats: [], fuera: [], revOff: [], tipo: "todos", mkt: true, part: true, imp: true, stock: false, pmax: null, orden: "populares", calOff: [] };
    const f = Object.assign(BASE, JSON.parse(sp.get("f") || "{}"));
    const out = consultarRapido(I, { f, TJ_SUB: sp.get("tj") || "", SW_SUB: sp.get("sw") || "", vivo: JSON.parse(sp.get("vivo") || "[]"), ov: JSON.parse(sp.get("ov") || "{}"), desde: 0, cuantos: +sp.get("n") || 30, vivoCargando: sp.get("vc") === "1", hayVivoFilas: +sp.get("nv") > 0 });
    out.juegos = juegos([...new Set([...out.ids.map((i) => i[0]), ...out.dest])]); return js(out);
  }
  let p = decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index-modo.html"; const fl = join(WEB, p);
  if (!existsSync(fl)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": { ".json": "application/json", ".js": "text/javascript", ".html": "text/html" }[extname(fl)] || "application/octet-stream" }); r.end(readFileSync(fl));
}).listen(8130);

const nav = await chromium.launch();
async function abrir(api) {
  const pg = await nav.newPage({ viewport: { width: 1280, height: 900 } }); pg.on("pageerror", (e) => console.log("ERROR EN LA PÁGINA", api ? "(servidor)" : "(normal)", e.message));
  await pg.goto("http://127.0.0.1:8130/" + (api ? "?api=1" : ""), { waitUntil: "load" });
  await pg.waitForFunction((api) => window.__T && window.__T.cargado() && (!api || window.__T.srv()), api, { timeout: 300000 });
  return pg;
}
const A = await abrir(false), B = await abrir(true);
console.log("Las dos portadas cargadas (normal y modo servidor)");
const leer = (pg, c) => pg.evaluate(async (c) => {
  var T = window.__T; for (var k in c.f) T.poner(k, c.f[k]); T.subs(c.tj || "", c.sw || ""); T.pintar();
  for (var i = 0; i < 400 && !T.listo(); i++) await new Promise(function (r) { setTimeout(r, 25); });
  await new Promise(function (r) { setTimeout(r, 50); });
  // Lo que se ve y a dónde lleva cada enlace (las fotos se dejan fuera: en esta prueba no hay internet y cada página marca de forma
  // distinta las que no cargan)
  var lim = function (el) { if (!el) return ""; var c = el.cloneNode(true); [].forEach.call(c.querySelectorAll("img,svg,.pt-img,.dest-img"), function (x) { x.remove(); });
    return c.innerText + "\n" + [].map.call(c.querySelectorAll("a[href],button[data-t]"), function (a) { return a.getAttribute("href") || a.dataset.t; }).join("\n"); };
  return { t: document.getElementById("titulo-res").innerHTML, l: lim(document.getElementById("lista")), d: document.getElementById("destacados").hidden ? "" : lim(document.getElementById("destacados")) };
}, c);
const BASE = await A.evaluate(() => JSON.parse(JSON.stringify(window.__T.f())));
const T = I.cab.tiendas, PL = I.cab.plats.filter((p) => p !== "Tarjeta regalo"), az = (a) => a[Math.floor(Math.random() * a.length)];
const BUSQ = ["", "", "", "gta", "elden ring", "fifa", "zelda", "the witcher 3", "gta5", "tarjeta playstation", "windows 11", "nordvpn", "metro egzodus", "zelfa breth of te wild", "asdkjhqwe"];
let bien = 0, mal = 0;
for (let i = 0; i < +NUM; i++) {
  const f = JSON.parse(JSON.stringify(BASE)); let tj = "", sw = "";
  if (i) {
    f.q = az(BUSQ); f.orden = az(["populares", "populares", "barato", "descuento", "recientes", "proximos", "premiados"]);
    if (Math.random() < .3) f.tipo = az(["juego", "dlc", "tarjeta", "software"]); if (Math.random() < .3) f.plats = [az(PL)];
    if (Math.random() < .2) f.estado = az(["nuevo", "usado"]); if (Math.random() < .2) f.fuera = [az(T)]; if (Math.random() < .15) f.stock = true; if (Math.random() < .2) f.pmax = az([5, 10, 20]);
    if (f.tipo === "tarjeta" && Math.random() < .5) tj = az(["mon", "saldo", "sus"]);
  }
  const ra = await leer(A, { f, tj, sw }), rb = await leer(B, { f, tj, sw });
  if (ra.t === rb.t && ra.l === rb.l && ra.d === rb.d) bien++;
  else { mal++; if (mal <= 5) { const k = [...ra.l].findIndex((ch, x) => ch !== rb.l[x]); console.log("DISTINTO", JSON.stringify({ q: f.q, orden: f.orden, tipo: f.tipo, plats: f.plats, estado: f.estado, fuera: f.fuera, stock: f.stock, pmax: f.pmax, tj }), "\n  título:", ra.t === rb.t ? "igual" : ra.t + " ≠ " + rb.t, "\n  lista:", ra.l === rb.l ? "igual" : "normal …" + ra.l.slice(Math.max(0, k - 80), k + 120) + "…\n  servidor …" + rb.l.slice(Math.max(0, k - 80), k + 120) + "…", "\n  chollos:", ra.d === rb.d ? "igual" : "distinto"); } }
}
console.log(`IGUALES ${bien} de ${bien + mal} (título, lista y chollos: textos y enlaces)`);
await nav.close(); process.exit(0);
