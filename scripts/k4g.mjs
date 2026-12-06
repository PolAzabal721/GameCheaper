// K4G por Awin (feeds/k4g-eur.json, k4g-gbp.json, k4g-usd.json; los saca scripts/k4g_awin.py del feed AWIN_K4G_FEED).
// Cada país pasa las regiones que valen allí y cómo se llaman en la web: { Global: "Global", Europe: "Europa", Spain: "España" }.
// Sin cuentas (ya las quita el .py). Claves, regalos de Steam, DLC, programas, suscripciones y tarjetas de juegos.
const TIPO = { clave: "juego", regalo: "juego", dlc: "dlc", programa: "software", suscripcion: "tarjeta", tarjeta: "tarjeta" };
const RUIDO = /\s+(?:(?:RU\/CIS|CIS|Latam|LATAM|EU|Europe|EMEA|Global|Worldwide|US|USA|UK|North America|NA|ROW)\s+)?(?:Steam|Xbox(?: One)?(?: \/ Series X\|S)?(?: Series X\|S)?|Xbox Live|Nintendo Switch(?: 2)?|EA App|Origin|Uplay|Ubisoft Connect|GOG(?:\.com)?|Epic Games|Battle\.net|Rockstar(?: Games)?|Microsoft Store|Windows(?: 10| 11)?|PSN|PlayStation Network)?\s*(?:CD\s*)?(?:Key|Gift)$/i;
const html2txt = (s) => String(s).replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

// Lo que no sirve a quien compra en ese país (vale para K4G y Difmark, que comparten este formato):
//  - juegos solo en un idioma que no es el inglés ni el del país («PL Language Only», «(DE Only)»…)
//  - claves al azar («Random 5 Keys», «Try to Get … - Random 1»): se quedan en todos los países, marcadas como claves sorpresa (sorpresa: true)
//  - monedas de juegos de revendedores (oro, plata, ISK, chapas…): van contra las normas del juego y pueden banear la cuenta
//  - tarjetas con saldo en una moneda que no es la del país (en España, Alemania… solo euros; Reino Unido, libras; EE. UU. y Latinoamérica, dólares)
const IDIOMA_PAIS = { Spain: "ES", Germany: "DE", Austria: "DE", France: "FR", Belgium: "FR", Italy: "IT", Portugal: "PT", Netherlands: "NL", Mexico: "ES", Argentina: "ES", Chile: "ES", Colombia: "ES", Peru: "ES", LATAM: "ES", "Latin America": "ES", Brazil: "PT" };
const IDIOMAS = { EN: "EN", ENG: "EN", ENGLISH: "EN", ES: "ES", ESP: "ES", SPA: "ES", SPANISH: "ES", DE: "DE", GER: "DE", GERMAN: "DE", FR: "FR", FRENCH: "FR", IT: "IT", ITALIAN: "IT", PT: "PT", PORTUGUESE: "PT", NL: "NL", DUTCH: "NL", PL: "PL", POLISH: "PL", RU: "RU", RUSSIAN: "RU", CZ: "CZ", CZECH: "CZ", TR: "TR", TURKISH: "TR", CN: "CN", CHINESE: "CN", JP: "JP", JAPANESE: "JP", KR: "KR", KOREAN: "KR", HU: "HU", HUNGARIAN: "HU" };
const SOLO_IDIOMA = /(?:^|[\s(\[])((?:[A-Z]{2,3}\s*[\/,]\s*)*[A-Z]{2,3})\)?\s*(?:Language\s*|Lang\s*)?(?:Only|ONLY)\b|\b(English|Spanish|German|French|Italian|Portuguese|Dutch|Polish|Russian|Czech|Turkish|Chinese|Japanese|Korean|Hungarian)\s+(?:Language\s+)?Only\b/i;
const AZAR = /^try to get\b|\brandom\s+(?:\d+\s+)?(?:(?:ultimate|vip|premium|gold|steam|elite)\s+)?(?:\d+\s+)?keys?\b|^random\s+(?:gold|vip|premium|ultimate|elite)?\s*\d+$|\s-\s*random(?:\s+[a-z]+)*\s+\d+$/i;
const REVENTA = /\s-\s*(?:-\s*)?(?:MMOPIXEL|BillStore|Morin Khur|Albion (?:Asia|Americas|Europe))\b|\b(?:ISK|Caps|Souls|Silver|Stubs|Kinah|Adena|Mesos|Zeny)\s+\d+(?:[.,]\d+)?\s*[kKmMbB]\b/;
const MONEDA_FUERA_VIEJA = /\b\d+(?:[.,]\d+)?\s*(TRY|PLN|INR|IDR|PHP|ZAR|AUD|CAD|NZD|SEK|NOK|DKK|CZK|HUF|RON|CHF|JPY|KRW|CNY|HKD|SGD|MYR|THB|AED|SAR|KZT|UAH|RUB|VND|NGN|EGP|MXN|BRL|ARS|CLP|COP|PEN)\b/;
const MONEDA_LATAM = { MXN: "Mexico", BRL: "Brazil", ARS: "Argentina", CLP: "Chile", COP: "Colombia", PEN: "Peru" };
// Moneda de cada país (por las zonas que acepta): Reino Unido libras; EE. UU. y Latinoamérica dólares (y la moneda del país en sus páginas); el resto euros
const MONEDA_TARJETA = /(?:\b(EUR|USD|GBP|TRY|PLN|INR|IDR|PHP|ZAR|AUD|CAD|NZD|SEK|NOK|DKK|CZK|HUF|RON|CHF|JPY|KRW|CNY|HKD|SGD|MYR|THB|AED|SAR|KZT|UAH|RUB|VND|NGN|EGP|MXN|BRL|ARS|CLP|COP|PEN)\b|(€)|(£)|(US\$|\$))/;
function monedasPais(zonas) {
  const z = Object.keys(zonas);
  if (z.includes("United Kingdom")) return new Set(["GBP"]);
  if (z.some((x) => /United States|North America|Americas|LATAM|Latin America/.test(x))) return new Set(["USD", ...z.map((x) => ({ Mexico: "MXN", Brazil: "BRL", Argentina: "ARS", Chile: "CLP", Colombia: "COP", Peru: "PEN" })[x]).filter(Boolean)]);
  return new Set(["EUR"]);
}
export function k4gVale(nombre, tipo, zonas, sorpresa = true) {
  const m = SOLO_IDIOMA.exec(nombre);
  if (m) {
    const ls = (m[1] || m[2]).split(/\s*[\/,]\s*/).map((x) => IDIOMAS[x.toUpperCase()]);
    const ok = new Set(["EN", ...Object.keys(zonas).map((z) => IDIOMA_PAIS[z]).filter(Boolean)]);
    if (ls.every(Boolean) && !ls.some((l) => ok.has(l))) return false;   // solo cuenta si todo son idiomas («THE ONLY», «CAN ONLY» no)
  }
  if (AZAR.test(nombre) && !sorpresa) return false;
  if (tipo === "tarjeta") {
    if (REVENTA.test(nombre)) return false;
    const c = MONEDA_TARJETA.exec(nombre);   // tarjeta con saldo en otra moneda: no sale en este país (en España, solo las de euros)
    if (c) { const mon = c[1] || (c[2] ? "EUR" : c[3] ? "GBP" : "USD"); if (!monedasPais(zonas).has(mon)) return false; }
  }
  return true;
}

export function k4gFilas(filas, zonas, { sorpresa = true } = {}) {
  const out = [];
  for (const f of filas || []) {
    const zona = zonas[f.reg]; if (!zona || !(f.p > 0)) continue;
    const tipo = TIPO[f.t]; if (!tipo) continue;
    if (!k4gVale(html2txt(f.n), tipo, zonas, sorpresa)) continue;
    let nombre = html2txt(f.n).replace(/[™®©]/g, "").replace(RUIDO, "").replace(/\s+/g, " ").trim();
    if (tipo !== "tarjeta" && f.ed && !/^(standard|edititon)$/i.test(f.ed) && !nombre.toLowerCase().includes(f.ed.toLowerCase())) nombre += " " + f.ed + " Edition";
    if (!nombre) continue;
    const drm = f.drm || (f.plat === "PC" ? "PC" : f.plat);
    const que = f.t === "regalo" ? `Regalo ${drm}` : tipo === "tarjeta" ? "Código digital" : `Clave ${drm}`;
    out.push({ nombre, tipo, plataforma: tipo === "tarjeta" ? "Tarjeta regalo" : f.plat, precio: f.p, regular: f.r > f.p ? f.r : undefined,
      condicion: `${que} · ${zona}`, url: f.u, img: f.img, ...(sorpresa && AZAR.test(html2txt(f.n)) ? { sorpresa: true } : {}) });
  }
  return out;
}
