// Pillao en Cloudflare: sirve la web que genera «Publicar web» (scripts/paginas.mjs), sin cambiar ni una letra del HTML.
// - Los archivos fijos (css, js, logos, fuentes, json pequeños) son «assets» del Worker: los sirve Cloudflare directamente,
//   gratis y sin pasar por este código.
// - Las 200.000+ páginas HTML están en R2 en paquetes comprimidos por región (scripts/cf_subir.mjs). Cada página va siempre al
//   paquete fnv1a(ruta) % N de su región; manifest.json dice qué paquete (por contenido) toca en cada número.
// - /api/lista y /api/juegos: la búsqueda y los filtros de la portada (motor.js), para que el navegador no descargue el catálogo.
// - Los archivos grandes (precios-resto.json…) están en R2 ya comprimidos y se sirven tal cual.
// Se comporta como GitHub Pages: /ruta → 301 a /ruta/ si es una carpeta, 404.html con estado 404, y max-age=600.

const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
const TIPOS = { html: "text/html; charset=utf-8", json: "application/json; charset=utf-8", xml: "application/xml", txt: "text/plain; charset=utf-8", js: "application/javascript; charset=utf-8", css: "text/css; charset=utf-8" };
const tipo = (k) => TIPOS[(k.match(/\.([a-z0-9]+)$/) || [])[1]] || "application/octet-stream";

let MAN = null, MAN_T = 0;
import { abrirIndice, consultarRapido, idsDeClaves, nDeId } from "./motor.js";
const PAQ = new Map();   // paquetes ya abiertos en esta instancia (los últimos 8; la memoria de un Worker es de 128 MB)

async function manifiesto(env) {
  if (MAN && Date.now() - MAN_T < 20000) return MAN;
  const o = await env.WEB.get("manifest.json");
  if (o) { MAN = await o.json(); MAN_T = Date.now(); }
  return MAN;
}

// Trae un paquete: primero de la memoria, luego de la caché de Cloudflare (su nombre es su contenido: no caduca) y si no, de R2
async function paquete(env, ctx, clave) {
  if (PAQ.has(clave)) { const p = PAQ.get(clave); PAQ.delete(clave); PAQ.set(clave, p); return p; }
  const cache = caches.default, ck = new Request("https://paquetes.pillao/" + clave);
  let r = await cache.match(ck).catch(() => null);
  if (!r) {
    const o = await env.WEB.get(clave); if (!o) return null;
    const buf = await o.arrayBuffer();
    r = new Response(buf, { headers: { "cache-control": "public, max-age=31536000, immutable" } });
    ctx.waitUntil(cache.put(ck, r.clone()).catch(() => {}));
  }
  const txt = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text();
  const p = JSON.parse(txt);
  PAQ.set(clave, p); if (PAQ.size > 8) PAQ.delete(PAQ.keys().next().value);
  return p;
}

const REGIONES = new Set(["de", "fr", "it", "pt", "be", "nl", "uk", "us", "latam", "mx", "ar", "br", "cl", "co", "pe", "ve", "py"]);
const grupoDe = (ruta) => { const g = ruta.split("/")[0]; return REGIONES.has(g) ? g : "es"; };
// Paquetes «.bin» (scripts/cf_subir.mjs): solo se lee su cabecera (índice de rutas) y, por rangos, los bytes de la página pedida
const CAB = new Map();   // cabeceras ya leídas en esta instancia (son pequeñas: ~100 rutas cada una)
async function rango(env, ctx, clave, off, len) {
  const ck = new Request("https://rangos.pillao/" + clave + "/" + off + "-" + len);
  let r = await caches.default.match(ck).catch(() => null);
  if (!r) {
    const o = await env.WEB.get(clave, { range: { offset: off, length: len } }); if (!o) return null;
    r = new Response(await o.arrayBuffer(), { headers: { "cache-control": "public, max-age=31536000, immutable" } });
    ctx.waitUntil(caches.default.put(ck, r.clone()).catch(() => {}));
  }
  return r.arrayBuffer();
}
async function cabecera(env, ctx, clave) {
  if (CAB.has(clave)) return CAB.get(clave);
  // Nunca se pide más de lo que mide el paquete: primero los 4 bytes del largo y luego la cabecera exacta
  const l4 = await rango(env, ctx, clave, 0, 4); if (!l4 || l4.byteLength < 4) return null;
  const L = new DataView(l4).getUint32(0);
  const b = await rango(env, ctx, clave, 0, 4 + L); if (!b || b.byteLength < 4 + L) return null;
  const c = { L, idx: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))) };
  CAB.set(clave, c); if (CAB.size > 3000) CAB.delete(CAB.keys().next().value);
  return c;
}
async function pagina(env, ctx, m, ruta) {
  const lista = m.packs[grupoDe(ruta)]; if (!lista) return undefined;
  const clave = lista[fnv(ruta) % lista.length];
  if (clave.endsWith(".bin")) {
    const c = await cabecera(env, ctx, clave); if (!c) return undefined;
    const x = c.idx[ruta]; if (!x) return undefined;
    const gz = await rango(env, ctx, clave, 4 + c.L + x[0], x[1]); if (!gz) return undefined;
    return new Response(new Response(gz).body.pipeThrough(new DecompressionStream("gzip"))).text();
  }
  // Paquetes antiguos (.gz con todo el JSON): se siguen entendiendo mientras convivan con los nuevos
  const p = await paquete(env, ctx, clave);
  return p ? p[ruta] : undefined;
}


// ---------- API de la portada ----------
const IDX = new Map();   // índices de búsqueda abiertos (uno a la vez: cada uno ocupa unos 40 MB)
async function gzJSON(env, ctx, clave, comoBuffer) {
  const cache = caches.default, ck = new Request("https://paquetes.pillao/" + clave);
  let r = await cache.match(ck).catch(() => null);
  if (!r) {
    const o = await env.WEB.get(clave); if (!o) return null;
    r = new Response(await o.arrayBuffer(), { headers: { "cache-control": "public, max-age=31536000, immutable" } });
    ctx.waitUntil(cache.put(ck, r.clone()).catch(() => {}));
  }
  const d = new Response(r.body.pipeThrough(new DecompressionStream("gzip")));
  return comoBuffer ? d.arrayBuffer() : d.json();
}
async function indice(env, ctx, clave) {
  if (IDX.has(clave)) return IDX.get(clave);
  IDX.clear();
  const buf = await gzJSON(env, ctx, clave, true); if (!buf) return null;
  const I = abrirIndice(buf); IDX.set(clave, I); return I;
}
// Juegos completos: se leen de R2 solo sus bytes (lectura por rangos), cada uno comprimido por separado
async function juegosDe(env, ctx, x, I, ids) {
  const out = {};
  await Promise.all(ids.map(async (id) => {
    const n = nDeId(I, id); if (n === undefined) return;
    const off = I.C.goff[n], len = I.C.glen[n], ck = new Request("https://juegos.pillao/" + x.g + "/" + off);
    let r = await caches.default.match(ck).catch(() => null);
    if (!r) {
      const o = await env.WEB.get(x.g, { range: { offset: off, length: len } }); if (!o) return;
      r = new Response(await o.arrayBuffer(), { headers: { "cache-control": "public, max-age=31536000, immutable" } });
      ctx.waitUntil(caches.default.put(ck, r.clone()).catch(() => {}));
    }
    out[id] = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json();
  }));
  return out;
}
const VARIANTE = /^(es|de|fr|it|pt|be|nl|uk|us|latam|latam-(MX|AR|BR|CL|CO|PE|VE|PY))$/;
async function api(req, env, ctx, m, url) {
  const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": st === 200 ? "public, max-age=60" : "no-store", "access-control-allow-origin": "*" } });
  // Preguntas desmesuradas (para gastar CPU a propósito): fuera
  if (url.search.length > 6000) return new Response(JSON.stringify({ error: "Pregunta demasiado larga" }), { status: 414, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  const sp = url.searchParams, r = sp.get("r") || "es";
  if (!VARIANTE.test(r) || !m.idx || !m.idx[r]) return json({ error: "Región no válida" }, 400);
  const x = m.idx[r];
  // Misma pregunta, misma respuesta mientras no cambien los precios de esa región ni el código: se guarda en la caché de Cloudflare
  // con la huella de su índice, de sus juegos y del código (si el manifiesto no la trae, con la versión publicada, como antes)
  const cache = caches.default, ck = new Request("https://api.pillao/" + (m.cod ? m.cod + "/" + x.i.slice(2, 22) + x.g.slice(2, 22) : m.v) + url.pathname + "?" + sp.toString());
  const hit = await cache.match(ck).catch(() => null);
  if (hit) { const h = new Response(hit.body, hit); h.headers.set("cache-control", "public, max-age=60"); return h; }
  let res;
  if (url.pathname === "/api/info") return json({ v: m.v, info: x.info });
  if (url.pathname === "/api/unir") {
    // Juegos del catálogo con la misma clave de título que lo que trae la búsqueda en vivo (para unir sus precios como hace la portada)
    let claves = []; try { claves = JSON.parse(sp.get("k") || "[]").slice(0, 60); } catch {}
    const I = await indice(env, ctx, x.i); if (!I) return json({ error: "Índice no disponible" }, 503);
    return json({ v: m.v, juegos: await juegosDe(env, ctx, x, I, idsDeClaves(I, claves.map(String))) });
  }
  if (url.pathname === "/api/juegos") {
    const ids = (sp.get("ids") || "").split(",").filter(Boolean).slice(0, 60);
    const I = await indice(env, ctx, x.i); if (!I) return json({ error: "Índice no disponible" }, 503);
    res = json({ v: m.v, juegos: await juegosDe(env, ctx, x, I, ids) });
  } else {
    let f; try { f = JSON.parse(sp.get("f") || "{}"); } catch { return json({ error: "Filtros no válidos" }, 400); }
    const BASE = { q: "", formato: "todos", estado: "todos", plats: [], fuera: [], revOff: [], tipo: "todos", mkt: true, part: true, imp: true, stock: false, pmax: null, orden: "populares", calOff: [] };
    f = Object.assign(BASE, f); ["plats", "fuera", "revOff", "calOff"].forEach((k) => { if (!Array.isArray(f[k])) f[k] = []; });
    let vivo = [], ov = {}; try { vivo = JSON.parse(sp.get("vivo") || "[]"); ov = JSON.parse(sp.get("ov") || "{}"); } catch {}
    if (!Array.isArray(vivo)) vivo = []; vivo = vivo.slice(0, 60).map(String); if (!ov || typeof ov !== "object" || Array.isArray(ov)) ov = {};
    if (typeof f.q !== "string") f.q = ""; f.q = f.q.slice(0, 120);
    const I = await indice(env, ctx, x.i); if (!I) return json({ error: "Índice no disponible" }, 503);
    const out = consultarRapido(I, { f, TJ_SUB: sp.get("tj") || "", SW_SUB: sp.get("sw") || "", vivo, ov, desde: Math.min(1470, Math.max(0, +sp.get("desde") || 0)), cuantos: Math.max(1, Math.min(1500 - Math.min(1470, Math.max(0, +sp.get("desde") || 0)), +sp.get("n") || 30)), vivoCargando: sp.get("vc") === "1", hayVivoFilas: +sp.get("nv") > 0 });
    out.v = m.v;
    out.juegos = await juegosDe(env, ctx, x, I, [...new Set([...out.ids.map((i) => i[0]), ...out.dest])]);
    res = json(out);
  }
  // En la caché de Cloudflare se guarda un día (la versión va en la clave: al publicar precios nuevos, todo es nuevo); al navegador, 60 s
  if (res.status === 200) { const c = new Response(res.clone().body, res); c.headers.set("cache-control", "public, max-age=86400"); ctx.waitUntil(cache.put(ck, c).catch(() => {})); }
  return res;
}

function desdeLaWeb(req, url) {
  const s = req.headers.get("sec-fetch-site");
  if (s) return s === "same-origin";
  const r = req.headers.get("referer") || ""; return r.startsWith(url.origin + "/");
}
// Cabeceras de seguridad de siempre (no cambian nada de lo que se ve): sin adivinar tipos, sin meter la web en marcos de otras webs,
// HTTPS obligatorio en el navegador y la dirección de origen recortada al salir a otras webs
const SEGURIDAD = { "x-content-type-options": "nosniff", "x-frame-options": "SAMEORIGIN", "strict-transport-security": "max-age=31536000", "referrer-policy": "strict-origin-when-cross-origin" };
const cabeceras = (k, extra = {}) => ({ "content-type": tipo(k), "cache-control": "max-age=600", "x-pillao": "cf", ...SEGURIDAD, ...extra });

const cuerpoF = (req, b) => req.method === "HEAD" ? null : b;
export default {
  async fetch(req, env, ctx) {
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Método no permitido", { status: 405 });
    const url = new URL(req.url);
    // Como GitHub Pages: www.pillaojuegos.com → pillaojuegos.com
    if (url.hostname.startsWith("www.")) { url.hostname = url.hostname.slice(4); return Response.redirect(url.toString(), 301); }
    let ruta; try { ruta = decodeURIComponent(url.pathname).replace(/^\/+/, ""); } catch { return new Response("Dirección no válida", { status: 400 }); }
    // Fotos comprimidas (scripts/fotos.mjs): en R2, carpeta img/; su nombre es su contenido, así que no caducan
    if (/^img\/[0-9a-f]{16}\.webp$/.test(ruta)) {
      const o = await env.WEB.get(ruta);
      if (!o) return new Response("No encontrada", { status: 404, headers: { "cache-control": "max-age=300" } });
      return new Response(cuerpoF(req, o.body), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
    }
    const m = await manifiesto(env);
    if (!m) return new Response("La web se está publicando. Vuelve a intentarlo en un minuto.", { status: 503, headers: { "retry-after": "60" } });
    const cuerpo = (b) => req.method === "HEAD" ? null : b;
    // El catálogo entero (precios*.json) y el buscador son solo para la propia web: el navegador manda «Sec-Fetch-Site: same-origin»
    // (o, en navegadores viejos, la página de origen en Referer). Quien lo pida desde fuera recibe 403. Google y los demás buscadores
    // no los necesitan: leen las páginas, que siguen abiertas
    const esCatalogo = /(^|\/)precios(-resto|-srv)?\.json$/.test(ruta), esApi = /^api\/(lista|juegos|info|unir)$/.test(ruta);
    if ((esCatalogo || esApi) && !desdeLaWeb(req, url)) return new Response("Solo para pillaojuegos.com", { status: 403, headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" } });
    if (esApi) return api(req, env, ctx, m, url);
    if (esCatalogo && !(m.big && m.big[ruta])) return env.ASSETS.fetch(req);

    // Archivos grandes (ya comprimidos en R2)
    const grande = m.big && m.big[ruta];
    if (grande) {
      const o = await env.WEB.get(grande); if (!o) return new Response("No encontrado", { status: 404 });
      return new Response(cuerpo(o.body), { encodeBody: "manual", headers: cabeceras(ruta, { "content-encoding": "gzip" }) });
    }

    // Páginas: primero la caché de Cloudflare de este centro (por versión publicada: al publicar, todo es nuevo); si no está,
    // se saca de su paquete y se guarda un día. Así la mayoría de visitas no abren ningún paquete
    const ckP = new Request("https://paginas.pillao/" + encodeURIComponent(m.v) + url.pathname);
    if (req.method === "GET") { const ya = await caches.default.match(ckP).catch(() => null); if (ya) { const r = new Response(ya.body, ya); r.headers.set("cache-control", "max-age=600"); return r; } }
    const guardar = (res) => { if (req.method === "GET") { const c = new Response(res.clone().body, res); c.headers.set("cache-control", "public, max-age=86400"); ctx.waitUntil(caches.default.put(ckP, c).then(() => {}, () => {})); } return res; };
    let clave = ruta === "" || ruta.endsWith("/") ? ruta + "index.html" : ruta;
    let html = await pagina(env, ctx, m, clave);
    if (html === undefined && !/\.[a-z0-9]+$/i.test(ruta)) {
      // Como GitHub Pages: /juego/x → /juego/x/ si existe la carpeta
      if (await pagina(env, ctx, m, ruta + "/index.html") !== undefined) {
        url.pathname = "/" + ruta + "/";
        return new Response(null, { status: 301, headers: { location: url.pathname + url.search, "cache-control": "max-age=600" } });
      }
    }
    if (html !== undefined) return guardar(new Response(cuerpo(html), { headers: cabeceras(clave) }));
    // La página de «no existe» en el idioma del país (/de/…, /us/…) si la hay; si no, la de España
    const pre = ruta.split("/")[0];
    const no = (REGIONES.has(pre) ? await pagina(env, ctx, m, pre + "/404.html") : undefined) ?? await pagina(env, ctx, m, "404.html");
    return guardar(new Response(cuerpo(no || "No encontrado"), { status: 404, headers: cabeceras("404.html") }));
  },
};
