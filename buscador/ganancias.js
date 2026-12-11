// Ganancias de afiliados para el panel privado (/panel.html, pestaña «Ganancias»).
//   GET  /ganancias?desde=AAAA-MM-DD   → comisiones de cada red (se piden en el momento; caché de 30 min) y lo apuntado a mano
//   POST /ganancias/apuntar                   → {tienda, fecha, eur}: suma una venta apuntada a mano (o borra el día con eur vacío)
// Nada de esto se guarda en el repositorio (es público): las redes se consultan en directo con sus claves, que son secretos del Worker,
// y lo apuntado a mano vive en el KV («g:tienda:fecha», unas pocas escrituras al mes).
import { comprobarToken } from "./token.js";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type" };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS } });
const dia = (d) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(d);

// Tienda de Pillao según el anunciante que da la red
const TIENDA = [[/gamesplanet/i, "gamesplanet"], [/keysworld/i, "keysworld"], [/mr\.? ?key ?shop/i, "mrkeyshop"], [/eurekakids/i, "eurekakids"], [/cjs/i, "cjs"], [/driffle/i, "driffle"], [/voidu/i, "voidu"], [/ubisoft/i, "ubisoft"], [/aussui/i, "aussui"], [/dreamgame/i, "dreamgame"], [/philibert/i, "philibert"], [/magic ?madhouse/i, "magicmadhouse"], [/k4g|key ?-?4 ?-?games/i, "k4g"], [/kinguin/i, "kinguin"], [/g2a/i, "g2a"], [/loaded|cdkeys/i, "loaded"], [/todo ?consolas/i, "todoconsolas"], [/nuuvem/i, "nuuvem"], [/gamivo/i, "gamivo"], [/ggpick/i, "ggpick"], [/yuplay/i, "yuplay"], [/gamersgate/i, "gamersgate"], [/aliexpress/i, "aliexpress"], [/gamesporium/i, "gamesporium"], [/mediamarkt/i, "mediamarkt"], [/xtralife/i, "xtralife"], [/pc ?box/i, "pcbox"]];
const tiendaDe = (n) => (TIENDA.find(([r]) => r.test(n || "")) || [0, String(n || "otra").toLowerCase().replace(/[^a-z0-9]+/g, "")])[1];

// Qué se vendió y dónde: producto y país si la red los da, y la marca que ponen nuestros enlaces al pulsar
// («pj_<id del juego>_<país de la página>», en subid/clickref/sid/epi/customid). Sin datos sensibles: ni pedido ni comprador.
const REG_PAIS = { es: "ES", de: "DE", fr: "FR", pt: "PT", it: "IT", be: "BE", nl: "NL", uk: "GB", us: "US", mx: "MX", ar: "AR", br: "BR", cl: "CL", co: "CO", pe: "PE", ve: "VE", py: "PY", latam: "LATAM" };
function info(...objs) {
  let pais = "", prod = "", ref = "";
  for (const o of objs) if (o && typeof o === "object" && !Array.isArray(o)) for (const [k, v] of Object.entries(o)) {
    if (v == null || typeof v === "object") continue;
    const kk = k.toLowerCase().replace(/[^a-z]/g, ""), t = String(v).trim(); if (!t) continue;
    if (!pais && /country/.test(kk) && /^[a-z]{2}$/i.test(t)) pais = t.toUpperCase();
    if (!prod && /^(productname|itemname|producttitle|itemtitle|productdescription|positionname)$/.test(kk)) prod = t.slice(0, 90);
    if (!ref && /pj_[a-z0-9-]+_[a-z]{2,5}/i.test(t)) ref = t;
  }
  const r = {}, m = /pj_([a-z0-9-]{1,60})_([a-z]{2,5})/i.exec(ref);
  if (m) { r.j = m[1].toLowerCase(); if (!pais) pais = REG_PAIS[m[2].toLowerCase()] || ""; }
  if (pais) r.pais = pais === "UK" ? "GB" : pais; if (prod) r.p = prod;
  return r;
}

async function eurPorUsd() { try { const d = await (await fetch("https://open.er-api.com/v6/latest/USD", { cf: { cacheTtl: 21600 } })).json(); return d.rates?.EUR || 0.92; } catch { return 0.92; } }

// CJ (K4G): API de comisiones. Se usa el importe en la moneda de la cuenta (euros), el mismo que enseña CJ; si falta, dólares → euros
async function cj(env, desde, hasta) {
  if (!env.CJ_TOKEN) return { red: "CJ", estado: "falta" };
  const pide = async (extra) => (await fetch("https://commissions.api.cj.com/query", { method: "POST", headers: { Authorization: "Bearer " + env.CJ_TOKEN.trim(), "Content-Type": "application/json" },
    body: JSON.stringify({ query: `{ publisherCommissions(forPublishers: ["8127571"], sincePostingDate: "${desde}T00:00:00Z", beforePostingDate: "${hasta}T23:59:59Z") { records { advertiserName postingDate pubCommissionAmountUsd pubCommissionAmountPubCurrency actionStatus${extra} } } }` }) })).json();
  // Con el SID (nuestra marca) y el país; si CJ no acepta esos campos, se piden como antes
  let d = await pide(" shopperId country"); if (d.errors) d = await pide("");
  if (d.errors) throw new Error(d.errors[0]?.message || "error");
  const tc = await eurPorUsd();
  return { red: "CJ", estado: "ok", filas: (d.data?.publisherCommissions?.records || []).map((x) => ({ f: x.postingDate.slice(0, 10), tienda: tiendaDe(x.advertiserName), eur: Math.round((x.pubCommissionAmountPubCurrency != null ? +x.pubCommissionAmountPubCurrency : +x.pubCommissionAmountUsd * tc) * 100) / 100, conf: /closed|locked/i.test(x.actionStatus), ...info(x) })) };
}

// Awin (Todo Consolas): transacciones de los últimos días (la API admite 31 días por consulta)
async function awin(env, desde, hasta) {
  if (!env.AWIN_API_TOKEN) return { red: "Awin", estado: "falta" };
  const H = { Authorization: "Bearer " + env.AWIN_API_TOKEN.trim() };
  // Nombre de cada anunciante (Todo Consolas, Keysworld, Mr Key Shop…): la API de transacciones solo da su número
  const nombres = {};
  try { for (const p of await (await fetch("https://api.awin.com/publishers/3149016/programmes?relationship=joined", { headers: H })).json()) nombres[p.id] = p.name; } catch (e) {}
  const filas = [];
  for (let a = new Date(desde + "T00:00:00Z"); dia(a) <= hasta; a = new Date(a.getTime() + 31 * 86400000)) {
    const b = new Date(Math.min(a.getTime() + 31 * 86400000 - 1000, new Date(hasta + "T23:59:59Z").getTime()));
    const u = `https://api.awin.com/publishers/3149016/transactions/?startDate=${a.toISOString().slice(0, 19)}&endDate=${b.toISOString().slice(0, 19)}&timezone=Europe/Paris&dateType=transaction&showBasketProducts=true`;
    const r = await fetch(u, { headers: H });
    if (!r.ok) throw new Error("HTTP " + r.status);
    for (const x of await r.json()) {
      if (x.commissionStatus === "declined" || !x.commissionAmount) continue;
      // Ventas en libras o dólares (Mr Key Shop UK…): se pasan a euros en vez de perderse
      const eur = Math.round((await aEur(+x.commissionAmount.amount, x.commissionAmount.currency)) * 100) / 100;
      const nom = nombres[x.advertiserId];
      filas.push({ f: String(x.transactionDate).slice(0, 10), tienda: x.advertiserId === 106903 ? "todoconsolas" : nom ? tiendaDe(nom) : "awin-" + x.advertiserId, eur, conf: x.commissionStatus === "approved", web: webDe(x.clickRefs && (x.clickRefs.clickRef || x.clickRefs.clickref)), ...info(x, x.clickRefs, (x.basketProducts || [])[0]) });
    }
  }
  return { red: "Awin", estado: "ok", filas };
}

const fechaDMY = (f) => f.slice(8, 10) + "." + f.slice(5, 7) + "." + f.slice(0, 4);
const num = (x) => +String(x ?? 0).replace(",", ".") || 0;
async function aEur(cantidad, moneda) { if (!moneda || moneda === "EUR") return cantidad;
  try { const d = await (await fetch("https://open.er-api.com/v6/latest/EUR", { cf: { cacheTtl: 21600 } })).json(); return d.rates?.[moneda] ? cantidad / d.rates[moneda] : cantidad; } catch { return cantidad; } }

// Admitad (Kinguin, G2A, GGPick…): token de cliente y estadísticas de acciones (ventas)
async function admitad(env, desde, hasta) {
  if (!env.ADMITAD_CLIENT_ID || !env.ADMITAD_CLIENT_SECRET) return { red: "Admitad", estado: "falta" };
  const id = env.ADMITAD_CLIENT_ID.trim(), sec = env.ADMITAD_CLIENT_SECRET.trim();
  // El token de Admitad dura 7 días: se guarda y se reutiliza (pedir uno nuevo en cada consulta hace que Admitad lo deniegue)
  const pedirToken = async () => {
    const r = await fetch("https://api.admitad.com/token/", { method: "POST", headers: { Authorization: "Basic " + btoa(id + ":" + sec), "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=client_credentials&client_id=${encodeURIComponent(id)}&scope=statistics` });
    const txt = await r.text(); let t = {}; try { t = JSON.parse(txt); } catch (e) {}
    if (!t.access_token) throw new Error(`token: HTTP ${r.status} ${t.error_description || t.error || txt.slice(0, 80)}`);
    if (env.PILLAO) await env.PILLAO.put("admitad:token", t.access_token, { expirationTtl: Math.max(3600, (+t.expires_in || 604800) - 3600) });
    return t.access_token;
  };
  let token = env.PILLAO ? await env.PILLAO.get("admitad:token") : null;
  if (!token) token = await pedirToken();
  const filas = [];
  for (let off = 0; off < 5000; off += 500) {
    const u = `https://api.admitad.com/statistics/actions/?date_start=${fechaDMY(desde)}&date_end=${fechaDMY(hasta)}&limit=500&offset=${off}`;
    let r = await fetch(u, { headers: { Authorization: "Bearer " + token } });
    if (r.status === 401 || r.status === 403) { token = await pedirToken(); r = await fetch(u, { headers: { Authorization: "Bearer " + token } }); }
    if (!r.ok) throw new Error("estadísticas: HTTP " + r.status);
    const d = await r.json();
    for (const x of d.results || []) if (x.status !== "declined") filas.push({ f: String(x.action_date).slice(0, 10), tienda: tiendaDe(x.advcampaign_name), eur: Math.round((await aEur(num(x.payment), x.currency)) * 100) / 100, conf: x.status === "approved", web: webDe([x.subid, x.subid1, x.subid2].join(" ")), ...info(x, (x.positions || [])[0]) });
    if ((d.results || []).length < 500) break;
  }
  return { red: "Admitad", estado: "ok", filas };
}

// Impact (Loaded): acciones de la cuenta de partner
async function impact(env, desde, hasta) {
  if (!env.IMPACT_ACCOUNT_SID || !env.IMPACT_AUTH_TOKEN) return { red: "Impact", estado: "falta" };
  const sid = env.IMPACT_ACCOUNT_SID.trim(), filas = [];
  for (let pag = 1; pag <= 10; pag++) {
    const r = await fetch(`https://api.impact.com/Mediapartners/${sid}/Actions?ActionDateStart=${desde}T00:00:00Z&ActionDateEnd=${hasta}T23:59:59Z&PageSize=1000&Page=${pag}`, { headers: { Authorization: "Basic " + btoa(sid + ":" + env.IMPACT_AUTH_TOKEN.trim()), Accept: "application/json" } });
    if (!r.ok) throw new Error(r.status === 403 ? "acceso denegado (permisos del token)" : "HTTP " + r.status);
    const d = await r.json();
    for (const x of d.Actions || []) if (!/REVERSED/i.test(x.State)) filas.push({ f: String(x.EventDate || x.CreationDate).slice(0, 10), tienda: tiendaDe(x.CampaignName), eur: Math.round((await aEur(num(x.Payout), x.Currency)) * 100) / 100, conf: /APPROVED|LOCKED|CLEARED/i.test(x.State) , web: webDe([x.SubId1, x.SubId2, x.SharedId].join(" ")), ...info(x)});
    if (!d["@nextpageuri"]) break;
  }
  return { red: "Impact", estado: "ok", filas };
}

// Tradedoubler (MediaMarkt, xtralife, PCbox): token con usuario de la API y transacciones
async function tradedoubler(env, desde, hasta) {
  if (!env.TRADEDOUBLER_CLIENT_ID || !env.TRADEDOUBLER_SECRET || !env.TRADEDOUBLER_USER || !env.TRADEDOUBLER_PASS) return { red: "Tradedoubler", estado: "falta" };
  const t = await (await fetch("https://connect.tradedoubler.com/uaa/oauth/token", { method: "POST", headers: { Authorization: "Basic " + btoa(env.TRADEDOUBLER_CLIENT_ID.trim() + ":" + env.TRADEDOUBLER_SECRET.trim()), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=password&username=" + encodeURIComponent(env.TRADEDOUBLER_USER.trim()) + "&password=" + encodeURIComponent(env.TRADEDOUBLER_PASS.trim()) })).json();
  if (!t.access_token) throw new Error(t.error_description || t.error || "sin token");
  const filas = [], ymd = (f) => f.replace(/-/g, "");
  for (let off = 0; off < 5000; off += 100) {
    const d = await (await fetch(`https://connect.tradedoubler.com/publisher/report/transactions?fromDate=${ymd(desde)}&toDate=${ymd(hasta)}&limit=100&offset=${off}`, { headers: { Authorization: "Bearer " + t.access_token } })).json();
    for (const x of d.items || []) {
      const est = String(x.status || x.transactionStatus || "").toUpperCase();
      if (/^(D|DENIED|DECLINED)$/.test(est)) continue;
      const f = String(x.timeOfTransaction || x.transactionDate || x.eventDate || x.date || "").slice(0, 10);
      filas.push({ f, tienda: tiendaDe(x.programName || x.program || ""), eur: Math.round((await aEur(num(x.commission ?? x.publisherCommission), d.reportCurrencyCode || "EUR")) * 100) / 100, conf: /^(A|APPROVED)$/.test(est) , web: webDe([x.epi1, x.epi2, x.epi].join(" ")), ...info(x)});
    }
    if ((d.items || []).length < 100) break;
  }
  return { red: "Tradedoubler", estado: "ok", filas };
}

// Rakuten (Nuuvem): OAuth 2.0 (ID y secreto de cliente, con el SID de la web como alcance) y la API de eventos
async function rakuten(env, desde, hasta) {
  if (!env.RAKUTEN_CLIENT_ID || !env.RAKUTEN_CLIENT_SECRET) return { red: "Rakuten", estado: "falta" };
  const t = await (await fetch("https://api.linksynergy.com/token", { method: "POST", headers: { Authorization: "Bearer " + btoa(env.RAKUTEN_CLIENT_ID.trim() + ":" + env.RAKUTEN_CLIENT_SECRET.trim()), "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials&scope=4779010" })).json();
  if (!t.access_token) throw new Error(t.error_description || t.error || "sin token");
  const filas = [];
  for (let pag = 1; pag <= 10; pag++) {
    const r = await fetch(`https://api.linksynergy.com/events/1.0/transactions?process_date_start=${desde}%2000:00:00&process_date_end=${hasta}%2023:59:59&limit=1000&page=${pag}`, { headers: { Authorization: "Bearer " + t.access_token } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json(); const lista = Array.isArray(d) ? d : d.transactions || [];
    for (const x of lista) {
      const c = num(x.commissions ?? x.commission_amount ?? x.commission), f = String(x.transaction_date || x.process_date || "").slice(0, 10);
      if (!f || !c) continue;
      filas.push({ f, tienda: tiendaDe(x.advertiser_name || x.offer_name || "nuuvem"), eur: Math.round((await aEur(c, x.currency)) * 100) / 100, conf: false , ...info(x)});
    }
    if (lista.length < 1000) break;
  }
  return { red: "Rakuten", estado: "ok", filas };
}

// Daisycon (Voidu, Driffle, Ubisoft): OAuth 2.1; el refresh token cambia en cada uso, así que el último se guarda en el KV
// Daisycon por la URL de exportación de transacciones (secreto DAISYCON_EXPORT_URL): sin OAuth. JSON o CSV.
// CSV con comillas (las descripciones pueden llevar comas)
function csvFilas(txt) {
  const out = []; let fila = [], campo = "", q = false;
  for (let i = 0; i < txt.length; i++) { const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else q = false; } else campo += c; }
    else if (c === '"') q = true; else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && txt[i + 1] === "\n") i++; fila.push(campo); campo = ""; if (fila.length > 1 || fila[0]) out.push(fila); fila = []; }
    else campo += c; }
  if (campo || fila.length) { fila.push(campo); out.push(fila); }
  const cab = (out.shift() || []).map((x) => x.trim().toLowerCase());
  return out.map((f) => Object.fromEntries(cab.map((k, i) => [k, f[i] ?? ""])));
}
// Daisycon venta a venta: la exportación de transacciones (misma cuenta y clave que la de estadísticas), con el juego vendido
// (publisher_description, p. ej. «Dimraeth (PC)»), el país (country_code) y nuestra marca (subid)
async function daisyconTransacciones(env, desde, hasta) {
  // DAISYCON_TX_URL: la URL de exportación de transacciones (Transacciones › Exportar › enlace); su clave solo vale para esa exportación
  const base = new URL((env.DAISYCON_TX_URL || env.DAISYCON_EXPORT_URL).trim()), id = (/\/publishers\/(\d+)/.exec(base.pathname) || [])[1];
  const user = base.searchParams.get("username"), tok = base.searchParams.get("token");
  if (!id || !user || !tok) throw new Error(`url sin ${!id ? "id" : !user ? "username" : "token"} (${base.hostname}${base.pathname.replace(/\d{4,}/, "ID")})`);
  const u = new URL(/\/transactions\//.test(base.pathname) ? base.origin + base.pathname : `${base.origin}/publishers/${id}/transactions/csv`);
  for (const [k, v] of Object.entries({ username: user, token: tok, header: "true", delimiter: "comma", enclosure: "doublequote", start: desde, end: hasta, start_date: desde, end_date: hasta, order_by: "date", order_direction: "desc" })) u.searchParams.set(k, v);
  const r = await fetch(u); if (!r.ok) throw new Error("HTTP " + r.status);
  const txt = await r.text(); if (!/publisher_commission/.test(txt.slice(0, 2000))) throw new Error("sin columnas: " + txt.slice(0, 80));
  const filas = [];
  for (const x of csvFilas(txt)) {
    if (/disapproved|declined/i.test(x.status || "")) continue;
    const eur = Math.round((await aEur(num(x.publisher_commission), x.currency_code || "EUR")) * 100) / 100; if (!eur) continue;
    filas.push({ f: String(x.date_transaction || x.part_date || "").slice(0, 10), tienda: tiendaDe(x.program_name), eur, conf: /approved/i.test(x.status || ""),
      web: webDe([x.subid, x.media_name].join(" ")), ...info(x, { productname: x.publisher_description, customercountry: x.country_code }) });
  }
  return { red: "Daisycon", estado: "ok", filas, msg: `transacciones: ${filas.length}` };
}
async function daisyconExport(env, desde, hasta) {
  let errTx = ""; try { const t = await daisyconTransacciones(env, desde, hasta); if (t) return t; } catch (e) { errTx = " · transacciones: " + String(e.message).slice(0, 140); }
  if (!env.DAISYCON_EXPORT_URL) throw new Error(errTx || "sin URL");
  let u = env.DAISYCON_EXPORT_URL.trim();
  u = u.replace(/([?&])(start_date|end_date|date_start|date_end)=[^&]*/g, "$1").replace(/&&+/g, "&");
  u += (u.includes("?") ? "&" : "?") + `start_date=${desde}&end_date=${hasta}`;
  const r = await fetch(u); if (!r.ok) throw new Error("HTTP " + r.status);
  const txt = await r.text(); let filas_ = [];
  try { const d = JSON.parse(txt); filas_ = Array.isArray(d) ? d : d.transactions || d.data || d.items || []; }
  catch { const lin = txt.trim().split(/\r?\n/), sep = (lin[0].match(/;/g) || []).length > (lin[0].match(/,/g) || []).length ? ";" : ",";
    const cab = lin[0].split(sep).map((x) => x.replace(/"/g, "").trim().toLowerCase());
    filas_ = lin.slice(1).map((l) => Object.fromEntries(l.split(sep).map((v, i) => [cab[i], v.replace(/^"|"$/g, "")]))); }
  const k = (o, ...ns) => { for (const n of ns) for (const key in o) if (key.toLowerCase().replace(/[\s_]/g, "") === n) return o[key]; return ""; };
  const filas = [];
  // Exportación de estadísticas por día (date, transaction_open_amount, transaction_approved_amount…): una fila por día y estado
  if (filas_.length && "transaction_approved_amount" in filas_[0]) {
    for (const x of filas_) {
      const t = tiendaDe(k(x, "programname", "program", "advertiser") || "daisycon"), f = String(x.date || "").slice(0, 10);
      const ab = num(x.transaction_open_amount), ap = num(x.transaction_approved_amount);
      if (ab) filas.push({ f, tienda: t, eur: ab, conf: false, web: "juegos" });
      if (ap) filas.push({ f, tienda: t, eur: ap, conf: true, web: "juegos" });
    }
    return { red: "Daisycon", estado: "ok", filas, msg: `estadísticas por día: ${filas_.length} días` + errTx };
  }
  for (const x of filas_) for (const p of x.parts || [x]) {
    const est = String(k(p, "status", "estado") || k(x, "status", "estado"));
    if (/disapproved|declined|rechaz/i.test(est)) continue;
    const eur = num(k(p, "commission", "comision", "comisión", "publishercommission"));
    if (!eur) continue;
    filas.push({ f: String(k(x, "date", "fecha", "transactiondate", "datetime") || k(p, "date", "fecha")).slice(0, 10), tienda: tiendaDe(k(x, "programname", "programa", "program", "advertiser") || k(p, "programname", "program")),
      eur, conf: /approved|aprob/i.test(est), web: webDe(k(p, "subid", "subid1") || k(x, "subid", "subid1")) });
  }
  return { red: "Daisycon", estado: "ok", filas, msg: `exportación: ${filas_.length} filas` + (filas_.length && !filas.length ? " · columnas: " + JSON.stringify(filas_[0]).slice(0, 400) : "") };
}

async function daisycon(env, desde, hasta) {
  if (env.DAISYCON_EXPORT_URL || env.DAISYCON_TX_URL) return daisyconExport(env, desde, hasta);
  if (!env.DAISYCON_CLIENT_ID) return { red: "Daisycon", estado: "falta" };
  const refresh = (await env.PILLAO.get("daisycon:refresh")) || (env.DAISYCON_REFRESH_TOKEN || "").trim();
  if (!refresh) return { red: "Daisycon", estado: "falta", msg: "Abre /daisycon/conectar en el buscador para conectarla" };
  const t = await (await fetch("https://login.daisycon.com/oauth/access-token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refresh)}&client_id=${encodeURIComponent(env.DAISYCON_CLIENT_ID.trim())}` + (env.DAISYCON_CLIENT_SECRET ? `&client_secret=${encodeURIComponent(env.DAISYCON_CLIENT_SECRET.trim())}` : "") })).json();
  if (!t.access_token) throw new Error(t.error_description || t.error || "sin token");
  if (t.refresh_token) await env.PILLAO.put("daisycon:refresh", t.refresh_token);
  // Los ID de editor: el secreto si está; si no, se preguntan a la API (puede haber varios: se miran todos) y se guardan
  const H = { Authorization: "Bearer " + t.access_token, Accept: "application/json" };
  let pubs = (env.DAISYCON_PUBLISHER_ID || "").trim() || await env.PILLAO.get("daisycon:publishers");
  if (!pubs) { const l = await (await fetch("https://services.daisycon.com/publishers", { headers: H })).json();
    pubs = (Array.isArray(l) ? l : [l]).map((x) => x && x.id).filter(Boolean).join(","); if (!pubs) throw new Error("sin ID de editor: " + JSON.stringify(l).slice(0, 100));
    await env.PILLAO.put("daisycon:publishers", pubs); }
  // Ruta de la API de Daisycon para editores: /publisher/{id}/transactions (en singular), con start y end en AAAA-MM-DD.
  // Antes se pedía /publishers/… y la respuesta, sin ser una lista, se tomaba como «0 ventas» sin avisar.
  const filas = []; let crudas = 0;
  for (const pub of String(pubs).split(",").map((x) => x.trim()).filter(Boolean)) {
    for (let pag = 1; pag <= 20; pag++) {
      const r = await fetch(`https://services.daisycon.com/publisher/${pub}/transactions?start=${desde}&end=${hasta}&page=${pag}&per_page=1000`, { headers: H });
      if (!r.ok) throw new Error(`editor ${pub}: HTTP ${r.status} ${(await r.text()).slice(0, 100)}`);
      const lista = await r.json();
      if (!Array.isArray(lista)) throw new Error(`editor ${pub}: respuesta inesperada ${JSON.stringify(lista).slice(0, 100)}`);
      if (!lista.length) break; crudas += lista.length;
      for (const x of lista) for (const p of x.parts || [x]) {
        if (/disapproved|declined/i.test(p.status || "")) continue;
        filas.push({ f: String(x.date || p.date || "").slice(0, 10), tienda: tiendaDe(x.program_name || p.program_name || ("daisycon" + (x.program_id || p.program_id || ""))), eur: num(p.commission ?? p.publisher_commission ?? x.commission), conf: /approved/i.test(p.status || ""), web: webDe(p.subid || x.subid) , ...info(x, p)});
      }
      if (lista.length < 1000) break;
    }
  }
  return { red: "Daisycon", estado: "ok", filas, msg: `editor ${pubs}: ${crudas} transacciones` };
}

// eBay Partner Network: informe de transacciones con el Account SID y el Auth Token de la cuenta (Cuenta → API)
async function epn(env, desde, hasta) {
  // Se prueban las claves de la API de informes (EPN_ACCOUNT_SID / EPN_AUTH_TOKEN) y, si eBay las rechaza, las «Legacy» (EPN_LEGACY_*)
  const pares = [[env.EPN_ACCOUNT_SID, env.EPN_AUTH_TOKEN], [env.EPN_LEGACY_ACCOUNT_SID || env.EPN_ACCOUNT_SID, env.EPN_LEGACY_AUTH_TOKEN]].filter(([a, b]) => a && b);
  if (!pares.length) return { red: "eBay Partner Network", estado: "falta" };
  let d = null, ultimo = "";
  for (const [a, b] of pares) {
    const sid = a.trim();
    for (const ruta of [`Mediapartners/${sid}/Reports/ebay_partner_transaction_detail.json`, `mediapartners/${sid}/reports/ebay_partner_transaction_detail.json`]) {
      const r = await fetch(`https://api.partner.ebay.com/${ruta}?STATUS=ALL&START_DATE=${desde}&END_DATE=${hasta}`, { headers: { Authorization: "Basic " + btoa(sid + ":" + b.trim()), Accept: "application/json" } });
      if (r.ok) { d = await r.json(); break; }
      ultimo = "HTTP " + r.status + " " + (await r.text()).slice(0, 120);
    }
    if (d) break;
  }
  if (!d) throw new Error(ultimo);
  const filas = [];
  for (const x of d.Records || d.records || []) {
    const eur = await aEur(num(x.Earnings ?? x.earnings), x.Currency || x.currency || "EUR");
    if (!eur) continue;
    filas.push({ f: String(x.Event_Date || x.EventDate || x.event_date || "").slice(0, 10), tienda: "ebay", eur: Math.round(eur * 100) / 100, conf: /paid|approved/i.test(x.Status || ""), web: webDe(x.Custom_ID || x.CustomId || x.custom_id) , ...info(x)});
  }
  return { red: "eBay Partner Network", estado: "ok", filas };
}

// A qué web va cada venta: por el subid/customid que llevan los enlaces (cartas, bloques); si no lo hay, Juegos
const webDe = (s) => /cartas/i.test(s || "") ? "cartas" : /bloques|lego/i.test(s || "") ? "bloques" : "juegos";

const REDES = [cj, awin, admitad, impact, rakuten,
  tradedoubler, daisycon, epn];

// Conectar Daisycon una sola vez (OAuth con PKCE): /daisycon/conectar?k=TOKEN → login en Daisycon → /daisycon/vuelta guarda el refresh token en el KV
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function rutasDaisycon(req, env, url) {
  const vuelta = url.origin + "/daisycon/vuelta";
  if (url.pathname === "/daisycon/conectar") {
    // Es un enlace que se abre en el navegador: aquí el token sí va en la dirección (?k=)
    const mal = await comprobarToken(req, env, url, { enDireccion: true });
    if (mal) return mal;
    const ver = b64url(crypto.getRandomValues(new Uint8Array(48))), reto = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ver))), estado = b64url(crypto.getRandomValues(new Uint8Array(16)));
    await env.PILLAO.put("daisycon:pkce:" + estado, ver, { expirationTtl: 900 });
    return Response.redirect(`https://login.daisycon.com/oauth/authorize?response_type=code&client_id=${encodeURIComponent(env.DAISYCON_CLIENT_ID.trim())}&redirect_uri=${encodeURIComponent(vuelta)}&code_challenge=${reto}&code_challenge_method=S256&state=${estado}`, 302);
  }
  if (url.pathname === "/daisycon/vuelta") {
    const estado = url.searchParams.get("state") || "", ver = await env.PILLAO.get("daisycon:pkce:" + estado);
    if (!ver) return new Response("Enlace caducado: vuelve a abrir /daisycon/conectar", { status: 400 });
    const t = await (await fetch("https://login.daisycon.com/oauth/access-token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=authorization_code&code=${encodeURIComponent(url.searchParams.get("code") || "")}&client_id=${encodeURIComponent(env.DAISYCON_CLIENT_ID.trim())}&client_secret=${encodeURIComponent((env.DAISYCON_CLIENT_SECRET || "").trim())}&redirect_uri=${encodeURIComponent(vuelta)}&code_verifier=${ver}` })).json();
    if (!t.refresh_token) return new Response("Daisycon no ha dado el token: " + (t.error_description || t.error || "error"), { status: 400 });
    await env.PILLAO.put("daisycon:refresh", t.refresh_token); await env.PILLAO.delete("daisycon:pkce:" + estado);
    return new Response("<meta charset=utf-8><p style='font:18px system-ui;padding:40px'>Daisycon conectado ✔. Ya puedes cerrar esta pestaña: las ganancias de Driffle, Voidu y Ubisoft saldrán en el panel.</p>", { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
  return null;
}

export async function rutasGanancias(req, env, ctx, url) {
  if (url.pathname.startsWith("/daisycon/")) return rutasDaisycon(req, env, url);
  if (!url.pathname.startsWith("/ganancias")) return null;
  const mal = await comprobarToken(req, env, url, { ctx, respuesta: (texto, estado) => json({ error: estado === 403 ? "token" : texto }, estado) });
  if (mal) return mal;
  if (url.pathname === "/ganancias/apuntar" && req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    const tienda = String(b.tienda || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30), fecha = String(b.fecha || "");
    if (!tienda || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return json({ error: "Falta la tienda o la fecha" }, 400);
    const clave = `g:${tienda}:${fecha}`;
    if (b.eur === "" || b.eur == null) await env.PILLAO.delete(clave);
    else {
      // Cada cifra apuntada es una venta: se suma a lo que ya hubiera ese día en esa tienda (0,22 € + 1,50 € = 1,72 € y 2 ventas)
      const eur = Math.round(+String(b.eur).replace(",", ".") * 100) / 100; if (!(eur >= 0)) return json({ error: "Importe no válido" }, 400);
      const ya = (await env.PILLAO.getWithMetadata(clave).catch(() => null))?.metadata || {};
      const total = Math.round(((+ya.eur || 0) + eur) * 100) / 100, n = (+ya.n || 0) + 1;
      await env.PILLAO.put(clave, "", { metadata: { tienda, f: fecha, eur: total, n, ...(ya.conf === false ? { conf: false } : {}) } });
    }
    return json({ ok: true });
  }
  const hasta = dia(new Date()), desde = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("desde") || "") ? url.searchParams.get("desde") : dia(new Date(Date.now() - 90 * 86400000));
  // Caché de 30 minutos por consulta (las redes actualizan sus datos pocas veces al día); «?fresco=1» la salta
  const ck = new Request(`https://cache.pillao/ganancias?desde=${desde}&hasta=${hasta}`), cache = caches.default;
  let redes = null;
  if (!url.searchParams.get("fresco")) { const c = await cache.match(ck); if (c) redes = await c.json(); }
  if (!redes) {
    const NOMBRE = { cj: "CJ", awin: "Awin", admitad: "Admitad", impact: "Impact", rakuten: "Rakuten", tradedoubler: "Tradedoubler", daisycon: "Daisycon", epn: "eBay Partner Network" };
    redes = await Promise.all(REDES.map((f) => f(env, desde, hasta).catch((e) => ({ red: NOMBRE[f.name] || f.name || "?", estado: "error", msg: String(e.message).slice(0, 160) }))));
    ctx.waitUntil(cache.put(ck, new Response(JSON.stringify(redes), { headers: { "Cache-Control": "max-age=1800" } })));
  }
  const mano = []; let cursor;
  do { const l = await env.PILLAO.list({ prefix: "g:", cursor, limit: 1000 });
    // Los datos van en los metadatos (apuntado desde el panel) o en el valor (apuntado con la acción de GitHub)
    for (const k of l.keys) { const m = k.metadata && k.metadata.tienda ? k.metadata : await env.PILLAO.get(k.name, "json").catch(() => null); if (m && m.tienda) mano.push(m); }
    cursor = l.list_complete ? null : l.cursor; } while (cursor);
  return json({ desde, hasta, redes, mano, hecho: new Date().toISOString() });
}
