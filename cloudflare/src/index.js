// Pillao en Cloudflare: sirve la web que genera «Publicar web» (scripts/paginas.mjs), sin cambiar ni una letra del HTML.
// - Los archivos fijos (css, js, logos, fuentes, json pequeños) son «assets» del Worker: los sirve Cloudflare directamente,
//   gratis y sin pasar por este código.
// - Las 200.000+ páginas HTML están en R2 agrupadas en 2.048 paquetes comprimidos (scripts/cf_subir.mjs). Cada página va
//   siempre al paquete fnv1a(ruta) % N; manifest.json dice qué paquete (por contenido) toca en cada número.
// - Los archivos grandes (precios-resto.json…) están en R2 ya comprimidos y se sirven tal cual.
// Se comporta como GitHub Pages: /ruta → 301 a /ruta/ si es una carpeta, 404.html con estado 404, y max-age=600.

const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
const TIPOS = { html: "text/html; charset=utf-8", json: "application/json; charset=utf-8", xml: "application/xml", txt: "text/plain; charset=utf-8", js: "application/javascript; charset=utf-8", css: "text/css; charset=utf-8" };
const tipo = (k) => TIPOS[(k.match(/\.([a-z0-9]+)$/) || [])[1]] || "application/octet-stream";

let MAN = null, MAN_T = 0;
const PAQ = new Map();   // paquetes ya abiertos en esta instancia (los últimos 24)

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
  PAQ.set(clave, p); if (PAQ.size > 24) PAQ.delete(PAQ.keys().next().value);
  return p;
}

async function pagina(env, ctx, m, ruta) {
  const p = await paquete(env, ctx, m.packs[fnv(ruta) % m.n]);
  return p ? p[ruta] : undefined;
}

const cabeceras = (k, extra = {}) => ({ "content-type": tipo(k), "cache-control": "max-age=600", "x-pillao": "cf", ...extra });

export default {
  async fetch(req, env, ctx) {
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Método no permitido", { status: 405 });
    const url = new URL(req.url);
    let ruta; try { ruta = decodeURIComponent(url.pathname).replace(/^\/+/, ""); } catch { return new Response("Dirección no válida", { status: 400 }); }
    const m = await manifiesto(env);
    if (!m) return new Response("La web se está publicando. Vuelve a intentarlo en un minuto.", { status: 503, headers: { "retry-after": "60" } });
    const cuerpo = (b) => req.method === "HEAD" ? null : b;

    // Archivos grandes (ya comprimidos en R2)
    const grande = m.big && m.big[ruta];
    if (grande) {
      const o = await env.WEB.get(grande); if (!o) return new Response("No encontrado", { status: 404 });
      return new Response(cuerpo(o.body), { encodeBody: "manual", headers: cabeceras(ruta, { "content-encoding": "gzip" }) });
    }

    // Páginas
    let clave = ruta === "" || ruta.endsWith("/") ? ruta + "index.html" : ruta;
    let html = await pagina(env, ctx, m, clave);
    if (html === undefined && !/\.[a-z0-9]+$/i.test(ruta)) {
      // Como GitHub Pages: /juego/x → /juego/x/ si existe la carpeta
      if (await pagina(env, ctx, m, ruta + "/index.html") !== undefined) {
        url.pathname = "/" + ruta + "/";
        return new Response(null, { status: 301, headers: { location: url.pathname + url.search, "cache-control": "max-age=600" } });
      }
    }
    if (html !== undefined) return new Response(cuerpo(html), { headers: cabeceras(clave) });
    const no = await pagina(env, ctx, m, "404.html");
    return new Response(cuerpo(no || "No encontrado"), { status: 404, headers: cabeceras("404.html") });
  },
};
