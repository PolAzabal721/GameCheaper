// Cuentas de juego personales (una cuenta nueva con el juego, solo para ti, con acceso completo) → data/cuentas-<moneda>.json
// Las leen las portadas al pulsar «Cuentas» (al lado de los resultados). No se mezclan con las claves: van en su archivo.
// Entran: feeds/*-cuentas*.json que dejan k4g_awin.py, kinguin_feed.py, g2a_feed.py y driffle_daisycon.py.
// Solo las de juegos que están en el catálogo (para tener su portada y comparar con su clave) y más baratas que la clave más barata.
// Uso: node scripts/cuentas.mjs
import fs from "node:fs";

const MONEDAS = {
  eur: { precios: "precios", feeds: [["k4g", "feeds/k4g-cuentas-eur.json"], ["kinguin", "feeds/kinguin-cuentas.json"], ["g2a", "feeds/g2a-cuentas.json"], ["driffle", "feeds/driffle-cuentas.json"]] },
  gbp: { precios: "precios-uk", feeds: [["k4g", "feeds/k4g-cuentas-gbp.json"]] },
  usd: { precios: "precios-us", feeds: [["k4g", "feeds/k4g-cuentas-usd.json"]] },
};
const MAX = 3000;   // juegos con cuenta por archivo (los más populares): que la página no cargue de más
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[™®©]/g, "").replace(/&/g, " and ")
  .replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, " ").replace(/\b(the|standard edition|edition|pc|game)\b/g, " ").replace(/\s+/g, " ").trim();
const leer = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };

function catalogo(base) {
  const d = leer(base + ".json"); if (!d) return null;
  const juegos = [...(d.juegos || [])];
  for (const p of d.partes || []) { const x = leer(p); if (x) juegos.push(...(x.juegos || [])); }
  return juegos;
}

for (const [mon, cfg] of Object.entries(MONEDAS)) {
  const juegos = catalogo(cfg.precios);
  if (!juegos) { console.log(`Cuentas ${mon}: sin ${cfg.precios}.json`); continue; }
  const porNombre = new Map();
  for (const j of juegos) {
    if (!j || !j.titulo || (j.tipo && !["juego", "edicion", "dlc"].includes(j.tipo)) || j.sorpresa) continue;
    const k = norm(j.titulo); if (k && !porNombre.has(k)) porNombre.set(k, j);
  }
  const grupos = new Map(); let leidas = 0, sinJuego = 0;
  for (const [tienda, archivo] of cfg.feeds) {
    const filas = leer(archivo) || [];
    for (const f of filas) {
      leidas++;
      const j = porNombre.get(norm(f.n)); if (!j) { sinJuego++; continue; }
      const k = j.id + "|" + f.pl;
      if (!grupos.has(k)) grupos.set(k, { j, pl: f.pl, o: [] });
      const g = grupos.get(k), ya = g.o.find((x) => x[0] === tienda);
      if (!ya) g.o.push([tienda, Math.round(f.p * 100) / 100, f.u, f.d || ""]);
      else if (f.p < ya[1]) { ya[1] = Math.round(f.p * 100) / 100; ya[2] = f.u; ya[3] = f.d || ""; }
    }
  }
  const out = [];
  for (const g of grupos.values()) {
    g.o.sort((a, b) => a[1] - b[1]);
    // La clave más barata del mismo juego y plataforma (digital, nueva, en stock), para el «Clave desde X»
    const claves = (g.j.ofertas || []).filter((o) => o.plataforma === g.pl && (o.formato || "digital") === "digital" && (o.estado || "nuevo") === "nuevo" && o.stock !== false && !o.sorpresa)
      .sort((a, b) => (a.precio + (a.envio || 0)) - (b.precio + (b.envio || 0)));
    const cl = claves[0];
    if (cl && g.o[0][1] >= cl.precio + (cl.envio || 0)) continue;   // la cuenta no sale más barata que la clave: no tiene sentido
    out.push({ id: g.j.id, t: g.j.titulo, img: g.j.img || "", cov: g.j.cov || "", pop: +g.j.pop || 99999, pvp: +g.j.pvp || 0, pl: g.pl,
      cl: cl ? [Math.round((cl.precio + (cl.envio || 0)) * 100) / 100, cl.tienda] : null, o: g.o,
      // Las 5 claves más baratas (una por tienda) para enseñarlas debajo de las cuentas: [tienda, precio, enlace]
      k: claves.filter((o, i, a) => o.url && a.findIndex((x) => x.tienda === o.tienda) === i).slice(0, 5).map((o) => [o.tienda, Math.round((o.precio + (o.envio || 0)) * 100) / 100, o.url]) });
  }
  out.sort((a, b) => a.pop - b.pop || a.o[0][1] - b.o[0][1]);
  const lista = out.slice(0, MAX);
  fs.mkdirSync("data", { recursive: true });
  fs.writeFileSync(`data/cuentas-${mon}.json`, JSON.stringify({ actualizado: new Date().toISOString(), total: out.length, ofertas: lista.reduce((s, x) => s + x.o.length, 0), cuentas: lista }));
  console.log(`Cuentas ${mon}: ${leidas} leídas, ${sinJuego} sin juego en el catálogo, ${out.length} juegos con cuenta más barata que la clave (guardados ${lista.length})`);
}
