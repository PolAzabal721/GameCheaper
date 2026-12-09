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

const nav = await chromium.launch();
const ctx = await nav.newContext({ locale: "en-US", timezoneId: "America/New_York", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", viewport: { width: 1366, height: 900 } });
const resultado = { fecha: hoy, vpns: [] };
for (const v of vpn.vpns) {
  const url = v.precios_url || v.web, r = { id: v.id, nombre: v.nombre, url, planes: [], cantidades: [] };
  try {
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await p.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(4000);
    // Pestañas de duración (mes, año, 2 años…): se pulsan todas para que salgan todos los precios
    const pest = await p.$$("button, [role=tab], label, li");
    for (const b of pest.slice(0, 400)) {
      const t = ((await b.innerText().catch(() => "")) || "").trim();
      if (t.length < 40 && /\b(1|12|24|27|36|month|months|year|years|mes|meses|año|años|monthly|yearly|annual)\b/i.test(t)) { await b.click({ timeout: 800 }).catch(() => {}); await p.waitForTimeout(300); }
    }
    const texto = await p.evaluate(() => document.body.innerText);
    const html = await p.content();
    const cant = new Set();
    for (const m of (texto + " " + html).matchAll(/(?:US\$|\$)\s?(\d{1,4}(?:[.,]\d{2})?)|(\d{1,4}(?:[.,]\d{2})?)\s?(?:US\$|\$|USD)/g)) { const n = num(m[1] || m[2]); if (n > 0 && n < 2000) cant.add(n); }
    r.cantidades = [...cant].sort((a, b) => a - b);
    await p.close();
  } catch (e) { r.error = String(e.message || e).slice(0, 200); }
  for (const pl of v.planes) {
    const mes = Math.round((pl.total / pl.meses) * 100) / 100;
    const ok = r.cantidades.some((c) => cerca(c, pl.total) || cerca(c, mes));
    r.planes.push({ meses: pl.meses, nombre: pl.nombre || "", total: pl.total, ok });
  }
  r.estado = r.error || !r.cantidades.length ? "sin leer" : r.planes.every((x) => x.ok) ? "ok" : "cambiado";
  if (r.estado === "ok") v.revisado = hoy;
  resultado.vpns.push(r);
  console.log(`${v.nombre}: ${r.estado}${r.error ? " (" + r.error + ")" : ""} · planes ${r.planes.map((x) => x.total + (x.ok ? "✓" : "✗")).join(" ")} · en su web: ${r.cantidades.slice(0, 25).join(", ")}`);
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
  const filas = mal.map((r) => `<li><b>${esc(r.nombre)}</b> — ${r.estado === "sin leer" ? "no he podido leer su página de precios" : "algún precio ya no aparece en su web"}<br>` +
    `Lo que tenemos: ${r.planes.map((x) => `${x.meses} ${x.meses === 1 ? "mes" : "meses"}${x.nombre ? " " + esc(x.nombre) : ""}: $${x.total} ${x.ok ? "✔" : "✘"}`).join(" · ")}<br>` +
    `Cantidades en su web: ${r.cantidades.slice(0, 30).map((c) => "$" + c).join(", ") || "ninguna"}<br><a href="${esc(r.url)}">${esc(r.url)}</a></li>`).join("");
  const res = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": process.env.BREVO_API_KEY.trim(), "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "Pillao", email: process.env.AVISOS_REMITENTE.trim() }, to: [{ email: process.env.AVISO_PRECIOS || "contacto@pillaojuegos.com" }],
      subject: `Precios de VPN: ${mal.length} para revisar`, htmlContent: `<p>La revisión semanal de precios de las VPN ha encontrado esto:</p><ul>${filas}</ul><p>Pásale este correo a Claude para que actualice data/vpn.json.</p>` }) });
  console.log("Email a Pillao:", res.status);
}
