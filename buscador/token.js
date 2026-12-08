// Comprobación del token del panel (secreto PANEL_TOKEN), con límite de intentos fallidos por IP.
// - El token va en la cabecera X-Panel-Token. En la dirección (?k=) solo se acepta donde hace falta (enlace de Daisycon),
//   porque en la dirección queda en historiales y registros.
// - Cada IP tiene MAX_FALLOS intentos fallidos por hora; al pasarse, todo lo que lleve token da 429 hasta la hora siguiente
//   (así no se puede ir probando tokens). Solo se escribe en el KV cuando se falla: usarlo bien no gasta escrituras.
const MAX_FALLOS = 10;
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

// Comparación en tiempo constante (no deja adivinar el token por lo que tarda la respuesta)
async function igual(a, b) {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

// Devuelve null si el token es bueno, o la respuesta de error que hay que dar
export async function comprobarToken(req, env, url, { enDireccion = false, respuesta } = {}) {
  const r = respuesta || ((texto, estado) => new Response(texto, { status: estado, headers: { "Access-Control-Allow-Origin": "*" } }));
  if (!env.PANEL_TOKEN) return r("Falta el secreto PANEL_TOKEN en el Worker.", 503);
  const dado = (req.headers.get("x-panel-token") || (enDireccion ? url.searchParams.get("k") : "") || "").trim();
  if (!dado) return r("Falta el token del panel.", 401);
  const ip = req.headers.get("cf-connecting-ip") || "?";
  const clave = env.PILLAO ? "pf:" + (await sha(ip + ":" + Math.floor(Date.now() / 3600000))).slice(0, 16) : null;
  const fallos = clave ? +(await env.PILLAO.get(clave)) || 0 : 0;
  if (fallos >= MAX_FALLOS) return r("Demasiados intentos con un token que no es el bueno. Vuelve a probar dentro de una hora.", 429);
  if (await igual(dado, String(env.PANEL_TOKEN).trim())) return null;
  if (clave) await env.PILLAO.put(clave, String(fallos + 1), { expirationTtl: 3700 });
  return r("Ese token no es el bueno.", 403);
}
