// Subida de los vídeos del día a TikTok (Content Posting API, buzón de borradores).
//
// Tres modos:
//   node scripts/tiktok.mjs url                 → enseña el enlace con el que autorizas tu cuenta
//   node scripts/tiktok.mjs canjear <codigo>    → cambia ese código por el permiso de larga duración y lo guarda cifrado
//   node scripts/tiktok.mjs subir [n] [rutas…]  → sube a tus borradores de TikTok los vídeos indicados (o los n de hoy en videos/)
//
// El permiso se guarda en data/tiktok.enc, cifrado con la clave secreta de la app (TIKTOK_CLIENT_SECRET),
// así que el fichero del repositorio no sirve de nada sin ese secreto, que solo está en GitHub.
import { readFile, writeFile, readdir, stat } from "node:fs/promises";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { join } from "node:path";

const ENV = process.env;
const CLAVE = (ENV.TIKTOK_CLIENT_KEY || "").trim();
const SECRETO = (ENV.TIKTOK_CLIENT_SECRET || "").trim();
const VUELTA = ENV.TIKTOK_REDIRECT || "https://pillaojuegos.com/";
const PERMISOS = "video.upload";
const GUARDA = "data/tiktok.enc";
const modo = process.argv[2] || "url";
if (!CLAVE || !SECRETO) { console.error("Faltan TIKTOK_CLIENT_KEY o TIKTOK_CLIENT_SECRET."); process.exit(1); }

const llave = () => createHash("sha256").update(SECRETO).digest();
const cifrar = (txt) => { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", llave(), iv);
  return Buffer.concat([iv, c.update(Buffer.from(txt, "utf8")), c.final(), c.getAuthTag()]).toString("base64"); };
const descifrar = (b64) => { const b = Buffer.from(b64, "base64"), iv = b.subarray(0, 12), tag = b.subarray(b.length - 16);
  const d = createDecipheriv("aes-256-gcm", llave(), iv); d.setAuthTag(tag);
  return Buffer.concat([d.update(b.subarray(12, b.length - 16)), d.final()]).toString("utf8"); };

async function token(datos) {
  const r = await fetch("https://open.tiktokapis.com/v2/oauth/token/", { method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: CLAVE, client_secret: SECRETO, ...datos }) });
  const d = await r.json();
  if (!d.access_token) throw new Error(`TikTok: ${d.error_description || d.error || r.status}`);
  return d;
}
const guardar = async (refresco) => writeFile(GUARDA, cifrar(JSON.stringify({ refresco, fecha: new Date().toISOString() })) + "\n");

if (modo === "url") {
  const url = new URL("https://www.tiktok.com/v2/auth/authorize/");
  url.searchParams.set("client_key", CLAVE);
  url.searchParams.set("scope", PERMISOS);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", VUELTA);
  url.searchParams.set("state", "pillao");
  console.log("\nAbre este enlace, entra con tu cuenta y acepta:\n\n" + url + "\n\nTe devolverá a pillaojuegos.com con ?code=… en la barra de direcciones: ese es el código.\n");
} else if (modo === "canjear") {
  const codigo = decodeURIComponent((process.argv[3] || "").split("&")[0].replace(/^.*[?&]code=/, "").trim());
  if (!codigo) { console.error("Hace falta el código (o la dirección entera a la que te ha devuelto TikTok)."); process.exit(1); }
  const d = await token({ code: codigo, grant_type: "authorization_code", redirect_uri: VUELTA });
  await guardar(d.refresh_token);
  console.log(`Permiso guardado en ${GUARDA}. Caduca dentro de ${Math.round((d.refresh_expires_in || 0) / 86400)} días y se renueva solo en cada subida.`);
} else if (modo === "subir") {
  const cuantos = +(process.argv[3] || ENV.TIKTOK_MAX || 5);
  let guardado;
  try { guardado = JSON.parse(descifrar(await readFile(GUARDA, "utf8"))); }
  catch { console.error(`No hay permiso guardado (${GUARDA}). Lanza primero el modo «autorizar».`); process.exit(1); }
  const d = await token({ grant_type: "refresh_token", refresh_token: guardado.refresco });
  if (d.refresh_token && d.refresh_token !== guardado.refresco) await guardar(d.refresh_token);
  const acceso = d.access_token;

  // Vídeos: los que se pasen por la línea de órdenes (rutas) o, si no, los de hoy en videos/
  const rutas = process.argv.slice(3).filter((x) => x.endsWith(".mp4"));
  const hoy = new Date().toISOString().slice(0, 10);
  const ficheros = rutas.length ? rutas : (await readdir("videos")).filter((f) => f.startsWith(hoy) && f.endsWith(".mp4")).sort().slice(0, cuantos).map((f) => join("videos", f));
  if (!ficheros.length) { console.log("No hay vídeos que subir."); process.exit(0); }
  let subidos = 0;
  for (const ruta of ficheros) {
    const tam = (await stat(ruta)).size, MB = 1024 * 1024;
    // TikTok: trozos de 5 a 64 MB; hasta 64 MB va en uno; si no, trozos de 20 MB y el último se queda con el resto
    const trozo = tam <= 64 * MB ? tam : 20 * MB, n = tam <= 64 * MB ? 1 : Math.floor(tam / trozo);
    try {
      const r = await fetch("https://open.tiktokapis.com/v2/post/publish/inbox/video/init/", { method: "POST",
        headers: { Authorization: `Bearer ${acceso}`, "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify({ source_info: { source: "FILE_UPLOAD", video_size: tam, chunk_size: trozo, total_chunk_count: n } }) });
      const ini = await r.json();
      const sitio = ini.data?.upload_url;
      if (!sitio) throw new Error(ini.error?.message || JSON.stringify(ini).slice(0, 160));
      const datos = await readFile(ruta);
      for (let i = 0; i < n; i++) {
        const a = i * trozo, b = i === n - 1 ? tam : a + trozo;
        const sub = await fetch(sitio, { method: "PUT", body: datos.subarray(a, b),
          headers: { "Content-Type": "video/mp4", "Content-Length": String(b - a), "Content-Range": `bytes ${a}-${b - 1}/${tam}` } });
        if (!sub.ok && sub.status !== 206) throw new Error(`subida del trozo ${i + 1}/${n}: ${sub.status} ${(await sub.text()).slice(0, 120)}`);
      }
      subidos++;
      const pid = ini.data?.publish_id;
      console.log(`  ${ruta} → subido (${(tam / MB).toFixed(1)} MB, ${n} trozo${n > 1 ? "s" : ""}) · publish_id ${pid}`);
      // Pregunta a TikTok cómo va (hasta 3 minutos): PROCESSING_UPLOAD → SEND_TO_USER_INBOX (listo en la bandeja) o FAILED
      for (let k = 0; k < 18 && pid; k++) {
        await new Promise((z) => setTimeout(z, 10000));
        const e = await (await fetch("https://open.tiktokapis.com/v2/post/publish/status/fetch/", { method: "POST",
          headers: { Authorization: `Bearer ${acceso}`, "Content-Type": "application/json; charset=UTF-8" }, body: JSON.stringify({ publish_id: pid }) })).json();
        const st = e.data?.status, fr = e.data?.fail_reason;
        console.log(`    estado: ${st || JSON.stringify(e.error || e).slice(0, 160)}${fr ? " · motivo: " + fr : ""}`);
        if (!st || st === "FAILED" || st === "SEND_TO_USER_INBOX" || st === "PUBLISH_COMPLETE") break;
      }
    } catch (e) { console.warn(`  ${ruta}: ${e.message}`); }
  }
  console.log(`TikTok: ${subidos} de ${ficheros.length} vídeos en borradores.`);
} else { console.error("Modos: url | canjear <codigo> | subir [n]"); process.exit(1); }
