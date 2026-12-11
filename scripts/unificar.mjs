// Junta en una sola ficha las tarjetas de saldo y los packs de monedas que cada tienda llama de una forma distinta
// («Tarjeta regalo PlayStation 60 €», «PlayStation Network EUR 60 Card», «Playstation Network 60 EUR»…;
// «Minecraft Minecoins 3500», «Minecraft: 3500 Minecoins», «Minecraft Minecoins Pack - 3500 Coins»…).
// Así cada ficha enseña todas las tiendas que lo venden, en vez de una tienda por ficha.
// Solo se juntan tarjetas que valen en el país de la región (o que no dicen país); las de otros países se quedan aparte.
const PAISES = { es: /\b(spain|españa|espana|es)\b/, de: /\b(germany|deutschland|de|austria|at)\b/, fr: /\b(france|fr)\b/, us: /\b(usa|us|united states|north america|na)\b/ };
const OTRO_PAIS = /\b(mena|latam|spain|españa|germany|deutschland|france|italy|italia|portugal|belgium|netherlands|austria|finland|ireland|greece|slovakia|slovenia|croatia|luxembourg|poland|uk|united kingdom|gb|usa|us|united states|canada|mexico|brazil|brasil|argentina|chile|colombia|peru|turkey|india|japan|korea|saudi|ksa|uae|kuwait|qatar|oman|bahrain|lebanon|israel|south africa|australia|nz|new zealand|sweden|norway|denmark|switzerland|czech|hungary|romania|bulgaria|russia|ukraine|hong kong|singapore|indonesia|malaysia|thailand|taiwan|china)\b/;
const MARCAS = [["psn", /\b(psn|playstation( network| store)?)\b/], ["xbox", /\bxbox\b/], ["eshop", /\b(nintendo|eshop)\b/], ["steam", /\bsteam\b/],
  ["googleplay", /\bgoogle play\b/], ["apple", /\b(apple|itunes)\b/], ["spotify", /\bspotify\b/], ["netflix", /\bnetflix\b/], ["roblox", /\broblox\b/],
  ["amazon", /\bamazon\b/], ["ea", /\b(ea|origin)\b/], ["riot", /\b(riot|league of legends)\b/], ["razer", /\brazer gold\b/], ["twitch", /\btwitch\b/],
  ["uber", /\buber\b/], ["blizzard", /\b(blizzard|battle net)\b/], ["paysafecard", /\bpaysafe ?card\b/], ["disney", /\bdisney\b/], ["zalando", /\bzalando\b/], ["ikea", /\bikea\b/], ["decathlon", /\bdecathlon\b/]];
const MONEDAS = [["minecoins", "mine ?coins?"], ["vbucks", "v-? ?bucks"], ["robux", "robux"], ["apexcoins", "apex coins"], ["valorantpoints", "valorant points"], ["overwatchcoins", "overwatch coins"]];
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&#8364;|€/g, " eur ").replace(/[^a-z0-9.]+/g, " ").trim();
function clave(j, region) {
  if (j.tipo === "skins" || j.sorpresa) return null;
  if (/\+/.test(j.titulo || "")) return null; // juego + monedas o packs combinados: es otro producto
  const t = norm(j.titulo || "");
  if (/\b(bundle|edition|edicion|deluxe|starter|pack de inicio|\+)\b/.test(t) && !/\bcoins? pack\b|\bminecoins pack\b/.test(t)) {
    if (/\b(edition|edicion|deluxe|bundle|starter)\b/.test(t)) return null; // juego + monedas: es otro producto
  }
  for (const [m, w] of MONEDAS) {
    const r = new RegExp("\\b(\\d[\\d,. ]*\\d|\\d+)\\s*(?:" + w + ")\\b|\\b(?:" + w + ")\\s*(?:pack\\s*)?(?:x\\s*)?(\\d[\\d,. ]*\\d|\\d+)\\b").exec(t);
    if (r) { const n = +(r[1] || r[2]).replace(/[^0-9]/g, ""); return n >= 50 ? `monedas:${m}:${n}` : null; }
    if (new RegExp("\\b(?:" + w + ")\\b").test(t)) return null;
  }
  if (j.tipo !== "tarjeta" && !/\b(card|tarjeta|gift|prepago|prepaid|voucher|credito|wallet)\b/.test(t)) return null;
  let marca = MARCAS.find(([, re]) => re.test(t));
  // Otras marcas (Sephora, Zara, H&M…): la marca es lo que queda del nombre sin «gift card», el importe ni la moneda
  // («Sephora Gift Card 25 EUR - Sephora», «Sephora €25 Gift Card» → sephora). Solo si son 1-3 palabras (si no, es otra cosa)
  if (!marca && j.tipo === "tarjeta") {
    const pal = [...new Set(t.replace(/\d+(?:[.,]\d+)?/g, " ").split(/\s+/).filter((w) => w && !/^(gift|giftcard|card|cards|tarjeta|regalo|eur|euro|euros|usd|code|codigo|digital|voucher|e|egift|key|global|europe|eu)$/.test(w)))].sort();
    if (pal.length >= 1 && pal.length <= 3 && pal.join("").length >= 3) marca = [pal.join("-")];
  }
  if (!marca || /\b(plus|essential|extra|premium|ultimate|game pass|online|membership|subscription|suscripcion|meses|months?|dias|days)\b/.test(t)) return null;
  const raw = (j.titulo || "").replace(/&#8364;/g, "€");
  if (/rewarble|\b(vc|virtual currency|points?|gems?|apples|dlc|pack)\b/i.test(raw)) return null;
  if (/£|HK\$|\b(GBP|BRL|MXN|TRY|INR|PLN|CAD|AUD|ARS|CLP|COP|PEN|JPY|KRW|WON|SAR|AED|CHF|SEK|NOK|DKK|CZK|HUF|RON|KWD|CNY|TWD|MYR|VND|UYU|QAR|PHP|HKD|IDR|THB|ZAR|NZD|SGD|BHD|OMR)\b|\((HK|KR|SA|UK|US|BR|MX|IN|TR)\)/i.test(raw)) return null;
  const moneda = /\$|\bUSD\b/i.test(raw) ? "usd" : /€|\b(EUR|EURO|euros?)\b/i.test(raw) ? "eur" : null;
  if (!moneda || (region === "us") !== (moneda === "usd")) return null;
  // Códigos de país en mayúsculas en el título («PSN PT Gift Card», «iTunes €10 IT Card»), salvo el de la región
  const cods = (raw.match(/\b(ES|PT|IT|HR|BE|NL|IE|GR|SK|SI|LU|PL|FI|AT|DE|FR|UK|GB|US|CY|MT|EE|LV|LT)\b/g) || []).filter((c) => c.toLowerCase() !== region);
  if (cods.length) return null;
  // El importe: el número pegado al símbolo o a la moneda («€25», «25 €», «EUR 25», «2,50 EUR»)
  const mi = raw.match(/(?:€|\$|\b(?:EUR|EURO|USD)\b)\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(?:€|\$|\b(?:EUR|EURO|EUROS|USD)\b)/i);
  if (!mi) return null;
  const valor = +(mi[1] || mi[2]).replace(",", ".");
  if (!(valor > 0 && valor <= 500)) return null;
  const sinP = t.replace(PAISES[region] || /$^/, " ");
  if (OTRO_PAIS.test(sinP)) return null; // tarjeta de otro país: no vale aquí
  const ofs = (j.ofertas || []).map((o) => norm(o.condicion || "")).join(" ");
  if (OTRO_PAIS.test(ofs.replace(PAISES[region] || /$^/, " ").replace(/\b(europe|europa|eu|global)\b/g, " "))) return null;
  return `tarjeta:${marca[0]}:${moneda}:${valor}`;
}
// region: es, de, fr, us o latam (latam no junta tarjetas: cada país tiene las suyas)
export function unificar(juegos, region = "es") {
  const grupos = new Map();
  for (const j of juegos) {
    const k = clave(j, region);
    if (!k || (region === "latam" && k.startsWith("tarjeta:"))) continue;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(j);
  }
  const fuera = new Set();
  let juntadas = 0;
  for (const lista of grupos.values()) {
    if (lista.length < 2) continue;
    // Se queda la ficha con nombre en español de las nuestras («tarjeta-regalo-…») o, si no, la más popular
    if (process.env.UNIFICAR_VER) console.log("JUNTA", lista.map((j) => j.titulo).join(" | "));
    lista.sort((a, b) => (/^(tarjeta|codigo|minecraft-minecoins-\d)/.test(b.id) - /^(tarjeta|codigo|minecraft-minecoins-\d)/.test(a.id)) || (a.pop ?? 99999) - (b.pop ?? 99999));
    const [base, ...resto] = lista;
    for (const j of resto) {
      const ya = new Set(base.ofertas.map((o) => o.tienda + "|" + o.url));
      for (const o of j.ofertas || []) if (!ya.has(o.tienda + "|" + o.url)) base.ofertas.push(o);
      base.plataformas = [...new Set([...(base.plataformas || []), ...(j.plataformas || [])])];
      if (Array.isArray(base.revisado) && Array.isArray(j.revisado)) base.revisado = [...new Set([...base.revisado, ...j.revisado])];
      if (!base.img && j.img) base.img = j.img;
      if ((j.pop ?? 99999) < (base.pop ?? 99999)) base.pop = j.pop;
      fuera.add(j); juntadas++;
    }
    if (base.tipo !== "tarjeta") base.tipo = "tarjeta";
  }
  return { juegos: juegos.filter((j) => !fuera.has(j)), juntadas };
}

// ---------- Juegos, DLC, ediciones y programas con el mismo nombre ----------
// Cada tienda añade su coletilla al final («EN», «CODE», «Xbox One / Xbox Series X|S», «(EU)», «PC Steam»…).
// Quitando SOLO esas coletillas del final (nunca del medio: «1-2-Switch» no es «1-2»), dos fichas con el mismo nombre son el mismo producto.
const COLA = new RegExp("(?:\\s|^)(?:en|eng|multi ?language|multilang|global|worldwide|eu|europe|row|ww|key|cd ?key|code|codigo|clave|digital|steam|pc|gog|epic games|epic|ea app|origin|ubisoft connect|uplay|rockstar|microsoft store|windows 10|windows|xbox one|xbox series x ?s|xbox series|xbox|ps4|ps5|playstation 4|playstation 5|nintendo switch 2|nintendo switch|switch 2|switch|mac|linux|download|dlc)$");
// Coletilla de idiomas al final («EN/DE/FR/IT/ES», «(EN, PL)»…): dos o más códigos seguidos
const IDIOMAS = new RegExp("(?:\\s(?:en|eng|de|fr|it|es|pl|ru|pt|br|nl|cz|cs|sk|tr|jp|ja|ko|kr|zh|cn|sv|se|da|dk|fi|no|hu|ro|gr|el|ar|uk|ua|latam|multi)){2,}$");
// «Edición Scholarship», «Edición de Coleccionista»… es la «Scholarship Edition», «Collectors Edition» de otras tiendas
const EDICION = { oro: "gold", definitiva: "definitive", completa: "complete", estandar: "standard", especial: "special", coleccionista: "collectors",
  remasterizada: "remastered", platino: "platinum", mejorada: "enhanced", aniversario: "anniversary", legendaria: "legendary", suprema: "supreme" };
const base = (t) => {
  let s = t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[®™©]/g, "").replace(/&amp;/g, "&").replace(/(\w)['’]s\b/g, "$1s").replace(/(\w)-(\w)/g, "$1$2").replace(/\+/g, " plus ").replace(/[^a-z0-9&]+/g, " ").trim();
  s = s.replace(/\bedicion (?:del? )?juego del ano\b/g, "game of the year edition").replace(/\bjuego del ano\b/g, "game of the year").replace(/\bedicion (?:de |del )?([a-z0-9]+)\b/g, (_, w) => (EDICION[w] || w) + " edition");
  for (let i = 0; i < 8; i++) { const n = s.replace(IDIOMAS, "").replace(COLA, "").trim(); if (n === s) break; s = n; }
  return s;
};
export { base as baseTitulo };
export function unificarNombres(juegos) {
  const grupos = new Map();
  for (const j of juegos) {
    if (!j.titulo || j.sorpresa || !["juego", "edicion", "dlc", "software", undefined].includes(j.tipo)) continue;
    const b = base(j.titulo);
    if (b.length < 4) continue;
    const k = (j.tipo || "juego") + "|" + b;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(j);
  }
  const fuera = new Set(); let juntadas = 0;
  for (const lista of grupos.values()) {
    if (lista.length < 2) continue;
    if (process.env.UNIFICAR_VER) console.log("NOMBRE", lista.map((j) => j.titulo).join(" | "));
    lista.sort((a, b) => (a.pop ?? 99999) - (b.pop ?? 99999) || b.ofertas.length - a.ofertas.length);
    const [b0, ...resto] = lista;
    for (const j of resto) {
      const ya = new Set(b0.ofertas.map((o) => o.tienda + "|" + o.url));
      for (const o of j.ofertas || []) if (!ya.has(o.tienda + "|" + o.url)) b0.ofertas.push(o);
      b0.plataformas = [...new Set([...(b0.plataformas || []), ...(j.plataformas || [])])];
      if (Array.isArray(b0.revisado) && Array.isArray(j.revisado)) b0.revisado = [...new Set([...b0.revisado, ...j.revisado])];
      for (const c of ["img", "cov", "lanzamiento", "pvp"]) if (b0[c] == null && j[c] != null) b0[c] = j[c];
      fuera.add(j); juntadas++;
    }
  }
  return { juegos: juegos.filter((j) => !fuera.has(j)), juntadas };
}

// ---------- Suscripciones (Spotify, TIDAL, Crunchyroll, Game Pass, PS Plus…) ----------
// Cada tienda llama distinto a la misma suscripción («Spotify Premium 12 Months - Global Individual Account», «Spotify Premium 12 mesi»,
// «Crunchyroll Mega Fan 1 anno - abbonamento annuale (12 mesi)», «Crunchyroll - 1 Year Mega Fan Suscripción»…).
// Se juntan en una sola ficha por servicio + plan + duración (nada de varios «Spotify 1 mes»), con un nombre igual en todas
// las tiendas y en el idioma del país, y van a Tarjetas regalo → Suscripciones. Las que dicen otro país (o solo cuentas nuevas,
// o pruebas) se quedan aparte: no se juntan con las que valen aquí.
const SERVICIOS = [
  ["spotify", "Spotify", /\bspotify\b/, [["family", "Family", /\b(family|familiar|famiglia|familie)\b/], ["duo", "Duo", /\bduo\b/], ["premium", "Premium", /./]]],
  ["tidal", "TIDAL", /\btidal\b(?! wave)/, [["family", "Family", /\b(family|familiar|famiglia|familie)\b/], ["individual", "Individual", /./]]],
  ["crunchyroll", "Crunchyroll", /\bcrunchyroll\b/, [["ultimate", "Ultimate Fan", /\bultimate\b/], ["megafan", "Mega Fan", /\bmega ?fan\b/], ["fan", "Fan", /./]]],
  ["deezer", "Deezer", /\bdeezer\b/, [["family", "Family", /\b(family|familiar|famiglia|familie)\b/], ["premium", "Premium", /./]]],
  ["canva", "Canva", /\bcanva\b(?!s)/, [["business", "Business", /\bbusiness\b/], ["teams", "Teams", /\bteams?\b/], ["education", "Education", /\beducation\b/], ["prolite", "Pro Lite", /\bpro lite\b/], ["pro", "Pro", /./]]],
  ["duolingo", "Duolingo", /\bduolingo\b/, [["max", "Max", /\bmax\b/], ["super", "Super", /./]]],
  ["capcut", "CapCut", /\bcapcut\b/, [["pro", "Pro", /./]]],
  ["grammarly", "Grammarly", /\bgrammarly\b/, [["pro", "Pro", /./]]],
  ["youtube", "YouTube Premium", /\byoutube (premium|music)\b/, [["family", "Family", /\b(family|familiar|famiglia|familie)\b/], ["individual", "Individual", /./]]],
  ["applemusic", "Apple Music", /\bapple music\b/, [["individual", "Individual", /./]]],
  ["m365", "Microsoft 365", /\b(microsoft|office) 365\b/, [[null, "", /\b(apps for|enterprise|csp|business)\b(?! (premium|standard|basic))/], ["bpremium", "Business Premium", /\bbusiness premium\b/], ["bstandard", "Business Standard", /\bbusiness standard\b/],
    ["bbasic", "Business Basic", /\bbusiness basic\b/], ["family", "Family", /\b(family|familia|famiglia|familie|home)\b/], ["personal", "Personal", /./]]],
  ["gamepass", "Xbox Game Pass", /\bgame ?pass\b/, [["ultimate", "Ultimate", /\bultimate\b/], ["pc", "PC", /\b(pc|for pc)\b/], ["premium", "Premium", /\bpremium\b/], ["essential", "Essential", /\bessential\b/], ["core", "Core", /\bcore\b/], ["standard", "Standard", /\bstandard\b/]]],
  ["psplus", "PlayStation Plus", /\b(playstation|ps) ?plus\b/, [["premium", "Premium", /\b(premium|deluxe)\b/], ["extra", "Extra", /\bextra\b/], ["essential", "Essential", /\b(essential|esencial)\b/]]],
  ["nso", "Nintendo Switch Online", /\bswitch online\b/, [["expfamily", "Expansion Pack Family", /\bexpansion\b.*\bfamil|\bfamil.*\bexpansion\b/], ["expansion", "Expansion Pack", /\bexpansion\b/], ["family", "Family", /\bfamil/], ["individual", "Individual", /./]]],
  ["eaplay", "EA Play", /\bea play\b/, [["pro", "Pro", /\bpro\b/], ["basic", "", /./]]],
  ["ubisoftplus", "Ubisoft+", /\bubisoft ?(\+|plus)\b/, [["premium", "Premium", /\b(premium|multi ?access)\b/], ["classics", "Classics", /\bclassics\b/], ["standard", "", /./]]],
];
const PROPIO = { es: PAISES.es, de: PAISES.de, fr: PAISES.fr, us: PAISES.us, uk: /\b(uk|united kingdom|gb|great britain)\b/, it: /\b(italy|italia|it)\b/,
  pt: /\b(portugal|pt)\b/, be: /\b(belgium|belgique|belgie|be)\b/, nl: /\b(netherlands|nederland|holland|nl)\b/, latam: /\b(latam|latin america)\b/ };
const MESES_TXT = { es: ["mes", "meses"], pt: ["mês", "meses"], de: ["Monat", "Monate"], fr: ["mois", "mois"], it: ["mese", "mesi"], nl: ["maand", "maanden"], en: ["month", "months"] };
const NO_JUNTAR_SUS = /\b(trial|prueba|new accounts? only|only for new|solo (para )?cuentas nuevas|nuovi account|neue konten|\d+ ?(eur|usd|gbp|€|\$|£)|(€|\$|£) ?\d+|bundle|edition|edicion|dlc|course|curso|masterclass|academy|book|for beginners)\b/;
function duracionMeses(t) {
  let m = t.match(/\b(\d{1,2})\s*-?\s*(months?|month|meses|mes|mesi|mese|monate?|monats|mois|maanden|maand|m)\b/);
  if (m) return +m[1];
  m = t.match(/\b(\d)\s*-?\s*(years?|year|ano|anos|anno|anni|jahr|jahre|jahres|an|ans|jaar)\b/);
  if (m) return +m[1] * 12;
  m = t.match(/\b(\d{2,3})\s*-?\s*(days?|dias|giorni|tage|jours|dagen)\b/);
  if (m && +m[1] % 30 === 0 || m && +m[1] === 365) return +m[1] === 365 ? 12 : +m[1] / 30;
  m = t.match(/\b(\d)\s*y(r|rs)?\b/); if (m) return +m[1] * 12;
  if (/\b(annual|annuale|anual|jahrlich|jahresabonnement|annuel|jaarlijks|yearly)\b/.test(t)) return 12;
  if (/\b(monthly|mensual|mensile|monatlich|mensuel|maandelijks)\b/.test(t)) return 1;
  return 0;
}
function claveSus(j, pais) {
  if (!j.titulo || j.sorpresa || j.tipo === "skins") return null;
  const t = norm(j.titulo.replace(/\+/g, " plus "));
  const s = SERVICIOS.find(([, , re]) => re.test(t)); if (!s) return null;
  if (NO_JUNTAR_SUS.test(t)) return null;
  const meses = duracionMeses(t); if (!meses || meses > 36) return null;
  const plan = s[3].find(([, , re]) => re.test(t)); if (!plan || !plan[0]) return null;
  // De otro país (en el nombre, en mayúsculas o en la condición de las ofertas): se queda aparte
  const propio = PROPIO[pais] || /$^/;
  const sinP = t.replace(propio, " ").replace(/\b(global|europe|eu|europa|worldwide)\b/g, " ");
  if (OTRO_PAIS.test(sinP)) return null;
  const cods = ((j.titulo || "").match(/\b(ES|PT|IT|BE|NL|DE|FR|UK|GB|US|AT|PL|TR|IN|BR|MX|AR)\b/g) || []).filter((c) => c.toLowerCase() !== pais && !(pais === "uk" && c === "GB"));
  if (cods.length) return null;
  const ofs = (j.ofertas || []).map((o) => norm(o.condicion || "")).join(" ").replace(propio, " ").replace(/\b(europe|europa|eu|global)\b/g, " ");
  if (OTRO_PAIS.test(ofs)) return null;
  return { k: `sus:${s[0]}:${plan[0]}:${meses}`, servicio: s[1], plan: plan[1], meses };
}
// pais: es, de, fr, it, pt, be, nl, uk, us o latam; lang: idioma de los nombres (es, de, fr, it, pt, nl, en)
export function unificarSuscripciones(juegos, pais = "es", lang = "es") {
  const grupos = new Map();
  for (const j of juegos) { const c = claveSus(j, pais); if (!c) continue; if (!grupos.has(c.k)) grupos.set(c.k, { c, l: [] }); grupos.get(c.k).l.push(j); }
  const fuera = new Set(); let juntadas = 0, renombradas = 0;
  const [uno, varios] = MESES_TXT[lang] || MESES_TXT.es;
  for (const { c, l } of grupos.values()) {
    l.sort((a, b) => (a.pop ?? 99999) - (b.pop ?? 99999) || (b.ofertas || []).length - (a.ofertas || []).length);
    const [b0, ...resto] = l;
    for (const j of resto) {
      for (const o of j.ofertas || []) b0.ofertas.push(o);
      b0.plataformas = [...new Set([...(b0.plataformas || []), ...(j.plataformas || [])])];
      if (Array.isArray(b0.revisado) && Array.isArray(j.revisado)) b0.revisado = [...new Set([...b0.revisado, ...j.revisado])];
      for (const x of ["img", "cov"]) if (!b0[x] && j[x]) b0[x] = j[x];
      fuera.add(j); juntadas++;
    }
    // Una oferta por tienda (la más barata): la misma tienda no sale dos veces en la ficha
    const porTienda = new Map();
    for (const o of b0.ofertas || []) { const y = porTienda.get(o.tienda); if (!y || (o.precio + (o.envio || 0)) < (y.precio + (y.envio || 0))) porTienda.set(o.tienda, o); }
    b0.ofertas = [...porTienda.values()];
    b0.titulo = `${c.servicio}${c.plan ? " " + c.plan : ""} – ${c.meses} ${c.meses === 1 ? uno : varios}`;
    b0.tipo = "tarjeta"; b0.marca = c.servicio; renombradas++;
  }
  return { juegos: juegos.filter((j) => !fuera.has(j)), juntadas, renombradas };
}
