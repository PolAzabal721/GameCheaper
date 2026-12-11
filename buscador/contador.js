// Contador propio de visitas y clics (sin cookies, sin terceros, todo en tu Cloudflare).
//
//   GET /v?p=/ruta&r=telegram.org     → suma una visita (lo llama la web al cargar)
//   GET /c?t=tienda&j=juego           → suma un clic en una oferta
//   GET /panel?dias=14 (token en la cabecera X-Panel-Token)       → resumen en JSON (necesita el secreto PANEL_TOKEN), con el desglose por día
//                                        (hasta 400 días) para que pillaojuegos.com/panel.html filtre por fechas
//
// Se guarda solo el recuento por día: ni IP, ni identificadores, ni nada de la persona.
// Los contadores viven en una base D1 (DB, tabla n: clave → recuento): el plan gratis de D1 aguanta 100.000 escrituras
// al día, y el de KV solo 1.000 (lo superábamos y Cloudflare bloqueaba el KV, avisos de precio incluidos).
// Lo que se contó antes en el KV (claves «n:…») se pasa solo a D1 la primera vez que se abre el panel.
import { comprobarToken } from "./token.js";

const hoy = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(new Date());
const corto = (s, n) => String(s || "").slice(0, n).replace(/[^\w\-./:áéíóúñ ]/gi, "");
const PIXEL = Uint8Array.from([71,73,70,56,57,97,1,0,1,0,128,0,0,0,0,0,255,255,255,33,249,4,1,0,0,0,0,44,0,0,0,0,1,0,1,0,0,2,2,68,1,0,59]);

// País (dos letras) que da Cloudflare: solo el país, nada de la persona
const paisDe = (req) => { const c = String(req.cf?.country || "").toUpperCase(); return /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : ""; };

// El recuento va también en los metadatos de la clave: así el panel lo lee al listar, sin una lectura por clave
// Pasa una sola vez los recuentos antiguos del KV («n:…») a D1; solo lee el KV (sin escribir en él)
async function migrar(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS hecho (que TEXT PRIMARY KEY)").run();
  if (await env.DB.prepare("SELECT que FROM hecho WHERE que = 'kv'").first()) return;
  const datos = []; let cursor;
  do {
    const l = await env.PILLAO.list({ prefix: "n:", cursor, limit: 1000 });
    for (const k of l.keys) { const n = k.metadata && k.metadata.v != null ? +k.metadata.v : 0; if (n) datos.push([k.name, n]); }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);
  const st = env.DB.prepare("INSERT INTO n (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = v + ?2");
  for (let i = 0; i < datos.length; i += 80) await env.DB.batch(datos.slice(i, i + 80).map(([k, n]) => st.bind(k, n)));
  await env.DB.prepare("INSERT INTO hecho (que) VALUES ('kv')").run();
}
let tablaLista = false;
async function tabla(env) { if (tablaLista) return; await env.DB.prepare("CREATE TABLE IF NOT EXISTS n (k TEXT PRIMARY KEY, v INTEGER NOT NULL)").run(); tablaLista = true; }
// Sin D1 (de momento): los recuentos se juntan en memoria y cada 20 segundos se guardan de golpe en una sola clave del KV
// («b:fecha:azar», caduca a los 4 días). Una acción de GitHub los recoge cada hora y los suma en data/visitas.json del repositorio.
// Así se hacen como mucho 3 escrituras por minuto en vez de 4 por visita (el KV gratis admite 1.000 al día).
const pend = new Map(); let programado = false;
async function volcar(env) {
  programado = false;
  if (!pend.size) return;
  const obj = Object.fromEntries(pend); pend.clear();
  try { await env.PILLAO.put(`b:${new Date().toISOString()}:${Math.random().toString(36).slice(2, 8)}`, JSON.stringify(obj), { expirationTtl: 4 * 86400 }); }
  catch (e) { for (const [k, n] of Object.entries(obj)) pend.set(k, (pend.get(k) || 0) + n); }   // si falla, se reintenta en el siguiente volcado
}
// Suma 1 a varias claves de una vez (una sola llamada a D1)
async function sumarVarias(env, claves, ctx) {
  claves = claves.filter(Boolean); if (!claves.length) return;
  if (!env.DB) {
    // Sin D1 no se escribe en el KV: los volcados de cada copia del Worker agotaban las 1.000 escrituras diarias gratis
    // y bloqueaban también los avisos de precio. Las visitas se vuelven a contar en cuanto el Worker tenga su base D1.
    return;
  }
  await tabla(env);
  const st = env.DB.prepare("INSERT INTO n (k, v) VALUES (?1, 1) ON CONFLICT(k) DO UPDATE SET v = v + 1");
  await env.DB.batch(claves.map((k) => st.bind(k)));
}

// Robots (Google, Bing, rastreadores, navegadores automáticos): no cuentan como visitas ni clics
const ROBOT = /bot|crawl|spider|slurp|bingpreview|mediapartners|google-inspectiontool|lighthouse|headless|phantom|puppeteer|playwright|selenium|python|curl|wget|httpclient|java\/|go-http|axios|node-fetch|facebookexternalhit|embedly|preview|monitor|uptime|scan/i;
const esRobot = (req) => { const ua = req.headers.get("user-agent") || ""; return !ua || ROBOT.test(ua) || req.cf?.verifiedBotCategory || (req.cf?.botManagement && req.cf.botManagement.verifiedBot); };

// Cada web cuenta aparte: Juegos con las claves de siempre («n:v:…»), Cartas y Bloques con su letra delante («n:c_v:…», «n:b_v:…»)
const WEBS = { j: "", c: "c_", b: "b_" };
// Hora de Madrid («00»…«23»), para ver el día por horas en el panel
const horaMadrid = () => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23" }).format(new Date()).padStart(2, "0");

export async function rutasContador(req, env, ctx, url) {
  const dia = hoy(), hh = horaMadrid();
  const w = WEBS[url.searchParams.get("s")] ?? "";
  if ((url.pathname === "/v" || url.pathname === "/c") && esRobot(req)) return new Response(PIXEL, { headers: { "Content-Type": "image/gif", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  if (url.pathname === "/v") {
    const ruta = corto(url.searchParams.get("p") || "/", 60);
    const de = corto(url.searchParams.get("r") || "", 40).toLowerCase();
    const pais = paisDe(req);
    ctx.waitUntil(sumarVarias(env, [`n:${w}v:${dia}`, `n:${w}p:${dia}:${ruta}`, de && `n:${w}d:${dia}:${de}`, pais && `n:${w}vp:${dia}:${pais}`, `n:${w}vh:${dia}:${hh}`], ctx).catch(() => {}));
    // Devuelve una imagen de 1 píxel: así funciona hasta sin JavaScript
    return new Response(PIXEL, { headers: { "Content-Type": "image/gif", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  }
  if (url.pathname === "/c") {
    const tienda = corto(url.searchParams.get("t"), 30), juego = corto(url.searchParams.get("j"), 80), pais = paisDe(req);
    if (tienda) ctx.waitUntil(sumarVarias(env, [`n:${w}c:${dia}:${tienda}`, juego && `n:${w}cj:${dia}:${juego}`, juego && `n:${w}ctj:${dia}:${tienda}|${juego}`,
      pais && `n:${w}cp:${dia}:${pais}|${tienda}`, pais && juego && `n:${w}cpj:${dia}:${pais}|${juego}`, `n:${w}ch:${dia}:${hh}`], ctx).catch(() => {}));
    return new Response(PIXEL, { headers: { "Content-Type": "image/gif", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  }
  if (url.pathname === "/panel") {
    // Mensajes distintos para saber qué falla sin enseñar nada
    // Token solo por cabecera (no queda en historiales ni registros) y con límite de intentos fallidos por IP
    const mal = await comprobarToken(req, env, url, { ctx });
    if (mal) return mal;
    const dias = Math.min(400, Math.max(1, +url.searchParams.get("dias") || 14));
    const fechas = [...Array(dias).keys()].map((i) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(new Date(Date.now() - i * 86400000))).reverse();
    const desde = fechas[0];
    const visitas = {};
    // Visitas de cada día (con metadatos, una sola lista)
    // Todo de una sola consulta a D1
    // Sin D1 todavía: se leen los recuentos antiguos del KV (leer no gasta el límite de escrituras)
    // Todo lo contado: lo ya recogido en el repositorio (data/visitas.json), los volcados del KV que la acción aún no ha sumado
    // y, desde el 26 de noviembre de 2026, lo que cuenta la base D1 (antes de esa fecha D1 no contaba nada propio)
    const suma = {};
    let git = {}; try { git = await (await fetch("https://raw.githubusercontent.com/PolAzabal721/GameCheaper/main/data/visitas.json?t=" + Date.now(), { cf: { cacheTtl: 0 } })).json(); } catch {}
    for (const [k, n] of Object.entries(git.n || {})) suma[k] = n;
    const leidas = new Set(git.leidas || []);
    try {
      let cursor; const nuevas = [];
      do { const l = await env.PILLAO.list({ prefix: "b:", cursor, limit: 1000 }); for (const k of l.keys) if (!leidas.has(k.name)) nuevas.push(k.name); cursor = l.list_complete ? null : l.cursor; } while (cursor);
      for (const nombre of nuevas.slice(0, 500)) { const b = await env.PILLAO.get(nombre, "json"); if (b) for (const [k, n] of Object.entries(b)) suma[k] = (suma[k] || 0) + n; }
    } catch {}
    if (env.DB) {
      await tabla(env);
      const d1 = (await env.DB.prepare("SELECT k, v FROM n WHERE k LIKE 'n:%'").all()).results || [];
      for (const { k, v } of d1) { const f = (k.match(/^n:\w+:(\d{4}-\d{2}-\d{2})/) || [])[1]; if (f && f >= "2026-11-26") suma[k] = (suma[k] || 0) + v; }
    }
    const filas = Object.entries(suma).map(([k, v]) => ({ k, v }));
    // ?s=j (Juegos, por defecto), c (Cartas), b (Bloques) o t (las tres juntas)
    const sel = url.searchParams.get("s") || "j", pres = sel === "t" ? Object.values(WEBS) : [WEBS[sel] ?? ""];
    const leer = async (tipo, conQue) => {
      const out = {};
      for (const w of pres) {
        const prefijo = `n:${w}${tipo}`;
        for (const { k, v: n } of filas) {
          if (!k.startsWith(prefijo)) continue;
          const resto = k.slice(prefijo.length), f = resto.slice(0, 10);
          if (f < desde) continue;
          if (conQue) { const que = resto.slice(11), o = out[f] || (out[f] = {}); o[que] = (o[que] || 0) + n; } else out[f] = (out[f] || 0) + n;
        }
      }
      return out;
    };
    const v = await leer("v:", false);
    for (const f of fechas) visitas[f] = v[f] || 0;
    const [clicsDia, paginasDia, origenDia, juegosDia, tiendaJuegoDia, visitasPais, clicsPais, juegosPais] = await Promise.all([leer("c:", true), leer("p:", true), leer("d:", true), leer("cj:", true), leer("ctj:", true), leer("vp:", true), leer("cp:", true), leer("cpj:", true)]);
    const [visitasHora, clicsHora] = await Promise.all([leer("vh:", true), leer("ch:", true)]);
    // Solo el 25 y el 26 de noviembre de 2026 (picos de robots de EE. UU.): por cada clic desde EE. UU. se cuentan 2 visitas de allí
    // y el resto se quita del total del día y de las visitas por país. Los demás días se cuentan todas las visitas, como siempre.
    for (const f of ["2026-11-25", "2026-11-26"]) {
      if (!visitasPais[f]) continue;
      const us = (visitasPais[f] || {}).US || 0; if (!us) continue;
      let cus = 0; for (const k in (clicsPais[f] || {})) if (k.split("|")[0] === "US") cus += clicsPais[f][k];
      const quedan = Math.min(us, 2 * cus), fuera = us - quedan;
      if (!fuera) continue;
      visitasPais[f].US = quedan; if (!quedan) delete visitasPais[f].US;
      if (visitas[f] != null) visitas[f] = Math.max(0, visitas[f] - fuera);
    }
    const sumarTodo = (dia) => { const o = {}; for (const f in dia) for (const k in dia[f]) o[k] = (o[k] || 0) + dia[f][k]; return o; };
    const orden = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 40));
    const clics = sumarTodo(clicsDia);
    return new Response(JSON.stringify({
      desde, hasta: fechas[fechas.length - 1],
      visitas, totalVisitas: Object.values(visitas).reduce((a, b) => a + b, 0),
      clicsPorTienda: orden(clics), totalClics: Object.values(clics).reduce((a, b) => a + b, 0),
      paginas: orden(sumarTodo(paginasDia)), origen: orden(sumarTodo(origenDia)), juegosMasClicados: orden(sumarTodo(juegosDia)),
      dias: { clics: clicsDia, paginas: paginasDia, origen: origenDia, juegos: juegosDia, tiendaJuego: tiendaJuegoDia, visitasPais, clicsPais, juegosPais, visitasHora, clicsHora },
    }), { headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } });
  }
  return null;
}
