// Token del panel (secreto PANEL_TOKEN) y bloqueo de IPs que lo intentan adivinar.
// - El token va en la cabecera X-Panel-Token. En la dirección (?k=) solo se acepta donde hace falta (enlace de Daisycon,
//   la red de afiliados de Driffle, Voidu y Ubisoft en la pestaña Ganancias), porque en la dirección queda en historiales.
// - 10 intentos fallidos desde una IP (en 24 h) → esa IP queda bloqueada PARA SIEMPRE en todo lo que lleve token,
//   y llega un correo a Pol con un botón para desbloquearla. En el panel salen las IPs bloqueadas con su botón
//   «Desbloquear» (y se marca si es la IP desde la que estás mirando).
// - KV: «pf:<ip>» fallos (caduca a las 24 h) · «bl:<ip>» bloqueada (no caduca; los datos van en los metadatos).
import { mandarEmail, correo } from "./avisos.js";

const MAX_FALLOS = 10;
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const ipDe = (req) => req.headers.get("cf-connecting-ip") || "?";
const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, X-Panel-Token", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS } });

// Comparación en tiempo constante (no deja adivinar el token por lo que tarda la respuesta)
async function igual(a, b) {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
// Firma del enlace de desbloqueo del correo (solo vale para esa IP)
const firma = async (env, ip) => (await sha("desbloquear:" + ip + ":" + String(env.PANEL_TOKEN).trim())).slice(0, 32);

async function bloquear(req, env, ctx, ip, fallos) {
  const meta = { d: new Date().toISOString(), f: fallos, pais: req.cf?.country || "", ciudad: req.cf?.city || "", ruta: new URL(req.url).pathname, ua: (req.headers.get("user-agent") || "").slice(0, 120) };
  await env.PILLAO.put("bl:" + ip, "1", { metadata: meta });
  await env.PILLAO.delete("pf:" + ip);
  const para = (env.AVISO_SEGURIDAD || "contacto@pillaojuegos.com").trim();
  if (!env.BREVO_API_KEY || !env.AVISOS_REMITENTE) return;
  const enlace = `${new URL(req.url).origin}/bloqueos/quitar?ip=${encodeURIComponent(ip)}&f=${await firma(env, ip)}`;
  const envio = (mandarEmail(env, para, `IP bloqueada en el panel de Pillao: ${ip}`, correo(
    `<p>La IP <b>${escH(ip)}</b> ha fallado el token del panel ${fallos} veces y ha quedado <b>bloqueada para siempre</b>.</p>
<p style="color:#5a6280;font-size:14px">${escH([meta.ciudad, meta.pais].filter(Boolean).join(", ") || "Ubicación desconocida")} · ${escH(meta.ruta)} · ${escH(meta.ua || "sin navegador")}</p>
<p>Si eres tú, desbloquéala con este botón o desde el panel. Si no, no hagas nada.</p>
<p><a href="${enlace}" style="display:inline-block;background:#141a2e;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:600">Desbloquear esta IP</a></p>`, null, "Pillao")).catch((e) => console.log("Aviso de bloqueo: " + e.message)));
  if (ctx) ctx.waitUntil(envio); else await envio;
}

// Devuelve null si el token es bueno, o la respuesta de error que hay que dar
export async function comprobarToken(req, env, url, { enDireccion = false, respuesta, ctx } = {}) {
  const r = respuesta || ((texto, estado) => new Response(texto, { status: estado, headers: { "Access-Control-Allow-Origin": "*" } }));
  if (!env.PANEL_TOKEN) return r("Falta el secreto PANEL_TOKEN en el Worker.", 503);
  const dado = (req.headers.get("x-panel-token") || (enDireccion ? url.searchParams.get("k") : "") || "").trim();
  if (!dado) return r("Falta el token del panel.", 401);
  const ip = ipDe(req);
  // 423 (y no 403) para que el panel no lo confunda con un token malo y no lo borre
  if (env.PILLAO && (await env.PILLAO.get("bl:" + ip)) !== null) return r("Esta IP está bloqueada.", 423);
  if (await igual(dado, String(env.PANEL_TOKEN).trim())) return null;
  if (env.PILLAO) {
    const fallos = (+(await env.PILLAO.get("pf:" + ip)) || 0) + 1;
    if (fallos >= MAX_FALLOS) { await bloquear(req, env, ctx, ip, fallos); return r("Esta IP está bloqueada.", 423); }
    await env.PILLAO.put("pf:" + ip, String(fallos), { expirationTtl: 86400 });
  }
  return r("Ese token no es el bueno.", 403);
}

// /bloqueos (lista, con token) · POST /bloqueos/quitar {ip} (con token) · /bloqueos/quitar?ip=&f= (botón del correo)
export async function rutasBloqueos(req, env, ctx, url) {
  if (!url.pathname.startsWith("/bloqueos")) return null;
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const pagina = (titulo, texto, extra = "") => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${titulo}</title><div style="font:17px/1.5 system-ui;max-width:520px;margin:60px auto;padding:0 20px"><h1 style="font-size:24px">${titulo}</h1><p>${texto}</p>${extra}</div>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY" } });
  // Botón del correo: la firma demuestra que viene del correo; se confirma con un formulario (los programas que revisan
  // enlaces de los correos abren la dirección, pero no envían formularios)
  if (url.pathname === "/bloqueos/quitar" && url.searchParams.get("f")) {
    const ip = url.searchParams.get("ip") || "", f = url.searchParams.get("f") || "";
    if (!env.PANEL_TOKEN || !(await igual(f, await firma(env, ip)))) return pagina("Enlace no válido", "Este enlace no vale. Desbloquea la IP desde el panel.");
    if ((await env.PILLAO.get("bl:" + ip)) === null) return pagina("IP desbloqueada", `La IP ${escH(ip)} no está bloqueada.`);
    if (req.method !== "POST") return pagina("¿Desbloquear esta IP?", `Se quitará el bloqueo de <b>${escH(ip)}</b>.`, `<form method="post"><button style="font:inherit;background:#141a2e;color:#fff;border:0;padding:12px 18px;border-radius:8px;cursor:pointer">Desbloquear</button></form>`);
    await env.PILLAO.delete("bl:" + ip); await env.PILLAO.delete("pf:" + ip);
    return pagina("IP desbloqueada", `La IP <b>${escH(ip)}</b> ya puede volver a entrar al panel.`);
  }
  const mal = await comprobarToken(req, env, url, { ctx, respuesta: (texto, estado) => json({ error: texto }, estado) });
  if (mal) return mal;
  if (url.pathname === "/bloqueos/quitar" && req.method === "POST") {
    const ip = String((await req.json().catch(() => ({}))).ip || "").slice(0, 64);
    if (!ip) return json({ error: "Falta la IP" }, 400);
    await env.PILLAO.delete("bl:" + ip); await env.PILLAO.delete("pf:" + ip);
    return json({ ok: true });
  }
  if (url.pathname === "/bloqueos") {
    const ips = []; let cursor;
    do { const l = await env.PILLAO.list({ prefix: "bl:", cursor, limit: 1000 }); for (const k of l.keys) ips.push({ ip: k.name.slice(3), ...(k.metadata || {}) }); cursor = l.list_complete ? null : l.cursor; } while (cursor);
    ips.sort((a, b) => String(b.d).localeCompare(String(a.d)));
    return json({ tuIp: ipDe(req), ips });
  }
  return json({ error: "No existe" }, 404);
}
