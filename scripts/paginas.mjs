// Construye la web que se publica en GitHub Pages (carpeta _site):
//   - la web de siempre (index.html, legal.html, tipografías, precios, historial)
//   - una página por juego en juego/<id>/ con sus precios, para que Google la encuentre
//   - juegos/ con la lista de todos los juegos (enlaza todas las páginas) y sitemap.xml
// Uso: node scripts/paginas.mjs      (lo lanza el flujo «Publicar web»)

import { completar } from "./completar.mjs";
import { claveTarjeta } from "./tarjetas_img.mjs";
import { readFile, writeFile, mkdir, cp, rm, readdir } from "node:fs/promises";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import vm from "node:vm";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
// Logo de cada tienda (logos/<dominio>.png), para la lista de ofertas de cada ficha
let LOGOS = {};
try { LOGOS = JSON.parse(await readFile(join(RAIZ, "config", "logos.json"), "utf8")); } catch {}
const logoDe = (id) => LOGOS[id] && existsSync(join(RAIZ, "logos", LOGOS[id] + ".png")) ? LOGOS[id] : null;
const SALIDA = join(RAIZ, "_site");

// ---------- precios.json más ligero para la web (sobre todo para móviles) ----------
// Quita lo que la web no usa (fuente, hora de cada precio) y lo que vale lo de siempre (digital, nuevo, con stock,
// sin rebaja, sin envío), y acorta el principio de las direcciones repetidas: «~3…» = PREFIJOS[3] + «…».
// La web lo deshace al cargar (index.html, función expandir). Los demás programas usan el precios.json completo.
// «sc:<id>/<carpeta>/<fichero>» y «s:<id>» son las dos formas de guardar las fotos de Steam
const STEAM_IMG = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";
function imagenDe(j) {
  const v = j.img || j.cov;
  if (!v) return null;
  // Steam: la cabecera (460×215, ~70 KB) en vez de la cápsula grande (616×353, ~140 KB): se ven igual de nítidas a ese tamaño
  if (v.startsWith("sc:")) return STEAM_IMG + (/\/capsule_616x353\.jpg/.test(v) ? v.slice(3).split("/")[0] + "/header.jpg" : v.slice(3));
  if (v.startsWith("s:")) return STEAM_IMG + v.slice(2) + "/header.jpg";
  // Microsoft: pedida ya en JPG y al tamaño que se ve (algunas vienen en PNG enormes)
  if (/^https:\/\/store-images\.s-microsoft\.com\//.test(v)) { try { const x = new URL(v); x.searchParams.set("w", "460"); x.searchParams.set("q", "75"); x.searchParams.set("format", "jpg"); return x.toString(); } catch { return v; } }
  return /^https:\/\//.test(v) ? v : null;
}

// Tarjetas regalo sin foto: su dibujo hecho imagen (scripts/tarjetas_img.mjs → fotos.mjs → img.pillaojuegos.com). Solo para Google
// (datos estructurados) y al compartir el enlace: la ficha se sigue viendo igual
const TJ_IMG = new Map();
const imagenSEO = (j) => imagenDe(j) || TJ_IMG.get(j.id) || null;
const PREFIJOS = ["https://store.steampowered.com/app/", "https://www.instant-gaming.com/es/", "https://www.nintendo.com/es-es/Juegos/",
  "https://www.game.es/", "https://www.xbox.com/es-ES/games/store/p/", "https://itad.link/", "https://store.playstation.com/es-es/concept/",
  "https://www.ebay.es/itm/", "https://www.compraonline.alcampo.es/products/", "https://store-images.s-microsoft.com/image/apps.",
  "https://www.nintendo.com/eu/media/images/10_share_images/games_15/", "https://www.nintendo.com/eu/media/images/11_square_images/games_18/",
  "https://www.nintendo.com/eu/media/images/assets/nintendo_switch_games/", "https://www.nintendo.com/eu/media/images/assets/nintendo_switch_2_games/",
  "https://assets.nintendo.eu/image/private/f_auto,q_auto,w_500/", "https://media.game.es/", "https://store.playstation.com/es-es/product/",
  "https://www.xbox.com/es-ES/games/", "https://img.pillaojuegos.com/"];   // al final, siempre: el número de cada uno va en los datos
function comprimir(datos) {
  const corta = (u) => {
    if (typeof u !== "string") return u;
    let mejor = -1;
    PREFIJOS.forEach((p, i) => { if (u.startsWith(p) && (mejor < 0 || p.length > PREFIJOS[mejor].length)) mejor = i; });
    return mejor < 0 ? u : "~" + mejor.toString(36) + u.slice(PREFIJOS[mejor].length);
  };
  const juegos = datos.juegos.map(({ revisado, ...j }) => {
    const r = { ...j };
    if (revisado?.length) r.revisado = revisado;
    if (r.img) r.img = corta(r.img);
    if (r.cov) r.cov = corta(r.cov === r.img ? r.cov : r.cov);
    if (j.cov && j.cov === j.img) r.cov = 1; // la misma imagen: no se repite
    r.ofertas = j.ofertas.map(({ fuente, t, ...o }) => {
      const x = { ...o };
      if (x.formato === "digital") delete x.formato;
      if (x.estado === "nuevo") delete x.estado;
      if (x.stock !== false) delete x.stock;
      if (!(x.regular > x.precio + 0.001)) delete x.regular;
      if (!x.envio) delete x.envio;
      // el código de afiliado de Instant Gaming lo vuelve a poner la web
      x.url = corta(String(x.url || "").replace(/\?igr=gamer-681806$/, ""));
      return x;
    });
    return r;
  });
  return { ...datos, paginas: true, prefijos: PREFIJOS, juegos };
}
const SITIO = (process.env.SITIO_URL || "https://pillaojuegos.com/").replace(/\/?$/, "/");

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Moneda de las páginas que se están generando: euros (España) o dólares (Latinoamérica, en /latam/)
// Países de Latinoamérica con página propia (/mx/, /ar/…): misma base que /latam/ pero con la moneda local y solo las ofertas que valen allí
const PAISES_PAG = [
  { id: "mx", iso: "MX", nombre: "México", cod: "MXN", sim: "MX$", loc: "es-MX", lang: "es-MX", mon: "pesos mexicanos" },
  { id: "ar", iso: "AR", nombre: "Argentina", cod: "ARS", sim: "AR$", loc: "es-AR", lang: "es-AR", mon: "pesos argentinos" },
  { id: "br", iso: "BR", nombre: "Brasil", cod: "BRL", sim: "R$", loc: "pt-BR", lang: "pt-BR", mon: "reales" },
  { id: "cl", iso: "CL", nombre: "Chile", cod: "CLP", sim: "CL$", loc: "es-CL", lang: "es-CL", mon: "pesos chilenos" },
  { id: "co", iso: "CO", nombre: "Colombia", cod: "COP", sim: "COL$", loc: "es-CO", lang: "es-CO", mon: "pesos colombianos" },
  { id: "pe", iso: "PE", nombre: "Perú", cod: "PEN", sim: "S/", loc: "es-PE", lang: "es-PE", mon: "soles" },
  { id: "ve", iso: "VE", nombre: "Venezuela", cod: "VES", sim: "Bs.", loc: "es-VE", lang: "es-VE", mon: "bolívares" },
  { id: "py", iso: "PY", nombre: "Paraguay", cod: "PYG", sim: "₲", loc: "es-PY", lang: "es-PY", mon: "guaraníes" },
];
const PAG_POR_COD = Object.fromEntries(PAISES_PAG.map((p) => [p.cod, p]));
const SIM = () => MONEDA === "GBP" ? "£" : PAG_POR_COD[MONEDA] ? PAG_POR_COD[MONEDA].sim : "US$";
const NOMMON = () => MONEDA === "EUR" ? "en euros" : MONEDA === "GBP" ? "en libras" : PAG_POR_COD[MONEDA] ? "en " + PAG_POR_COD[MONEDA].mon : "en dólares";
const FMT = (n, sep) => { const pg = PAG_POR_COD[MONEDA]; const dec = pg && n >= 100 ? 0 : 2; return (MONEDA === "GBP" ? "£" : SIM() + sep) + new Intl.NumberFormat(pg ? pg.loc : MONEDA === "GBP" ? "en-GB" : "es-MX", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n); };
let GUIAS = [], GUIA_DE = new Map();   // guías de compra del país que se genera: [{base, eds, …}] y id de cada edición → id de su guía
let RANK_TOP = [];   // las 5 tiendas más baratas del país (desplegable de la portada)
let TJ_OK = new Set();   // marcas con página de tarjetas regalo en el país que se está generando (para enlazarlas)
let MONEDA = "EUR", PRE = "", RUTAS_OK = null, NREG = "Latinoamérica", EN_REGION = false;   // NREG: nombre de la región en dólares que se está generando   // PRE: "" o "latam/" (páginas de Latinoamérica)
// Textos de las páginas de chollos en Latinoamérica: sin España y con los precios en dólares
const LAT_TXT = (t) => !EN_REGION ? t : String(t).replace(/>5€</g, MONEDA !== "EUR" ? ">5" + SIM() + "<" : ">5€<").replace(/(\d+) €/g, MONEDA !== "EUR" ? SIM() + " $1" : "$1 €").replace(/ válidas en España/g, "").replace(/ que se (pueden )?activan? en España/g, " que valen en " + NREG)
  .replace(/ más de (\d+) tiendas españolas/g, " más de $1 tiendas").replace(/ (y otras )?tiendas españolas/g, " y otras tiendas").replace(/la eShop española/g, "la eShop").replace(/ de España o de Europa/g, " de tu región").replace(/ para España, Europa o de cualquier región/g, " para " + NREG + " o de cualquier región")
  .replace(/ de España, Europa o de cualquier región/g, " de " + NREG + " o de cualquier región").replace(/ en España/g, " en " + NREG).replace(/ en euros/g, MONEDA !== "EUR" ? " " + NOMMON() : " en euros");
const eur = (n) => MONEDA !== "EUR" ? FMT(n, " ") : new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(n);
const total = (o) => o.precio + (o.envio || 0);
const AFILIADAS = { instantgaming: 1, yuplay: 1, g2a: 1, gamivo: 1 };
const TIPO = { dlc: "DLC", edicion: "Edición especial", tarjeta: "Tarjeta regalo", software: "Software", skins: "Skin", otros: "Otros" };

// Política de seguridad (CSP): el navegador solo ejecuta los scripts de Pillao (por su huella exacta),
// solo se conecta con la propia web y con el buscador, y no deja que otra web meta Pillao dentro ni envíe formularios fuera.
// ---------- Páginas de cada país en su idioma (para Google) ----------
// Se usa el mismo traductor que la web (idiomas.js): así las páginas de /de/, /fr/, /pt/, /it/, /be/, /nl/, /us/ y /latam/ ya salen en alemán, francés,
// inglés y español de América en el HTML que lee Google, sin esperar a que el navegador las traduzca.
// CJS CD Keys: volvió a su .com el 10-dic-2026 (el .net sigue valiendo); los precios guardados con .net salen ya con .com
const cjsNet = (t) => t.replaceAll("//www.cjs-cdkeys.net/", "//www.cjs-cdkeys.com/");
let TRADUCIR = null;
let FAQ_ES = [];   // preguntas frecuentes de la portada (para /ai/faq.json)
async function cargarTraductor() {
  if (TRADUCIR) return TRADUCIR;
  const ctx = { window: {}, document: { getElementById: () => ({}), readyState: "complete", addEventListener() {} }, navigator: { userAgent: "", languages: [] }, location: { pathname: "/" }, localStorage: { getItem: () => null }, WeakMap, Set, Map, console };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(await readFile(join(RAIZ, "idiomas.js"), "utf8"), ctx);
  const base = ctx.PILLAO_TRADUCIR;
  // Precios en dólares («US$ 19.79»): el diccionario tiene las frases con euros; se traducen como «19,79 €» y se vuelve a poner US$
  TRADUCIR = (t, l) => {
    // Igual con las libras («£19.79», Reino Unido)
    const sim = /US\$\s?\d/.test(t) ? "US$" : /£\s?\d/.test(t) ? "£" : null;
    if (!sim) return base(t, l);
    const x = t.replace(/(?:US\$|£)\s?(\d+)(?:\.(\d{2}))?/g, (m, e, c) => e + (c ? "," + c : "") + " €");
    const v = base(x, l);
    return v === x ? t : v.replace(/€\s?(\d+)(?:[.,](\d{2}))?|(\d+)(?:[.,](\d{2}))?\s?€/g, (m, a, b, c, d) => sim + (a || c) + ((b || d) ? "." + (b || d) : ""));
  };
  return TRADUCIR;
}
const DESC = (t) => t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
const ESC = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ESCA = (t) => ESC(t).replace(/"/g, "&quot;");
const ETIQUETA = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
// Lo que no se traduce: scripts, estilos, dibujos, código y los nombres de juegos y tiendas (data-no-trad)
const SALTAR = /^<(script|style|svg|code)\b/i;
function traducirHtml(html, lang, tr, fuera) {
  let out = "", ult = 0, saltar = null;
  const texto = (t) => {
    if (saltar || !/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(t)) return t;
    const d = DESC(t), v = tr(d, lang);
    if (v === d && fuera && /\b(el|la|los|las|de|del|en|con|para|por|más|precio|juegos?|tiendas?|ofertas?|ahora|ver|ir)\b/i.test(d) && d.trim().length < 200) fuera.set(d.trim(), (fuera.get(d.trim()) || 0) + 1);
    return v === d ? t : ESC(v);
  };
  const etiqueta = (tag) => {
    if (saltar) { if (new RegExp("^</" + saltar + "\\b", "i").test(tag)) saltar = null; return tag; }
    const m = tag.match(SALTAR); if (m && !/\/>$/.test(tag)) { saltar = m[1].toLowerCase(); return tag; }
    tag = tag.replace(/\b(title|alt|aria-label|placeholder)="([^"]*)"/g, (x, a, t) => { const d = DESC(t), v = tr(d, lang); return v === d ? x : `${a}="${ESCA(v)}"`; });
    if (/^<meta (?:name="description"|property="og:(?:title|description)"|name="twitter:(?:title|description)")/.test(tag))
      tag = tag.replace(/content="([^"]*)"/, (x, t) => { const d = DESC(t), v = tr(d, lang); return v === d ? x : `content="${ESCA(v)}"`; });
    return tag;
  };
  // Dentro de <script> y <style> se salta directamente hasta su cierre: su código puede llevar «<» (p. ej. «top<y»)
  // y, leído como etiquetas, se tragaba el </script> y dejaba sin traducir todo lo de después (el pie de página).
  const re = new RegExp(ETIQUETA.source, "g"); let m;
  while ((m = re.exec(html))) {
    out += texto(html.slice(ult, m.index)) + etiqueta(m[0]);
    ult = m.index + m[0].length;
    if (saltar === "script" || saltar === "style") {
      const cierre = saltar === "script" ? /<\/script/gi : /<\/style/gi; cierre.lastIndex = ult;
      const c = cierre.exec(html); if (!c) return out + html.slice(ult);
      const fin = c.index;
      out += html.slice(ult, fin); ult = fin; re.lastIndex = fin;
    }
  }
  return out + texto(html.slice(ult));
}
// Feed RSS de chollos de un país en su idioma (el texto se escribe en español y aquí se pasa al del país)
const FEED_TXT = {
  en: ["Pillao: today's video game deals ($C)", "Today's biggest video game discounts, comparing every store.", " at ", "$T drops to $P$S, $D% off. Compare its price across every store on Pillao."],
  pt: ["Pillao: ofertas de videogames de hoje ($C)", "Os maiores descontos de videogames de hoje, comparando todas as lojas.", " em ", "$T cai para $P$S, $D % a menos. Compare o preço em todas as lojas no Pillao."],
  de: ["Pillao: Videospiel-Angebote von heute ($C)", "Die größten Videospiel-Rabatte von heute im Vergleich aller Shops.", " bei ", "$T fällt auf $P$S, $D % günstiger. Vergleiche den Preis in allen Shops auf Pillao."],
  fr: ["Pillao : bons plans jeux vidéo du jour ($C)", "Les plus grosses remises jeux vidéo du jour, en comparant toutes les boutiques.", " chez ", "$T passe à $P$S, soit $D % de moins. Compare son prix dans toutes les boutiques sur Pillao."],
  it: ["Pillao: offerte di videogiochi di oggi ($C)", "I maggiori sconti sui videogiochi di oggi, confrontando tutti i negozi.", " su ", "$T scende a $P$S, il $D % in meno. Confronta il prezzo in tutti i negozi su Pillao."],
  nl: ["Pillao: gamedeals van vandaag ($C)", "De grootste gamekortingen van vandaag, met alle winkels vergeleken.", " bij ", "$T zakt naar $P$S, $D % minder. Vergelijk de prijs in alle winkels op Pillao."] };
function feedTraducido(x, lang, idioma, pais) {
  x = x.replace(/<language>[^<]*<\/language>/, `<language>${idioma}</language>`);
  const T = FEED_TXT[String(lang).slice(0, 2)]; if (!T) return x;
  const R = (s) => s.replace(/\$/g, "$$$$");   // un «$» del precio (US$) no es un hueco del reemplazo
  return x.replace(/<channel><title>[^<]*<\/title>/, `<channel><title>${T[0].replace("$C", R(pais))}</title>`)
    .replace(/<description>Las mayores rebajas de videojuegos de hoy, comparando todas las tiendas\.<\/description>/, `<description>${T[1]}</description>`)
    .replace(/<item><title>(.*?): ([^<]+?) \(−(\d+) %\)(?: en ([^<]+))?<\/title>/g, (m, t, pr, dto, s) => `<item><title>${t}: ${pr} (−${dto} %)${s ? T[2] + s : ""}</title>`)
    .replace(/<description>(.*?) baja a ([^<]+?)(?: en ([^<]+?))?, un (\d+) % menos\. Compara su precio en todas las tiendas en Pillao\.<\/description>/g,
      (m, t, pr, s, dto) => `<description>${T[3].replace("$T", R(t)).replace("$P", R(pr)).replace("$S", R(s ? T[2] + s : "")).replace("$D", dto)}</description>`);
}
async function* htmlsDe(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const r = join(dir, e.name);
    if (e.isDirectory()) yield* htmlsDe(r); else if (e.name.endsWith(".html")) yield r;
  }
}

// Preguntas frecuentes de la portada (las que se ven abajo del todo) también como datos para Google y las IA, en el idioma de la página
function faqPortada(html) {
  const sec = html.match(/<section class="faq-portada"[\s\S]*?<\/section>/); if (!sec) return { html, pares: [] };
  const limpio = (t) => DESC(t.replace(/<[^>]+>/g, "")).trim();
  const pares = [...sec[0].matchAll(/<summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p>/g)].map((m) => [limpio(m[1]), limpio(m[2])]);
  if (!pares.length || html.includes('"@type":"FAQPage"')) return { html, pares };
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: pares.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return { html: html.replace("</head>", `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script></head>`), pares };
}
// Datos estructurados (JSON-LD) en el idioma del país: la descripción que Google puede enseñar, el nombre de la página,
// las migas y las preguntas. Los nombres de juegos, tiendas y productos no se tocan.
function ldTraducido(html, lang, tr) {
  if (!lang || /^es/.test(lang) && lang !== "es-419") return html;
  const TIPOS_NOMBRE = new Set(["WebPage", "CollectionPage", "ItemList", "ListItem", "Question", "FAQPage", "Article"]);
  const andar = (x, tipo) => {
    if (Array.isArray(x)) return x.map((y) => andar(y, tipo));
    if (!x || typeof x !== "object") return x;
    const t = x["@type"] || tipo, o = {};
    for (const [k, v] of Object.entries(x)) {
      if (typeof v === "string" && (k === "description" || k === "text" || (k === "name" && TIPOS_NOMBRE.has(t) && !(t === "ListItem" && /^https?:/.test(x.item || "") && /\/juego\//.test(x.item || ""))))) o[k] = tr(v, lang);
      else o[k] = andar(v, t);
    }
    return o;
  };
  return html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, j) => {
    try { return `<script type="application/ld+json">${JSON.stringify(andar(JSON.parse(j))).replace(/</g, "\\u003c")}</script>`; } catch { return m; }
  });
}

// Comparadores de VPN y antivirus en cada país: las preguntas para Google (FAQPage) salen ya traducidas de la página,
// y en inglés los precios van con punto decimal y el euro delante ($2.16, €4.50)
function faqComparador(html, lang, tr) {
  // Los rótulos del dibujo de la cabecera (dentro del SVG, que el traductor general se salta)
  if (tr) html = html.replace(/(<svg class="vp-tunel"[^>]*aria-label=")([^"]*)(")/, (m, a, t, z) => a + ESCA(tr(DESC(t), lang)) + z)
    .replace(/(<text class="eti"[^>]*>)([^<]+)(<\/text>)/g, (m, a, t, z) => a + ESC(tr(DESC(t), lang)) + z);
  const sec = html.match(/<section class="vp-faq[\s\S]*?<\/section>/);
  if (sec) {
    const limpio = (t) => DESC(t.replace(/<[^>]+>/g, "")).trim();
    const pares = [...sec[0].matchAll(/<summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p>/g)].map((m) => [limpio(m[1]), limpio(m[2])]);
    const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: pares.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
    if (pares.length) html = html.replace(/<script type="application\/ld\+json">[^<]*"FAQPage"[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`);
  }
  if (lang === "en") {
    let out = "", ult = 0, dentro = false;
    for (const m of html.matchAll(/<\/?script\b[^>]*>/gi)) {
      const trozo = html.slice(ult, m.index);
      out += dentro ? trozo : trozo.replace(/\$(\d+),(\d{2})\b/g, "$$$1.$2").replace(/(\d+),(\d{2})\s?€/g, "€$1.$2");
      out += m[0]; dentro = !/^<\//.test(m[0]); ult = m.index + m[0].length;
    }
    const resto = html.slice(ult); html = out + (dentro ? resto : resto.replace(/\$(\d+),(\d{2})\b/g, "$$$1.$2").replace(/(\d+),(\d{2})\s?€/g, "€$1.$2"));
  }
  return html;
}
// Portada (todas las regiones): hora del último precio en el pie, enlace al RSS de chollos de esa región y fecha para Google y las IA
function geoPortada(html, pre, actualizado) {
  const d = new Date(actualizado || Date.now()), iso = d.toISOString(), feed = `${SITIO}${pre}chollos/feed.xml`;
  const txt = d.toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  // Nombre, descripción e idioma de la portada (en cada país, los suyos; ldTraducido los pasa luego a su idioma)
  const nom = (html.match(/<title>([^<]*)<\/title>/) || [])[1], des = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1], len = (html.match(/<html lang="([^"]*)"/) || [])[1];
  const web = { "@context": "https://schema.org", "@type": "WebPage", url: SITIO + pre, ...(nom ? { name: DESC(nom) } : {}), ...(des ? { description: DESC(des) } : {}), ...(len ? { inLanguage: len === "es" ? "es-ES" : len } : {}), dateModified: iso, isPartOf: { "@type": "WebSite", url: SITIO } };
  return html
    .replace('<time id="pie-act" datetime="">–</time>', `<time id="pie-act" datetime="${iso}">${txt}</time>`)
    .replace('<a href="chollos/feed.xml" id="pie-rss">', `<a href="${feed}" id="pie-rss">`)
    .replace("</head>", `<link rel="alternate" type="application/rss+xml" title="Chollos de hoy" href="${feed}"><script type="application/ld+json">${JSON.stringify(web)}</script></head>`);
}

// Minificar el JavaScript y el CSS que van dentro de las páginas (la portada lleva ~230 KB de JavaScript): menos que descargar y que leer en el móvil.
// Si esbuild no está instalado o algo falla, la página sale tal cual. Mismo código → mismo resultado (se guarda para no repetirlo en cada página).
let esb = null; try { esb = await import("esbuild"); console.log("Minificador: esbuild", esb.version); } catch (e) { console.log("::warning::Sin minificador (esbuild no se ha podido cargar):", e.message.split("\n")[0]); }
const MINI = new Map();
function minificar(html) {
  if (!esb) return html;
  const mini = (code, loader) => { if (code.length < 1500) return code; const k = loader + code; if (MINI.has(k)) return MINI.get(k);
    let r = code; try { r = esb.transformSync(code, { loader, minify: true, target: loader === "js" ? "es2018" : "chrome90", legalComments: "none" }).code.trim(); } catch (e) { console.log("Sin minificar (" + loader + "):", e.message.split("\n")[0]); }
    MINI.set(k, r); return r; };
  return html.replace(/(<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>)([\s\S]*?)(<\/script>)/g, (m, a, c, z) => a + mini(c, "js") + z)
    .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, c, z) => a + mini(c, "css") + z);
}
// Las letras (fonts/fuentes.css, ~6 KB) van dentro de la página: un archivo menos que esperar antes de pintar
let ESTILOS = null;
const FUENTES = (() => { try { return readFileSync(join(RAIZ, "fonts", "fuentes.css"), "utf8").replace(/\/\*[^*]*\*\//g, ""); } catch { return null; } })();
const OG_PAISES = new Set(["de", "fr", "it", "pt", "be", "nl", "uk", "us", "latam", "mx", "ar", "br", "cl", "co", "pe", "ve", "py"]);
const APPS = new Set();   // archivos app-*.js ya escritos
// idiomas.js y banners.js llevan «?v=<huella de su contenido>»: el navegador los guarda un año (cf_subir.mjs) y, si cambian, cambia la dirección
const verDe = (f) => { try { return createHash("sha256").update(readFileSync(join(RAIZ, f))).digest("hex").slice(0, 10); } catch { return ""; } };
const V_IDI = verDe("idiomas.js"), V_BAN = verDe("banners.js");
const conVer = (t) => t.replace(/(["'])(\/?)idiomas\.js\1/g, (m, q, b) => `${q}${b}idiomas.js${V_IDI ? "?v=" + V_IDI : ""}${q}`);
function proteger(html, buscador) {
  // Páginas sin foto propia (portadas, VPN, antivirus…): en vez del icono pequeño, la imagen grande para compartir de su país (og-<país>.jpg, scripts/og.mjs)
  if (html.includes('<meta property="og:image" content="https://pillaojuegos.com/icono-192.png">')) {
    const c = /<link rel="canonical" href="https:\/\/pillaojuegos\.com\/([a-z]+)?/.exec(html), seg = c && c[1];
    const pais = seg && OG_PAISES.has(seg) ? seg : "es";
    html = html.replace('<meta property="og:image" content="https://pillaojuegos.com/icono-192.png">', `<meta property="og:image" content="https://pillaojuegos.com/og-${pais}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:image" content="https://pillaojuegos.com/og-${pais}.jpg">`)
      .replace('<meta name="twitter:card" content="summary">', '<meta name="twitter:card" content="summary_large_image">');
  }
  if (FUENTES) html = html.replace(/<link rel="stylesheet" href="([^"]*)fonts\/fuentes\.css">/, (m, pre) => `<style>${FUENTES.replace(/url\(([a-z0-9]+\.woff2)\)/g, (x, f) => `url(${pre}fonts/${f})`)}</style>`);
  // Igual con los estilos de las páginas sueltas (paginas.css): las fichas suelen ser la primera página que se abre desde Google
  html = html.replace(/<link rel="stylesheet" href="[^"]*paginas\.css">/, () => `<style>${ESTILOS || (ESTILOS = estilos())}</style>`);
  // El código grande de la portada (~230 KB) va a un archivo aparte con su huella en el nombre (/app-<huella>.js): el navegador
  // lo guarda un año y no lo vuelve a bajar en cada visita ni al pasar de un país a otro (el HTML solo se guarda 10 minutos)
  { const k = html.indexOf("REFRESCO_MS");
    const ini = k < 0 ? -1 : html.lastIndexOf("<script>", k), fin = ini < 0 ? -1 : html.indexOf("</script>", k);
    if (ini >= 0 && fin > ini && html.indexOf("</script>", ini) === fin) {
      const code = conVer(html.slice(ini + 8, fin));
      const nombre = "app-" + createHash("sha256").update(code, "utf8").digest("hex").slice(0, 12) + ".js";
      if (!APPS.has(nombre)) {
        // Se minifica aquí, ya fuera de la página (antes de sacarlo, el minificador le cambiaba los nombres y no se encontraba REFRESCO_MS)
        let min = code; if (esb) { try { min = esb.transformSync(code, { loader: "js", minify: true, target: "es2018", legalComments: "none" }).code; } catch (e) { console.log("Sin minificar la portada:", e.message.split("\n")[0]); } }
        mkdirSync(SALIDA, { recursive: true }); writeFileSync(join(SALIDA, nombre), min); APPS.add(nombre);
      }
      // Sin «defer»: con él, la portada se pintaba antes y su JavaScript caía después, dentro de lo que Google mide como «bloqueo» (móvil de 95 a 82)
      html = html.slice(0, ini) + `<script src="/${nombre}"></script>` + html.slice(fin + 9);
      html = html.replace(/<script src="(\/?)banners\.js"><\/script>/, (m, b) => `<script src="${b}banners.js${V_BAN ? "?v=" + V_BAN : ""}"></script>`);
    }
  }
  html = conVer(minificar(html));
  const huellas = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => `'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
  const fijos = "https://shared.akamai.steamstatic.com https://cdn.akamai.steamstatic.com";
  const deLaPagina = [...new Set([...html.matchAll(/<img[^>]+src="(https:\/\/[^"/]+)/g)].map((m) => m[1]))].filter((o) => !fijos.includes(o)).join(" ");
  const csp = [
    "default-src 'self'", `script-src 'self' ${huellas.join(" ")}`.trim(), "style-src 'self' 'unsafe-inline'", `img-src 'self' data: https:${buscador ? " " + new URL(buscador).origin : ""} https://shared.akamai.steamstatic.com https://cdn.akamai.steamstatic.com https://fs-prod-cdn.nintendo-europe.com https://www.nintendo.com https://assets.nintendo.eu https://store-images.s-microsoft.com https://image.api.playstation.com https://media.game.es https://assets.isthereanydeal.com https://static.kinguin.net https://cdn.loaded.com https://sttc.gamersgate.com https://cdn.k4g.com https://www.yuplay.com https://i.gyazo.com https://cdn-cf.gamivo.com https://www.cjs-cdkeys.com https://www.cjs-cdkeys.net https://images.g2a.com https://images.todoconsolas.com https://static.voidu.com https://wl-static.voidu.com https://cdn.shopify.com https://ggpick.ams3.cdn.digitaloceanspaces.com https://static.driffle.com https://cdn.aussui.com https://store.ubisoft.com https://www.gamivo.com https://cdn.genbadigital.io https://genba.azureedge.net https://latiendadelaslicencias.com https://mrkeyshop.com https://www.keysworld.com https://keysworld.com${deLaPagina ? " " + deLaPagina : ""}`,
    "font-src 'self'", `connect-src 'self'${buscador ? " " + new URL(buscador).origin : ""}`, "object-src 'none'", "base-uri 'self'",
    "form-action 'self'", "upgrade-insecure-requests",
  ].join("; ");
  const metas = `<meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="strict-origin-when-cross-origin">`;
  return html.replace(/<meta charset="utf-8">/i, (m) => m + metas);
}

function estilos() {
  return `:root{--bg:#eef0f5;--surface:#fff;--surface-2:#f6f7fb;--ink:#141a2e;--muted:#5a6280;--line:#d9dce8;--accent:#2741d6;--tag:#ffd23f;--tag-ink:#1d1600;--good:#0e7340}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#0e1120;--surface:#161a2c;--surface-2:#1c2136;--ink:#e8ebf6;--muted:#98a0bf;--line:#2a3150;--accent:#8fa0ff;--good:#4fd18b;color-scheme:dark}}
:root[data-theme=dark]{--bg:#0e1120;--surface:#161a2c;--surface-2:#1c2136;--ink:#e8ebf6;--muted:#98a0bf;--line:#2a3150;--accent:#8fa0ff;--good:#4fd18b;color-scheme:dark}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}html{scrollbar-color:var(--line) var(--bg);scrollbar-width:thin}::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-track{background:var(--bg)}::-webkit-scrollbar-thumb{background:var(--line);border-radius:99px;border:2px solid var(--bg)}::-webkit-scrollbar-thumb:hover{background:var(--muted)}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:15px;line-height:1.5}
a{color:var(--accent)}.wrap{max-width:900px;margin:0 auto;padding:0 16px}
header{background:var(--surface);border-bottom:1px solid var(--line)}header .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;height:60px}
.logo{font-family:"Bricolage Grotesque","Arial Black",sans-serif;font-weight:800;font-size:24px;color:var(--ink);text-decoration:none;letter-spacing:-.02em}
.logo span{background:var(--tag);color:var(--tag-ink);border-radius:5px;font-size:13px;padding:1px 5px;margin-left:4px;vertical-align:4px}
main.wrap{padding:24px 16px 56px;display:flex;flex-direction:column;gap:18px}.migas{font-size:13px;color:var(--muted)}.migas a{color:var(--muted)}
.poster{position:relative;min-height:400px;display:flex;align-items:flex-end;border-radius:18px;overflow:hidden;border:1px solid var(--line);background:linear-gradient(140deg,#1b2140,#3b1d8f 50%,#0e7490);color:#fff}
.poster>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.poster:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(14,17,32,0) 15%,rgba(14,17,32,.8) 50%,rgba(14,17,32,.98) 75%)}
.poster.sin-img{min-height:0}.poster.sin-img:after{background:rgba(14,17,32,.35)}
.poster-in{position:relative;z-index:1;width:100%;padding:22px;display:flex;flex-wrap:wrap;gap:18px;align-items:flex-end;justify-content:space-between}
.poster-d{flex:1 1 380px;min-width:0}
.poster h1{color:#fff;font-size:40px;margin:0 0 10px;text-shadow:0 2px 20px rgba(0,0,0,.5)}
.tj-todas{display:inline-block;margin:0 0 12px;color:#fff;font-weight:700;font-size:15px;text-decoration:underline;text-underline-offset:3px;text-shadow:0 1px 8px rgba(0,0,0,.45)}.tj-todas:hover{color:#ffd23f}
.poster .plat,.poster .tipo{background:rgba(10,12,24,.6);border-color:transparent;color:#fff;backdrop-filter:blur(6px)}
.poster .resumen{color:#cfd5ea}.poster .resumen b{color:#fff}
.poster .etiqueta{position:relative;transform:rotate(-2deg);box-shadow:0 10px 30px rgba(0,0,0,.35);text-align:left}
@media (min-width:1280px){html{zoom:1.15;--z:1.15}}
.precio-fila{display:flex;align-items:center;gap:14px;flex-wrap:nowrap}.campana{flex:none;display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.35);color:#fff;backdrop-filter:blur(6px);transition:background .15s,transform .15s}.campana:hover{background:rgba(255,255,255,.24)}.campana:active{transform:scale(.94)}.campana svg{width:24px;height:24px}
.av-fondo{position:fixed;inset:0;z-index:50;background:rgba(10,12,24,.55);display:flex;align-items:flex-end;justify-content:center}.av-fondo[hidden]{display:none}
.av-caja{position:relative;background:var(--surface);color:var(--ink);width:100%;max-width:640px;max-height:calc(92vh / var(--z,1));overflow:auto;border-radius:18px 18px 0 0;padding:20px 18px 24px;box-shadow:0 -10px 40px rgba(0,0,0,.3)}
@media(min-width:700px){.av-fondo{align-items:center}.av-caja{border-radius:18px;padding:24px 26px}}
.av-caja h2{margin:0 40px 2px 0;font-size:22px}.av-sub{margin:0 0 14px;color:var(--muted);font-size:14px}
.av-x{position:absolute;top:14px;right:14px;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);font-size:22px;cursor:pointer}
.av-datos{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.av-datos div{background:var(--surface-2);border:1px solid var(--line);border-radius:10px;padding:10px 12px}.av-datos small{display:block;color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.05em}.av-datos b{font-size:20px}
.av-rangos{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}.av-rangos button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:6px 12px;cursor:pointer;font:inherit;font-size:13px}.av-rangos button[aria-pressed=true]{background:var(--ink);color:var(--surface)}
.av-graf svg{width:100%;height:auto;display:block}.av-graf text{fill:var(--muted);font-size:11px}.av-rej{stroke:var(--line)}.av-graf path{fill:none;stroke-width:2}.av-min{stroke:#11a35a}.av-med{stroke:#2741d6;stroke-dasharray:4 3}.av-max{stroke:#e0582a}
.av-ley{display:flex;gap:14px;font-size:12px;color:var(--muted);margin-top:4px}.av-ley span:before{content:"";display:inline-block;width:12px;height:3px;margin-right:5px;vertical-align:middle;border-radius:2px}.l-min:before{background:#11a35a}.l-med:before{background:#2741d6}.l-max:before{background:#e0582a}
.av-nota{color:var(--muted);font-size:13px;margin:8px 0 0}
.av-form{border-top:1px solid var(--line);margin-top:16px;padding-top:14px}.av-form h3{margin:0 0 10px;font-size:16px}.av-fila{display:grid;grid-template-columns:1fr 2fr;gap:10px}.av-form label{font-size:13px;color:var(--muted)}.av-form input[name=precio],.av-form input[type=email]{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:11px 12px;border:1px solid var(--line);border-radius:9px;background:var(--surface-2);color:var(--ink);font:inherit;font-size:16px}
.av-ok{display:block;margin:12px 0}.av-env{background:var(--ink);color:var(--surface);border:0;border-radius:9px;padding:12px 18px;font:inherit;font-weight:700;cursor:pointer}.av-env:disabled{opacity:.6}
.av-msg{font-size:14px;margin:10px 0 0}.av-msg.ok{color:var(--good)}.av-msg.mal{color:#d33}.campana.con{background:var(--tag);color:var(--tag-ink);border-color:var(--tag)}
.poster-dto{position:absolute;top:-12px;right:-12px;font-style:normal;background:#4fd18b;color:#06301c;font-weight:800;font-size:13px;padding:3px 8px;border-radius:7px;transform:rotate(4deg)}
@media(max-width:600px){.poster{min-height:420px}.poster h1{font-size:30px}.poster-in{padding:18px}}
.barra{flex:1 1 100%;display:grid;gap:7px;margin-top:4px}
.barra .linea{position:relative;height:10px;border-radius:99px;background:linear-gradient(90deg,#4fd18b,#ffd23f 45%,#ff4d6d)}
.barra .punto{position:absolute;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:#fff;border:4px solid #0e1120;box-shadow:0 0 0 2px #fff}
.barra .eti{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;color:#cfd5ea}.barra .eti b,.barra .eti .ya{color:#fff;font-weight:700}
.ficha{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:20px;display:flex;flex-wrap:wrap;gap:18px;justify-content:space-between;align-items:flex-start}.ficha>div:first-child{flex:1 1 380px;min-width:0}
.tabla{overflow-x:auto;border-radius:14px}
.lista-of{background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden}.lista-of ul{list-style:none;margin:0;padding:0}
.lista-of li{display:grid;grid-template-columns:32px minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:11px 16px;border-bottom:1px solid var(--line)}
.lista-of img,.lista-of .lg0{width:32px;height:32px;border-radius:8px;background:#fff;padding:3px;object-fit:contain}.lista-of .lg0{background:var(--surface-2)}
.lista-of .n{min-width:0}.lista-of .n b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lista-of .n small{display:block;color:var(--muted);font-size:12.5px}
.lista-of .p{font-family:"JetBrains Mono",ui-monospace,monospace;font-weight:700;font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap}
.lista-of .ir{font-weight:700;font-size:13px;text-decoration:none;color:var(--accent);border:1px solid var(--line);border-radius:99px;padding:6px 13px;white-space:nowrap}.lista-of .ir:hover{border-color:var(--accent)}
.lista-of li.top{background:color-mix(in srgb,var(--good) 10%,var(--surface))}.lista-of li.top .p{color:var(--good)}.lista-of li.top .ir{background:var(--accent);border-color:var(--accent);color:var(--surface)}
.lista-of .tag{font-size:11px;font-weight:800;letter-spacing:.04em;color:var(--good);margin-left:8px;vertical-align:1px}.lista-of li.ago{opacity:.55}
.lista-of details{border-top:0}.lista-of summary{list-style:none;cursor:pointer;text-align:center;padding:13px;color:var(--accent);font-weight:700}.lista-of summary::-webkit-details-marker{display:none}
.lista-of summary::after{content:" ▾"}.lista-of details[open] summary{order:2}.lista-of details[open] summary::after{content:" ▴"}.lista-of summary .a,.lista-of details[open] summary .c{display:none}.lista-of details[open] summary .a{display:inline}.lista-of details[open]>ul{border-top:1px solid var(--line)}
.lista-of>ul>li:last-child{border-bottom:0}.lista-of details>ul>li:last-child{border-bottom:0}.lista-of details[open]{display:flex;flex-direction:column}
@media(max-width:600px){.lista-of li{gap:10px;padding:11px 14px}}
h1{font-family:"Bricolage Grotesque","Arial Black",sans-serif;font-size:30px;line-height:1.1;margin:0 0 8px;letter-spacing:-.01em}
.plats{display:flex;flex-wrap:wrap;gap:6px}.plat,.tipo{font-size:12px;font-weight:600;padding:2px 8px;border-radius:5px;background:var(--surface-2);border:1px solid var(--line);color:var(--muted)}
.etiqueta{background:var(--tag);color:var(--tag-ink);border-radius:8px;padding:10px 16px;text-align:right;transform:rotate(-1.5deg);min-width:170px}
.etiqueta small{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.1em;font-weight:700;opacity:.75}
.etiqueta b{display:block;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:30px;line-height:1.1}.etiqueta span{font-size:13px;font-weight:600}
.resumen{color:var(--muted);margin:10px 0 0}.resumen b{color:var(--ink)}
table{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:14px;overflow:hidden}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--line);font-size:14px}th{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);background:var(--surface-2)}
td.p{font-family:"JetBrains Mono",ui-monospace,monospace;font-weight:700;white-space:nowrap}tr.mejor td{background:color-mix(in srgb,var(--tag) 18%,transparent)}
.agotado{color:var(--muted);font-size:12px}td a{font-weight:600;white-space:nowrap}
.cta{display:flex;flex-wrap:wrap;gap:10px}.boton{display:inline-block;background:var(--ink);color:var(--surface);padding:11px 16px;border-radius:9px;text-decoration:none;font-weight:700}
.boton.sec{background:var(--surface);color:var(--ink);border:1px solid var(--line)}
h2{font-family:"Bricolage Grotesque","Arial Black",sans-serif;font-size:20px;margin:8px 0 0}
.mas{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0}.mas a{display:inline-block;background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:5px 12px;text-decoration:none;color:var(--ink);font-size:14px}
.letras{display:flex;flex-wrap:wrap;gap:6px}.letras a{font-weight:700;text-decoration:none;padding:4px 9px;border-radius:6px;background:var(--surface);border:1px solid var(--line)}
.lista{columns:3 230px;column-gap:18px;padding:0;list-style:none;margin:0}.lista li{break-inside:avoid;padding:0}
.lista a{display:block;padding:6px 10px;border-radius:8px;color:var(--ink);text-decoration:none;font-size:14px;line-height:1.3}.lista a:hover{background:var(--surface);color:var(--accent)}
.letras{position:sticky;top:0;background:var(--bg);padding:8px 0;z-index:2}.letras a{color:var(--ink)}
h2[id^="l-"]{margin-top:22px;padding-bottom:6px;border-bottom:1px solid var(--line)}
.ir-app{background:var(--ink);color:var(--surface);padding:8px 14px;border-radius:9px;text-decoration:none;font-weight:700;font-size:14px}
.migas a{text-decoration:none}
.migas{padding-top:16px}
footer{border-top:1px solid var(--line);color:var(--muted);font-size:13px;padding:18px 0 30px}.pie2-col li.extra{display:none}.pie-chk{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}.pie-chk:checked~ul li.extra{display:block}.pie-col-mas{display:inline-flex;align-items:center;gap:5px;margin-top:12px;font-family:"Bricolage Grotesque","Arial Black",sans-serif;font-weight:800;font-size:15px;color:var(--ink);cursor:pointer;user-select:none}.pie-col-mas:hover{text-decoration:underline;text-decoration-color:var(--tag);text-decoration-thickness:2px;text-underline-offset:3px}.pie-col-mas svg{width:15px;height:15px;transition:transform .25s}.pie-col-mas .pm-n{display:none}.pie-chk:checked~.pie-col-mas .pm-m{display:none}.pie-chk:checked~.pie-col-mas .pm-n{display:inline}.pie-chk:checked~.pie-col-mas svg{transform:rotate(180deg)}.pie-chk:focus-visible~.pie-col-mas{outline:2px solid var(--tag);outline-offset:3px;border-radius:4px}.pie2-legal{align-items:center}.pie-sep{width:1px;height:16px;background:var(--line)}.pie-redes{display:inline-flex;gap:6px;align-items:center}.pie-redes a{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;color:var(--muted);border:1px solid var(--line)}.pie-redes a:hover{color:var(--ink);border-color:var(--ink)}.pie-redes svg{width:13px;height:13px}footer.pie2{background:var(--surface);color:var(--muted);padding:0}.pie2-in{padding-block:32px 28px}.pie2-marca{display:flex;align-items:center;gap:14px;padding-bottom:24px;border-bottom:1px solid var(--line)}.pie2-logo{width:44px;height:44px;border-radius:12px;background:var(--tag);color:var(--tag-ink);display:grid;place-items:center;font:900 28px/1 "Arial Black",sans-serif;flex-shrink:0}.pie2-marca p{margin:0;font-size:14px;line-height:1.45;max-width:46ch}.pie2-marca p b{display:block;color:var(--ink);font-family:"Bricolage Grotesque","Arial Black",sans-serif;font-weight:800;font-size:19px;margin-bottom:2px}.pie2-redes{margin-left:auto;display:flex;gap:10px;flex-shrink:0}.pie2-red{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink)!important;font-weight:700;font-size:14px;text-decoration:none}.pie2-red svg{width:18px;height:18px}.pie2-red:hover{border-color:var(--tag)}.pie2-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px 24px;padding:26px 0}.pie2-col h3{margin:0 0 12px;font-family:"Bricolage Grotesque","Arial Black",sans-serif;font-weight:800;font-size:16.5px;color:var(--ink)}.pie2-col ul{list-style:none;margin:0;padding:0;display:grid;gap:9px}.pie2-col a{color:var(--muted);text-decoration:none;font-size:14.5px;line-height:1.3}.pie2-col a:hover{color:var(--ink);text-decoration:underline;text-decoration-color:var(--tag);text-decoration-thickness:2px;text-underline-offset:3px}.pie2-bajo{border-top:1px solid var(--line);padding-top:20px;display:grid;gap:12px;font-size:13px;line-height:1.5}.pie2-bajo p{margin:0}.pie2-legal{display:flex;flex-wrap:wrap;gap:6px 18px}.pie2-legal a{color:var(--ink);font-weight:600;text-decoration:none}.pie2-legal a:hover{text-decoration:underline}.pie2-firma{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px}@media(max-width:700px){.pie2-marca{flex-wrap:wrap}.pie2-redes{margin-left:0;width:100%}.pie2-red{flex:1;justify-content:center}.pie2-cols{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 18px}.pie2-firma{flex-direction:column}}footer nav{display:flex;flex-wrap:wrap;gap:14px;margin-top:8px}footer a{color:var(--muted)}
.hero{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:22px}.hero h1{font-size:34px}
.gd-hero{position:relative;border-radius:20px;overflow:hidden;min-height:360px;display:flex;align-items:flex-end;background:linear-gradient(135deg,#1b1446,#0f2a45);color:#fff}.gd-hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.gd-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0e112022 0%,#0e1120b0 50%,#0e1120f2 100%)}
.gd-hin{position:relative;z-index:1;padding:24px;width:100%;display:flex;justify-content:space-between;align-items:flex-end;gap:18px;flex-wrap:wrap}.gd-hin h1{color:#fff;font-size:clamp(28px,4.6vw,44px);line-height:1.08;margin:8px 0;max-width:620px;text-wrap:balance}.gd-hin p{margin:0;color:#d5daf0;max-width:560px}
.gd-b{display:inline-block;background:#0009;border-radius:6px;padding:2px 8px;font-size:13px;font-weight:700}.gd-tag{background:var(--tag);color:var(--tag-ink);border-radius:12px;padding:12px 16px;transform:rotate(-2deg);box-shadow:0 10px 30px #0008}.gd-tag small{display:block;font-weight:700;font-size:13px}.gd-tag b{font:800 30px ui-monospace,monospace;white-space:nowrap}.gd-tag span{display:block;font-size:13px;font-weight:600}
.gd-eds{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}.gd-ed{background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}.gd-ed>img{width:100%;height:auto;aspect-ratio:460/215;object-fit:cover;background:var(--surface-2)}.gd-in{padding:14px;display:flex;flex-direction:column;gap:10px;flex:1}.gd-in h3{margin:0;font-size:20px}.gd-in h3 a{color:inherit;text-decoration:none}
.gd-in ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}.gd-in li{display:grid;grid-template-columns:88px minmax(0,1fr) auto;align-items:center;gap:10px;background:var(--surface-2);border-radius:10px;padding:9px 12px}.gd-in li.top{background:var(--tag);color:var(--tag-ink)}.gd-in li.top small{color:#5b4b00}.gd-in .pl{font-weight:700;font-size:14px}.gd-in .st small{display:block;color:var(--muted);font-size:13px}.gd-in li b{font:700 18px ui-monospace,monospace;white-space:nowrap}.gd-in li.no{grid-template-columns:88px 1fr;color:var(--muted);font-size:14px}.gd-ir{margin-top:auto;font-weight:700}
.gd-eds.una{grid-template-columns:1fr}.gd-eds.una .gd-ed{flex-direction:row}.gd-eds.una .gd-ed>img{width:42%;aspect-ratio:auto;align-self:stretch}@media(max-width:640px){.gd-eds.una .gd-ed{flex-direction:column}.gd-eds.una .gd-ed>img{width:100%;aspect-ratio:460/215}}
.gd-duo{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px}.gd-duo h2{margin:0 0 6px}.gd-duo ul{margin:0;padding-left:20px}.gd-aviso{display:flex;align-items:center;justify-content:space-between;gap:14px;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;flex-wrap:wrap}.gd-aviso p{margin:2px 0 0;color:var(--muted)}.gd-aviso a{background:var(--ink);color:var(--surface);border-radius:10px;padding:10px 14px;font-weight:700;text-decoration:none}
.gd-banner{display:flex;align-items:center;gap:12px;margin:0 0 12px;background:linear-gradient(90deg,#ffd23f26,#ffd23f08);border:1px solid #ffd23f66;border-radius:14px;padding:9px 12px;color:#fff;text-decoration:none;max-width:560px}.gd-banner img{width:84px;height:auto;aspect-ratio:460/215;object-fit:cover;border-radius:8px;flex:none}.gd-banner b{display:block}.gd-banner small{color:#d5daf0}.gd-banner em{margin-left:auto;font-style:normal;color:#ffd23f;font-weight:700;white-space:nowrap}
.rank-tabla{overflow-x:auto}.rank{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:12px;font-size:15px}.rank th,.rank td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--line);white-space:nowrap}.rank th{font-size:13px;color:var(--muted)}.rank tr:last-child td{border-bottom:0}.rank td img{vertical-align:-4px;border-radius:4px}.rank a{color:inherit;font-weight:600}
.saltos{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.saltos a{background:var(--surface-2);border:1px solid var(--line);border-radius:99px;padding:6px 12px;text-decoration:none;color:var(--ink);font-weight:600;font-size:14px}
.ofertas{list-style:none;padding:0;margin:4px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.of a{display:flex;flex-direction:column;height:100%;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden;text-decoration:none;color:var(--ink)}
.of a:hover{border-color:var(--accent)}.of img,.of .sin-img{display:block;width:100%;height:auto;aspect-ratio:460/215;object-fit:cover;background:var(--surface-2)}
.of-d{display:flex;flex-direction:column;gap:4px;padding:10px 12px 12px}.of-d b{font-size:14.5px;line-height:1.25}
.of-p{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px}.of-p strong{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:20px}
.of-p s{color:var(--muted);font-size:13px}.of-p em{font-style:normal;font-weight:800;font-size:12px;background:var(--good);color:#fff;border-radius:5px;padding:1px 6px}
.of-t{font-size:12.5px;color:var(--muted)}.of-t i{display:inline-block;margin-top:3px;font-style:normal;color:var(--tag-ink);background:var(--tag);border-radius:4px;padding:0 6px;font-weight:700;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em}
.faq{display:flex;flex-direction:column;gap:8px}.faq details{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px 14px}.faq summary{font-weight:700;cursor:pointer}.faq p{margin:8px 0 0;color:var(--muted)}
.volver{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:99px;border:1px solid var(--line);background:var(--surface);color:var(--ink);text-decoration:none;font-weight:700;font-size:14px;margin:0 0 4px}
.volver:hover{border-color:var(--accent)}
.mas-ch{margin-top:26px}.saltos.otras{gap:10px 12px;margin:0 0 36px}.saltos.otras a{padding:8px 16px}
.saga-l{margin:18px 0 6px}.saga-l a{font-weight:600;color:var(--accent,inherit);text-underline-offset:3px}
.faq{margin-bottom:8px}
.respuesta{margin:18px 0 6px;padding:16px 18px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
.respuesta h2{margin:0 0 6px;font-size:18px}
.respuesta p{margin:0;line-height:1.55}
.banners{display:grid;grid-template-columns:1fr;gap:14px;margin-bottom:14px}
.ch-hero{position:relative;overflow:hidden;border-radius:22px;background:radial-gradient(120% 140% at 0% 0%,#2a1d5c 0,#141a2e 45%,#0b0e1a 100%);color:#fff;padding:34px 26px 26px;margin:6px 0 14px;isolation:isolate}
.ch-cinta{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:12px;opacity:.38;transform:rotate(-8deg) scale(1.25);z-index:-1;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 35%,#000 100%);mask-image:linear-gradient(90deg,transparent 0,#000 35%,#000 100%)}
.ch-fila{display:flex;gap:12px;width:max-content;animation:ch-va 46s linear infinite}.ch-fila.al-reves{animation-direction:reverse;animation-duration:52s;margin-left:-180px}
.ci{position:relative;flex-shrink:0;display:block}.ci img{display:block;width:170px;aspect-ratio:460/215;object-fit:cover;border-radius:10px}
.ci em{position:absolute;right:6px;bottom:6px;font-style:normal;font-weight:800;font-size:12px;background:var(--tag);color:var(--tag-ink);border-radius:6px;padding:1px 6px}
@keyframes ch-va{to{transform:translateX(-50%)}}
.ch-tx{position:relative;max-width:560px;opacity:0;transform:translateY(14px);transition:opacity .6s,transform .6s cubic-bezier(.2,.7,.2,1)}.ch-tx.ver{opacity:1;transform:none}
.ch-tx h1{font-family:"Bricolage Grotesque","Arial Black",sans-serif;font-size:46px;line-height:1;letter-spacing:-.02em;margin:6px 0 10px;color:#fff}
.ch-tx .resumen{color:#c9cee6;margin:0 0 18px}
.ch-vivo{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#bff5d4;background:rgba(79,209,139,.14);border:1px solid rgba(79,209,139,.35);border-radius:99px;padding:4px 11px;margin:0}
.ch-vivo i{width:8px;height:8px;border-radius:50%;background:#4fd18b;box-shadow:0 0 0 0 rgba(79,209,139,.7);animation:ch-late 1.8s infinite}
@keyframes ch-late{70%{box-shadow:0 0 0 9px rgba(79,209,139,0)}100%{box-shadow:0 0 0 0 rgba(79,209,139,0)}}
.ch-datos{display:flex;gap:10px;flex-wrap:wrap}.ch-datos>span{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(6px);border-radius:14px;padding:10px 14px;font-size:13px;color:#c9cee6;display:flex;flex-direction:column}
.ch-datos b{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:24px;color:#fff;line-height:1.1}
.ch-chips{position:sticky;top:8px;z-index:5;display:flex;gap:4px;width:max-content;max-width:100%;margin:0 0 6px;padding:4px;border-radius:99px;background:var(--surface);border:1px solid var(--line);box-shadow:0 6px 18px rgba(0,0,0,.12)}
.ch-chips a{position:relative;z-index:1;padding:8px 14px;border-radius:99px;font-weight:700;font-size:14px;color:var(--ink);text-decoration:none;white-space:nowrap;transition:color .25s}.ch-chips a.si{color:#fff}
.ch-pill{position:absolute;left:0;top:4px;bottom:4px;border-radius:99px;background:var(--accent);opacity:0;transition:transform .35s cubic-bezier(.3,.8,.3,1),width .35s cubic-bezier(.3,.8,.3,1),opacity .25s}
.ch-sec{scroll-margin-top:70px}.ch-sec h2{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.ch-sec h2 small{font-size:14px;font-weight:500;color:var(--muted)}
.banner{opacity:0;transform:translateY(18px) scale(.98);transition:opacity .55s calc(var(--i,0)%4*70ms),transform .55s cubic-bezier(.2,.7,.2,1) calc(var(--i,0)%4*70ms),box-shadow .25s}
.banner.ver{opacity:1;transform:none}.banner.ver:hover{transform:translateY(-3px);box-shadow:0 16px 34px rgba(0,0,0,.26)}
.banner::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.16) 50%,transparent 60%);transform:translateX(-120%);pointer-events:none}
.banner.ver::after{animation:ch-brillo 1.1s calc(.25s + var(--i,0)%4*70ms) ease-out 1}.banner:hover::after{animation:ch-brillo .9s ease-out 1}
@keyframes ch-brillo{to{transform:translateX(120%)}}
.b-dto{position:absolute;top:14px;right:14px;z-index:2;font-weight:800;font-size:12.5px;background:var(--tag);color:var(--tag-ink);border-radius:99px;padding:3px 10px;box-shadow:0 4px 12px rgba(0,0,0,.25);transform:scale(0) rotate(-12deg);transition:transform .45s cubic-bezier(.3,1.6,.5,1) calc(.35s + var(--i,0)%4*70ms)}
.banner.ver .b-dto{transform:scale(1) rotate(-4deg)}
.b-covs img{transition:transform .6s cubic-bezier(.25,1.3,.4,1),margin .6s cubic-bezier(.25,1.3,.4,1)}
.banner:not(.ver) .b-covs img{transform:rotate(0) translateY(20px)!important;margin-left:-150px}.banner:not(.ver) .b-covs img:first-child{margin-left:0}
.banner:hover .b-covs img:nth-child(1){transform:rotate(-9deg) translateX(-14px)}.banner:hover .b-covs img:nth-child(3){transform:rotate(11deg) translateX(14px)}
.b-ir i{display:inline-block;font-style:normal;transition:transform .25s}.banner:hover .b-ir i{transform:translateX(4px)}
@media(max-width:600px){.ch-hero{padding:24px 16px 18px;border-radius:18px}.ch-tx h1{font-size:34px}.ch-datos b{font-size:19px}.ch-datos span{padding:8px 10px;font-size:12px}.ci img{width:120px}
.ch-chips{width:100%;justify-content:space-between}.ch-chips a{padding:8px 10px;font-size:13px}
.b-dto{top:auto;bottom:12px;right:10px;font-size:11px;padding:2px 8px}
.banner .b-covs{display:flex;position:absolute;top:12px;right:10px;margin:0}.banner .b-covs img{width:58px;border-width:1.5px;border-radius:6px;box-shadow:0 4px 10px rgba(0,0,0,.3)}.banner .b-covs img+img{margin-left:-40px}.banner .b-covs img:nth-child(3){display:none}
.banner:not(.ver) .b-covs img{margin-left:-58px}}
@media(prefers-reduced-motion:reduce){.ch-fila,.ch-vivo i{animation:none}.banner,.ch-tx{opacity:1;transform:none;transition:none}.banner::after{display:none}.b-dto{transform:none;transition:none}.banner:not(.ver) .b-covs img{margin-left:revert;transform:revert!important}}
.banner{position:relative;display:flex;align-items:center;gap:16px;min-height:150px;padding:22px;border-radius:18px;overflow:hidden;text-decoration:none;color:#fff;background:linear-gradient(120deg,var(--c1),var(--c2));box-shadow:0 10px 28px rgba(0,0,0,.18);transition:transform .15s}
.banner:hover{transform:translateY(-2px)}
.b-logo{flex-shrink:0;width:64px;height:64px;border-radius:16px;background:#fff;display:grid;place-items:center;box-shadow:0 4px 14px rgba(0,0,0,.2);position:relative;z-index:1}
.b-logo img{width:44px;height:44px;object-fit:contain}.b-logo svg{width:38px;height:38px;color:var(--c1)}
.b-txt{display:flex;flex-direction:column;gap:4px;position:relative;z-index:1;flex:1;min-width:0}
.b-txt b{font-family:"Bricolage Grotesque","Arial Black",sans-serif;font-size:26px;line-height:1.1;letter-spacing:-.01em}
.b-txt small{font-size:14px;opacity:.92}.b-ir{margin-top:8px;align-self:flex-start;background:#fff;color:#111;font-weight:800;font-size:13px;padding:6px 12px;border-radius:99px}
.b-covs{position:relative;z-index:0;display:flex;flex-shrink:0;margin-right:-6px}
.b-covs img{width:150px;aspect-ratio:460/215;object-fit:cover;border-radius:10px;box-shadow:0 8px 20px rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.85)}
.b-covs img+img{margin-left:-70px}.b-covs img:nth-child(1){transform:rotate(-5deg)}.b-covs img:nth-child(2){transform:rotate(2deg) translateY(10px)}.b-covs img:nth-child(3){transform:rotate(7deg)}
.b-num{display:none}
@media(max-width:600px){.banners{grid-template-columns:1fr 1fr;gap:10px}.banner:last-child:nth-child(odd){grid-column:1/-1}
.banner{flex-direction:column;align-items:flex-start;gap:10px;min-height:0;padding:14px;border-radius:16px}.b-covs,.b-ir,.b-cnt{display:none}
.b-logo{width:44px;height:44px;border-radius:12px}.b-logo img{width:30px;height:30px}.b-logo svg{width:26px;height:26px}
.b-txt b{font-size:17px;line-height:1.15}.b-txt small{font-size:12.5px}.b-num{display:block;font-weight:800;font-size:15px;margin-top:4px}.b-num small{display:block;font-weight:600;font-size:12.5px}}
@media(max-width:600px){.hero h1{font-size:26px}.ofertas{grid-template-columns:1fr 1fr;gap:8px}.of-p strong{font-size:17px}}
@media(max-width:600px){h1{font-size:24px}.ficha>div:first-child{flex-basis:100%}.etiqueta{align-self:flex-start}th:nth-child(3),td:nth-child(3){display:none}th,td{padding:9px 8px;font-size:13px}td a .l{display:none}}`;
}

// Recuento de visitas y clics (el mismo que el de la portada): una visita por pestaña, sin cookies.
// Lo de la pestaña se guarda en sessionStorage, que el navegador borra al cerrarla.
let BUSCADOR = "";
const contador = () => !BUSCADOR ? "" : `<script>(function(){var B=${JSON.stringify(BUSCADOR.replace(/\/$/, ""))};var px=function(r){try{new Image().src=B+r}catch(e){}};
var ya=!!navigator.webdriver||/bot|crawl|spider|headless|lighthouse|inspectiontool|preview/i.test(navigator.userAgent||"");try{ya=ya||!!sessionStorage.getItem("pillao-visita");sessionStorage.setItem("pillao-visita","1")}catch(e){}
if(!ya){var de="";try{de=document.referrer?new URL(document.referrer).hostname:""}catch(e){}if(de===location.hostname)de="";
setTimeout(function(){px("/v?p="+encodeURIComponent(location.pathname.slice(0,60))+(de?"&r="+encodeURIComponent(de):""))},1500)}
document.addEventListener("click",function(e){var a=e.target.closest?e.target.closest("a[data-t]"):null;if(a){px("/c?t="+encodeURIComponent(a.dataset.t)+"&j="+encodeURIComponent(a.dataset.j||""));pjMarca(a)}},true);function pjMarca(a){try{var j=(a.dataset.j||(location.pathname.match(/\\/juego\\/([^\\/]+)/)||[])[1]||"").toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,40);if(!j||!/^https?:/.test(a.href))return;var s=location.pathname.split("/")[1]||"",r=/^(de|fr|pt|it|be|nl|uk|us|latam|mx|ar|br|cl|co|pe|ve|py)$/.test(s)?s:"es",v="pj_"+j+"_"+r,u=new URL(a.href),h=u.hostname,k=null;if(/(^|\\.)awin1\\.com$/.test(h))k="clickref";else if(/tradedoubler\\.com$/.test(h))k="epi";else if(/(anrdoezrs|dpbolvw|jdoqocy|kqzyfj|tkqlhce)\\.(net|com)$/.test(h))k="sid";else if(/(^|\\.)ebay\\./.test(h)&&u.searchParams.has("campid")){if(!/pj_/.test(u.searchParams.get("customid")||"")){u.searchParams.set("customid",(u.searchParams.get("customid")||"juegos")+"_"+v);a.href=u.href}return}else if(/^\\/g\\/[a-z0-9]+\\/?$/i.test(u.pathname))k="subid";else if(/(sjv\\.io|pxf\\.io|ojrq\\.net)$/.test(h)||/^\\/c\\/\\d+\\/\\d+\\/\\d+/.test(u.pathname))k="subId1";if(k&&!u.searchParams.has(k)){u.searchParams.set(k,v);a.href=u.href}}catch(e){}}})();</script>`;
function plantilla({ titulo, descripcion, canonica, raiz, cuerpo, jsonld, imagen, inicio }) {
  // Imagen al compartir el enlace (WhatsApp, Telegram, X…): la del juego, o el icono de Pillao
  const og = imagen ? `<meta property="og:image" content="${esc(imagen)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(imagen)}">`
    : `<meta property="og:image" content="${SITIO}icono-192.png"><meta name="twitter:card" content="summary">`;
  return proteger(`<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title><meta name="description" content="${esc(descripcion)}"><meta name="author" content="Pillao Juegos">
<link rel="canonical" href="${canonica}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}"><meta property="og:url" content="${canonica}"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="Pillao">${og}
<link rel="icon" href="${raiz}favicon.svg" type="image/svg+xml"><link rel="alternate icon" href="${raiz}favicon.ico" sizes="any"><link rel="icon" href="${raiz}icono-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="${raiz}icono-180.png">
<script>try{var t=localStorage.getItem("pillao-tema")||sessionStorage.getItem("pillao-tema");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}</script><link rel="preload" href="${raiz}fonts/eebd10fa1eb9.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="${raiz}fonts/89ae7db39135.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${raiz}fonts/fuentes.css"><link rel="stylesheet" href="${raiz}paginas.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>` : ""}
<script>(function(){var l=null;try{l=localStorage.getItem("pillao-idioma")}catch(e){}var n=(navigator.languages&&navigator.languages[0])||navigator.language||"es-ES";if(l==="es-ES"||(!l&&/^es(-ES)?$/i.test(n)&&!/^\\/(latam|mx|ar|br|cl|co|pe|ve|py|us|de|fr|pt|it|be|nl|uk)\\//.test(location.pathname)))return;var s=document.createElement("script");s.src="/idiomas.js";document.head.appendChild(s)})()</script><script src="/aviso-ficha.js" defer></script>
</head><body><header><div class="wrap"><a class="logo" href="${inicio || raiz}">Pillao<span>${MONEDA === "EUR" ? "€" : MONEDA === "GBP" ? "£" : "$"}</span></a><a class="ir-app" href="${inicio || raiz}">Ir al comparador →</a></div></header>
<main class="wrap">${cuerpo}</main>
<footer class="pie2"><!--PIE2--><div class="wrap">Pillao compara precios de videojuegos y no vende productos. Los precios son orientativos: el válido es siempre el de cada tienda. Algunos enlaces son de afiliado: si compras tras pulsarlos, la tienda puede pagarnos una comisión, sin coste para ti.
<nav><a href="${raiz}quienes-somos/">Quiénes somos</a><a href="${raiz}legal.html#aviso-legal">Aviso legal</a><a href="${raiz}legal.html#condiciones">Condiciones de uso</a><a href="${raiz}legal.html#privacidad">Privacidad</a><a href="${raiz}legal.html#cookies">Cookies</a></nav></div><!--/PIE2--></footer>
<script>document.addEventListener("error",function(e){var t=e.target;if(!t||t.tagName!=="IMG")return;if(t.closest(".b-covs"))t.remove();else if(t.closest(".of")){var s=document.createElement("span");s.className="sin-img";t.replaceWith(s)}},true);document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a.volver");if(a&&document.referrer.indexOf(location.host)>-1&&history.length>1){e.preventDefault();history.back()}});</script>
${contador()}
</body></html>
`, BUSCADOR);
}

function enlaceOferta(o, j, tiendaPorId) {
  const IR = { "itad-playsum": "playsum", "itad-indiegalastore": "indiegala", "itad-nuuvem": "nuuvem" }[o.tienda];
  if (IR && BUSCADOR && /^https:\/\/itad\.link\//.test(o.url || "")) return BUSCADOR.replace(/\/$/, "") + "/ir/" + IR + "?u=" + encodeURIComponent(o.url);   // con nuestro código
  if (o.url) return o.url;
  const t = tiendaPorId[o.tienda];
  return t?.busqueda ? t.busqueda.replace("{q}", encodeURIComponent(j.titulo)) : null;
}

function paginaJuego(j, tiendaPorId, relacionados, actualizado, pre = "") {
  // pre: "" (España) o "latam/" (Latinoamérica: precios en dólares, mismas rutas dentro de /latam/)
  const R = pre ? "/" : "../../", INI = pre ? "/" + pre : "../../";
  // Mismas tiendas que la web enseña por defecto (de los revendedores de claves, solo Instant Gaming)
  // Manda el precio; en un empate, primero las tiendas con las que somos afiliados
  const ofs = j.ofertas.filter(() => true)
    .sort((a, b) => (b.stock - a.stock) || (Math.round(total(a) * 100) - Math.round(total(b) * 100)) || ((AFILIADAS[b.tienda] || 0) - (AFILIADAS[a.tienda] || 0)));
  if (!ofs.length) return null;
  const conStock = ofs.filter((o) => o.stock), mejor = conStock[0] || ofs[0];
  const tm = tiendaPorId[mejor.tienda]?.nombre || mejor.tienda;
  const nTiendas = new Set(ofs.map((o) => o.tienda)).size;
  const minimo = j.minimo ? Math.min(j.minimo, total(mejor)) : null;
  const plats = j.plataformas.filter((p) => p !== "Tarjeta regalo");
  const platTxt = plats.length ? ` (${plats.join(", ")})` : "";
  const fecha = new Date(actualizado).toLocaleDateString(pre ? "es-MX" : "es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
  // En Latinoamérica y EE. UU. el título dice la región: así Google la enseña a quien busca desde allí
  const titulo = `${j.titulo}: precio más barato${pre ? " en " + NREG : ""}${platTxt} | Pillao`;
  // Google corta hacia los 160 caracteres: la frase final (genérica) solo va si cabe; lo importante (precio y tienda) va antes
  const descBase = `Compara el precio de ${j.titulo} en ${nTiendas} tienda${nTiendas === 1 ? "" : "s"}. Ahora desde ${eur(total(mejor))} en ${tm}` +
    (minimo ? `; mínimo histórico ${eur(minimo)}` : "");
  const descCola = pre ? `. Claves digitales que valen en ${NREG}, ${NOMMON()} y actualizadas cada pocas horas.` : ". Precios digitales, en disco y de segunda mano actualizados cada pocas horas.";
  const descripcion = (descBase + descCola).length <= 160 ? descBase + descCola : descBase + ".";
  const canonica = `${SITIO}${pre}juego/${j.id}/`;
  // Precio mínimo y máximo para Google: de las mismas ofertas en stock que se listan (también las de segunda mano: si no, «lowPrice» quedaba por encima de alguna oferta)
  const conLD = conStock.map(total);
  // Caducidad del precio: Google pide hasta cuándo vale; se actualiza varias veces al día, damos dos días de margen
  const valeHasta = new Date(Date.parse(actualizado) + 2 * 86400000).toISOString().slice(0, 10);
  const ofertasLD = ofs.slice(0, 20).map((o) => {
    const t = tiendaPorId[o.tienda], url = enlaceOferta(o, j, tiendaPorId);
    return {
      "@type": "Offer", priceCurrency: MONEDA, price: total(o).toFixed(2), priceValidUntil: valeHasta,
      availability: o.stock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: o.estado === "usado" ? "https://schema.org/UsedCondition" : "https://schema.org/NewCondition",
      ...(url ? { url } : {}), ...(t?.nombre ? { seller: { "@type": "Organization", name: t.nombre } } : {}),
    };
  });
  const jsonld = [{
    "@context": "https://schema.org", "@type": "Product", name: j.titulo, url: canonica, description: descripcion,
    ...(imagenSEO(j) ? { image: [imagenSEO(j)] } : {}),
    ...(j.tipo === "tarjeta" && j.marca ? { brand: { "@type": "Brand", name: j.marca } } : {}),
    offers: { "@type": "AggregateOffer", priceCurrency: MONEDA, lowPrice: Math.min(...(conLD.length ? conLD : [total(mejor)])).toFixed(2),
      highPrice: Math.max(...(conLD.length ? conLD : [total(mejor)])).toFixed(2), offerCount: ofs.length, offers: ofertasLD },
  }, {
    // La fecha real de la última actualización de precios (Google y los buscadores con IA valoran saber que el dato es de hoy)
    "@context": "https://schema.org", "@type": "WebPage", url: canonica, name: titulo, dateModified: new Date(actualizado).toISOString(),
    isPartOf: { "@type": "WebSite", name: "Pillao Juegos", url: SITIO },
  }, {
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Pillao", item: SITIO + pre },
      { "@type": "ListItem", position: 2, name: "Juegos", item: SITIO + "juegos/" },
      { "@type": "ListItem", position: 3, name: j.titulo, item: canonica },
    ],
  }];
  // Lista de ofertas: logo, tienda, plataforma y formato, precio y botón; las 8 primeras a la vista y el resto en «Ver las N ofertas»
  const fila = (o) => {
    const t = tiendaPorId[o.tienda], url = enlaceOferta(o, j, tiendaPorId), lg = logoDe(o.tienda);
    const forma = o.estado === "usado" ? "2ª mano" : o.formato === "fisico" ? "En disco" : "Digital";
    return `<li class="${o === mejor ? "top" : ""}${o.stock ? "" : " ago"}">${lg ? `<img src="${R}logos/${lg}.png" alt="${esc(t?.nombre || o.tienda)}" width="32" height="32" loading="lazy">` : `<span class="lg0"></span>`}` +
      `<span class="n"><b>${esc(t?.nombre || o.tienda)}${o === mejor ? '<span class="tag">MÁS BARATO</span>' : ""}</b><small>${esc(o.plataforma || "—")} · ${forma}${o.condicion ? " · " + esc(o.condicion) : ""}${o.stock ? "" : " · Agotado"}${o.envio ? " · envío incluido" : ""}</small></span>` +
      `<span class="p">${eur(total(o))}</span>${url ? `<a class="ir" href="${esc(url)}" rel="nofollow sponsored noopener" target="_blank" data-t="${esc(o.tienda)}" data-j="${esc(j.id)}">Ir ↗</a>` : "<span></span>"}</li>`;
  };
  const VISIBLES = 8, todas40 = ofs.slice(0, 40);
  const filas = todas40.slice(0, VISIBLES).map(fila).join("");
  const resto = todas40.slice(VISIBLES).map(fila).join("");
  // La imagen del juego en grande (las de Microsoft se piden a más resolución)
  const imgPoster = (imagenDe(j) || "").replace(/(store-images\.s-microsoft\.com\/image\/[^?]+)\?w=\d+/, "$1?w=1280&q=80&format=jpg") || null;
  const dtoPoster = j.pvp && j.pvp > total(mejor) ? Math.round((1 - total(mejor) / j.pvp) * 100) : 0;
  // Termómetro: dónde está el precio de ahora entre el mínimo histórico y el precio normal
  const tope = j.pvp || Math.max(0, ...ofs.filter((o) => o.estado !== "usado").map((o) => o.regular || 0));
  // Sin mínimo guardado todavía (juego recién añadido): el más bajo que tenemos es el de ahora
  const minTermo = minimo || total(mejor);
  const termometro = tope > minTermo + 0.5
    ? `<div class="barra"><div class="linea"><span class="punto" style="left:${Math.max(0, Math.min(100, ((total(mejor) - minTermo) / (tope - minTermo)) * 100)).toFixed(1)}%"></span></div><div class="eti"><span>Mínimo <b>${eur(minTermo)}</b></span><span class="ya">Ahora ${eur(total(mejor))}</span><span>Normal <b>${eur(tope)}</b></span></div></div>`
    : "";
  const cuerpo = `${volver(INI)}
<section class="poster${imgPoster ? "" : " sin-img"}">${imgPoster ? `<img src="${esc(imgPoster)}" alt="Portada de ${esc(j.titulo)}" width="1280" height="720" fetchpriority="high">` : ""}<div class="poster-in"><div class="poster-d">${j.tipo && TIPO[j.tipo] ? `<span class="tipo">${TIPO[j.tipo]}</span> ` : ""}<h1>${esc(j.titulo)}</h1>${(() => { const g = GUIA_DE.get(j.id); return g ? `<a class="gd-banner" href="${INI}guia/${g.base.id}/">${imagenDe(g.base) ? `<img src="${esc(imagenDe(g.base))}" alt="" width="460" height="215" loading="lazy">` : ""}<span><b>Guía de compra de ${esc(g.base.titulo)}</b><small>Todas las ediciones y plataformas, comparadas</small></span><em>Ver →</em></a>` : ""; })()}${(() => { const m = tjMarca(j); return m ? `<a class="tj-todas" href="${INI}tarjetas-regalo-${m[0]}/">Ver todas las tarjetas de ${esc(m[1])} más baratas →</a>` : ""; })()}
<div class="plats">${plats.map((p) => `<span class="plat">${esc(p)}</span>`).join("")}</div>
<p class="resumen">Comparamos <b>${ofs.length} oferta${ofs.length === 1 ? "" : "s"}</b> de <b>${nTiendas} tienda${nTiendas === 1 ? "" : "s"}</b>` +
    (minimo ? ` · Mínimo histórico <b>${eur(minimo)}</b>` : "") + (j.pvp && j.pvp > total(mejor) ? ` · Precio normal <b>${eur(j.pvp)}</b>` : "") + ` · Actualizado el ${fecha}${pre ? "" : ", " + new Date(actualizado).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}</p></div>
<div class="precio-fila"><div class="etiqueta"><small>Mejor precio</small><b>${eur(total(mejor))}</b><span>${esc(tm)} · ${esc(mejor.plataforma || "")}</span>${dtoPoster >= 5 ? `<i class="poster-dto">−${dtoPoster}%</i>` : ""}</div><a class="campana" rel="nofollow" href="${INI}?aviso=${encodeURIComponent(j.id)}" data-id="${esc(j.id)}" data-titulo="${esc(j.titulo)}" data-ahora="${total(mejor).toFixed(2)}"${minimo ? ` data-min="${(+minimo).toFixed(2)}"` : ""} data-moneda="${MONEDA}" data-api="${esc(BUSCADOR)}"${EN_REGION ? "" : ' data-hist="1"'} aria-label="Ver historial y crear aviso de precio" title="Ver historial y crear aviso de precio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></a></div>${termometro}</div></section>
<div class="lista-of"><ul>${filas}</ul>${resto ? `<details><summary><span class="c">Ver las ${todas40.length} ofertas</span><span class="a">Ver menos</span></summary><ul>${resto}</ul></details>` : ""}</div>
${respuestaYPreguntas(j, conStock.length ? conStock : ofs, tiendaPorId, nTiendas, ofs.length, minimo, eur)}
${(() => { const sg = !pre && SAGAS_OK.find((o) => o.saga.test(j.titulo)); return sg ? `<p class="saga-l"><a href="${R}${sg.ruta}/">Todos los juegos de ${esc(sg.corto)} y su precio →</a></p>` : ""; })()}
${relacionados.length ? `<h2>Otros juegos</h2><ul class="mas">${relacionados.map((r) => `<li><a href="../${r.id}/">${esc(r.titulo)}</a></li>`).join("")}</ul>` : ""}`;
  return plantilla({ titulo, descripcion, canonica, raiz: R, cuerpo, jsonld, imagen: imgPoster || TJ_IMG.get(j.id) || null, inicio: INI });
}

// «Quiénes somos»: quién hace Pillao, cómo se comparan los precios y cómo se gana dinero (Google y los buscadores con IA valoran
// saber quién está detrás de una web). Cada frase en su etiqueta para que idiomas.js la traduzca entera.
function paginaQuienes(datos) {
  const nT = new Set(datos.juegos.flatMap((j) => (j.ofertas || []).map((o) => o.tienda))).size, nP = datos.juegos.length, nO = datos.juegos.reduce((s, j) => s + (j.ofertas || []).length, 0);
  const miles = (n) => n.toLocaleString("es-ES");
  const cuerpo = `${volver("../")}
<h1>Quiénes somos</h1>
<p class="resumen">Pillao es un comparador independiente de precios de videojuegos: buscamos dónde está más barato cada juego, tarjeta regalo y programa, y te llevamos a la tienda.</p>
<h2>Quién está detrás</h2>
<p><span>Pillao lo fundó y lo dirige Pol Azabal, su CEO, junto al equipo de Pillao.</span> <span>Lo hacemos en España para que comprar juegos baratos sea fácil y sin trampas.</span></p>
<p class="redes-quien"><a href="https://www.linkedin.com/in/pol-azabal-bb19a730a/" rel="me noopener" target="_blank">LinkedIn: Pol Azabal</a> · <a href="https://www.linkedin.com/company/pillaojuegos/" rel="noopener" target="_blank">LinkedIn: Pillao Juegos</a></p>
<h2>Cómo comparamos los precios</h2>
<p><span>Leemos los catálogos oficiales de ${nT} tiendas varias veces al día.</span> <span>Ahora mismo comparamos ${miles(nP)} productos y ${miles(nO)} ofertas solo en España, y además tenemos precios de Europa, Estados Unidos y Latinoamérica.</span> <span>Cada ficha dice cuándo se actualizó.</span></p>
<h2>Cómo ganamos dinero</h2>
<p><span>Algunos enlaces son de afiliado: si compras, la tienda nos paga una pequeña comisión.</span> <span>A ti te cuesta lo mismo y nunca cambia el orden: siempre sale primero el precio más barato, pague o no la tienda.</span></p>
<h2>Contacto</h2>
<p><a href="mailto:contacto@pillaojuegos.com">contacto@pillaojuegos.com</a> · <a href="https://t.me/pillaoChollos">Telegram</a> · <a href="https://www.tiktok.com/@pillao_juegos">TikTok</a></p>`;
  const jsonld = [{ "@context": "https://schema.org", "@type": "AboutPage", url: SITIO + "quienes-somos/", name: "Quiénes somos | Pillao",
    mainEntity: { "@type": "Organization", name: "Pillao", alternateName: "Pillaojuegos", url: SITIO, logo: SITIO + "icono-192.png",
      founder: { "@type": "Person", name: "Pol Azabal", jobTitle: "Fundador y CEO", url: SITIO + "quienes-somos/", sameAs: ["https://www.linkedin.com/in/pol-azabal-bb19a730a/"] }, email: "contacto@pillaojuegos.com", contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: "contacto@pillaojuegos.com", availableLanguage: ["es", "en"] }, sameAs: ["https://www.tiktok.com/@pillao_juegos", "https://t.me/pillaoChollos", "https://www.linkedin.com/company/pillaojuegos/"] } }];
  return plantilla({ titulo: "Quiénes somos | Pillao", descripcion: "Quién hace Pillao, cómo comparamos los precios de videojuegos de decenas de tiendas y cómo ganamos dinero sin que te cueste más.",
    canonica: SITIO + "quienes-somos/", raiz: "../", cuerpo, jsonld });
}

// Respuesta directa y preguntas frecuentes de cada ficha (lo que citan Google y los buscadores con IA: ChatGPT, Perplexity…), con los
// datos reales de la ficha. Cada frase va en su propia etiqueta para que idiomas.js la traduzca entera en las páginas de otros países.
function respuestaYPreguntas(j, vivas, tiendaPorId, nTiendas, nOfertas, minimo, eur) {
  const T = esc(j.titulo), nom = (o) => esc(tiendaPorId[o.tienda]?.nombre || o.tienda);
  const forma = (o) => o.estado === "usado" ? "de segunda mano" : o.formato === "fisico" ? "en disco" : "digital";
  const mejor = vivas[0]; if (!mejor) return "";
  const disco = vivas.find((o) => o.formato === "fisico" && o.estado !== "usado" && o !== mejor);
  const usado = vivas.find((o) => o.estado === "usado");
  const frases = [`Ahora mismo, el precio más barato de ${T} es ${eur(total(mejor))} en ${nom(mejor)} (${esc(mejor.plataforma || "—")}, ${forma(mejor)}).`,
    `Lo hemos comparado en ${nOfertas} oferta${nOfertas === 1 ? "" : "s"} de ${nTiendas} tienda${nTiendas === 1 ? "" : "s"}.`];
  if (j.pvp && j.pvp > total(mejor)) frases.push(`Su precio normal ronda los ${eur(j.pvp)}.`);
  if (minimo) frases.push(`El mínimo histórico que hemos visto es ${eur(minimo)}.`);
  if (disco) frases.push(`En disco, desde ${eur(total(disco))} en ${nom(disco)}.`);
  const porPlat = new Map(); vivas.forEach((o) => { const p = o.plataforma; if (p && p !== "Tarjeta regalo" && !porPlat.has(p)) porPlat.set(p, o); });
  const preguntas = porPlat.size > 1 ? [...porPlat].slice(0, 4).map(([p, o]) => [`¿Cuánto cuesta ${T} en ${esc(p)}?`, `<span>Desde ${eur(total(o))} en ${nom(o)} (${forma(o)}).</span>`]) : [];
  if (minimo) preguntas.push([`¿Cuál ha sido el precio más bajo de ${T}?`, `<span>El mínimo histórico que hemos visto es ${eur(minimo)}.</span> <span>Crea un aviso con la campana y te escribimos si baja.</span>`]);
  if (j.tipo !== "tarjeta" && j.tipo !== "software") preguntas.push([`¿Hay ${T} de segunda mano?`, usado ? `<span>Sí, desde ${eur(total(usado))} en ${nom(usado)}.</span>` : `<span>Ahora mismo no hay ofertas de segunda mano.</span>`]);
  return `<section class="respuesta"><h2>¿Dónde está más barato ${T}?</h2><p>${frases.map((f) => `<span>${f}</span>`).join(" ")}</p></section>` +
    (preguntas.length ? `\n<h2>Preguntas frecuentes</h2><div class="faq">${preguntas.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}</div>` : "");
}

function paginaLista(juegos, populares = []) {
  const letra = (t) => { const c = t.normalize("NFD").replace(/[̀-ͯ]/g, "")[0]?.toUpperCase() || "#"; return /[A-Z]/.test(c) ? c : "#"; };
  const grupos = {};
  [...juegos].sort((a, b) => a.titulo.localeCompare(b.titulo, "es")).forEach((j) => (grupos[letra(j.titulo)] ||= []).push(j));
  const letras = Object.keys(grupos).sort((a, b) => (a === "#") - (b === "#") || a.localeCompare(b));
  const cuerpo = `${volver("../")}<h1>Todos los juegos</h1>
<p class="resumen">${juegos.length.toLocaleString("es-ES")} juegos, DLC y tarjetas regalo con precios comparados. Para filtrar por plataforma, tienda o precio, usa el <a href="../">comparador</a>.</p>
${populares.length ? `<h2>Juegos populares</h2><ul class="lista">${populares.map((j) => `<li><a href="../juego/${j.id}/">${esc(j.titulo)}</a></li>`).join("")}</ul>` : ""}
<nav class="letras">${letras.map((l) => `<a href="#l-${l === "#" ? "num" : l}">${l}</a>`).join("")}</nav>
${letras.map((l) => `<h2 id="l-${l === "#" ? "num" : l}">${l}</h2><ul class="lista">${grupos[l].map((j) => `<li><a href="../juego/${j.id}/">${esc(j.titulo)}</a></li>`).join("")}</ul>`).join("\n")}`;
  return plantilla({ titulo: "Todos los juegos | Pillao", descripcion: "Lista de todos los videojuegos, DLC y tarjetas regalo cuyos precios compara Pillao en tiendas españolas.", canonica: SITIO + "juegos/", raiz: "../", cuerpo });
}

// ---------- Páginas de ofertas por búsqueda («juegos baratos para PC»…) ----------
// Se rehacen en cada actualización con los precios del momento: el texto es fijo y las listas cambian solas.
// Tiendas que no salen en estas páginas aunque estén en el comparador (claves que pueden no activarse en España)
const FUERA_OFERTAS = new Set(["itad-gamesplanetus"]);
const DLC_TXT = /\b(dlc|season pass|pase de temporada|expansion pack|soundtrack|banda sonora|upgrade|bundle|pack|shadow of the erdtree)\b/i;
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
// «Juego: Algo» o «Juego - Algo» cuando «Juego» ya está en el catálogo suele ser una expansión (Sunbreak, Going East!…)
function esExpansion(titulo, titulos) {
  if (DLC_TXT.test(titulo)) return true;
  const partes = titulo.split(/\s*(?::|\s[-–—]\s)\s*/);
  for (let i = 1; i < partes.length; i++) if (titulos.has(norm(partes.slice(0, i).join(" ")))) return true;
  return false;
}

const volver = (destino) => `<a class="volver" href="${destino}">← Volver</a>`;

function chollosDe(datos, { plataformas, tienda, maxPrecio, soloMin, saga, software, tarjetas }) {
  const total = (o) => o.precio + (o.envio || 0);
  const eur = (n) => MONEDA !== "EUR" ? FMT(n, " ") : n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
  // Tarjetas regalo de una marca: todas las que valen aquí (en los países, las que ya tienen ficha, que pasaron el filtro de moneda y país;
  // en España, sin monedas ni países de fuera), la más barata de cada una y cuánto se ahorra respecto a su valor
  if (tarjetas) {
    const fuera = /\b(USD|GBP|TRY|INR|BRL|ARS|MXN|CLP|COP|PEN|PLN|CAD|AUD|JPY|KRW|SAR|AED|CHF|SEK|NOK|DKK|CZK|HUF|RON|ZAR|NZD|SGD|HKD|IDR|THB|PHP|MYR|TWD|CNY|UAH|RUB|KZT)\b|\$|£|\b(us|usa|uk|turkey|india|brazil|argentina|mexico|japan|global usd)\b/i;
    const vale = (o) => o.estado !== "usado" && o.stock !== false && o.precio > 0 && !FUERA_OFERTAS.has(o.tienda);
    const filas = [];
    // Que sea de verdad una tarjeta o un código de saldo (algunas tiendas marcan como «tarjeta» DLC de PSN o de Xbox)
    // Las monedas del juego (V-Bucks, Robux, FC Points, Riot Points) solo en sus marcas; en las demás, solo tarjetas y saldo de la tienda
    const MONEDA_JUEGO = /v-?bucks|robux|fc points|riot points|valorant points/i.test(tarjetas.source);
    const ES_TJ = MONEDA_JUEGO ? /gift ?card|tarjeta|carte|cart[aã]o|cadeau|guthaben|v-?bucks|robux|fc points|riot points|valorant points|\bcode\b|voucher/i
      : /gift ?card|tarjeta|wallet|guthaben|carte|cart[aã]o|cadeau|cr[eé]dito|saldo|prepaid|top.?up|recarga|game pass|playstation plus|ps plus|membership|suscripci[oó]n|voucher|\b\d+ ?(€|eur|usd|gbp|\$|£)\b/i;
    const NO_TJ = /\b(dlc|costume|expansion|season pass|pase de temporada|bundle|pack|soundtrack|character|bloodpoints|cd key)\b/i;
    // Tarjetas de un país concreto (PSN, Steam, Xbox… solo valen en la tienda de ese país): en España, solo las de España o sin país
    const OTRO_PAIS = /\b(germany|deutschland|austria|österreich|netherlands|nederland|belgium|belgi[eë]|france|italy|italia|portugal|croatia|poland|polska|czech|slovakia|slovenia|hungary|romania|bulgaria|greece|cyprus|malta|finland|sweden|norway|denmark|ireland|luxembourg|switzerland|turkey|t[uü]rkiye|india|brazil|brasil|argentina|mexico|chile|colombia|peru|japan|korea|saudi|ksa|uae|emirates|kuwait|qatar|oman|bahrain|egypt|south africa|australia|new zealand|canada|uk|united kingdom|usa|united states|us|hong kong|singapore|indonesia|philippines|thailand|malaysia|taiwan|china|ukraine|russia|kazakhstan|israel|lebanon|nigeria|kenya|vietnam|uruguay)\b/i;
    // Su valor y su moneda, si el título los dice: otra moneda que la de aquí fuera; un precio menor que el 60 % del valor suele ser un dato malo
    const MON_AQUI = MONEDA === "EUR" ? ["EUR"] : MONEDA === "GBP" ? ["GBP"] : ["USD", MONEDA];
    const MONS = "€|EUR|US\\$|USD|\\$|£|GBP|ARS|BRL|MXN|CLP|COP|PEN|PYG|VES|VND|TRY|INR|PLN|CAD|AUD|JPY|KRW|SAR|AED|CHF|SEK|NOK|DKK|CZK|HUF|RON|ZAR|NZD|SGD|HKD|IDR|THB|PHP|MYR|TWD|CNY|UAH|RUB|KZT|UYU|QAR|KWD|BHD|OMR|EGP|MAD|ILS|BGN|ISK|NGN|KES|PKR|BDT|LKR|CRC|GTQ|BOB|DOP|HNL|NIO|PAB|ARS|₱|₹|₺|₩|¥|R\\$";
    const RE_VAL = new RegExp("(" + MONS + ")\\s?(\\d[\\d.,]*)|(\\d[\\d.,]*)\\s?(" + MONS + ")(?![A-Za-z])");
    const valorDe = (t) => { const m = RE_VAL.exec(t); if (!m) return null;
      const sim = m[1] || m[4], num = +(m[2] || m[3]).replace(/[.,](?=\d{3}\b)/g, "").replace(",", ".");
      const mon = { "€": "EUR", "$": "USD", "US$": "USD", "£": "GBP", "₱": "PHP", "₹": "INR", "₺": "TRY", "₩": "KRW", "¥": "JPY", "R$": "BRL" }[sim] || sim; return /^[A-Z]{3}$/.test(mon) && num > 0 ? { mon, num } : null; };
    for (const j of datos.juegos) {
      if (j.tipo !== "tarjeta" || !(tarjetas.test(j.titulo) || tarjetas.test(j.marca || ""))) continue;
      if (!ES_TJ.test(j.titulo) || NO_TJ.test(j.titulo)) continue;
      if (!PRE && (fuera.test(j.titulo) || OTRO_PAIS.test(j.titulo))) continue;
      // Código de país de dos letras (DE, HR, BR, AR, US…): solo si es el de aquí
      const cods = j.titulo.match(/\b(AT|DE|NL|BE|FR|IT|PT|HR|PL|CZ|SK|SI|HU|RO|BG|GR|CY|FI|SE|NO|DK|IE|LU|CH|UK|GB|US|CA|TR|IN|BR|AR|MX|CL|CO|PE|VE|PY|UY|JP|KR|SA|AE|KW|QA|ZA|AU|NZ|HK|SG|ID|PH|TH|MY|TW|CN|UA|RU|KZ|IL)\b/g) || [];
      const aqui = (PRE ? PRE.slice(0, -1) : "es").toUpperCase(), aquiOk = aqui === "UK" ? ["UK", "GB"] : aqui === "LATAM" ? ["BR", "AR", "MX", "CL", "CO", "PE", "VE", "PY", "UY"] : [aqui];
      if (cods.some((c) => !aquiOk.includes(c))) continue;
      if (!MONEDA_JUEGO && /\b(platinum|credits?|coins?|gems?|points|atoms|bloodpoints|cr[eé]ditos|monedas|trial|prueba)\b/i.test(j.titulo)) continue;
      if (/(\b(for|para|one)|\/) *$/i.test(j.titulo.trim())) continue;   // títulos cortados
      const ofs = j.ofertas.filter(vale); if (!ofs.length) continue;
      const m = ofs.reduce((a, b) => (total(b) < total(a) ? b : a));
      const vl = valorDe(j.titulo);
      if (vl && !MON_AQUI.includes(vl.mon)) continue;
      if (vl && MONEDA === vl.mon && (total(m) < vl.num * 0.6 || total(m) > vl.num * 1.6)) continue;
      const ref = Math.max(j.pvp || 0, ...ofs.map((o) => o.regular || 0));
      const dto = ref > total(m) ? Math.round((1 - total(m) / ref) * 100) : 0;
      if (ref > total(m) * 3) continue;   // un valor 3 veces mayor que el precio suele ser un dato raro
      filas.push({ j, m, p: total(m), ref, dto, minimo: j.minimo && total(m) <= j.minimo + 0.005, tiendas: new Set(ofs.map((o) => o.tienda)).size, elMejor: true });
    }
    const secciones = [
      { id: "mas-baratas", t: "Las más baratas hoy", xs: [...filas].sort((a, b) => a.p - b.p) },
      { id: "mas-ahorro", t: "Donde más te ahorras", xs: filas.filter((x) => x.dto >= 5).sort((a, b) => b.dto - a.dto) },
    ].map((s) => ({ ...s, xs: s.xs.slice(0, 24) })).filter((s) => s.xs.length);
    return { filas, secciones: filas.length >= 3 ? secciones : [], vale, variasPlat: false, total, eur };
  }
  const titulos = new Set(datos.juegos.map((j) => norm(j.titulo)));
  const vale = (o) => plataformas.includes(o.plataforma) && o.estado !== "usado" && o.stock !== false && o.precio > 0 && !FUERA_OFERTAS.has(o.tienda);
  const variasPlat = plataformas.length > 1;
  const filas = [];
  for (const j of datos.juegos) {
    if (software ? j.tipo !== "software" : j.tipo && j.tipo !== "juego") continue;
    if (!software && (saga ? !saga.test(j.titulo) : (j.pop || 99999) > 6000)) continue;   // juegos conocidos (en las sagas, todos los de la saga)
    if (!software && esExpansion(j.titulo, titulos)) continue;
    const todas = j.ofertas.filter(vale);
    const ofs = tienda ? todas.filter((o) => o.tienda === tienda) : todas;
    if (!ofs.length) continue;
    const m = ofs.reduce((a, b) => (total(b) < total(a) ? b : a));
    const ref = Math.max(j.pvp || 0, ...ofs.map((o) => o.regular || 0));
    const dto = ref > total(m) ? Math.round((1 - total(m) / ref) * 100) : 0;
    if (ref > total(m) * 8) continue;                                // un precio normal 8 veces mayor suele ser un dato raro
    const rivales = todas.filter((o) => o.plataforma === m.plataforma);
    filas.push({ j, m, p: total(m), ref, dto, minimo: j.minimo && total(m) <= j.minimo + 0.005,
      tiendas: new Set((tienda ? rivales : ofs).map((o) => o.tienda)).size,
      elMejor: rivales.every((o) => total(o) >= total(m) - 0.005) });
  }
  const porPop = (a, b) => (a.j.pop || 99999) - (b.j.pop || 99999);
  if (software) {   // licencias: por precio, sin pedir descuento
    const porPrecio = (a, b) => a.p - b.p;
    const secciones = [
      { id: "menos-10", t: "Por menos de 10 €", xs: filas.filter((x) => x.p < 10).sort(porPrecio) },
      { id: "menos-20", t: "Por menos de 20 €", xs: filas.filter((x) => x.p >= 10 && x.p < 20).sort(porPrecio) },
      { id: "menos-50", t: "Por menos de 50 €", xs: filas.filter((x) => x.p >= 20 && x.p < 50).sort(porPrecio) },
      { id: "descuentos", t: "Los mayores descuentos", xs: filas.filter((x) => x.dto >= 30).sort((a, b) => b.dto - a.dto) },
    ].map((s) => ({ ...s, xs: s.xs.slice(0, 24) })).filter((s) => s.xs.length);
    return { filas, secciones, vale, variasPlat, total, eur };
  }
  // Páginas de saga: todos los juegos de la saga, por plataforma y del más barato al más caro (con o sin rebaja)
  if (saga) {
    const PL = [["PC", ["PC"]], ["PlayStation", ["PS5", "PS4"]], ["Xbox", ["Xbox Series"]], ["Nintendo Switch", ["Switch", "Switch 2"]]];
    // fuera claves raras de mercados: «RU/CN language only», «Mystery», «… for» cortados, regiones (NCSA, LATAM…), y lo que solo vende una tienda sin popularidad
    const RARO = /\b(languages? only|ru|cn|tw|ncsa|latam|asia|row|mystery|random|surprise|key only)\b|\bfor$|\bor\b/i;
    const buenas = filas.filter((x) => !RARO.test(x.j.titulo) && ((x.j.pop || 99999) <= 30000 || x.tiendas >= 3));
    const secciones = PL.map(([t, ps]) => ({ id: t.toLowerCase().replace(/\s+/g, "-"), t, xs: buenas.filter((x) => ps.includes(x.m.plataforma)).sort((a, b) => a.p - b.p).slice(0, 24) })).filter((s) => s.xs.length);
    return { filas: buenas, secciones, vale, variasPlat, total, eur };
  }
  // Páginas por precio o por mínimo histórico: los juegos que cumplen, agrupados por plataforma
  if (maxPrecio || soloMin) {
    const fs = filas.filter((x) => (!maxPrecio || x.p < maxPrecio) && (!soloMin || x.minimo) && x.dto >= 20);
    const PL = [["PC", ["PC"]], ["PlayStation", ["PS5", "PS4"]], ["Xbox", ["Xbox Series"]], ["Nintendo Switch", ["Switch", "Switch 2"]]];
    const secciones = PL.map(([t, ps]) => ({ id: t.toLowerCase().replace(/\s+/g, "-"), t, xs: fs.filter((x) => ps.includes(x.m.plataforma)).sort(porPop).slice(0, 12) })).filter((s) => s.xs.length);
    return { filas: fs, secciones, vale, variasPlat, total, eur };
  }
  const secciones = [
    { id: "menos-5", t: "Por menos de 5 €", xs: filas.filter((x) => x.p < 5 && x.dto >= 30).sort(porPop) },
    { id: "menos-10", t: "Por menos de 10 €", xs: filas.filter((x) => x.p >= 5 && x.p < 10 && x.dto >= 30).sort(porPop) },
    { id: "menos-20", t: "Por menos de 20 €", xs: filas.filter((x) => x.p >= 10 && x.p < 20 && x.dto >= 30).sort(porPop) },
    { id: "minimos", t: "En su mínimo histórico", xs: filas.filter((x) => x.minimo && x.dto >= 20).sort(porPop) },
    { id: "descuentos", t: "Los mayores descuentos", xs: filas.filter((x) => x.dto >= 60 && (x.j.pop || 99999) <= 2000).sort((a, b) => b.dto - a.dto) },
  ].map((s) => ({ ...s, xs: s.xs.slice(0, 12) })).filter((s) => s.xs.length);
  return { filas, secciones, vale, variasPlat, total, eur };
}

function paginaOfertas(datos, tiendaPorId, { ruta, titulo, h1, intro, plataformas, tienda, desc, cta, preguntas, maxPrecio, soloMin, saga, software, tarjetas }) {
  const { filas, secciones, vale, variasPlat, total, eur } = chollosDe(datos, { plataformas, tienda, maxPrecio, soloMin, saga, software, tarjetas });
  const tarjeta = (x) => {
    const t = tiendaPorId[x.m.tienda] || { nombre: x.m.tienda }, img = imagenDe(x.j) || (x.j.tipo === "tarjeta" ? TJ_IMG.get(x.j.id) : null);
    const plat = variasPlat ? `${esc(x.m.plataforma)} · ` : "";
    const pie = tienda
      ? `${plat}${x.elMejor && x.tiendas > 1 ? `El más barato de ${x.tiendas} tiendas` : esc(t.nombre)}`
      : `${plat}${esc(t.nombre)}${x.tiendas > 1 ? ` · ${x.tiendas} tiendas comparadas` : ""}`;
    return `<li class="of"><a href="../juego/${x.j.id}/">${img ? `<img src="${esc(img)}" alt="Portada de ${esc(x.j.titulo)}" loading="lazy" width="460" height="215">` : `<span class="sin-img"></span>`}
<span class="of-d"><b>${esc(x.j.titulo)}</b><span class="of-p"><strong>${eur(x.p)}</strong>${x.dto ? `<s>${eur(x.ref)}</s><em>−${x.dto} %</em>` : ""}</span>
<span class="of-t">${pie}${x.minimo ? `<br><i>Mínimo histórico</i>` : ""}</span></span></a></li>`;
  };
  const fecha = new Date(datos.actualizado).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
  const nTiendas = new Set(filas.flatMap((x) => x.j.ofertas.filter(vale).map((o) => o.tienda))).size;
  const otras = OFERTAS.filter((o) => o.ruta !== ruta && !o.saga && (!RUTAS_OK || RUTAS_OK.has(o.ruta))).map((o) => `<a href="../${o.ruta}/">${esc(o.corto)}</a>`).join("");
  const cuerpo = `${volver("../chollos/")}
<section class="hero"><h1>${esc(h1)}</h1><p class="resumen">${intro} Precios actualizados el ${fecha}${tienda ? "" : `, de ${nTiendas} tiendas`}.</p>
<nav class="saltos">${secciones.map((s) => `<a href="#${s.id}">${s.t}</a>`).join("")}</nav></section>
${secciones.map((s) => `<h2 id="${s.id}">${s.t}</h2><ul class="ofertas">${s.xs.map(tarjeta).join("")}</ul>`).join("\n")}
<div class="cta"><a class="boton" rel="nofollow" href="../${cta.href}">${esc(cta.texto)}</a></div>
<h2>Preguntas frecuentes</h2><div class="faq">${preguntas.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}</div>
<h2 class="mas-ch">Más chollos</h2><nav class="saltos otras"><a href="../chollos/">Todos los chollos</a><a href="../tiendas-mas-baratas/">Tiendas más baratas</a>${otras}</nav>`;
  const jsonld = [{
    "@context": "https://schema.org", "@type": "ItemList", name: h1,
    itemListElement: secciones.flatMap((s) => s.xs).slice(0, 30).map((x, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITIO}${PRE}juego/${x.j.id}/`, name: x.j.titulo })),
  }, {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: preguntas.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })),
  }];
  const mT = /^Chollos de (.+?) hoy: /.exec(titulo);
  return plantilla({ titulo: PRE ? (mT ? `Chollos de ${mT[1]} hoy en ${NREG} | Pillao` : LAT_TXT(titulo).replace(/ \| Pillao$/, ` en ${NREG} | Pillao`)) : titulo, descripcion: PRE ? LAT_TXT(desc) : desc, canonica: `${SITIO}${PRE}${ruta}/`, raiz: PRE ? "/" : "../", inicio: PRE ? "/" + PRE : undefined, cuerpo: LAT_TXT(cuerpo), jsonld });
}

// ── Guías de compra: los juegos más buscados con todas sus ediciones y plataformas en una página (guia/<id>/) ──
const PLATS_G = ["PS5", "Xbox Series", "PC", "Switch 2", "Switch", "PS4", "Xbox One"];
const ED_PAL = /[\s:–-]+(?:the\s+)?(?:standard|deluxe|ultimate|gold|premium|complete|definitive|game of the year|goty|collector'?s|vault|legendary|champions|cross-gen|digital deluxe|super deluxe|edici[oó]n|edition)\b/i;
// Lo que más se pulsa de verdad en la web (data/visitas.json, «cj» = clics en un juego): ordena las guías por interés real
const CLICS = new Map();
try { for (const [k, n] of Object.entries(JSON.parse(readFileSync(join(RAIZ, "data", "visitas.json"), "utf8")).n || {})) { const p = k.split(":"); if (p[1] === "cj") CLICS.set(p[3], (CLICS.get(p[3]) || 0) + n); } } catch {}
function guiasDe(juegos, n = 100) {
  const porTitulo = new Map(), fam = new Map();
  for (const j of juegos) if (!j.tipo || j.tipo === "juego") porTitulo.set(j.titulo.toLowerCase(), j);
  for (const j of juegos) {
    if (j.tipo && j.tipo !== "juego" && j.tipo !== "edicion") continue;
    const m = j.titulo.search(ED_PAL); if (m <= 0) continue;
    if (/\b(standard|est[aá]ndar)\b/i.test(j.titulo.slice(m))) continue;   // la estándar es la misma que la base
    const b = porTitulo.get(j.titulo.slice(0, m).trim().toLowerCase()); if (!b || b === j) continue;
    if (!fam.has(b.id)) fam.set(b.id, []); fam.get(b.id).push(j);
  }
  const vivas = (j) => (j.ofertas || []).filter((o) => o.stock !== false && o.precio > 0 && PLATS_G.includes(o.plataforma) && !(o.estado && o.estado !== "nuevo"));
  const out = [];
  const nT = (j) => new Set(vivas(j).map((o) => o.tienda)).size;
  const clics = (j) => [j, ...(fam.get(j.id) || [])].reduce((a, e) => a + (CLICS.get(e.id) || 0), 0);
  const cubo = (j) => ((j.pop || 99999) <= 10 ? 0 : (j.pop || 99999) <= 60 ? 1 : 2);
  const cand = [...juegos].filter((j) => (!j.tipo || j.tipo === "juego") && j.titulo.search(ED_PAL) < 0).map((j) => ({ j, c: clics(j), b: cubo(j), t: nT(j) })).filter((x) => x.t >= 5 || x.c >= 3);
  // Lanzamientos de los próximos 4 meses con reservas en 5 tiendas o más: justo cuando más se buscan
  const hoy = new Date().toISOString().slice(0, 10), tope = new Date(Date.now() + 120 * 864e5).toISOString().slice(0, 10);
  const prox = (x) => x.j.lanzamiento && x.j.lanzamiento > hoy && x.j.lanzamiento <= tope && x.t >= 5;
  cand.sort((a, b) => (b.c >= 3) - (a.c >= 3) || (b.c >= 3 ? b.c - a.c : 0) || prox(b) - prox(a) || a.b - b.b || b.t - a.t);
  for (const { j: b } of cand) {
    if (out.length >= n) break;
    // Ediciones sin repetir («Ultimate» = «Ultimate Edition») y sin las de otro país («… KR», «… (US)»)
    const vistas = new Set(), clave = (e) => e.titulo.slice(b.titulo.length).toLowerCase().replace(/\b(edition|edici[oó]n)\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    const eds = [b, ...(fam.get(b.id) || []).filter((e) => !/\b(KR|JP|CN|HK|TW|US|UK|EU|BR|AR|MX|TR|IN|RU)\b|\b(asia|korea|japan|china|pre-?order|preorder|reserva|pack|bundle|dlc|upgrade|key)\b/i.test(e.titulo.slice(b.titulo.length)))
      .sort((x, y) => vivas(y).length - vivas(x).length)].filter((e) => vivas(e).length && (e === b || (!vistas.has(clave(e)) && vistas.add(clave(e))))).slice(0, 4);
    if (!eds.length || eds[0] !== b) continue;
    const plats = PLATS_G.filter((p) => eds.some((e) => vivas(e).some((o) => o.plataforma === p))).slice(0, 4);
    if (eds.length < 2 && plats.length < 2) continue;
    const celdas = eds.map((e) => plats.map((p) => { const os = vivas(e).filter((o) => o.plataforma === p); if (!os.length) return null;
      const m = os.reduce((a, c) => (total(c) < total(a) ? c : a)); return { o: m, t: total(m), n: new Set(os.map((o) => o.tienda)).size }; }));
    const todas = celdas.flat().filter(Boolean); if (!todas.length) continue;
    const mejor = todas.reduce((a, c) => (c.t < a.t ? c : a));
    out.push({ base: b, eds, plats, celdas, mejor, nOf: eds.reduce((a, e) => a + vivas(e).length, 0) });
  }
  return out;
}
const nomEd = (g, e) => e === g.base ? "Edición estándar" : e.titulo.slice(g.base.titulo.length).replace(/^[\s:–-]+/, "").trim();
const imgGrande = (j) => (imagenDe(j) || "").replace(/(store-images\.s-microsoft\.com\/image\/[^?]+)\?.*$/, "$1?w=1280&q=80&format=jpg").replace(/\/header\.jpg$/, "/capsule_616x353.jpg") || null;
function paginaGuia(g, tiendaPorId, actualizado) {
  const R = PRE ? "/" + PRE : "../../", T = g.base.titulo, nomT = (id) => tiendaPorId[id]?.nombre || id;
  const fecha = new Date(actualizado).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
  const iM = g.celdas.findIndex((r) => r.includes(g.mejor)), pM = g.celdas[iM].indexOf(g.mejor);
  const img = imgGrande(g.base);
  const tarjetas = g.eds.map((e, i) => `<article class="gd-ed">${imagenDe(e) ? `<img src="${esc(imagenDe(e))}" alt="${esc(e.titulo)}" width="460" height="215" loading="lazy">` : ""}<div class="gd-in"><h3><a href="${R}juego/${e.id}/">${esc(nomEd(g, e))}</a></h3><ul>${g.plats.map((p, k) => { const c = g.celdas[i][k];
    return c ? `<li class="${c === g.mejor ? "top" : ""}"><span class="pl">${esc(p)}</span><span class="st">${esc(nomT(c.o.tienda))}<small>${c.n} tienda${c.n === 1 ? "" : "s"}</small></span><b>${eur(c.t)}</b></li>` : `<li class="no"><span class="pl">${esc(p)}</span><span>No disponible</span></li>`; }).join("")}</ul><a class="gd-ir" href="${R}juego/${e.id}/">Ver todas las ofertas</a></div></article>`).join("");
  const minEd = g.celdas.map((r) => Math.min(...r.filter(Boolean).map((c) => c.t)));
  const comp = g.eds.length > 1 ? `<section class="gd-duo"><h2>¿Qué edición compro?</h2><ul>${g.eds.slice(1).map((e, i) => { const d = minEd[i + 1] - minEd[0];
    return `<li><b>${esc(nomEd(g, e))}</b>: ${d >= 0 ? `${eur(d)} más que la edición estándar.` : `${eur(-d)} menos que la edición estándar.`}</li>`; }).join("")}</ul></section>` : "";
  const preguntas = [[`¿Dónde es más barato ${T}?`, `Hoy, en ${nomT(g.mejor.o.tienda)} por ${eur(g.mejor.t)} (${nomEd(g, g.eds[iM])}, ${g.plats[pM]}).`],
    ["¿Las claves baratas valen en mi país?", "Solo enseñamos claves que se pueden activar en tu país, en tu región o en cualquier región."], P_CADA];
  const cuerpo = `${volver(PRE ? "/" + PRE : "../../")}
<section class="gd-hero${img ? "" : " sin-img"}">${img ? `<img src="${esc(img)}" alt="Portada de ${esc(T)}" width="1280" height="720" fetchpriority="high">` : ""}<div class="gd-hin"><div><span class="gd-b">Guía de compra</span><h1>${esc(T)}: dónde comprarlo más barato</h1><p>Todas las ediciones y plataformas de ${esc(T)}: ${g.nOf} ofertas comparadas.${g.base.lanzamiento && g.base.lanzamiento > new Date(actualizado).toISOString().slice(0, 10) ? ` Sale a la venta el ${new Date(g.base.lanzamiento + "T12:00:00Z").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}: son precios de reserva.` : ""} Precios actualizados el ${fecha}.</p></div>
<div class="gd-tag"><small>Lo más barato hoy</small><b>${eur(g.mejor.t)}</b><span data-no-trad>${esc(nomEd(g, g.eds[iM]) === "Edición estándar" ? g.plats[pM] : nomEd(g, g.eds[iM]) + " · " + g.plats[pM])} · ${esc(nomT(g.mejor.o.tienda))}</span></div></div></section>
<div class="gd-eds${g.eds.length === 1 ? " una" : ""}">${tarjetas}</div>
${comp}
<div class="gd-aviso"><div><b>¿Esperas a que baje?</b><p>Te avisamos cuando baje del precio que digas.</p></div><a href="${R}juego/${g.base.id}/">Crear aviso</a></div>
<h2>Preguntas frecuentes</h2><div class="faq">${preguntas.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}</div>`;
  const jsonld = [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: preguntas.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) },
    { "@context": "https://schema.org", "@type": "ItemList", name: `${T}: dónde comprarlo más barato`, itemListElement: g.eds.map((e, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITIO}${PRE}juego/${e.id}/`, name: e.titulo })) }];
  const titulo = `${T}: dónde comprarlo más barato desde ${eur(g.mejor.t)} | Pillao`;
  const descripcion = `Todas las ediciones de ${T} en ${g.plats.join(", ")} comparadas en ${g.nOf} ofertas. Hoy, desde ${eur(g.mejor.t)} en ${nomT(g.mejor.o.tienda)}.`;
  return plantilla({ titulo, descripcion: PRE ? LAT_TXT(descripcion) : descripcion, canonica: `${SITIO}${PRE}guia/${g.base.id}/`, raiz: PRE ? "/" : "../../", inicio: PRE ? "/" + PRE : undefined, cuerpo: PRE ? LAT_TXT(cuerpo) : cuerpo, jsonld, imagen: img || undefined });
}
// Desplegable de la portada con las guías (foto, título y «desde»), con las direcciones del país
const pieGuias = (pre) => GUIAS.length ? `<section class="faq-portada pie-tj pie-gd"><details><summary>Guías de compra</summary><p>Todas las ediciones y plataformas de los juegos más buscados, con el precio más barato de hoy.</p><div class="gd-fila">${GUIAS.slice(0, 16).map((g) => `<a href="${pre}guia/${g.base.id}/">${imagenDe(g.base) ? `<img src="${esc(imagenDe(g.base))}" alt="" width="460" height="215" loading="lazy">` : "<i></i>"}<b>${esc(g.base.titulo)}</b><span>desde <em>${eur(g.mejor.t)}</em></span></a>`).join("")}</div></details></section>` : "";
const ponerGuias = (lista) => { GUIAS = lista; GUIA_DE = new Map(); for (const g of lista) for (const e of g.eds) GUIA_DE.set(e.id, g); };

// Ranking de tiendas: en cuántos juegos es cada tienda la más barata hoy (juegos que venden al menos 3 tiendas) y cuánto baja de media
function rankingTiendas(datos) {
  const cuenta = new Map(), comp = new Map(), dtos = new Map(); let N = 0;
  for (const j of datos.juegos) {
    if (j.tipo && j.tipo !== "juego") continue;
    const ofs = (j.ofertas || []).filter((o) => o.stock !== false && o.precio > 0 && !(o.estado && o.estado !== "nuevo"));
    const porT = new Map(); for (const o of ofs) { const t = total(o); if (!porT.has(o.tienda) || t < porT.get(o.tienda).t) porT.set(o.tienda, { t, o }); }
    if (porT.size < 3) continue;
    N++; let mejor = null;
    for (const [id, x] of porT) {
      if (!mejor || x.t < mejor.t) mejor = { id, t: x.t };
      comp.set(id, (comp.get(id) || 0) + 1);
      const ref = Math.max(x.o.regular || 0, j.pvp || 0);
      if (ref > x.t && ref < x.t * 5) { const d = dtos.get(id) || [0, 0]; d[0] += 1 - x.t / ref; d[1]++; dtos.set(id, d); }
    }
    cuenta.set(mejor.id, (cuenta.get(mejor.id) || 0) + 1);
  }
  const filas = [...comp.entries()].filter(([, c]) => c >= 30).map(([id, c]) => ({ id, veces: cuenta.get(id) || 0, comp: c, dto: dtos.get(id) ? Math.round((dtos.get(id)[0] / dtos.get(id)[1]) * 100) : 0 }))
    .sort((a, b) => b.veces - a.veces || b.dto - a.dto).slice(0, 20);
  return { N, filas };
}

const pieRanking = (pre) => RANK_TOP.length ? `<section class="faq-portada pie-tj pie-rk"><details><summary>Las tiendas de juegos más baratas</summary><ol>${RANK_TOP.map((f) => `<li><b data-no-trad>${esc(f.nombre)}</b> <span>${f.texto}</span></li>`).join("")}</ol><p><a href="${pre}tiendas-mas-baratas/">Ver el ranking completo →</a></p></details></section>` : "";
const ponerRanking = (datos, tiendaPorId, loc) => { const { N, filas } = rankingTiendas(datos); RANK_TOP = N >= 50 ? filas.slice(0, 5).map((f) => ({ nombre: tiendaPorId[f.id]?.nombre || f.id, texto: `más barata en ${f.veces.toLocaleString(loc || "es-ES")} juegos` })) : []; };
function paginaRanking(datos, tiendaPorId) {
  const { N, filas } = rankingTiendas(datos);
  if (N < 50 || filas.length < 3) return null;
  const nom = (id) => tiendaPorId[id]?.nombre || id.replace(/^itad-/, "");
  const fecha = new Date(datos.actualizado).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
  const rutaDe = (id) => { const o = OFERTAS.find((x) => x.tienda === id && (!RUTAS_OK || RUTAS_OK.has(x.ruta))); return o ? o.ruta : null; };
  const LOC = { us: "en-US", uk: "en-GB", de: "de-DE", fr: "fr-FR", be: "fr-BE", pt: "pt-PT", br: "pt-BR", it: "it-IT", nl: "nl-NL" }[PRE.slice(0, -1)] || "es-ES";
  const nf = (n) => n.toLocaleString(LOC);
  const conDto = filas.filter((f) => f.dto).length >= filas.length / 2;   // sin precio normal en el país (la mayoría): sin columna de ahorro
  const top = filas[0];
  const preguntas = [
    ["¿Cuál es la tienda de juegos más barata?", `Hoy es ${nom(top.id)}: tiene el precio más bajo en ${nf(top.veces)} de los ${nf(N)} juegos que comparamos. Cambia cada día con las ofertas.`],
    ["¿Es seguro comprar en la tienda más barata?", "Depende del tipo de tienda: las oficiales y los revendedores autorizados venden claves de las editoras; en los mercados de claves venden terceros, así que conviene mirar la valoración del vendedor."],
    P_CADA];
  const cuerpo = `${volver(PRE ? "/" + PRE : "../")}
<section class="hero"><h1>Las tiendas de juegos más baratas</h1><p class="resumen">Qué tienda tiene el precio más bajo más veces, entre ${nf(N)} juegos que venden al menos tres tiendas. Precios actualizados el ${fecha}.</p></section>
<h2>Ranking de tiendas</h2>
<div class="rank-tabla"><table class="rank"><thead><tr><th>#</th><th>Tienda</th><th>Más barata en</th><th>Juegos comparados</th>${conDto ? "<th>Ahorro medio</th>" : ""}</tr></thead><tbody>
${filas.map((f, i) => { const r = rutaDe(f.id); const lg = logoDe(f.id); return `<tr><td>${i + 1}</td><td data-no-trad>${lg ? `<img src="${PRE ? "/" : "../"}logos/${lg}.png" alt="" width="20" height="20" loading="lazy"> ` : ""}${r ? `<a href="${PRE ? "/" + PRE : "../"}${r}/">${esc(nom(f.id))}</a>` : esc(nom(f.id))}</td><td>${nf(f.veces)} juegos</td><td>${nf(f.comp)}</td>${conDto ? `<td>${f.dto ? `−${f.dto} %` : "—"}</td>` : ""}</tr>`; }).join("\n")}
</tbody></table></div>
<h2>Cómo lo calculamos</h2><p>Para cada juego que venden al menos tres tiendas, miramos cuál tiene hoy el precio más bajo, con el envío sumado.${conDto ? " El ahorro medio es lo que baja cada tienda respecto al precio normal del juego." : ""}</p>
<h2>Preguntas frecuentes</h2><div class="faq">${preguntas.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}</div>
<h2 class="mas-ch">Más chollos</h2><nav class="saltos otras"><a href="${PRE ? "/" + PRE : "../"}chollos/">Todos los chollos</a></nav>`;
  const jsonld = [{ "@context": "https://schema.org", "@type": "ItemList", name: "Las tiendas de juegos más baratas",
    itemListElement: filas.map((f, i) => ({ "@type": "ListItem", position: i + 1, name: nom(f.id) })) },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: preguntas.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) }];
  const titulo = PRE ? `Las tiendas de juegos más baratas hoy en ${NREG} | Pillao` : "Las tiendas de juegos más baratas hoy | Pillao";
  const descripcion = `Ranking de las tiendas de juegos más baratas: ${nom(top.id)} es la más barata en ${nf(top.veces)} de ${nf(N)} juegos. Actualizado varias veces al día.`;
  return plantilla({ titulo, descripcion: PRE ? LAT_TXT(descripcion) : descripcion, canonica: `${SITIO}${PRE}tiendas-mas-baratas/`, raiz: PRE ? "/" : "../", inicio: PRE ? "/" + PRE : undefined, cuerpo: PRE ? LAT_TXT(cuerpo) : cuerpo, jsonld });
}

const P_MINIMO = ["¿Qué significa «mínimo histórico»?", "Que el juego nunca había estado tan barato desde que lo seguimos. Si no te corre prisa, puedes poner un aviso en la ficha del juego y te escribimos cuando baje al precio que tú digas."];
const P_CADA = ["¿Cada cuánto se actualizan los precios?", "Varias veces al día. Aun así, el precio válido es siempre el que marque la tienda al comprar."];
const TODAS_PLATS = ["PC", "PS5", "PS4", "Xbox Series", "Switch", "Switch 2"];
const OFERTAS = [
  { ruta: "juegos-por-menos-de-5-euros", corto: "Menos de 5 €", h1: "Juegos por menos de 5 €", plataformas: TODAS_PLATS, maxPrecio: 5,
    titulo: "Juegos por menos de 5 € hoy: PC, PS5, Xbox y Switch | Pillao",
    intro: "Juegos conocidos rebajados por debajo de 5 € hoy, para PC, PlayStation, Xbox y Nintendo Switch.",
    desc: "Juegos por menos de 5 euros hoy para PC, PS5, PS4, Xbox y Switch, comparando más de 40 tiendas españolas. Actualizado varias veces al día.",
    cta: { href: "", texto: "Buscar más juegos en el comparador" },
    preguntas: [
      ["¿De verdad hay juegos buenos por menos de 5 €?", "Sí: en rebajas muchos juegos conocidos bajan de 5 €, sobre todo en PC y en la eShop de Nintendo. Aquí solo salen juegos completos con al menos un 20 % de descuento sobre su precio normal."],
      P_MINIMO, P_CADA] },
  { ruta: "juegos-en-su-minimo-historico", corto: "Mínimos históricos", h1: "Juegos en su precio más bajo histórico", plataformas: TODAS_PLATS, soloMin: true,
    titulo: "Juegos en su mínimo histórico hoy: nunca habían estado tan baratos | Pillao",
    intro: "Juegos que hoy están más baratos que nunca desde que seguimos su precio, para PC, PlayStation, Xbox y Nintendo Switch.",
    desc: "Juegos de PC, PS5, PS4, Xbox y Switch en su precio más bajo histórico hoy, comparando más de 40 tiendas españolas.",
    cta: { href: "", texto: "Buscar más juegos en el comparador" },
    preguntas: [P_MINIMO, ["¿Volverán a bajar más?", "Puede pasar, pero un mínimo histórico suele ser un buen momento para comprar. Si prefieres esperar, crea un aviso en el comparador y te escribimos si baja todavía más."], P_CADA] },
  { ruta: "juegos-baratos-pc", corto: "PC", h1: "Juegos baratos para PC", plataformas: ["PC"],
    titulo: "Juegos baratos para PC: ofertas de hoy en Steam y tiendas de claves | Pillao",
    intro: "Las mejores ofertas de juegos de PC de hoy, comparando Steam, GOG, Epic, Instant Gaming y decenas de tiendas de claves válidas en España.",
    desc: "Juegos de PC por menos de 5, 10 y 20 €, mínimos históricos y los mayores descuentos de hoy, comparando más de 30 tiendas. Actualizado varias veces al día.",
    cta: { href: "?plat=PC", texto: "Ver todos los juegos de PC en el comparador" },
    preguntas: [
      ["¿Dónde comprar juegos baratos para PC?", "En tiendas oficiales como Steam, GOG o Epic cuando están de rebajas, y en tiendas de claves como Instant Gaming, Fanatical o Green Man Gaming, que suelen estar más baratas todo el año. En Pillao comparamos todas a la vez y te enseñamos la más barata para cada juego."],
      ["¿Son fiables las claves de PC baratas?", "Las de tiendas autorizadas por las editoras (Fanatical, Green Man Gaming, GamesPlanet…) son tan seguras como comprar en Steam. En los mercados de claves (Driffle, K4G, Eneba, G2A) vende gente de terceros: son más baratas, pero conviene mirar la valoración del vendedor. En cada oferta te decimos de qué tipo es la tienda y su nota en Trustpilot."],
      P_MINIMO, P_CADA] },
  { ruta: "juegos-baratos-playstation", corto: "PlayStation", h1: "Juegos baratos para PS5 y PS4", plataformas: ["PS5", "PS4"],
    titulo: "Juegos baratos para PS5 y PS4: ofertas de hoy | Pillao",
    intro: "Las mejores ofertas de juegos de PS5 y PS4 de hoy, comparando PlayStation Store, GAME, Instant Gaming y otras tiendas españolas, en digital y en físico.",
    desc: "Juegos de PS5 y PS4 por menos de 5, 10 y 20 €, mínimos históricos y los mayores descuentos de hoy en PlayStation Store y tiendas españolas.",
    cta: { href: "?plat=PS5,PS4", texto: "Ver todos los juegos de PlayStation en el comparador" },
    preguntas: [
      ["¿Dónde comprar juegos baratos de PS5 y PS4?", "En PlayStation Store cuando hay rebajas, en tiendas de claves como Instant Gaming (códigos para la PlayStation Store española) y en tiendas físicas como GAME. En Pillao comparamos todas y te enseñamos la más barata para cada juego, en digital y en físico."],
      ["¿Los códigos de PlayStation sirven para mi cuenta?", "Solo te enseñamos códigos válidos para cuentas de PlayStation Store de España o de Europa. Los de otras regiones no se pueden canjear en una cuenta española, así que los dejamos fuera."],
      P_MINIMO, P_CADA] },
  { ruta: "juegos-baratos-xbox", corto: "Xbox", h1: "Juegos baratos para Xbox", plataformas: ["Xbox Series"],
    titulo: "Juegos baratos para Xbox Series X|S: ofertas de hoy | Pillao",
    intro: "Las mejores ofertas de juegos de Xbox Series X|S de hoy, comparando Microsoft Store, Instant Gaming, GAME y tiendas de claves válidas en España.",
    desc: "Juegos de Xbox por menos de 5, 10 y 20 €, mínimos históricos y los mayores descuentos de hoy en Microsoft Store y tiendas de claves.",
    cta: { href: "?plat=Xbox%20Series", texto: "Ver todos los juegos de Xbox en el comparador" },
    preguntas: [
      ["¿Dónde comprar juegos baratos de Xbox?", "En Microsoft Store cuando hay rebajas, en tiendas de claves como Instant Gaming y en tiendas físicas como GAME. En Pillao comparamos todas y te enseñamos la más barata para cada juego."],
      ["¿Las claves de Xbox funcionan en España?", "Solo te enseñamos claves válidas para España, Europa o de cualquier región. Las de otras regiones, que suelen necesitar VPN, las dejamos fuera."],
      P_MINIMO, P_CADA] },
  { ruta: "juegos-baratos-nintendo-switch", corto: "Nintendo Switch", h1: "Juegos baratos para Nintendo Switch", plataformas: ["Switch", "Switch 2"],
    titulo: "Juegos baratos para Nintendo Switch y Switch 2: ofertas de hoy | Pillao",
    intro: "Las mejores ofertas de juegos de Nintendo Switch y Switch 2 de hoy, comparando la eShop española, GAME, Instant Gaming y otras tiendas, en digital y en físico.",
    desc: "Juegos de Switch y Switch 2 por menos de 5, 10 y 20 €, mínimos históricos y los mayores descuentos de hoy en la eShop y tiendas españolas.",
    cta: { href: "?plat=Switch,Switch%202", texto: "Ver todos los juegos de Switch en el comparador" },
    preguntas: [
      ["¿Dónde comprar juegos baratos de Switch?", "En la eShop de Nintendo cuando hay rebajas (sobre todo en juegos independientes), en tiendas de códigos como Instant Gaming y en tiendas físicas como GAME. En Pillao comparamos todas y te enseñamos la más barata para cada juego."],
      ["¿Los juegos de Switch funcionan en Switch 2?", "Casi todos, sí: Switch 2 es compatible con la mayoría de juegos de Switch. Los que se venden como «Nintendo Switch 2 Edition» solo funcionan en Switch 2."],
      P_MINIMO, P_CADA] },
  { ruta: "chollos-yuplay", corto: "Yuplay", h1: "Chollos de Yuplay", tienda: "yuplay",
    plataformas: TODAS_PLATS,
    titulo: "Chollos de Yuplay hoy: juegos baratos y mejores precios | Pillao",
    intro: "Las mejores ofertas de hoy en Yuplay, tienda de claves oficiales de PC y Xbox, comparadas con el resto de tiendas. Solo claves que se activan en España.",
    desc: "Juegos baratos en Yuplay hoy: por menos de 5, 10 y 20 €, en su mínimo histórico y con los mayores descuentos, comparados con más de 40 tiendas. Claves oficiales válidas en España.",
    cta: { href: "?tienda=yuplay", texto: "Ver todo Yuplay en el comparador" },
    preguntas: [
      ["¿Cuáles son los mejores juegos baratos de Yuplay?", "Los de esta página: los juegos conocidos con más descuento hoy en Yuplay, ordenados por popularidad y por precio. Cambian varias veces al día con las ofertas de la tienda."],
      ["¿Es fiable Yuplay?", "Sí. Es un distribuidor autorizado de muchas editoras y vende claves oficiales de Steam, GOG, Epic, Ubisoft o Xbox. Tiene una nota de 4,8 sobre 5 en Trustpilot."],
      ["¿Las claves de Yuplay funcionan en España?", "Algunas claves de Yuplay solo valen en ciertos países. Nosotros revisamos cada una y solo te enseñamos las que se activan en España."],
      ["¿Siempre es lo más barato?", "No siempre. En cada juego te decimos si Yuplay es la más barata de todas las tiendas que comparamos; si no lo es, en la ficha del juego ves dónde está mejor."],
      P_MINIMO, P_CADA] },
  { ruta: "chollos-instant-gaming", corto: "Instant Gaming", h1: "Chollos de Instant Gaming", tienda: "instantgaming",
    plataformas: ["PC", "PS5", "PS4", "Xbox Series", "Switch", "Switch 2"],
    titulo: "Chollos de Instant Gaming hoy: juegos baratos y mejores precios | Pillao",
    intro: "Los juegos más baratos y las mejores ofertas de hoy en Instant Gaming para PC, PlayStation, Xbox y Switch, comparadas con el resto de tiendas para que sepas cuándo es de verdad el mejor precio.",
    desc: "Juegos baratos en Instant Gaming hoy: por menos de 5, 10 y 20 €, en su mínimo histórico y con los mayores descuentos, comparados con más de 40 tiendas.",
    cta: { href: "?tienda=instantgaming", texto: "Ver todo Instant Gaming en el comparador" },
    preguntas: [
      ["¿Es fiable Instant Gaming?", "Sí. Es una tienda de claves francesa que compra las claves a distribuidores y las vende ella misma (no es un mercado de terceros). Tiene más de 800.000 reseñas en Trustpilot y una nota de 4,7 sobre 5."],
      ["¿Las claves de Instant Gaming funcionan en España?", "Solo te enseñamos las de España, Europa o de cualquier región. Las de otras regiones las dejamos fuera."],
      ["¿Cuáles son los mejores juegos baratos de Instant Gaming?", "Los de esta página: los juegos conocidos con más descuento hoy en Instant Gaming, ordenados por popularidad y por precio. Cambian varias veces al día con las ofertas de la tienda."],
      ["¿Siempre es lo más barato?", "No siempre. Por eso en cada juego te decimos si Instant Gaming es la más barata de todas las tiendas que comparamos; si no lo es, en la ficha del juego ves dónde está mejor."],
      P_MINIMO, P_CADA] },
  { ruta: "chollos-kinguin", corto: "Kinguin", h1: "Chollos de Kinguin", tienda: "kinguin",
    plataformas: TODAS_PLATS,
    titulo: "Chollos de Kinguin hoy: juegos baratos y mejores precios | Pillao",
    intro: "Las mejores ofertas de hoy en Kinguin para PC, Xbox y Switch, comparadas con el resto de tiendas. Solo claves que se pueden activar en España.",
    desc: "Juegos baratos en Kinguin hoy: por menos de 5, 10 y 20 €, en su mínimo histórico y con los mayores descuentos, comparados con más de 40 tiendas. Claves válidas en España.",
    cta: { href: "?tienda=kinguin", texto: "Ver todo Kinguin en el comparador" },
    preguntas: [
      ["¿Es fiable Kinguin?", "Kinguin es un mercado de claves: venden muchos vendedores distintos y la tienda protege la compra. Tiene una nota de 4,6 sobre 5 en Trustpilot con más de 125.000 reseñas. Antes de pagar, mira la valoración del vendedor y el total final, porque suma comisiones al pagar."],
      ["¿Las claves de Kinguin funcionan en España?", "Solo te enseñamos las que Kinguin no marca como bloqueadas en España (globales, europeas o sin restricción de región). Las demás las dejamos fuera."],
      ["¿Hay cupones de descuento para Kinguin?", "A veces sí. Cuando hay un cupón activo, lo ves debajo de cada oferta de Kinguin en el comparador, con sus condiciones y un botón para copiarlo."],
      P_MINIMO, P_CADA] },
  { ruta: "chollos-difmark", corto: "Difmark", h1: "Chollos de Difmark", tienda: "difmark",
    plataformas: TODAS_PLATS,
    titulo: "Chollos de Difmark hoy: juegos y tarjetas regalo baratos | Pillao",
    intro: "Las mejores ofertas de hoy en Difmark para PC, Xbox y Switch, comparadas con el resto de tiendas. Solo claves globales, europeas o de tu país.",
    desc: "Juegos baratos en Difmark hoy: por menos de 5, 10 y 20 €, en su mínimo histórico y con los mayores descuentos, comparados con más de 40 tiendas. Sin cuentas compartidas.",
    cta: { href: "?tienda=difmark", texto: "Ver todo Difmark en el comparador" },
    preguntas: [
      ["¿Qué es Difmark?", "Difmark es un mercado de claves digitales: venden muchos vendedores distintos. Tiene juegos de PC, Xbox y Switch, programas y tarjetas regalo. Antes de pagar, mira la región de la clave y el total final."],
      ["¿Las claves de Difmark funcionan en España?", "Solo te enseñamos las globales, las europeas y las de España. Las cuentas compartidas y las claves de otras regiones (Rusia, China, «resto del mundo»…) las dejamos fuera."],
      P_MINIMO, P_CADA] },
  { ruta: "chollos-gamersgate", corto: "GamersGate", h1: "Chollos de GamersGate", tienda: "gamersgate",
    plataformas: ["PC"],
    titulo: "Chollos de GamersGate hoy: juegos de PC baratos | Pillao",
    intro: "Las mejores ofertas de hoy en GamersGate, tienda sueca de claves oficiales de PC, comparadas con el resto de tiendas.",
    desc: "Juegos de PC baratos en GamersGate hoy: por menos de 5, 10 y 20 €, en su mínimo histórico y con los mayores descuentos, comparados con más de 40 tiendas.",
    cta: { href: "?tienda=gamersgate", texto: "Ver todo GamersGate en el comparador" },
    preguntas: [
      ["¿Es fiable GamersGate?", "Sí. Es una de las tiendas de claves oficiales más veteranas: vende claves que le dan las propias editoras, sobre todo de Steam. Tiene una nota de 4,5 sobre 5 en Trustpilot."],
      ["¿Las claves de GamersGate funcionan en España?", "Usamos su catálogo para España, así que lo que ves aquí está a la venta para España y con su precio en euros."],
      ["¿Siempre es lo más barato?", "No siempre. En cada juego te decimos si GamersGate es la más barata de todas las tiendas que comparamos; si no lo es, en la ficha del juego ves dónde está mejor."],
      P_MINIMO, P_CADA] },
  { ruta: "chollos-xtralife", corto: "Xtralife", h1: "Chollos de xtralife", tienda: "xtralife",
    plataformas: ["PS5", "PS4", "Xbox Series", "Switch", "Switch 2"],
    titulo: "Chollos de xtralife hoy: juegos en disco baratos | Pillao",
    intro: "Las mejores ofertas de hoy en xtralife, tienda online española de videojuegos, en juegos en disco para PlayStation, Xbox y Switch, comparadas con el resto de tiendas.",
    desc: "Juegos en disco baratos en xtralife hoy para PS5, PS4, Xbox y Switch: por menos de 5, 10 y 20 €, mínimos históricos y los mayores descuentos.",
    cta: { href: "?tienda=xtralife", texto: "Ver todo xtralife en el comparador" },
    preguntas: [
      ["¿Qué es xtralife?", "Una tienda online española especializada en videojuegos, consolas y merchandising, con mucho catálogo de juegos en disco, también de otras épocas."],
      ["¿Qué son los juegos de importación?", "Juegos en disco editados para otro país. Funcionan en consolas españolas, pero la caja o los textos pueden venir en otro idioma. Los marcamos como «Importación» y puedes ocultarlos desde los filtros del comparador."],
      P_MINIMO, P_CADA] },
  { ruta: "chollos-mediamarkt", corto: "MediaMarkt", h1: "Chollos de MediaMarkt", tienda: "mediamarkt",
    plataformas: ["PS5", "PS4", "Xbox Series", "Switch", "Switch 2"],
    titulo: "Chollos de MediaMarkt hoy: juegos en disco baratos | Pillao",
    intro: "Las mejores ofertas de hoy en juegos en disco de MediaMarkt para PlayStation, Xbox y Switch, comparadas con el resto de tiendas.",
    desc: "Juegos en disco baratos en MediaMarkt hoy para PS5, PS4, Xbox y Switch: por menos de 5, 10 y 20 €, mínimos históricos y los mayores descuentos.",
    cta: { href: "?tienda=mediamarkt", texto: "Ver todo MediaMarkt en el comparador" },
    preguntas: [
      ["¿MediaMarkt cobra gastos de envío?", "En algunos pedidos sí. Cuando lo sabemos, ya lo sumamos al precio que ves; antes de pagar, revisa siempre el total en la tienda."],
      ["¿Siempre es lo más barato?", "No siempre. En cada juego te decimos si MediaMarkt es la más barata de todas las tiendas que comparamos; si no lo es, en la ficha del juego ves dónde está mejor."],
      P_MINIMO, P_CADA] },
];

// Cómo es el banner de cada página de chollos en /chollos/
const PC_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>';
const EURO5_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="800" font-family="Bricolage Grotesque,Arial Black,sans-serif" fill="currentColor">5€</text></svg>';
const MIN_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l6 6 4-4 8 8"/><path d="M21 11v5h-5"/></svg>';

// ---------- Más páginas de búsqueda: precio máximo por plataforma y sagas ----------
let SAGAS_OK = [];
const GRUPOS_PL = [["pc", "PC", ["PC"], "?plat=PC"], ["ps5-y-ps4", "PS5 y PS4", ["PS5", "PS4"], "?plat=PS5,PS4"], ["xbox", "Xbox Series", ["Xbox Series"], "?plat=Xbox%20Series"], ["switch", "Nintendo Switch", ["Switch", "Switch 2"], "?plat=Switch,Switch%202"]];
for (const [sl, nom, plats, href] of GRUPOS_PL) for (const max of [10, 20, 30]) OFERTAS.push({
  ruta: `juegos-${sl}-por-menos-de-${max}-euros`, corto: `${nom} < ${max} €`, h1: `Juegos de ${nom} por menos de ${max} €`, plataformas: plats, maxPrecio: max, franja: true,
  titulo: `Juegos de ${nom} por menos de ${max} € hoy | Pillao`,
  intro: `Juegos conocidos de ${nom} rebajados por debajo de ${max} € hoy, comparando todas las tiendas que venden en España.`,
  desc: `Juegos de ${nom} por menos de ${max} € hoy, con al menos un 20 % de descuento, comparando más de 40 tiendas españolas. Actualizado varias veces al día.`,
  cta: { href, texto: `Ver todos los juegos de ${nom} en el comparador` },
  preguntas: [[`¿Qué juegos de ${nom} hay por menos de ${max} €?`, `Los de esta página: juegos conocidos de ${nom} que hoy cuestan menos de ${max} € en alguna tienda y tienen al menos un 20 % de descuento. Cambian varias veces al día.`], P_MINIMO, P_CADA] });
const SAGAS = [["Assassin's Creed", /^assassin'?s creed/i], ["Call of Duty", /^call of duty/i], ["Far Cry", /^far cry/i], ["Grand Theft Auto", /^(grand theft auto|gta)\b/i], ["Resident Evil", /^resident evil/i],
  ["Final Fantasy", /^final fantasy/i], ["The Legend of Zelda", /^the legend of zelda/i], ["Super Mario", /^(super )?mario\b/i], ["Pokémon", /^pok[eé]mon/i], ["Battlefield", /^battlefield/i],
  ["Need for Speed", /^need for speed/i], ["Tomb Raider", /tomb raider/i], ["Hitman", /^hitman/i], ["Dark Souls", /^dark souls/i], ["Mortal Kombat", /^mortal kombat/i], ["Street Fighter", /^street fighter/i],
  ["Tekken", /^tekken/i], ["Batman Arkham", /batman:? arkham/i], ["Borderlands", /^borderlands/i], ["Fallout", /^fallout/i], ["The Elder Scrolls", /^the elder scrolls/i], ["The Witcher", /^the witcher/i],
  ["Metro", /^metro (2033|last light|exodus|awakening)/i], ["Halo", /^halo\b/i], ["Gears of War", /^gears( of war)?\b/i], ["Forza", /^forza/i], ["Spider-Man", /spider-?man/i], ["God of War", /^god of war/i],
  ["Uncharted", /^uncharted/i], ["Persona", /^persona \d/i], ["Yakuza y Like a Dragon", /^(yakuza|like a dragon)/i], ["Devil May Cry", /^devil may cry/i], ["Monster Hunter", /^monster hunter/i], ["Doom", /^doom\b/i],
  ["Wolfenstein", /^wolfenstein/i], ["Crash Bandicoot", /^crash/i], ["Sonic", /^sonic/i], ["Dragon Ball", /^dragon ball/i], ["Naruto", /^naruto/i], ["Star Wars", /^star wars/i], ["Diablo", /^diablo/i],
  ["Total War", /^total war/i], ["Civilization", /civilization/i], ["Los Sims", /^the sims|^los sims/i], ["Mass Effect", /^mass effect/i], ["Dragon Age", /^dragon age/i], ["BioShock", /^bioshock/i],
  ["Dead Space", /^dead space/i], ["Watch Dogs", /^watch dogs/i], ["Kingdom Hearts", /^kingdom hearts/i], ["Metal Gear", /^metal gear/i], ["Silent Hill", /^silent hill/i], ["Mafia", /^mafia\b/i],
  ["Tom Clancy's", /^tom clancy/i], ["Ratchet & Clank", /^ratchet/i], ["Kirby", /^kirby/i], ["Mario Kart", /^mario kart/i], ["Dying Light", /^dying light/i], ["Saints Row", /^saints row/i]];
for (const [nom, re] of SAGAS) OFERTAS.push({
  ruta: `saga-${nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`, corto: nom, saga: re, plataformas: TODAS_PLATS,
  h1: `Juegos de ${nom}: todos al mejor precio`, titulo: `${nom}: todos los juegos y su precio más barato | Pillao`,
  intro: `Todos los juegos de la saga ${nom} que comparamos, del más barato al más caro en cada plataforma.`,
  desc: `Precio de todos los juegos de ${nom} para PC, PS5, PS4, Xbox y Switch, comparando más de 40 tiendas españolas. Mira cuál está más barato hoy.`,
  cta: { href: "?q=" + encodeURIComponent(nom), texto: `Buscar ${nom} en el comparador` },
  preguntas: [[`¿Cuál es el juego de ${nom} más barato?`, `El primero de cada plataforma en esta página: están ordenados de más barato a más caro con los precios de hoy.`], P_MINIMO, P_CADA] });
// Tarjetas regalo por marca (lo que más se busca de tarjetas: «tarjeta PSN barata», «Steam wallet barata», «V-Bucks baratos»…)
const TJ_PAG = [["playstation", "PlayStation", /playstation|\bpsn\b/i], ["steam", "Steam", /\bsteam\b/i], ["xbox", "Xbox", /\bxbox\b|game pass/i],
  ["nintendo-eshop", "Nintendo eShop", /nintendo|eshop/i], ["google-play", "Google Play", /google play/i], ["amazon", "Amazon", /\bamazon\b/i],
  ["apple", "Apple", /\bapple\b|itunes/i], ["netflix", "Netflix", /netflix/i], ["spotify", "Spotify", /spotify/i], ["crunchyroll", "Crunchyroll", /crunchyroll/i], ["roblox", "Roblox", /roblox|robux/i],
  ["fortnite", "Fortnite", /fortnite|v-?bucks/i], ["ea-fc-points", "EA FC Points", /fc points/i], ["riot", "Riot Games", /\briot\b|league of legends|valorant/i]];
// La marca de una tarjeta regalo con página propia en este país (o null)
const tjMarca = (j) => j.tipo === "tarjeta" ? (TJ_PAG.find(([sl, , re]) => TJ_OK.has(sl) && (re.test(j.titulo) || re.test(j.marca || ""))) || null) : null;
// Marcas que tienen página en este país: se calcula antes de las fichas (para enlazarla desde cada tarjeta)
const marcasTJ = (d, tiendas) => new Set(OFERTAS.filter((o) => o.tarjetas && chollosDe(d, o).secciones.length).map((o) => o.ruta.replace("tarjetas-regalo-", "")));
// Enlaces de la portada (fila al pulsar «Tarjetas regalo» y pie): window.PILLAO_TJ y el bloque del pie, con las direcciones del país
const pieTJ = (pre) => { const xs = TJ_PAG.filter(([sl]) => TJ_OK.has(sl)); return xs.length ? `<section class="faq-portada pie-tj"><details><summary>Tarjetas regalo baratas</summary><p>${xs.map(([sl, nom]) => `<a href="${pre}tarjetas-regalo-${sl}/">${esc(nom)}</a>`).join(" · ")}</p></details></section>` : ""; };
const scriptTJ = () => `<script>window.PILLAO_TJ=${JSON.stringify(TJ_PAG.filter(([sl]) => TJ_OK.has(sl)).map(([sl, nom]) => [sl, nom]))}</script>`;
for (const [sl, nom, re] of TJ_PAG) OFERTAS.push({
  ruta: `tarjetas-regalo-${sl}`, corto: `Tarjetas ${nom}`, tarjetas: re, plataformas: TODAS_PLATS,
  h1: `Tarjetas regalo de ${nom} baratas`, titulo: `Tarjetas regalo de ${nom} baratas hoy | Pillao`,
  intro: `Todas las tarjetas regalo y códigos de ${nom} que comparamos, de la más barata a la más cara, con lo que te ahorras respecto a su valor.`,
  desc: `Tarjetas regalo de ${nom} más baratas hoy: compara el precio de cada importe en más de 40 tiendas y mira cuánto te ahorras. Actualizado varias veces al día.`,
  cta: { href: "?q=" + encodeURIComponent(nom), texto: `Buscar tarjetas de ${nom} en el comparador` },
  preguntas: [[`¿Dónde comprar tarjetas regalo de ${nom} baratas?`, `En tiendas de claves como Instant Gaming, Kinguin o CJS suelen costar menos que su valor. En esta página tienes las más baratas de hoy.`],
    [`¿Sirven las tarjetas de ${nom} de otros países?`, `Normalmente no: cada tarjeta vale solo en la región de su moneda. Aquí solo enseñamos las que valen en España.`], P_CADA] });
// Una página de chollos por cada tienda con la que somos afiliados (las que no tienen texto propio arriba), con textos generados
const AFILIADAS_PAG = [
  ["loaded", "Loaded", "Claves de PC y consolas", "#ff4f00", "#7a1f00", "loaded.com", TODAS_PLATS],
  ["licencias", "La Tienda de las Licencias", "Licencias de software", "#1d4ed8", "#1e3a8a", "latiendadelaslicencias.com", ["PC"]],
  ["softzone", "SoftZone", "Licencias de software", "#0ea5e9", "#0c4a6e", "softzone.eu", ["PC"]],
  ["mrkeyshop", "Mr Key Shop", "Licencias de software", "#0f766e", "#134e4a", "mrkeyshop.com", ["PC"]],
  ["g2a", "G2A", "Mercado de claves", "#f05f00", "#1b1b1b", "g2a.com", TODAS_PLATS],
  ["gamivo", "Gamivo", "Mercado de claves", "#1f2937", "#7c3aed", "gamivo.com", TODAS_PLATS],
  ["cjs", "CJS CD Keys", "Claves de PC y consolas", "#0369a1", "#0c4a6e", "cjs-cdkeys.com", TODAS_PLATS],
  ["itad-gog", "GOG", "Juegos de PC sin DRM", "#7c3aed", "#2e1065", "gog.com", ["PC"]],
  ["gamebillet", "GameBillet", "Claves oficiales de PC", "#ea580c", "#7c2d12", "gamebillet.com", ["PC"]],
  ["driffle", "Driffle", "Mercado de claves", "#7c3aed", "#312e81", "driffle.com", TODAS_PLATS],
  ["voidu", "Voidu", "Claves oficiales de PC", "#e11d48", "#881337", "voidu.com", ["PC"]],
  ["gamesplanet", "Gamesplanet", "Claves oficiales de PC", "#f97316", "#7c2d12", "gamesplanet.com", ["PC"]],
  ["dreamgame", "DreamGame", "Claves oficiales de PC y consolas", "#7c3aed", "#3b0764", "dreamgame.com", TODAS_PLATS],
  ["ubisoft", "Ubisoft Store", "La tienda oficial de Ubisoft", "#1e40af", "#0f172a", "ubisoft.com", ["PC"]],
  ["itad-indiegalastore", "IndieGala", "Claves de PC", "#dc2626", "#7f1d1d", "indiegala.com", ["PC"]],
  ["itad-playsum", "Playsum", "Claves de PC", "#7c3aed", "#4c1d95", "playsum.live", ["PC"]],
  ["gamesporium", "Gamesporium", "Claves oficiales", "#a16207", "#1c1917", "gamesporium.com", TODAS_PLATS],
  ["ggpick", "GGPick", "Claves de PC y consolas", "#16a34a", "#14532d", "ggpick.com", TODAS_PLATS],
  ["aussui", "Aussui", "Claves y tarjetas regalo", "#0ea5e9", "#0c4a6e", "aussui.com", TODAS_PLATS],
  ["todoconsolas", "Todo Consolas", "Juegos en disco", "#1d4ed8", "#1e3a8a", "todoconsolas.com", TODAS_PLATS],
  ["pcbox", "PCbox", "Juegos en disco", "#0891b2", "#164e63", "pcbox.com", TODAS_PLATS],
  ["ebay", "eBay", "Juegos en disco de segunda mano", "#e53238", "#0064d2", "ebay.com", TODAS_PLATS],
  ["k4g", "K4G", "Claves y tarjetas regalo", "#22c55e", "#14532d", "k4g.com", TODAS_PLATS],
  ["nuuvem", "Nuuvem", "Claves oficiales de PC", "#7c3aed", "#1e1b4b", "nuuvem.com", ["PC"]],
  ["keysworld", "Keysworld", "Licencias de software", "#2563eb", "#1e3a8a", "keysworld.com", ["PC"]],
];
const RUTA_T = (c) => "chollos-" + c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const BANNERS_AF = {};
for (const [tienda, corto, sub, c1, c2, logo, plataformas] of AFILIADAS_PAG) {
  if (OFERTAS.some((o) => o.tienda === tienda)) continue;
  const ruta = RUTA_T(corto);
  if (sub === "Licencias de software") {   // tiendas de licencias: sus chollos son programas (Windows, Office, antivirus…)
    OFERTAS.push({ ruta, corto, h1: `Chollos de ${corto}`, tienda, plataformas, software: true,
      titulo: `Chollos de ${corto} hoy: licencias de Windows, Office y antivirus baratas | Pillao`,
      intro: `Las licencias más baratas de hoy en ${corto} (Windows, Office, antivirus y más), comparadas con el resto de tiendas de licencias.`,
      desc: `Licencias baratas en ${corto} hoy: Windows, Office, antivirus y programas por menos de 10, 20 y 50 €, comparados con el resto de tiendas.`,
      cta: { href: "?tienda=" + tienda, texto: `Ver todo ${corto} en el comparador` },
      preguntas: [
        [`¿Las licencias de ${corto} son legales?`, `${corto} vende claves de licencia digitales. Antes de comprar, mira en su ficha para qué versión y cuántos dispositivos vale cada una.`],
        [`¿Siempre es lo más barato?`, `No siempre. En cada programa te decimos si ${corto} es la más barata de las tiendas que comparamos.`],
        P_CADA] });
    BANNERS_AF[ruta] = { t: `Chollos de ${corto}`, sub, c1, c2, logo };
    continue;
  }
  OFERTAS.push({ ruta, corto, h1: `Chollos de ${corto}`, tienda, plataformas,
    titulo: `Chollos de ${corto} hoy: juegos baratos y mejores precios | Pillao`,
    intro: `Las mejores ofertas de hoy en ${corto}, comparadas con el resto de tiendas para que sepas cuándo es de verdad el mejor precio.`,
    desc: `Juegos baratos en ${corto} hoy: por menos de 5, 10 y 20 €, en su mínimo histórico y con los mayores descuentos, comparados con más de 40 tiendas.`,
    cta: { href: "?tienda=" + tienda, texto: `Ver todo ${corto} en el comparador` },
    preguntas: [
      [`¿Cuáles son los mejores juegos baratos de ${corto}?`, `Los de esta página: los juegos conocidos con más descuento hoy en ${corto}, ordenados por popularidad y por precio. Cambian varias veces al día con las ofertas de la tienda.`],
      [`¿Siempre es lo más barato?`, `No siempre. En cada juego te decimos si ${corto} es la más barata de todas las tiendas que comparamos; si no lo es, en la ficha del juego ves dónde está mejor.`],
      P_MINIMO, P_CADA] });
  BANNERS_AF[ruta] = { t: `Chollos de ${corto}`, sub, c1, c2, logo };
}
const BANNERS_BASE = {
  "juegos-por-menos-de-5-euros": { t: "Juegos por menos de 5 €", sub: "Todas las plataformas", c1: "#b45309", c2: "#7c2d12", ico: EURO5_ICO },
  "juegos-en-su-minimo-historico": { t: "En su mínimo histórico", sub: "Nunca habían estado tan baratos", c1: "#0f766e", c2: "#134e4a", ico: MIN_ICO },
  "chollos-instant-gaming": { t: "Chollos de Instant Gaming", sub: "PC y consolas", c1: "#ff5a00", c2: "#c2185b", logo: "instant-gaming.com" },
  "chollos-yuplay": { t: "Chollos de Yuplay", sub: "Claves oficiales de PC y Xbox", c1: "#5b21b6", c2: "#0f766e", logo: "yuplay.com" },
  "chollos-difmark": { t: "Chollos de Difmark", sub: "Claves y tarjetas regalo", c1: "#16a34a", c2: "#0f172a", logo: "difmark.com" },
  "chollos-kinguin": { t: "Chollos de Kinguin", sub: "Claves de PC, Xbox y Switch", c1: "#f15a22", c2: "#b4231a", logo: "kinguin.net" },
  "chollos-gamersgate": { t: "Chollos de GamersGate", sub: "Claves oficiales de PC", c1: "#1f3a5f", c2: "#0f766e", logo: "gamersgate.com" },
  "chollos-xtralife": { t: "Chollos de xtralife", sub: "Juegos en disco", c1: "#0b6e8a", c2: "#123047", logo: "xtralife.com" },
  "chollos-mediamarkt": { t: "Chollos de MediaMarkt", sub: "Juegos en disco", c1: "#c4000f", c2: "#6b0008", logo: "mediamarkt.es" },
  "juegos-baratos-pc": { t: "Chollos de PC", sub: "Steam, GOG, Epic y tiendas de claves", c1: "#3b2bd6", c2: "#0e7490", ico: PC_ICO },
  "juegos-baratos-playstation": { t: "Chollos de PlayStation", sub: "PS5 y PS4", c1: "#0050b5", c2: "#00439c", logo: "playstation.com" },
  "juegos-baratos-xbox": { t: "Chollos de Xbox", sub: "Xbox Series X|S", c1: "#107c10", c2: "#0b4f0b", logo: "xbox.com" },
  "juegos-baratos-nintendo-switch": { t: "Chollos de Nintendo", sub: "Switch y Switch 2", c1: "#e60012", c2: "#a3000d", logo: "nintendo.com" },
};
// Orden: menos de 5 €, mínimo histórico, tiendas afiliadas (de más a menos beneficio) y luego plataformas
const ORDEN_AF = ["chollos-loaded", "chollos-gamesplanet", "chollos-la-tienda-de-las-licencias", "chollos-softzone", "chollos-mr-key-shop", "chollos-instant-gaming", "chollos-yuplay", "chollos-kinguin", "chollos-difmark", "chollos-k4g", "chollos-g2a", "chollos-gamivo", "chollos-cjs-cd-keys", "chollos-gamersgate", "chollos-gog", "chollos-gamebillet", "chollos-driffle", "chollos-voidu", "chollos-dreamgame", "chollos-ubisoft-store", "chollos-indiegala", "chollos-playsum", "chollos-gamesporium", "chollos-ggpick", "chollos-aussui", "chollos-todo-consolas", "chollos-xtralife", "chollos-mediamarkt", "chollos-pcbox", "chollos-nuuvem", "chollos-keysworld", "chollos-ebay"];
const TODOS_B = { ...BANNERS_BASE, ...BANNERS_AF };
const BANNERS = {};
for (const k of ["juegos-por-menos-de-5-euros", "juegos-en-su-minimo-historico", ...ORDEN_AF]) if (TODOS_B[k]) BANNERS[k] = TODOS_B[k];
for (const k of Object.keys(TODOS_B)) if (!BANNERS[k]) BANNERS[k] = TODOS_B[k];

let FEED_CHOLLOS = "";
function paginaChollos(datos) {
  const eur = (n) => MONEDA !== "EUR" ? FMT(n, "\u00a0") : n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "\u00a0€";
  const USADAS = new Set();
  const IMG_BLOQ = /^https:\/\/((www\.)?mrkeyshop\.com|cdn\.aussui\.com)\//;   // tiendas que no dejan enseñar sus fotos fuera (salen rotas)
  let softCache = null;
  const SOFT_FOTOS = (d) => softCache || (softCache = d.juegos.filter((j) => j.tipo === "software" && imagenDe(j) && !IMG_BLOQ.test(imagenDe(j))).sort((a, c) => (a.pop || 99999) - (c.pop || 99999)).slice(0, 30).map((j) => ({ j })));
  const grupoDe = (r) => /^juegos-baratos-/.test(r) ? "plataformas" : /^chollos-/.test(r) ? "tiendas" : "precio";
  const grupos = { precio: [], tiendas: [], plataformas: [] };
  const todos = new Map(); let maxDto = 0, nTiendas = 0, n = 0;
  for (const [ruta, b] of Object.entries(BANNERS)) {
    const o = OFERTAS.find((x) => x.ruta === ruta);
    if (RUTAS_OK && !RUTAS_OK.has(ruta)) continue;
    const { secciones } = chollosDe(datos, o);
    const vistos = new Map();
    for (const sec of secciones) for (const x of sec.xs) if (!vistos.has(x.j.id)) vistos.set(x.j.id, x);
    const xs = [...vistos.values()];
    if (!xs.length) continue;
    xs.forEach((x) => { if (!todos.has(x.j.id) || todos.get(x.j.id).dto < x.dto) todos.set(x.j.id, x); });
    const desde = Math.min(...xs.map((x) => x.p)), dto = Math.max(0, ...xs.map((x) => x.dto || 0));
    maxDto = Math.max(maxDto, dto); if (grupoDe(ruta) === "tiendas") nTiendas++;
    // Sin juegos de deporte: sus portadas llevan fotos de deportistas reales
    const candidatas = xs.filter((x) => imagenDe(x.j) && !IMG_BLOQ.test(imagenDe(x.j)) && !/\b(ea sports|fc \d|fifa|nba 2k|football manager|madden|nhl|mlb|efootball|wwe|ufc|f1 \d|top spin|tennis)\b/i.test(x.j.titulo)).sort((a, c) => (a.j.pop || 99999) - (c.j.pop || 99999));
    // Que no se repitan las mismas portadas en todos los banners: primero las que aún no han salido (entre las 40 más conocidas de esa tienda)
    const nuevas = candidatas.slice(0, 40).filter((x) => !USADAS.has(imagenDe(x.j)));
    let portadas = [...nuevas, ...candidatas.filter((x) => !nuevas.includes(x))].slice(0, 3);
    // Tiendas que no dejan enseñar sus fotos fuera (p. ej. Mr Key Shop): el mismo tipo de programa con la foto de otra tienda de licencias
    if (portadas.length < 3 && o && o.software) portadas = [...portadas, ...SOFT_FOTOS(datos).filter((x) => !USADAS.has(imagenDe(x.j)))].slice(0, 3);
    portadas.forEach((x) => USADAS.add(imagenDe(x.j)));
    const k = grupos[grupoDe(ruta)].length; n++;
    grupos[grupoDe(ruta)].push(`<a class="banner" href="../${ruta}/" style="--c1:${b.c1};--c2:${b.c2};--i:${k}">
<span class="b-logo">${b.logo ? `<img src="/logos/${b.logo}.png" alt="${esc(b.t)}">` : b.ico}</span>
<span class="b-txt"><b>${esc(b.t)}</b><small>${esc(b.sub)}<span class="b-cnt"> · <span data-n="${xs.length}">${xs.length}</span> chollos hoy, desde ${eur(desde)}</span></small><span class="b-num"><span data-n="${xs.length}">${xs.length}</span> chollos<small>desde ${eur(desde)}</small></span><span class="b-ir">Ver chollos <i>→</i></span></span>
${dto >= 20 ? `<span class="b-dto">hasta −${dto} %</span>` : ""}<span class="b-covs">${portadas.map((x) => `<img src="${esc(imagenDe(x.j))}" alt="" loading="lazy">`).join("")}</span></a>`);
  }
  // Cinta de portadas que se mueve sola en la cabecera: los chollos conocidos con más descuento
  const cinta = [...todos.values()].filter((x) => imagenDe(x.j) && !IMG_BLOQ.test(imagenDe(x.j)) && x.dto >= 40 && (x.j.pop || 99999) <= 3000 && !/\b(ea sports|fc \d|fifa|nba 2k|madden|nhl|wwe|ufc)\b/i.test(x.j.titulo))
    .sort((a, c) => (a.j.pop || 99999) - (c.j.pop || 99999)).slice(0, 14);
  // Las portadas que se ven nada más entrar se piden ya (es lo más grande de la pantalla en móvil); las copias de la cinta, cuando hagan falta
  const fila = (xs, ya) => xs.map((x, i) => `<a class="ci" href="../juego/${x.j.id}/" tabindex="-1"><img src="${esc(imagenDe(x.j))}" alt="${esc(x.j.titulo)}" width="460" height="215" ${ya && i < 2 ? 'fetchpriority="high"' : ya && i < 4 ? "" : 'loading="lazy"'} decoding="async"><em>−${x.dto} %</em></a>`).join("");
  const seccion = (id, t, sub) => grupos[id].length ? `<section class="ch-sec" id="${id}"><h2>${t} <small>${sub}</small></h2><div class="banners">${grupos[id].join("\n")}</div></section>` : "";
  const cuerpo = `${volver(PRE ? "/" + PRE : "../")}
<section class="ch-hero">
<div class="ch-cinta" aria-hidden="true"><div class="ch-fila">${fila(cinta.slice(0, 7), 1)}${fila(cinta.slice(0, 7))}</div><div class="ch-fila al-reves">${fila(cinta.slice(7))}${fila(cinta.slice(7))}</div></div>
<div class="ch-tx"><p class="ch-vivo"><i></i>Se actualizan solos varias veces al día</p><h1>Chollos de hoy</h1>
<p class="resumen">Las mejores ofertas de videojuegos de hoy, por precio, por tienda y por plataforma.</p>
<div class="ch-datos"><span><b data-n="${todos.size}">${todos.size}</b>chollos hoy</span><span><b>−<span data-n="${maxDto}">${maxDto}</span> %</b>el mayor descuento</span><span><b data-n="${nTiendas}">${nTiendas}</b>tiendas</span></div></div></section>
<nav class="ch-chips" aria-label="Ir a"><a href="#precio">Por precio</a><a href="#tiendas">Por tienda</a><a href="#plataformas">Por plataforma</a><i class="ch-pill"></i></nav>
${seccion("precio", "Por precio", "los más baratos y los mínimos históricos")}
${seccion("tiendas", "Por tienda", "las ofertas de cada tienda, comparadas con el resto")}
${seccion("plataformas", "Por plataforma", "PC, PlayStation, Xbox y Nintendo")}
${PRE ? "" : `<h2>Más por precio</h2><nav class="saltos otras">${OFERTAS.filter((o) => o.franja).map((o) => `<a href="../${o.ruta}/">${esc(o.corto)}</a>`).join("")}</nav>
<h2>Por saga</h2><nav class="saltos otras">${SAGAS_OK.map((o) => `<a href="../${o.ruta}/">${esc(o.corto)}</a>`).join("")}</nav>`}
<script>(function(){var R=matchMedia("(prefers-reduced-motion: reduce)").matches;
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var el=e.target;el.classList.add("ver");io.unobserve(el);
el.querySelectorAll("[data-n]").forEach(function(c){var f=+c.dataset.n;if(R||!f)return;var t0=performance.now();(function p(t){var k=Math.min(1,(t-t0)/900);c.textContent=Math.round(f*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(p)})(t0)})})},{threshold:.15});
document.querySelectorAll(".banner,.ch-tx").forEach(function(b){io.observe(b)});
var ch=document.querySelector(".ch-chips"),pill=ch&&ch.querySelector(".ch-pill"),as=ch?[].slice.call(ch.querySelectorAll("a")):[];
function marca(a){if(!a||!pill)return;as.forEach(function(x){x.classList.toggle("si",x===a)});pill.style.width=a.offsetWidth+"px";pill.style.transform="translateX("+a.offsetLeft+"px)";pill.style.opacity=1}
var secs=as.map(function(a){return document.querySelector(a.getAttribute("href"))});
addEventListener("scroll",function(){var y=innerHeight*.35,act=null;secs.forEach(function(s,i){if(s&&s.getBoundingClientRect().top<y)act=as[i]});if(act)marca(act);else if(pill)pill.style.opacity=0},{passive:true});
document.addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="IMG"&&t.closest(".ci"))t.parentNode.remove()},true)})();</script>`;
  // Feed RSS con los 50 chollos más conocidos con descuento (lo leen agregadores de ofertas, Google Discover y buscadores con IA)
  { const nT = Object.fromEntries((datos.tiendas || []).map((x) => [x.id, x.nombre])), cuando = new Date(datos.actualizado || Date.now()).toUTCString();
    const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const items = [...todos.values()].filter((x) => x.dto >= 20).sort((a, c) => (a.j.pop || 99999) - (c.j.pop || 99999)).slice(0, 50).map((x) => {
      const url = `${SITIO}${PRE}juego/${x.j.id}/`, tienda = nT[x.m && x.m.tienda] || "";
      return `<item><title>${xml(`${x.j.titulo}: ${eur(x.p)} (−${x.dto} %)${tienda ? " en " + tienda : ""}`)}</title><link>${url}</link><guid isPermaLink="false">${xml(`${PRE}${x.j.id}-${x.p.toFixed(2)}`)}</guid><pubDate>${cuando}</pubDate>${imagenDe(x.j) ? `<enclosure url="${xml(imagenDe(x.j))}" type="image/jpeg" length="0"/>` : ""}<description>${xml(`${x.j.titulo} baja a ${eur(x.p)}${tienda ? " en " + tienda : ""}, un ${x.dto} % menos. Compara su precio en todas las tiendas en Pillao.`)}</description></item>`;
    });
    FEED_CHOLLOS = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(PRE ? "Pillao: ofertas de videojuegos de hoy en " + NREG : "Pillao: chollos de videojuegos de hoy")}</title><link>${SITIO}${PRE}chollos/</link><atom:link href="${SITIO}${PRE}chollos/feed.xml" rel="self" type="application/rss+xml"/><description>Las mayores rebajas de videojuegos de hoy, comparando todas las tiendas.</description><language>${PRE ? "es-419" : "es-ES"}</language><lastBuildDate>${cuando}</lastBuildDate><ttl>180</ttl>${items.join("")}</channel></rss>\n`;
  }
  return plantilla({ titulo: PRE ? `Ofertas de videojuegos hoy en ${NREG}: PC, PlayStation, Xbox y Switch | Pillao` : "Chollos de videojuegos hoy: PC, PlayStation, Xbox, Switch e Instant Gaming | Pillao",
    descripcion: PRE ? `Las mejores ofertas de videojuegos de hoy en ${NREG} para PC, PS5, PS4, Xbox y Nintendo Switch, ${NOMMON()} y comparando más de 30 tiendas.` : "Los mejores chollos de videojuegos de hoy para PC, PS5, PS4, Xbox y Nintendo Switch, y las ofertas de Instant Gaming, comparando más de 30 tiendas.",
    canonica: `${SITIO}${PRE}chollos/`, raiz: PRE ? "/" : "../", inicio: PRE ? "/" + PRE : undefined, cuerpo: LAT_TXT(cuerpo) })
    .replace("</head>", `<link rel="alternate" type="application/rss+xml" title="Chollos de hoy" href="${SITIO}${PRE}chollos/feed.xml"></head>`);
}

// Totales tal como los cuenta la web (mismas reglas que validar() de index.html: skins solo de mercados, precios entre 0 y 400,
// y en Latinoamérica sin las claves «Solo» de otro país). Así el número de resultados no cambia al llegar el resto del catálogo.
const MERC_SKINS_T = /^(dmarket|skinsmonkey|skinflow\.gg|swap\.gg|cs\.trade|shadowpay(\.com)?|qqskins|skinswap|tradeit(\.gg)?|cs\.money|skinport|waxpeer|skinbaron|lis-skins|rapidskins)\b/i;
function totalesWeb(juegos, pais) {
  let n = 0, of = 0; const vistos = new Set();
  for (const j of juegos) {
    if (!j || !j.titulo || !Array.isArray(j.ofertas) || vistos.has(j.id)) continue;
    vistos.add(j.id);
    if (j.tipo === "skins" && !MERC_SKINS_T.test(j.titulo)) continue;
    const ofs = j.ofertas.filter((o) => o && o.tienda && typeof o.precio === "number" && o.precio > 0 && o.precio <= 400 && (!pais || !/\bSolo /.test(o.condicion || "") || (o.condicion || "").includes(pais)));
    if (!ofs.length) continue;
    n++; of += ofs.length;
  }
  // Ofertas por tienda con todo el catálogo: así los contadores del filtro de tiendas salen bien desde el primer momento
  const porTienda = {};
  if (!pais) for (const j of juegos) if (j && Array.isArray(j.ofertas)) for (const o of j.ofertas) if (o && o.tienda) porTienda[o.tienda] = (porTienda[o.tienda] || 0) + 1;
  return pais ? { juegos: n, ofertas: of } : { juegos: n, ofertas: of, porTienda };
}
const PAISES_LATAM = { MX: "México", AR: "Argentina", BR: "Brasil", CL: "Chile", CO: "Colombia", PE: "Perú", VE: "Venezuela", PY: "Paraguay" };

async function main() {
  const datos = completar(JSON.parse(cjsNet(await readFile(join(RAIZ, "precios.json"), "utf8"))));
  // Sagas con menos de 4 juegos: no merece la pena una página (Google las ve vacías)
  for (let i = OFERTAS.length - 1; i >= 0; i--) if (OFERTAS[i].saga && chollosDe(datos, OFERTAS[i]).filas.length < 4) OFERTAS.splice(i, 1);
  SAGAS_OK = OFERTAS.filter((o) => o.saga);
  // Skins: solo mercados de compra o cambio de skins (como en la web), para que el total de juegos sea el mismo desde el principio
  const MERC_SKINS = /^(dmarket|skinsmonkey|skinflow\.gg|swap\.gg|cs\.trade|shadowpay(\.com)?|qqskins|skinswap|tradeit(\.gg)?|cs\.money|skinport|waxpeer|skinbaron|lis-skins|rapidskins)\b/i;
  datos.juegos = datos.juegos.filter((j) => j.tipo !== "skins" || MERC_SKINS.test(j.titulo || ""));
  BUSCADOR = datos.buscador || "";
  const tiendaPorId = Object.fromEntries(datos.tiendas.map((t) => [t.id, t]));
  // Regiones en dólares: misma web en /latam/ (Latinoamérica) y en /us/ (Estados Unidos), cada una con su archivo de precios
  const REGIONES = [
    { id: "latam", archivo: "precios-latam.json", nombre: "Latinoamérica", lang: "es-419", marca: "PILLAO_LATAM", fichas: +(process.env.LATAM_FICHAS || 8000) },
    { id: "us", archivo: "precios-us.json", nombre: "Estados Unidos", lang: "en-US", marca: "PILLAO_US", fichas: +(process.env.US_FICHAS || 8000) },
    { id: "de", archivo: "precios-de.json", nombre: "Alemania", lang: "de-DE", marca: "PILLAO_DE", fichas: +(process.env.DE_FICHAS || 6000), moneda: "EUR" },
    { id: "fr", archivo: "precios-fr.json", nombre: "Francia", lang: "fr-FR", marca: "PILLAO_FR", fichas: +(process.env.FR_FICHAS || 6000), moneda: "EUR" },
    { id: "pt", archivo: "precios-pt.json", nombre: "Portugal", lang: "pt-PT", marca: "PILLAO_PT", fichas: +(process.env.PT_FICHAS || 3000), moneda: "EUR" },
    { id: "it", archivo: "precios-it.json", nombre: "Italia", lang: "it-IT", marca: "PILLAO_IT", fichas: +(process.env.IT_FICHAS || 3000), moneda: "EUR" },
    { id: "be", archivo: "precios-be.json", nombre: "Bélgica", lang: "fr-BE", marca: "PILLAO_BE", fichas: +(process.env.BE_FICHAS || 3000), moneda: "EUR" },
    { id: "nl", archivo: "precios-nl.json", nombre: "Países Bajos", lang: "nl-NL", marca: "PILLAO_NL", fichas: +(process.env.NL_FICHAS || 3000), moneda: "EUR" },
    { id: "uk", archivo: "precios-uk.json", nombre: "Reino Unido", lang: "en-GB", marca: "PILLAO_UK", fichas: +(process.env.UK_FICHAS || 4000), moneda: "GBP" },
    ...PAISES_PAG.map((p) => ({ id: p.id, pais: p, archivo: "precios-latam.json", nombre: p.nombre, lang: p.lang, marca: "PILLAO_LATAM", fichas: +(process.env.PAIS_FICHAS || 3000), moneda: p.cod })),
  ];
  for (const r of REGIONES) { if (r.pais) continue; try { r.datos = completar(JSON.parse(cjsNet(await readFile(join(RAIZ, r.archivo), "utf8")))); } catch {} r.hay = !!(r.datos && r.datos.juegos && r.datos.juegos.length); r.fichasL = []; r.chollosL = []; }
  // Fotos: si un juego no tiene, se busca la misma (mismo nombre, sin plataforma ni región) en el resto de países o en España
  {
    const clave = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[™®©]/g, "")
      .replace(/\b(nintendo switch 2 edition|nintendo switch|switch 2|ps5|ps4|playstation [45]|xbox (one|series x\|s|series)|pc|steam|global|europe|eu|united states|usa|us|uk|latam|edicion estandar|standard edition|cd key|key|digital code|clave)\b/g, " ")
      .replace(/[^a-z0-9]+/g, " ").trim();
    const todos = [datos, ...REGIONES.filter((r) => r.datos).map((r) => r.datos)], fotos = new Map();
    for (const d of todos) for (const j of d.juegos || []) if ((j.img || j.cov) && j.tipo !== "tarjeta") { const k = j.tipo + "|" + clave(j.titulo); if (k.length > 6 && !fotos.has(k)) fotos.set(k, [j.img, j.cov]); }
    let puestas = 0;   // las tarjetas regalo no: llevan nuestra foto personalizada
    for (const d of todos) for (const j of d.juegos || []) if (!j.img && !j.cov && j.tipo !== "tarjeta") { const f = fotos.get(j.tipo + "|" + clave(j.titulo)); if (f) { j.img = f[0]; j.cov = f[1]; puestas++; } }
    console.log(`Fotos: ${puestas} juegos sin foto la cogen del mismo juego en otro país`);
    // Fotos comprimidas (scripts/fotos.mjs): la de la tienda se cambia por la nuestra en WebP (/img/<huella>.webp), mucho más ligera
    let mapaF = {}; try { mapaF = JSON.parse(readFileSync(join(RAIZ, ".fotos", "mapa.json"), "utf8")); } catch {}
    let nF = 0;
    // Solo si hay un dominio de fotos que NO pase por el Worker (FOTOS_BASE, p. ej. https://img.pillaojuegos.com/ = R2 público):
    // servirlas por el Worker gasta una solicitud por foto y se come el plan de Cloudflare
    const BASE_F = process.env.FOTOS_BASE || "";
    const comp = (v) => { const h = BASE_F && v && mapaF[v]; return h && /^[0-9a-f]{16}$/.test(h) ? (nF++, BASE_F + h + ".webp") : v; };
    // Steam («s:», «sc:»): scripts/fotos.mjs guarda dos versiones, «|v2» (carátula vertical, la de la lista) y «|h» (horizontal)
    const st = (v) => typeof v === "string" && /^sc?:/.test(v);
    const compS = (k) => { const h = BASE_F && mapaF[k]; return h && /^[0-9a-f]{16}$/.test(h) ? BASE_F + h + ".webp" : null; };
    const compV = (k) => compS(k + "|v2") || compS(k + "|v");   // la primera versión vale mientras se rehace la nueva
    let nS = 0;
    for (const d of todos) for (const j of d.juegos || []) {
      const v = st(j.cov) ? compV(j.cov) : (!j.cov && st(j.img) ? compV(j.img) : null);
      const h = st(j.img) ? compS(j.img + "|h") : null;
      // La horizontal solo si la lista ya tiene su carátula vertical (si no, la lista recortaría la horizontal)
      if (h && (v || (j.cov && !st(j.cov)))) { j.img = h; nS++; }
      if (v) { j.cov = v; nS++; }
      if (j.img && !st(j.img)) j.img = comp(j.img); if (j.cov && !st(j.cov)) j.cov = comp(j.cov);
    }
    if (nS) console.log(`Fotos: ${nS} fotos de Steam cambiadas por las comprimidas`);
    let nT = 0;
    for (const d of todos) for (const j of d.juegos || []) if (j.tipo === "tarjeta" && !j.img && !j.cov && !TJ_IMG.has(j.id)) {
      const u = compS(claveTarjeta(j) || ""); if (u) { TJ_IMG.set(j.id, u); nT++; }
    }
    if (nT) console.log(`Fotos: ${nT} tarjetas regalo con su imagen para Google`);
    if (Object.keys(mapaF).length) console.log(`Fotos: ${nF} fotos de tiendas cambiadas por las comprimidas`);
  }
  // Cada país de Latinoamérica: los juegos más populares de /latam/, con precios en su moneda y solo las ofertas que valen en ese país
  const baseL = REGIONES.find((r) => r.id === "latam");
  for (const r of REGIONES) if (r.pais) {
    r.fichasL = []; r.chollosL = []; r.guiasL = []; r.hay = false;
    const tasa = baseL && baseL.hay && baseL.datos.monedas && baseL.datos.monedas[r.pais.cod];
    if (!tasa) continue;
    const dec = (n) => +(n / tasa).toFixed(tasa < 0.01 ? 0 : 2);
    const vale = (o) => { const m = /(?:^|· )Solo ([^·]*)/.exec(o.condicion || ""); return !m || m[1].includes(r.pais.nombre); };
    const juegos = [];
    for (const j of [...baseL.datos.juegos].sort((a, b) => (a.pop || 99999) - (b.pop || 99999))) {
      if (juegos.length >= r.fichas + 50) break;
      const ofertas = (j.ofertas || []).filter(vale).map((o) => ({ ...o, precio: dec(o.precio), ...(o.regular ? { regular: dec(o.regular) } : {}), ...(o.envio ? { envio: dec(o.envio) } : {}) }));
      if (!ofertas.length) continue;
      juegos.push({ ...j, ofertas, ...(j.minimo ? { minimo: dec(j.minimo) } : {}) });
    }
    r.datos = { ...baseL.datos, juegos, monedas: undefined }; r.hay = juegos.length > 0;
  }
  // Cupones automáticos de Admitad (config/cupones-auto.json, lo actualiza cada día «Cupones de Admitad»): van con las marcas de región
  let cupAuto = []; try { cupAuto = JSON.parse(await readFile(join(RAIZ, "config", "cupones-auto.json"), "utf8")); } catch {}
  const hoyC = new Date().toISOString().slice(0, 10);
  cupAuto = cupAuto.filter((c) => !c.hasta || c.hasta >= hoyC).map(({ t, c, pct, hasta, para, txt }) => ({ t, c, pct, hasta, para, txt }));
  const marcas = "<script>" + `window.PILLAO_VER=${JSON.stringify(Date.now().toString(36))};` + REGIONES.filter((r) => r.hay).map((r) => `window.${r.marca}=true;`).join("") + `window.PILLAO_CUPONES=${JSON.stringify(cupAuto).replace(/</g, "\\u003c")};` + "</script>\n</head>";
  await rm(SALIDA, { recursive: true, force: true });
  await mkdir(SALIDA, { recursive: true });

  // Marcas de tarjetas regalo con página en España (portada y fichas las enlazan)
  const TJ_ES = marcasTJ(datos); TJ_OK = TJ_ES;
  // Guías de compra de España (solo de juegos con ficha: se calculan con los que van a tener página)
  ponerRanking(datos, tiendaPorId);
  const GUIAS_ES = guiasDe(datos.juegos.filter((j) => j.ofertas?.length && /^[a-z0-9-]{1,80}$/.test(j.id))); ponerGuias(GUIAS_ES);
  // 1. La web de siempre
  for (const f of await readdir(RAIZ)) {
    if (/^(index|legal)\.html$/.test(f)) {
      let html = await readFile(join(RAIZ, f), "utf8");
      if (f === "index.html" && REGIONES.some((r) => r.hay)) html = html.replace("</head>", marcas);
      if (f === "index.html") html = geoPortada(html, "", datos.actualizado);
      if (f === "index.html") { const r = faqPortada(html); html = r.html; FAQ_ES = r.pares; }
      if (f === "index.html") html = html.replace("</head>", scriptTJ() + "\n</head>");
      await writeFile(join(SALIDA, f), proteger(html, datos.buscador));
    }
    else if (/\.(html|txt|svg|png|ico)$/.test(f) || /^og-[a-z]+\.jpg$/.test(f) || f === "minimos.json" || f === "idiomas.js" || f === "aviso-ficha.js" || f === "banners.js") {
      if (esb && f.endsWith(".js")) { try { await writeFile(join(SALIDA, f), esb.transformSync(await readFile(join(RAIZ, f), "utf8"), { loader: "js", minify: true, target: "es2018", legalComments: "none" }).code); continue; } catch (e) { console.log("Sin minificar", f, e.message.split("\n")[0]); } }
      await cp(join(RAIZ, f), join(SALIDA, f));
    }
  }
  for (const d of ["fonts", "data/historial", "logos"]) if (existsSync(join(RAIZ, d))) await cp(join(RAIZ, d), join(SALIDA, d), { recursive: true });
  // El catálogo en dos partes: los juegos más populares (y las tiendas y packs) llegan primero y se ven al momento;
  // el resto lo pide la web en segundo plano y lo añade sin que se note
  const todo = comprimir(datos);
  const PRIMEROS = 800;
  // En la primera parte van los 800 más populares y, además, los 150 primeros de cada tipo (software, tarjetas, DLC, skins, ediciones):
  // así, si alguien entra con un filtro puesto (p. ej. Software), su lista sale al momento sin esperar al resto del catálogo
  const primerosDe = (js) => { const orden = [...js].sort((a, b) => (a.pop || 99999) - (b.pop || 99999) || (b.ofertas || []).length - (a.ofertas || []).length);
    const ids = new Set(orden.slice(0, PRIMEROS).map((j) => j.id));
    for (const t of ["software", "tarjeta", "dlc", "skins", "edicion"]) orden.filter((j) => j.tipo === t).slice(0, 150).forEach((j) => ids.add(j.id));
    return ids; };
  const primeros = primerosDe(todo.juegos);
  // Los totales los calcula la web con todo el catálogo; aquí se guardan los de la última vez para enseñarlos desde el primer momento
  const totales = totalesWeb(todo.juegos);
  await writeFile(join(SALIDA, "precios.json"), JSON.stringify({ ...todo, totales, juegos: todo.juegos.filter((j) => primeros.has(j.id)), resto: "precios-resto.json" }) + "\n");
  // Versión aún más ligera para el modo servidor (Cloudflare): lo demás se lo pide la portada al Worker. Si algo falla, la portada
  // vuelve a precios.json y al catálogo entero como siempre
  const ligeros = (js, ids) => new Set(js.filter((j) => ids.has(j.id)).sort((a, b) => (a.pop || 99999) - (b.pop || 99999)).slice(0, 100).map((j) => j.id));
  const lig = ligeros(todo.juegos, primeros);
  await writeFile(join(SALIDA, "precios-srv.json"), JSON.stringify({ ...todo, totales, juegos: todo.juegos.filter((j) => lig.has(j.id)), resto: "precios-resto.json" }) + "\n");
  // Aviso de precios nuevos: un archivo diminuto (fecha de la última actualización) que Cloudflare sirve gratis, sin pasar por el Worker.
  // La portada lo mira y solo pide los precios (al Worker) cuando esta fecha cambia
  await writeFile(join(SALIDA, "ultima-act.txt"), String(todo.actualizado || ""));
  await writeFile(join(SALIDA, "precios-resto.json"), JSON.stringify({ prefijos: todo.prefijos, juegos: todo.juegos.filter((j) => !primeros.has(j.id)) }) + "\n");
  await writeFile(join(SALIDA, ".nojekyll"), "");
  for (const reg of REGIONES) if (reg.hay) {
    const latam = reg.datos, fichasLatam = reg.fichasL, chollosLatam = reg.chollosL, D = reg.id;
    NREG = reg.nombre;
    await mkdir(join(SALIDA, D), { recursive: true });
    // Fichas de Latinoamérica: los juegos más populares (no todos, para no pasar del tamaño máximo de la web)
    const LATAM_FICHAS = reg.fichas;
    // Las más buscadas y, además, todas las tarjetas regalo del país (PSN, Steam, Xbox…: la gente las busca por su país y
    // antes ninguna llegaba a tener ficha propia fuera de España, porque no tienen puesto de popularidad)
    const validas = [...latam.juegos].filter((j) => /^[a-z0-9-]{1,80}$/.test(j.id) && j.ofertas.length).sort((a, b) => (a.pop || 99999) - (b.pop || 99999));
    // Solo las tarjetas que valen en ese país: fuera las de otra moneda («Steam Wallet ARS 1000» en EE. UU.) o de otro país
    const MON_OK = { uk: ["GBP", "£"], us: ["USD", "\\$"], latam: ["USD", "\\$"] }[D] || (reg.pais ? [reg.pais.cod, "USD", "\\$"] : ["EUR", "€"]);
    const MONEDAS_T = /\b(EUR|USD|GBP|ARS|BRL|MXN|CLP|COP|PEN|PYG|VES|TRY|INR|PLN|CAD|AUD|JPY|KRW|SAR|AED|CHF|SEK|NOK|DKK|CZK|HUF|RON|ZAR|NZD|SGD|HKD|IDR|THB|PHP|MYR|TWD|CNY|UAH|RUB|KZT)\b|€|£|\$/g;
    const PAIS_T = /\b(argentina|turkey|t[uü]rkiye|india|brazil|brasil|mexico|méxico|chile|colombia|peru|perú|japan|korea|saudi|ksa|uae|emirates|kuwait|qatar|oman|bahrain|egypt|south africa|australia|new zealand|canada|poland|hungary|czech|romania|sweden|norway|denmark|switzerland|ukraine|russia|kazakhstan|indonesia|thailand|philippines|malaysia|singapore|hong kong|taiwan|china|vietnam|nigeria|morocco|mena|latam|usa|united states|uk|united kingdom|germany|france|italy|spain|portugal|netherlands|belgium|austria|ireland)\b/gi;
    const PAIS_REG = { uk: /united kingdom|^uk$/i, us: /usa|united states/i, de: /germany|austria/i, fr: /france/i, it: /italy/i, es: /spain/i, pt: /portugal/i, nl: /netherlands/i, be: /belgium|france|netherlands/i }[D];
    const vale = (j) => { const t = j.titulo || "";
      const mons = (t.match(MONEDAS_T) || []); if (mons.some((m) => !MON_OK.some((x) => new RegExp("^" + x + "$").test(m)))) return false;
      const ps = (t.match(PAIS_T) || []); return ps.every((x) => (PAIS_REG && PAIS_REG.test(x)) || (reg.pais && new RegExp(reg.pais.nombre, "i").test(x)) || (D === "latam" && /latam/i.test(x))); };
    const conFicha = validas.slice(0, LATAM_FICHAS).concat(validas.slice(LATAM_FICHAS).filter((j) => j.tipo === "tarjeta" && vale(j)).slice(0, reg.pais ? 200 : 3000));
    const tiendaL = Object.fromEntries((latam.tiendas || []).map((t) => [t.id, t]));
    MONEDA = reg.moneda || "USD"; EN_REGION = true;
    PRE = D + "/"; TJ_OK = marcasTJ({ ...latam, juegos: conFicha }, tiendaL); ponerGuias(guiasDe(conFicha)); ponerRanking(latam, tiendaL, { us: "en-US", uk: "en-GB", de: "de-DE", fr: "fr-FR", be: "fr-BE", pt: "pt-PT", br: "pt-BR", it: "it-IT", nl: "nl-NL" }[D]); PRE = "";
    for (let i = 0; i < conFicha.length; i++) {
      const j = conFicha[i];
      for (const o of j.ofertas) { if (o.stock === undefined) o.stock = true; }
      const rel = conFicha.slice(Math.max(0, i - 4), i).concat(conFicha.slice(i + 1, i + 9)).slice(0, 10);
      const html = paginaJuego(j, tiendaL, rel, latam.actualizado || datos.actualizado, D + "/");
      if (!html) continue;
      await mkdir(join(SALIDA, D, "juego", j.id), { recursive: true });
      await writeFile(join(SALIDA, D, "juego", j.id, "index.html"), html);
      j.fp = 1; fichasLatam.push(j.id);
    }
    // Chollos de Latinoamérica: mismas páginas que en España (las de plataformas, precio y mínimo; las de tiendas que hay allí), en dólares
    PRE = D + "/";
    const dl = { ...latam, juegos: conFicha.filter((j) => j.fp) };
    for (const o of OFERTAS) if ((!o.tienda || tiendaL[o.tienda]) && chollosDe(dl, o).secciones.length) chollosLatam.push(o.ruta);
    RUTAS_OK = new Set(chollosLatam);
    TJ_OK = new Set([...TJ_OK].filter((sl) => RUTAS_OK.has("tarjetas-regalo-" + sl)));
    for (const o of OFERTAS) {
      if (!RUTAS_OK.has(o.ruta)) continue;
      await mkdir(join(SALIDA, D, o.ruta), { recursive: true });
      await writeFile(join(SALIDA, D, o.ruta, "index.html"), paginaOfertas(dl, tiendaL, o));
    }
    await mkdir(join(SALIDA, D, "chollos"), { recursive: true });
    await writeFile(join(SALIDA, D, "chollos", "index.html"), paginaChollos(dl));
    await writeFile(join(SALIDA, D, "chollos", "feed.xml"), FEED_CHOLLOS);
    reg.guiasL = GUIAS.map((g) => g.base.id);
    reg.guiasTop = GUIAS.slice(0, 6).map((g) => [g.base.id, g.base.titulo]);
    for (const g of GUIAS) { await mkdir(join(SALIDA, D, "guia", g.base.id), { recursive: true }); await writeFile(join(SALIDA, D, "guia", g.base.id, "index.html"), paginaGuia(g, tiendaL, latam.actualizado)); }
    { const h = paginaRanking(latam, tiendaL); if (h) { await mkdir(join(SALIDA, D, "tiendas-mas-baratas"), { recursive: true }); await writeFile(join(SALIDA, D, "tiendas-mas-baratas", "index.html"), h); } }
    PRE = ""; MONEDA = "EUR"; RUTAS_OK = null; EN_REGION = false;
    const tl = comprimir({ ...latam, buscador: undefined });
    const primL = primerosDe(tl.juegos);
    const totL = totalesWeb(latam.juegos); if (D === "latam") totL.paises = Object.fromEntries(Object.entries(PAISES_LATAM).map(([c, nom]) => [c, totalesWeb(latam.juegos, nom)]));
    if (!reg.pais) {
    await writeFile(join(SALIDA, D, "precios.json"), JSON.stringify({ ...tl, totales: totL, juegos: tl.juegos.filter((j) => primL.has(j.id)), resto: D + "/precios-resto.json" }) + "\n");
    const ligL = ligeros(tl.juegos, primL);
    await writeFile(join(SALIDA, D, "precios-srv.json"), JSON.stringify({ ...tl, totales: totL, juegos: tl.juegos.filter((j) => ligL.has(j.id)), resto: D + "/precios-resto.json" }) + "\n");
    await writeFile(join(SALIDA, D, "ultima-act.txt"), String(tl.actualizado || ""));
    await writeFile(join(SALIDA, D, "precios-resto.json"), JSON.stringify({ prefijos: tl.prefijos, juegos: tl.juegos.filter((j) => !primL.has(j.id)) }) + "\n");
    }
    // La página es la misma que la de Europa: base en la raíz (logos, fuentes, legal…), región LATAM y su dirección propia
    // La moneda en la que se ven los precios: euros, libras, la del país (pesos, reales…) o dólares (Latinoamérica y EE. UU.)
    const monedaTxt = reg.moneda === "EUR" ? "en euros" : reg.moneda === "GBP" ? "en libras" : reg.pais?.iso === "BR" ? "en reales" : reg.pais ? "en " + reg.pais.mon : "en dólares";
    const html = (await readFile(join(RAIZ, "index.html"), "utf8"))
      .replace("<head>", '<head>\n<base href="/">')
      .replace("</head>", `<script>window.PILLAO_REGION="${reg.pais ? "latam" : D}"${reg.pais ? `;window.PILLAO_PAIS="${reg.pais.iso}"` : ""}</script>\n` + marcas)
      .replace('<link rel="canonical" href="https://pillaojuegos.com/">', `<link rel="canonical" href="https://pillaojuegos.com/${D}/">`)
      .replace('<title>Pillaojuegos · Pillao Juegos: comparador de precios de videojuegos</title>', `<title>Pillao Juegos: comparador de precios de videojuegos en ${reg.nombre}</title>`)
      .replace('content="Pillao Juegos: comparador de precios de videojuegos. Compara juegos digitales, en disco y de segunda mano en más de 40 tiendas españolas y encuentra el más barato."', `content="Compara precios de juegos, claves, DLC y tarjetas regalo para ${reg.nombre}: Steam, PlayStation, Xbox, Nintendo y más de 30 tiendas, ${monedaTxt} y actualizados cada pocas horas."`)
      .replace('<meta property="og:url" content="https://pillaojuegos.com/">', `<meta property="og:url" content="https://pillaojuegos.com/${D}/">`)
      .replace('<html lang="es">', `<html lang="${reg.lang}">`)
      // Para redes (og/twitter): el mismo título y descripción del país, que luego se traducen
      .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*"/g, `$1Pillao Juegos: comparador de precios de videojuegos en ${reg.nombre}"`)
      .replace(/(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*"/g, `$1Compara precios de juegos, claves, DLC y tarjetas regalo para ${reg.nombre}: Steam, PlayStation, Xbox, Nintendo y más de 30 tiendas, ${monedaTxt} y actualizados cada pocas horas."`)
      .replace("<body>", '<body class="latam">')
      .replace("</head>", scriptTJ() + "\n</head>");   // sin esperar al JavaScript: la cabecera sale ya sin disco ni segunda mano (no salta)
    await writeFile(join(SALIDA, D, "index.html"), proteger(geoPortada(html, D + "/", latam.actualizado || datos.actualizado), datos.buscador));
    TJ_OK = new Set(); ponerGuias([]); RANK_TOP = [];
    console.log(`${reg.nombre}: ${totL.juegos} productos, ${totL.ofertas} ofertas en /${D}/, ${fichasLatam.length} fichas de juego`);
  }
  // VPN: data/vpn-web.json (data/vpn.json con los enlaces de afiliado; lo lee la portada) y la página del comparador en /vpn/
  if (existsSync(join(RAIZ, "data", "vpn.json"))) {
    const { cuerpoVpn, enlaceVpn } = await import("./vpn.mjs");
    const vpn = JSON.parse(await readFile(join(RAIZ, "data", "vpn.json"), "utf8"));
    let enl = {}; try { enl = JSON.parse(await readFile(join(RAIZ, "config", "admitad-enlaces.json"), "utf8")); } catch {}
    const web = { ...vpn, _nota: undefined, vpns: vpn.vpns.map((v) => ({ ...v, url: enlaceVpn(v, enl) })) };
    await mkdir(join(SALIDA, "data"), { recursive: true });
    await writeFile(join(SALIDA, "data", "vpn-web.json"), JSON.stringify(web) + "\n");
    const { cuerpo, jsonld, desde } = cuerpoVpn(vpn, enl, "../");
    await mkdir(join(SALIDA, "vpn"), { recursive: true });
    await writeFile(join(SALIDA, "vpn", "index.html"), plantilla({ titulo: "Comparador de VPN: compara precios y paga lo justo | Pillao", descripcion: `Compara VPN por precio real al mes (desde ${desde}), dispositivos, servidores para jugar y para saltar bloqueos. Comprobadas cada semana.`, canonica: SITIO + "vpn/", raiz: "../", cuerpo, jsonld }));
    // El mismo comparador en cada país (/de/vpn/, /us/vpn/, /mx/vpn/…): se traduce más abajo con el resto de páginas del país
    const cR = cuerpoVpn(vpn, enl, "../../");
    for (const r of REGIONES) if (r.hay) {
      MONEDA = r.moneda || "USD";   // el símbolo del logo (€, £ o $) de ese país
      await mkdir(join(SALIDA, r.id, "vpn"), { recursive: true });
      await writeFile(join(SALIDA, r.id, "vpn", "index.html"), plantilla({ titulo: `Comparador de VPN en ${r.nombre}: compara precios y paga lo justo | Pillao`, descripcion: `Compara VPN por precio real al mes (desde ${cR.desde}), dispositivos, servidores para jugar y para saltar bloqueos. Comprobadas cada semana.`, canonica: `${SITIO}${r.id}/vpn/`, raiz: "../../", cuerpo: cR.cuerpo, jsonld: cR.jsonld , inicio: `/${r.id}/` }));
    }
  }
  MONEDA = "EUR";
  // Antivirus: data/antivirus-web.json (lo lee la portada) y el comparador en /antivirus/ (sale de data/antivirus.json, de scripts/antivirus_feed.py)
  if (existsSync(join(RAIZ, "data", "antivirus.json"))) {
    const { cuerpoAntivirus } = await import("./antivirus.mjs");
    const av = JSON.parse(await readFile(join(RAIZ, "data", "antivirus.json"), "utf8"));
    if (av.planes?.length) {
      await mkdir(join(SALIDA, "data"), { recursive: true });
      await writeFile(join(SALIDA, "data", "antivirus-web.json"), JSON.stringify(av) + "\n");
      const { cuerpo, jsonld, desde } = cuerpoAntivirus(av, "../");
      await mkdir(join(SALIDA, "antivirus"), { recursive: true });
      await writeFile(join(SALIDA, "antivirus", "index.html"), plantilla({ titulo: "Comparador de antivirus: compara precios y paga lo justo | Pillao", descripcion: `Compara ${av.planes.length} planes de antivirus por dispositivos y años (desde ${desde} al año): Panda, Norton, Bitdefender, ESET, Kaspersky, McAfee y más, con lo que trae cada uno.`, canonica: SITIO + "antivirus/", raiz: "../", cuerpo, jsonld }));
      const cA = cuerpoAntivirus(av, "../../");
      for (const r of REGIONES) if (r.hay) {
        MONEDA = r.moneda || "USD";
        await mkdir(join(SALIDA, r.id, "antivirus"), { recursive: true });
        await writeFile(join(SALIDA, r.id, "antivirus", "index.html"), plantilla({ titulo: `Comparador de antivirus en ${r.nombre}: compara precios y paga lo justo | Pillao`, descripcion: `Compara ${av.planes.length} planes de antivirus por dispositivos y años (desde ${cA.desde} al año): Panda, Norton, Bitdefender, ESET, Kaspersky, McAfee y más, con lo que trae cada uno.`, canonica: `${SITIO}${r.id}/antivirus/`, raiz: "../../", cuerpo: cA.cuerpo, jsonld: cA.jsonld , inicio: `/${r.id}/` }));
      }
    }
  }
  MONEDA = "EUR";
  // Cuentas de juego personales: data/cuentas-eur/gbp/usd.json (las saca scripts/cuentas.mjs; las lee el botón «Cuentas» de las portadas)
  for (const m of ["eur", "gbp", "usd"]) {
    if (existsSync(join(RAIZ, "data", `cuentas-${m}.json`))) {
      await mkdir(join(SALIDA, "data"), { recursive: true });
      await writeFile(join(SALIDA, "data", `cuentas-${m}.json`), await readFile(join(RAIZ, "data", `cuentas-${m}.json`)));
    }
  }
  // Bloqueador de anuncios: data/sinanuncios-web.json (lo lee la pestaña «Sin anuncios» de la portada) y el comparador en /sin-anuncios/ (sale de data/adguard.json)
  if (existsSync(join(RAIZ, "data", "adguard.json"))) {
    const { cuerpoSinAnuncios, enlaceAdguard } = await import("./sinanuncios.mjs");
    const ag = JSON.parse(await readFile(join(RAIZ, "data", "adguard.json"), "utf8"));
    if (ag.planes?.length) {
      await mkdir(join(SALIDA, "data"), { recursive: true });
      await writeFile(join(SALIDA, "data", "sinanuncios-web.json"), JSON.stringify({ comprobado: ag.comprobado, url: enlaceAdguard(ag), planes: ag.planes }) + "\n");
      const { cuerpo, jsonld, desde } = cuerpoSinAnuncios(ag, "../");
      const desc = (d) => `Bloquea anuncios, pop-ups y rastreadores en el ordenador, el móvil y la tele, también en YouTube y en las apps. Compara los planes de AdGuard (desde ${d} al mes) y paga lo justo.`;
      await mkdir(join(SALIDA, "sin-anuncios"), { recursive: true });
      await writeFile(join(SALIDA, "sin-anuncios", "index.html"), plantilla({ titulo: "Bloqueador de anuncios: quita los anuncios de todo y paga lo justo | Pillao", descripcion: desc(desde), canonica: SITIO + "sin-anuncios/", raiz: "../", cuerpo, jsonld }));
      const cS = cuerpoSinAnuncios(ag, "../../");
      for (const r of REGIONES) if (r.hay) {
        MONEDA = r.moneda || "USD";
        await mkdir(join(SALIDA, r.id, "sin-anuncios"), { recursive: true });
        await writeFile(join(SALIDA, r.id, "sin-anuncios", "index.html"), plantilla({ titulo: `Bloqueador de anuncios en ${r.nombre}: quita los anuncios de todo y paga lo justo | Pillao`, descripcion: desc(cS.desde), canonica: `${SITIO}${r.id}/sin-anuncios/`, raiz: "../../", cuerpo: cS.cuerpo, jsonld: cS.jsonld, inicio: `/${r.id}/` }));
      }
    }
  }
  MONEDA = "EUR";
  // Con dominio propio la web está en la raíz: aquí sí vale un robots.txt que indique el sitemap
  // ClaudeBot (el robot de Anthropic que recoge páginas para entrenar, no el buscador) llegó a pedir ~39.000 páginas por hora y se comía
  // el plan del Worker: como mucho una cada 10 segundos (360 por hora) y sin direcciones con «?». Claude-SearchBot y Claude-User
  // (los que hacen que Claude nos encuentre y nos recomiende) siguen entrando sin límite. Las direcciones /api/ son solo para la propia web.
  // «/?aviso=<juego>» (la campana de cada ficha) era el agujero: ~200.000 direcciones distintas de la portada que ClaudeBot recorría una a una
  await writeFile(join(SALIDA, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /panel.html\nDisallow: /api/\nDisallow: /*?aviso=\n\nUser-agent: ClaudeBot\nCrawl-delay: 10\nAllow: /\nDisallow: /panel.html\nDisallow: /api/\nDisallow: /*?\n\nSitemap: ${SITIO}sitemap.xml\n`);
  await writeFile(join(SALIDA, "paginas.css"), estilos());

  // 2. Una página por juego
  TJ_OK = TJ_ES; ponerGuias(GUIAS_ES);
  const juegos = datos.juegos.filter((j) => /^[a-z0-9-]{1,80}$/.test(j.id));
  let n = 0;
  const hechas = [];
  for (let i = 0; i < juegos.length; i++) {
    const j = juegos[i];
    // juegos de alrededor en popularidad: enlaces internos para que Google llegue a todos
    const relacionados = juegos.slice(Math.max(0, i - 4), i).concat(juegos.slice(i + 1, i + 9)).slice(0, 10);
    const html = paginaJuego(j, tiendaPorId, relacionados, datos.actualizado);
    if (!html) continue;
    await mkdir(join(SALIDA, "juego", j.id), { recursive: true });
    await writeFile(join(SALIDA, "juego", j.id, "index.html"), html);
    hechas.push(j); n++;
  }

  // 3. Páginas de ofertas por búsqueda
  for (const o of OFERTAS) { await mkdir(join(SALIDA, o.ruta), { recursive: true }); await writeFile(join(SALIDA, o.ruta, "index.html"), paginaOfertas(datos, tiendaPorId, o)); }
  for (const g of GUIAS_ES) { await mkdir(join(SALIDA, "guia", g.base.id), { recursive: true }); await writeFile(join(SALIDA, "guia", g.base.id, "index.html"), paginaGuia(g, tiendaPorId, datos.actualizado)); }
  { const h = paginaRanking(datos, tiendaPorId); if (h) { await mkdir(join(SALIDA, "tiendas-mas-baratas"), { recursive: true }); await writeFile(join(SALIDA, "tiendas-mas-baratas", "index.html"), h); } }
  await mkdir(join(SALIDA, "quienes-somos"), { recursive: true }); await writeFile(join(SALIDA, "quienes-somos", "index.html"), paginaQuienes(datos));
  await mkdir(join(SALIDA, "chollos"), { recursive: true }); await writeFile(join(SALIDA, "chollos", "index.html"), paginaChollos(datos)); await writeFile(join(SALIDA, "chollos", "feed.xml"), FEED_CHOLLOS);

  // 3b. Google: cada página dice cuáles son sus versiones para las otras regiones (hreflang), para que en cada país
  // salga la buena (Venezuela → /latam/, EE. UU. → /us/, España → la raíz). x-default: la de España.
  const IDIOMA_REG = { "": "es-ES", latam: "es-419", us: "en-US", de: "de-DE", fr: "fr-FR", pt: "pt-PT", it: "it-IT", be: "fr-BE", nl: "nl-NL", uk: "en-GB", ...Object.fromEntries(PAISES_PAG.map((p) => [p.id, p.lang])) };
  const LOCALE_REG = { "": "es_ES", latam: "es_LA", us: "en_US", de: "de_DE", fr: "fr_FR", pt: "pt_PT", it: "it_IT", be: "fr_BE", nl: "nl_NL", uk: "en_GB", ...Object.fromEntries(PAISES_PAG.map((p) => [p.id, p.lang.replace("-", "_")])) };
  // Pie de la portada con el mapa de la web (columnas de enlaces, como las tiendas grandes): se rellena al final, cuando ya
  // están escritas todas las páginas, y solo enlaza las que existen en cada país (así ningún enlace da 404)
  {
    // Moneda de las páginas «por menos de X» en el pie: euros (""), libras o dólares; en los países de Latinoamérica no se enlazan
    const simPie = (D) => { const r = REGIONES.find((x) => x.id === D); if (!D || (r && r.moneda === "EUR")) return ""; return D === "uk" ? "£" : D === "us" ? "$" : null; };
    const PIE_VER = (id) => `<label class="pie-col-mas" for="${id}"><span class="pm-m">Ver más</span><span class="pm-n">Ver menos</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></label>`;
    const PREF_TIENDAS = ["chollos-instant-gaming", "chollos-kinguin", "chollos-gog", "chollos-g2a", "chollos-gamivo", "chollos-k4g", "chollos-gamesplanet", "chollos-cjs-cd-keys", "chollos-eneba", "chollos-difmark"];
    const PREF_SAGAS = ["saga-grand-theft-auto", "saga-call-of-duty", "saga-resident-evil", "saga-pokemon", "saga-the-witcher", "saga-super-mario", "saga-assassin-s-creed", "saga-final-fantasy", "saga-battlefield", "saga-forza", "saga-kirby"];
    const ORUTA = new Map(OFERTAS.map((o) => [o.ruta, o]));
    const mapa = (D, guias) => {
      const pre = D ? D + "/" : "", hay = (r) => existsSync(join(SALIDA, D, r, "index.html"));
      const li = (r, t, nt) => `<li><a href="/${pre}${r}/"${nt ? " data-no-trad" : ""}>${esc(t)}</a></li>`;
      // Cada columna: 7 enlaces a la vista y el resto tras «Ver más» (están en el HTML desde el principio: Google los lee igual)
      const col = (tit, items, max = 16) => { items = items.slice(0, max); if (!items.length) return "";
        const id = "pm-" + tit.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
        return `<div class="pie2-col"><h3>${tit}</h3>${items.length > 7 ? `<input type="checkbox" class="pie-chk" id="${id}">` : ""}<ul>${items.map((x, i) => i < 7 ? x : x.replace("<li>", '<li class="extra">')).join("")}</ul>${items.length > 7 ? PIE_VER(id) : ""}</div>`; };
      const baratos = [["juegos-baratos-pc", "PC"], ["juegos-baratos-playstation", "PlayStation"], ["juegos-baratos-xbox", "Xbox"], ["juegos-baratos-nintendo-switch", "Nintendo Switch"],
        ["juegos-en-su-minimo-historico", "En su mínimo histórico"], ["juegos-por-menos-de-5-euros", "Por menos de 5 €"]].filter(([r]) => hay(r)).map(([r, t]) => li(r, t))
        .concat(simPie(D) === null ? [] : [10, 20, 30].flatMap((mx) => GRUPOS_PL.map(([sl]) => `juegos-${sl}-por-menos-de-${mx}-euros`)).filter((r) => hay(r) && ORUTA.has(r))
          .map((r) => li(r, simPie(D) ? ORUTA.get(r).h1.replace(/(\d+) €/, simPie(D) + "$1") : ORUTA.get(r).h1)));
      const ORDEN_TJ = ["playstation", "steam", "xbox", "nintendo-eshop", "google-play", "amazon", "spotify", "crunchyroll", "apple", "netflix", "roblox", "fortnite", "ea-fc-points", "riot"];
      const tarjetas = ORDEN_TJ.map((sl) => TJ_PAG.find((x) => x[0] === sl)).filter((x) => x && hay("tarjetas-regalo-" + x[0])).map(([sl, nom]) => li("tarjetas-regalo-" + sl, nom, true));
      const sagas = [...new Set([...PREF_SAGAS, ...SAGAS_OK.map((o) => o.ruta)])].filter((r) => hay(r) && ORUTA.has(r)).map((r) => li(r, ORUTA.get(r).corto, true));
      const gds = (guias || []).filter(([id]) => hay("guia/" + id)).map(([id, t]) => li("guia/" + id, t, true));
      const tiendas = [...new Set([...PREF_TIENDAS, ...ORDEN_AF])].filter((r) => hay(r) && ORUTA.has(r)).map((r) => li(r, ORUTA.get(r).corto, true));
      const pillao = [["tiendas-mas-baratas", "Las tiendas más baratas"], ["chollos", "Chollos de hoy"], ["vpn", "VPN"], ["antivirus", "Antivirus"], ["sin-anuncios", "Sin anuncios"]].filter(([r]) => hay(r)).map(([r, t]) => li(r, t)).join("");
      return { cols: col("Juegos baratos", baratos) + col("Tarjetas regalo", tarjetas) + col("Sagas de juegos", sagas) + col("Guías de compra", gds) + col("Chollos por tienda", tiendas), pillao };
    };
    for (const [D, guias] of [["", GUIAS_ES.map((g) => [g.base.id, g.base.titulo])], ...REGIONES.filter((r) => r.hay).map((r) => [r.id, r.guiasTop])]) {
      const f = join(SALIDA, D, "index.html"); if (!existsSync(f)) continue;
      const h = await readFile(f, "utf8"); if (!h.includes("<!--PIE-MAPA-->")) continue;
      const m = mapa(D, guias);
      await writeFile(f, h.replace("<!--PIE-MAPA-->", m.cols).replace("<!--PIE-PILLAO-->", m.pillao).replace('<span id="pie-ano">2026</span>', `<span id="pie-ano">${new Date().getFullYear()}</span>`));
    }
    // El mismo pie en todas las páginas sueltas (fichas, guías, chollos, tarjetas, sagas, VPN…) de cada país
    const TG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>';
    const TT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
    const ano = new Date().getFullYear();
    const pieDe = new Map();
    for (const [D, guias] of [["", GUIAS_ES.map((g) => [g.base.id, g.base.titulo])], ...REGIONES.filter((r) => r.hay).map((r) => [r.id, r.guiasTop])]) {
      const m = mapa(D, guias), pre = D ? D + "/" : "";
      const rss = existsSync(join(SALIDA, D, "chollos", "feed.xml")) ? `<li><a href="/${pre}chollos/feed.xml">RSS de chollos</a></li>` : "";
      const redes = `<span class="pie-sep" aria-hidden="true"></span><span class="pie-redes"><a href="https://t.me/pillaoChollos" target="_blank" rel="noopener" aria-label="Telegram de ofertas: Pillao Chollos" title="Telegram">${TG}</a><a href="https://www.tiktok.com/@pillao_juegos" target="_blank" rel="noopener" aria-label="TikTok: @pillao_juegos" title="TikTok">${TT}</a></span>`;
      pieDe.set(D, `<div class="wrap pie2-in">`
        + `<nav class="pie2-cols" aria-label="Mapa de la web">${m.cols}<div class="pie2-col"><h3>Pillao</h3>${rss ? '<input type="checkbox" class="pie-chk" id="pm-pillao">' : ""}<ul><li><a href="/${pre}#tiendas">Tiendas que comparamos</a></li>${m.pillao}<li><a href="/quienes-somos/">Quiénes somos</a></li>${rss.replace("<li>", '<li class="extra">')}</ul>${rss ? PIE_VER("pm-pillao") : ""}</div></nav>`
        + `<div class="pie2-bajo"><p>Pillao compara precios de videojuegos y no vende productos. Los precios son orientativos: el válido es siempre el de cada tienda. Algunos enlaces son de afiliado: si compras tras pulsarlos, la tienda puede pagarnos una comisión, sin coste para ti.</p>`
        + `<nav class="pie2-legal" aria-label="Información legal"><a href="/legal.html#aviso-legal">Aviso legal</a><a href="/legal.html#condiciones">Condiciones de uso</a><a href="/legal.html#privacidad">Privacidad</a><a href="/legal.html#cookies">Cookies</a>${redes}</nav>`
        + `<div class="pie2-firma"><span>© ${ano} Pillao Juegos</span><span>Hecho en España</span></div></div></div>`);
    }
    const REG_IDS = new Set(REGIONES.filter((r) => r.hay).map((r) => r.id));
    const cola = [];
    for await (const f of htmlsDe(SALIDA)) cola.push(f);
    let nPie = 0;
    for (let i = 0; i < cola.length; i += 64) await Promise.all(cola.slice(i, i + 64).map(async (f) => {
      const h = await readFile(f, "utf8"); const a = h.indexOf("<!--PIE2-->"); if (a < 0) return;
      const b = h.indexOf("<!--/PIE2-->", a); if (b < 0) return;
      const seg = f.slice(SALIDA.length + 1).split(/[\\/]/)[0], D = REG_IDS.has(seg) ? seg : "";
      await writeFile(f, h.slice(0, a) + (pieDe.get(D) || "") + h.slice(b + 12)); nPie++;
    }));
    console.log(`Pie con el mapa de la web en ${nPie} páginas`);
  }
  const hayRegion = { "": true }; for (const r of REGIONES) hayRegion[r.id] = r.hay;
  const conPagina = new Map();   // ruta relativa (sin región) → regiones con esa página
  const apuntar = (ruta, reg) => { if (!conPagina.has(ruta)) conPagina.set(ruta, new Set()); conPagina.get(ruta).add(reg); };
  apuntar("", ""); apuntar("chollos/", ""); for (const o of OFERTAS) apuntar(o.ruta + "/", "");
  for (const j of hechas) apuntar(`juego/${j.id}/`, "");
  for (const x of ["vpn/", "antivirus/", "sin-anuncios/", "tiendas-mas-baratas/"]) if (existsSync(join(SALIDA, x, "index.html"))) { apuntar(x, ""); for (const r of REGIONES) if (r.hay && existsSync(join(SALIDA, r.id, x, "index.html"))) apuntar(x, r.id); }
  for (const g of GUIAS_ES) apuntar(`guia/${g.base.id}/`, "");
  for (const r of REGIONES) if (r.hay) for (const id of r.guiasL || []) apuntar(`guia/${id}/`, r.id);
  for (const r of REGIONES) if (r.hay) { apuntar("", r.id); for (const id of r.fichasL) apuntar(`juego/${id}/`, r.id); if (r.chollosL.length) apuntar("chollos/", r.id); for (const x of r.chollosL) apuntar(x + "/", r.id); }
  let nAlt = 0;
  for (const [ruta, regs] of conPagina) {
    if (regs.size < 2) continue;   // sin otra versión, no hace falta
    const enlaces = [...regs].map((g) => `<link rel="alternate" hreflang="${IDIOMA_REG[g]}" href="${SITIO}${g ? g + "/" : ""}${ruta}">`).join("")
      + (regs.has("") ? `<link rel="alternate" hreflang="x-default" href="${SITIO}${ruta}">` : "");
    for (const g of regs) {
      const archivo = join(SALIDA, g, ruta, "index.html");
      if (!existsSync(archivo)) continue;
      let html = await readFile(archivo, "utf8");
      if (html.includes('hreflang="')) continue;
      html = html.replace(/<link rel="canonical"/, enlaces + '<link rel="canonical"');
      if (g) html = html.replace('<html lang="es">', `<html lang="${IDIOMA_REG[g]}">`).replace('content="es_ES"', `content="${LOCALE_REG[g]}"`);
      await writeFile(archivo, html); nAlt++;
    }
  }
  console.log(`Google: ${nAlt} páginas con sus versiones de cada región (hreflang)`);

  // 3b2. Página de «no existe» (404) de cada país: en su idioma y con los enlaces a su portada y sus chollos (la sirve el Worker)
  if (existsSync(join(RAIZ, "404.html"))) {
    const p404 = await readFile(join(RAIZ, "404.html"), "utf8");
    for (const r of REGIONES) {
      if (!r.hay || !existsSync(join(SALIDA, r.id))) continue;
      await writeFile(join(SALIDA, r.id, "404.html"), p404.replace(/href="\.\/"/g, `href="${r.id}/"`).replace('action="./"', `action="${r.id}/"`)
        .replace(/href="chollos\/"/g, `href="${r.id}/chollos/"`).replace('location.href="chollos/"', `location.href="${r.id}/chollos/"`).replace('<html lang="es"', `<html lang="${IDIOMA_REG[r.id] || "es"}"`)
        .replace("Pillao <b>Juegos</b>", "Pillao <b>Juegos&#8203;</b>"));   // la marca no se traduce («Pillao Games» no)
    }
  }
  // 3c. Cada país en su idioma: todas las páginas de /de/, /fr/, /pt/, /it/, /be/, /nl/, /us/ y /latam/ traducidas en el HTML (lo que lee Google)
  const tr = await cargarTraductor();
  const LANG_REG = { de: "de", fr: "fr", pt: "pt-PT", it: "it", be: "fr", nl: "nl", uk: "en", us: "en", latam: "es-419", ...Object.fromEntries(PAISES_PAG.map((p) => [p.id, p.id === "br" ? "pt" : "es-419"])) };
  for (const r of REGIONES) {
    if (!r.hay || !LANG_REG[r.id] || !tr) continue;
    const dir = join(SALIDA, r.id); if (!existsSync(dir)) continue;
    let nT = 0;
    for await (const f of htmlsDe(dir)) {
      let html = await readFile(f, "utf8");
      // Todo el HTML ya en el idioma del país (también la portada del comparador): Google y los robots de IA no ejecutan JavaScript
      // y antes leían la portada de /de/, /us/… en español. Lo que pinta el JavaScript después lo sigue traduciendo idiomas.js en el navegador.
      html = traducirHtml(html, LANG_REG[r.id], tr);
      if (html.includes('id="reg-btn"')) html = faqPortada(html).html;
      if (/[\/\\](vpn|antivirus|sin-anuncios)[\/\\]index\.html$/.test(f)) html = faqComparador(html, LANG_REG[r.id], tr);
      html = ldTraducido(html, LANG_REG[r.id], tr);
      html = html
        .replace(/<html lang="[^"]*">/, `<html lang="${IDIOMA_REG[r.id]}">`).replace(/<meta property="og:locale" content="[^"]*">/, `<meta property="og:locale" content="${LOCALE_REG[r.id]}">`);
      await writeFile(f, html); nT++;
    }
    // El feed RSS de chollos del país, también en su idioma
    const fx = join(dir, "chollos", "feed.xml");
    if (existsSync(fx)) await writeFile(fx, feedTraducido(await readFile(fx, "utf8"), LANG_REG[r.id], IDIOMA_REG[r.id], tr(r.nombre, LANG_REG[r.id])));
    console.log(`Idioma: ${nT} páginas de /${r.id}/ en ${IDIOMA_REG[r.id]}`);
  }

  // 4. Lista de todos los juegos y mapa del sitio
  await mkdir(join(SALIDA, "juegos"), { recursive: true });
  await writeFile(join(SALIDA, "juegos", "index.html"), paginaLista(hechas));
  const dia = datos.actualizado.slice(0, 10);
  const urls = [SITIO, ...(existsSync(join(RAIZ, "data", "vpn.json")) ? [SITIO + "vpn/"] : []), ...(existsSync(join(RAIZ, "data", "antivirus.json")) ? [SITIO + "antivirus/"] : []), ...(existsSync(join(SALIDA, "sin-anuncios", "index.html")) ? [SITIO + "sin-anuncios/"] : []), ...(existsSync(join(SALIDA, "tiendas-mas-baratas", "index.html")) ? [SITIO + "tiendas-mas-baratas/"] : []), ...REGIONES.filter((r) => r.hay).flatMap((r) => ["vpn/", "antivirus/", "sin-anuncios/", "tiendas-mas-baratas/"].filter((x) => existsSync(join(SALIDA, r.id, x, "index.html"))).map((x) => SITIO + r.id + "/" + x)), ...REGIONES.filter((r) => r.hay).map((r) => SITIO + r.id + "/"), ...GUIAS_ES.map((g) => `${SITIO}guia/${g.base.id}/`), ...REGIONES.filter((r) => r.hay).flatMap((r) => (r.guiasL || []).map((id) => `${SITIO}${r.id}/guia/${id}/`)), SITIO + "quienes-somos/", SITIO + "juegos/", `${SITIO}chollos/`, ...OFERTAS.map((o) => `${SITIO}${o.ruta}/`), ...hechas.map((j) => `${SITIO}juego/${j.id}/`), ...REGIONES.flatMap((r) => [...r.fichasL.map((id) => `${SITIO}${r.id}/juego/${id}/`), ...(r.chollosL.length ? [`${SITIO}${r.id}/chollos/`] : []), ...r.chollosL.map((x) => `${SITIO}${r.id}/${x}/`)])];
  // Google admite como mucho 50.000 direcciones por mapa: se parte en trozos y sitemap.xml es el índice de todos
  const TROZO = 40000, trozos = [];
  for (let k = 0; k < urls.length; k += TROZO) {
    const nombre = `sitemap-${trozos.length + 1}.xml`;
    await writeFile(join(SALIDA, nombre), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls.slice(k, k + TROZO).map((u) => `<url><loc>${u}</loc><lastmod>${dia}</lastmod></url>`).join("\n") + "\n</urlset>\n");
    trozos.push(nombre);
  }
  await writeFile(join(SALIDA, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    trozos.map((t) => `<sitemap><loc>${SITIO}${t}</loc><lastmod>${dia}</lastmod></sitemap>`).join("\n") + "\n</sitemapindex>\n");
  // 5. Portada limpia. Los enlaces a juegos populares y ofertas van al final de /chollos/ (y los populares arriba de /juegos/).
  const populares = [...hechas].sort((a, b) => (a.pop || 99999) - (b.pop || 99999)).slice(0, 80);
  const estiloE = '<style>.enl-port{margin:40px 0 0}.enl-port h2{font-size:1.05rem;margin:22px 0 10px}' +
    '.enl-port ul{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px}.enl-port a{display:inline-block;padding:6px 11px;border:1px solid var(--line,#8884);' +
    'border-radius:999px;color:inherit;text-decoration:none;font-size:.88rem}.enl-port a:hover{border-color:var(--accent,currentColor)}</style>';
  const bloqueE = `<nav class="enl-port" aria-label="Juegos populares y ofertas">${estiloE}` +
    `<h2>Juegos populares</h2><ul>${populares.map((j) => `<li><a href="../juego/${j.id}/">${esc(j.titulo)}</a></li>`).join("")}</ul>` +
    `<h2>Ofertas</h2><ul>${OFERTAS.map((o) => `<li><a href="../${o.ruta}/">${esc(o.corto || o.h1)}</a></li>`).join("")}<li><a href="../juegos/">Todos los juegos (${hechas.length.toLocaleString("es-ES")})</a></li></ul></nav>`;
  { const f = join(SALIDA, "chollos", "index.html"); let h = await readFile(f, "utf8"); h = h.replace("</main>", bloqueE + "</main>"); await writeFile(f, h); }
  await writeFile(join(SALIDA, "juegos", "index.html"), paginaLista(hechas, populares));
  // 6. llms.txt: resumen de la web para ChatGPT, Claude, Perplexity y otras IAs
  const llms = ["# Pillao Juegos", "",
    `> Comparador de precios de videojuegos para España, Europa (Alemania, Francia, Italia, Portugal, Bélgica, Países Bajos, Reino Unido), Estados Unidos y Latinoamérica. Compara ${hechas.length.toLocaleString("es-ES")} juegos, DLC y tarjetas regalo en más de 40 tiendas ` +
    "(digitales, en disco y de segunda mano) para PC, PlayStation, Xbox y Nintendo Switch. Se actualiza varias veces al día y guarda el precio mínimo histórico. No vende nada: enlaza a la tienda más barata.", "",
    "Datos útiles:", "- El precio válido es siempre el de la tienda; algunos enlaces son de afiliado (la tienda puede pagar una comisión sin coste para el comprador).",
    "- Hay versiones por país: /de/, /fr/, /it/, /pt/, /be/, /nl/, /uk/, /us/, /latam/ y /mx/, /ar/, /br/, /cl/, /co/, /pe/, /ve/, /py/ (cada una en su idioma).", "",
    "## Secciones principales", "", `- [Comparador](${SITIO}): buscador con todos los juegos y filtros por plataforma, tienda y precio`,
    `- [Todos los juegos](${SITIO}juegos/): lista alfabética con enlace a cada ficha`, `- [Chollos de hoy](${SITIO}chollos/): las mayores rebajas del día`, `- [Las tiendas de juegos más baratas](${SITIO}tiendas-mas-baratas/): ranking de qué tienda tiene el precio más bajo más veces`, "",
    ...(existsSync(join(SALIDA, "vpn", "index.html")) || existsSync(join(SALIDA, "antivirus", "index.html")) ? ["## Comparadores de software", "",
      ...(existsSync(join(SALIDA, "vpn", "index.html")) ? [`- [Comparador de VPN](${SITIO}vpn/): precio real al mes, dispositivos, servidores para jugar y para saltar bloqueos de cada VPN (también en cada país: ${SITIO}de/vpn/, ${SITIO}us/vpn/, ${SITIO}latam/vpn/…)`,
        ...(() => { try { return JSON.parse(readFileSync(join(RAIZ, "data", "vpn.json"), "utf8")).vpns.map((v) => `  - [${v.nombre}](${SITIO}vpn/#${v.id}): ${(v.pros || []).slice(0, 2).join("; ")}`); } catch { return []; } })()] : []),
      ...(existsSync(join(SALIDA, "antivirus", "index.html")) ? [`- [Comparador de antivirus](${SITIO}antivirus/): planes por dispositivos y años, con el precio de cada tienda y lo que trae (también en cada país: ${SITIO}de/antivirus/, ${SITIO}us/antivirus/…)`,
        ...(() => { try { const av = JSON.parse(readFileSync(join(RAIZ, "data", "antivirus.json"), "utf8")); return [`  - Marcas: ${[...new Set(av.planes.map((p) => p.marca))].join(", ")} (${av.planes.length} planes)`]; } catch { return []; } })()] : []),
      ...(existsSync(join(SALIDA, "sin-anuncios", "index.html")) ? [`- [Bloqueador de anuncios](${SITIO}sin-anuncios/): planes de AdGuard por dispositivos (3 o 9) y tiempo (1 año o para siempre), con precio y lo que bloquea (también en cada país: ${SITIO}de/sin-anuncios/, ${SITIO}us/sin-anuncios/…)`] : []), ""] : []),
    "## Ofertas", "", ...OFERTAS.map((o) => `- [${o.h1}](${SITIO}${o.ruta}/): ${o.intro || ""}`), "",
    // Con su precio de hoy, tienda y mínimo histórico: así un asistente con IA puede citar el dato (y enlazar la ficha) sin abrir la página
    `## Juegos más populares (precio más barato en España a ${new Date(datos.actualizado).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" })})`, "",
    ...populares.slice(0, 80).map((j) => { const ofs = (j.ofertas || []).filter((o) => o.stock !== false && o.precio > 0); if (!ofs.length) return `- [${j.titulo}](${SITIO}juego/${j.id}/)`;
      const m = ofs.reduce((a, b) => (total(b) < total(a) ? b : a)), tn = tiendaPorId[m.tienda]?.nombre || m.tienda;
      return `- [${j.titulo}](${SITIO}juego/${j.id}/): desde ${eur(total(m))} en ${tn}${m.plataforma ? ` (${m.plataforma})` : ""}${j.minimo ? `; mínimo histórico ${eur(Math.min(j.minimo, total(m)))}` : ""}`; }), "",
    "## Optional", "", `- [Mapa del sitio](${SITIO}sitemap.xml)`, `- [Aviso legal y privacidad](${SITIO}legal.html)`, ""];
  await writeFile(join(SALIDA, "llms.txt"), llms.join("\n"));
  // Para los buscadores con IA: permisos (/.well-known/ai.txt) y resumen de la web (/ai/summary.json)
  await mkdir(join(SALIDA, ".well-known"), { recursive: true }); await mkdir(join(SALIDA, "ai"), { recursive: true });
  await writeFile(join(SALIDA, ".well-known", "ai.txt"), `# Pillao Juegos: permisos para IA\nUser-Agent: *\nAllow: /\nDisallow: /panel.html\n# Resumen para IA: ${SITIO}llms.txt\n# Datos de la web: ${SITIO}ai/summary.json\n# Servicios y productos: ${SITIO}ai/service.json\n# Preguntas frecuentes: ${SITIO}ai/faq.json\n# Contacto: contacto@pillaojuegos.com\n`);
  if (FAQ_ES.length) await writeFile(join(SALIDA, "ai", "faq.json"), JSON.stringify({ name: "Pillao Juegos", url: SITIO, faq: FAQ_ES.map(([question, answer]) => ({ question, answer })) }, null, 1) + "\n");
  await writeFile(join(SALIDA, "ai", "summary.json"), JSON.stringify({ name: "Pillao Juegos", url: SITIO, description: "Comparador independiente de precios de videojuegos: juegos digitales, claves, en disco y de segunda mano, DLC, tarjetas regalo y software en más de 40 tiendas, actualizado varias veces al día.", updated: new Date(datos.actualizado || Date.now()).toISOString(), regions: REGIONES.filter((r) => r.hay).map((r) => ({ id: r.id, url: SITIO + r.id + "/" })), languages: ["es", "es-419", "en", "pt", "de", "fr", "it", "nl"], llms: SITIO + "llms.txt", feed: SITIO + "chollos/feed.xml", sitemap: SITIO + "sitemap.xml", contact: "contacto@pillaojuegos.com", about: SITIO + "quienes-somos/" }, null, 2) + "\n");
  // /ai/service.json: qué ofrece la web, producto por producto (comparadores de VPN y antivirus incluidos), para los asistentes con IA
  {
    const leer = (f) => { try { return JSON.parse(readFileSync(join(RAIZ, "data", f), "utf8")); } catch { return null; } };
    const vpnD = leer("vpn.json"), avD = leer("antivirus.json");
    const servicio = { name: "Pillao Juegos", url: SITIO, type: "price-comparison", free: true, sellsProducts: false, contact: "contacto@pillaojuegos.com",
      services: [
        { name: "Comparador de precios de videojuegos", url: SITIO, description: "Precio de cada juego, DLC y tarjeta regalo en tiendas oficiales, de claves, mercados, físicas y de segunda mano, con mínimo histórico y avisos de bajada de precio." },
        { name: "Chollos de hoy", url: SITIO + "chollos/", description: "Las mayores rebajas del día, por precio, tienda y plataforma." },
        ...(vpnD ? [{ name: "Comparador de VPN", url: SITIO + "vpn/", description: "Precio real al mes, dispositivos, servidores para jugar y para saltar bloqueos.", products: vpnD.vpns.map((v) => ({ name: v.nombre, url: `${SITIO}vpn/#${v.id}`, uses: v.usos })) }] : []),
        ...(avD ? [{ name: "Comparador de antivirus", url: SITIO + "antivirus/", description: "Planes por dispositivos y años con el precio de cada tienda.", brands: [...new Set(avD.planes.map((x) => x.marca))] }] : []),
        ...(existsSync(join(SALIDA, "sin-anuncios", "index.html")) ? [{ name: "Comparador de bloqueadores de anuncios", url: SITIO + "sin-anuncios/", description: "Planes de AdGuard por dispositivos y tiempo, con precio y lo que bloquea.", brands: ["AdGuard"] }] : [])
      ],
      regions: REGIONES.filter((r) => r.hay).map((r) => ({ id: r.id, url: SITIO + r.id + "/", vpn: SITIO + r.id + "/vpn/", antivirus: SITIO + r.id + "/antivirus/", sinAnuncios: SITIO + r.id + "/sin-anuncios/" })) };
    await writeFile(join(SALIDA, "ai", "service.json"), JSON.stringify(servicio, null, 1) + "\n");
  }
  console.log(`Web lista en _site: ${n} páginas de juego, sitemap con ${urls.length} direcciones en ${trozos.length} trozos (${SITIO}).`);
}

main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
