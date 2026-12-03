// K4G por Awin (feeds/k4g-eur.json, k4g-gbp.json, k4g-usd.json; los saca scripts/k4g_awin.py del feed AWIN_K4G_FEED).
// Cada país pasa las regiones que valen allí y cómo se llaman en la web: { Global: "Global", Europe: "Europa", Spain: "España" }.
// Sin cuentas (ya las quita el .py). Claves, regalos de Steam, DLC, programas, suscripciones y tarjetas de juegos.
const TIPO = { clave: "juego", regalo: "juego", dlc: "dlc", programa: "software", suscripcion: "tarjeta", tarjeta: "tarjeta" };
const RUIDO = /\s+(?:(?:RU\/CIS|CIS|Latam|LATAM|EU|Europe|EMEA|Global|Worldwide|US|USA|UK|North America|NA|ROW)\s+)?(?:Steam|Xbox(?: One)?(?: \/ Series X\|S)?(?: Series X\|S)?|Xbox Live|Nintendo Switch(?: 2)?|EA App|Origin|Uplay|Ubisoft Connect|GOG(?:\.com)?|Epic Games|Battle\.net|Rockstar(?: Games)?|Microsoft Store|Windows(?: 10| 11)?|PSN|PlayStation Network)?\s*(?:CD\s*)?(?:Key|Gift)$/i;
const html2txt = (s) => String(s).replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

export function k4gFilas(filas, zonas) {
  const out = [];
  for (const f of filas || []) {
    const zona = zonas[f.reg]; if (!zona || !(f.p > 0)) continue;
    const tipo = TIPO[f.t]; if (!tipo) continue;
    let nombre = html2txt(f.n).replace(/[™®©]/g, "").replace(RUIDO, "").replace(/\s+/g, " ").trim();
    if (tipo !== "tarjeta" && f.ed && !/^(standard|edititon)$/i.test(f.ed) && !nombre.toLowerCase().includes(f.ed.toLowerCase())) nombre += " " + f.ed + " Edition";
    if (!nombre) continue;
    const drm = f.drm || (f.plat === "PC" ? "PC" : f.plat);
    const que = f.t === "regalo" ? `Regalo ${drm}` : tipo === "tarjeta" ? "Código digital" : `Clave ${drm}`;
    out.push({ nombre, tipo, plataforma: tipo === "tarjeta" ? "Tarjeta regalo" : f.plat, precio: f.p, regular: f.r > f.p ? f.r : undefined,
      condicion: `${que} · ${zona}`, url: f.u, img: f.img });
  }
  return out;
}
