// Compara la versión rápida del motor con la completa (que ya coincide con la portada) en muchas combinaciones al azar.
// Uso: node cloudflare/comprobar_rapido.mjs <índice .bin.gz> [n]
import { readFileSync } from "node:fs"; import { gunzipSync } from "node:zlib";
import { abrirIndice, consultar, consultarRapido } from "./src/motor.js";
const [IDX, NUM = "200"] = process.argv.slice(2);
const b0 = gunzipSync(readFileSync(IDX)), I = abrirIndice(b0.buffer.slice(b0.byteOffset, b0.byteOffset + b0.byteLength));
const BASE = { q: "", formato: "todos", estado: "todos", plats: [], fuera: [], fueraSub: [], revOff: [], tipo: "todos", mkt: true, part: true, imp: true, stock: false, pmax: null, orden: "populares", vista: "lista", calOff: [] };
const T = I.cab.tiendas, PL = I.cab.plats.filter((p) => p !== "Tarjeta regalo"), az = (a) => a[Math.floor(Math.random() * a.length)];
const BUSQ = ["", "", "", "", "gta", "elden ring", "fifa", "minecraft", "zelda", "call of duty", "the witcher 3", "pokemon", "gta5", "ff7", "red dead", "tarjeta playstation", "netflix", "windows 11", "nordvpn", "steam 20", "skin", "mario kart", "fc 26", "battlefield", "xbox game pass", "kaspersky"];
let bien = 0, mal = 0, tC = 0, tR = 0;
for (let i = 0; i < +NUM; i++) {
  const f = JSON.parse(JSON.stringify(BASE)); let TJ = "", SW = "";
  if (i) {
    f.q = az(BUSQ); f.orden = az(["populares", "populares", "barato", "descuento", "recientes", "proximos", "premiados", "skins", "sorpresa"]);
    if (Math.random() < .35) f.tipo = az(["juego", "dlc", "tarjeta", "software", "edicion"]);
    if (Math.random() < .3) f.plats = [az(PL)].concat(Math.random() < .3 ? [az(PL)] : []);
    if (Math.random() < .2) f.formato = az(["digital", "fisico"]); if (Math.random() < .2) f.estado = az(["nuevo", "usado"]);
    if (Math.random() < .25) f.fuera = [az(T), az(T)]; if (Math.random() < .25) f.revOff = [az(T), az(T), az(T)];
    if (Math.random() < .1) f.mkt = false; if (Math.random() < .1) f.part = false; if (Math.random() < .1) f.imp = false;
    if (Math.random() < .15) f.stock = true; if (Math.random() < .25) f.pmax = az([3, 5, 10, 20, 35, 60]); if (Math.random() < .1) f.calOff = ["Aceptable", "Bueno"];
    if (f.tipo === "tarjeta" && Math.random() < .5) TJ = az(["mon", "saldo", "sus"]); if (f.tipo === "software" && Math.random() < .5) SW = az(["seg", "vpn", "win", "srv", "otro"]);
  }
  let t = Date.now(); const A = consultar(I, { f, TJ_SUB: TJ, SW_SUB: SW, todos: true }); tC += Date.now() - t;
  t = Date.now(); const B = consultarRapido(I, { f, TJ_SUB: TJ, SW_SUB: SW, todos: true }); tR += Date.now() - t;
  const ok = A.n === B.n && A.nOf === B.nOf && A.parecidos === B.parecidos && JSON.stringify(A.ids) === JSON.stringify(B.ids) && JSON.stringify(A.dest) === JSON.stringify(B.dest);
  if (ok) bien++; else { mal++; if (mal <= 5) { const k = A.ids.findIndex((x, i) => !B.ids[i] || x[0] !== B.ids[i][0] || x[1] !== B.ids[i][1]); console.log("DISTINTO", JSON.stringify({ q: f.q, orden: f.orden, tipo: f.tipo, plats: f.plats, formato: f.formato, estado: f.estado, fuera: f.fuera, revOff: f.revOff, mkt: f.mkt, part: f.part, imp: f.imp, stock: f.stock, pmax: f.pmax, cal: f.calOff, TJ, SW }), `completa ${A.n}/${A.nOf} rápida ${B.n}/${B.nOf} primer distinto ${k}`, A.ids.slice(Math.max(0, k - 1), k + 2), B.ids.slice(Math.max(0, k - 1), k + 2), JSON.stringify(A.dest) === JSON.stringify(B.dest) ? "" : "dest distintos"); } }
}
console.log(`COINCIDEN ${bien} de ${bien + mal} · tiempo medio: completa ${Math.round(tC / (bien + mal))} ms, rápida ${Math.round(tR / (bien + mal))} ms`);
