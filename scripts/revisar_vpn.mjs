// Revisión automática de los precios de las VPN (y de cualquier afiliado directo que venda en su propia web).
// Cada semana abre con un navegador de verdad la página de precios oficial de cada una («precios_url» en data/vpn.json),
// lee todas las cantidades en dólares que enseña y comprueba que los precios que tenemos siguen ahí.
// - Si todos cuadran: apunta la fecha de hoy («comprobado»), y la web dice «comprobadas el …» con la fecha nueva.
// - Si alguno ya no aparece o la página no se deja leer: manda un email a Pillao con lo que ha encontrado, para corregirlo.
// El resultado de cada pasada queda en data/vpn-revision.json.
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const RUTA = "data/vpn.json", SALIDA = "data/vpn-revision.json";
const vpn = JSON.parse(await readFile(RUTA, "utf8"));
const hoy = new Date().toISOString().slice(0, 10);
const num = (s) => +String(s).replace(/,(\d{2})$/, ".$1").replace(/[^\d.]/g, "");
const cerca = (a, b) => Math.abs(a - b) < 0.015;
// Todas las cantidades de dinero de un texto (dólares o euros: algunas webs enseñan euros a Europa)
const dinero = (t) => [...String(t).matchAll(/(?:US\$|\$|€|USD|EUR)\s?(\d{1,4}(?:[.,]\d{2})?)|(\d{1,4}(?:[.,]\d{2})?)\s?(?:US\$|\$|USD|€|EUR)/g)].map((m) => num(m[1] || m[2])).filter((n) => n > 0 && n < 2000);

const nav = await chromium.launch();
const ctx = await nav.newContext({ locale: "en-US", timezoneId: "America/New_York", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", viewport: { width: 1366, height: 900 } });
const resultado = { fecha: hoy, vpns: [] };
for (const v of vpn.vpns) {
  const urls = [].concat(v.precios_url || v.web), r = { id: v.id, nombre: v.nombre, url: urls[0], planes: [], cantidades: [] };
  for (const url of urls) { if (r.cantidades.length) break; r.url = url; delete r.muestra; delete r.estadoHttp; delete r.error;
  try {
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await p.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(4000);
    // Pestañas de duración (mes, año, 2 años…): se pulsan todas para que salgan todos los precios
    const PEST = /^(1|3|6|12|24|27)\s?(month|months|mo|mes|meses|year|years|año|años)\b|^(monthly|yearly|annual|annually|1 year|1 month|2 years|mensual|anual)$/i;
    const nPest = await p.evaluate((src) => { const re = new RegExp(src, "i"); let n = 0;
      for (const e of document.querySelectorAll("button, [role=tab], label, li, a, div, span")) { const t = (e.innerText || "").trim(); if (e.children.length < 4 && t.length < 30 && re.test(t) && n < 40) e.setAttribute("data-pillao-pest", n++); } return n; }, PEST.source);
    for (let k = 0; k < nPest; k++) { await p.click(`[data-pillao-pest="${k}"]`, { timeout: 700 }).catch(() => {}); await p.waitForTimeout(350); r.cantidades.push(...dinero(await p.evaluate(() => document.body.innerText))); }
    r.titulo = await p.title().catch(() => "");
    const texto = await p.evaluate(() => document.body.innerText);
    const html = await p.content();
    const cant = new Set([...r.cantidades, ...dinero(texto + " " + html)]);
    // Si el navegador no ve precios (algunas webs bloquean navegadores automáticos), se pide la página tal cual
    if (!cant.size) { const h = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "accept-language": "en-US,en;q=0.9" } }).then((x) => { r.estadoHttp = x.status; return x.text(); }).catch(() => ""); dinero(h).forEach((c) => cant.add(c)); }
    if (!cant.size) r.muestra = texto.replace(/\s+/g, " ").slice(0, 300);
    r.cantidades = [...cant].sort((a, b) => a - b);
    await p.close();
  } catch (e) { r.error = String(e.message || e).slice(0, 200); }
  }
  for (const pl of v.planes) {
    const mes = Math.round((pl.total / pl.meses) * 100) / 100;
    const ok = r.cantidades.some((c) => cerca(c, pl.total) || cerca(c, mes));
    r.planes.push({ meses: pl.meses, nombre: pl.nombre || "", total: pl.total, ok });
  }
  r.estado = r.estadoHttp === 403 || /Just a moment|security verification/i.test(r.muestra || "") ? "web con protección anti-robots: revisar a mano" : r.error || !r.cantidades.length ? "sin leer" : r.planes.every((x) => x.ok) ? "ok" : "cambiado";
  if (r.estado === "ok") v.revisado = hoy;
  resultado.vpns.push(r);
  console.log(`${v.nombre}: ${r.estado}${r.error ? " (" + r.error + ")" : ""} · «${r.titulo || ""}»${r.estadoHttp ? " http " + r.estadoHttp : ""}${r.muestra ? " · texto: " + r.muestra : ""} · planes ${r.planes.map((x) => x.total + (x.ok ? "✓" : "✗")).join(" ")} · en su web: ${r.cantidades.slice(0, 25).join(", ")}`);
}
await nav.close();

// Si todas cuadran, la fecha de «comprobadas el …» pasa a hoy
if (resultado.vpns.every((r) => r.estado === "ok")) vpn.comprobado = hoy;
await writeFile(RUTA, JSON.stringify(vpn, null, 2) + "\n");
await writeFile(SALIDA, JSON.stringify(resultado, null, 2) + "\n");

// Email a Pillao con lo que hay que mirar (Brevo, gratis)
const mal = resultado.vpns.filter((r) => r.estado !== "ok");
if (mal.length && process.env.BREVO_API_KEY && process.env.AVISOS_REMITENTE) {
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const filas = mal.map((r) => `<li><b>${esc(r.nombre)}</b> — ${r.estado === "sin leer" ? "no he podido leer su página de precios" : r.estado === "cambiado" ? "algún precio ya no aparece en su web" : "su web bloquea las revisiones automáticas: mira sus precios a mano"}<br>` +
    `Lo que tenemos: ${r.planes.map((x) => `${x.meses} ${x.meses === 1 ? "mes" : "meses"}${x.nombre ? " " + esc(x.nombre) : ""}: $${x.total} ${x.ok ? "✔" : "✘"}`).join(" · ")}<br>` +
    `Cantidades en su web: ${r.cantidades.slice(0, 30).map((c) => "$" + c).join(", ") || "ninguna"}<br><a href="${esc(r.url)}">${esc(r.url)}</a></li>`).join("");
  const res = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": process.env.BREVO_API_KEY.trim(), "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "Pillao", email: process.env.AVISOS_REMITENTE.trim() }, to: [{ email: process.env.AVISO_PRECIOS || "contacto@pillaojuegos.com" }],
      subject: `Precios de VPN: ${mal.length} para revisar`, htmlContent: `<p>La revisión semanal de precios de las VPN ha encontrado esto:</p><ul>${filas}</ul><p>Pásale este correo a Claude para que actualice data/vpn.json.</p>` }) });
  console.log("Email a Pillao:", res.status);
}
