// Comprobación en vivo: tabla de VPN con desplegables, banner de cookies y pie de la portada
import { chromium, devices } from "playwright";
const B = "https://pillaojuegos.com", OUT = process.argv[3] || "capturas";
const b = await chromium.launch(); const c = await b.newContext({ ...devices["iPhone 13"], locale: "es-ES" }); const p = await c.newPage();
await p.goto(B + "/vpn/", { waitUntil: "load" }); await p.waitForTimeout(1500);
const sels = await p.$$eval("#vp-tabla thead select", (s) => s.map((x) => x.value + (x.closest("th").hidden ? "(oculta)" : "")));
console.log("VPN · desplegables:", JSON.stringify(sels));
const vis = await p.$$("#vp-tabla thead th:not([hidden]) select"); if (vis[1]) { await vis[1].selectOption("nordvpn"); await p.waitForTimeout(400); }
console.log("VPN · tras cambiar:", JSON.stringify(await p.$$eval("#vp-tabla thead th:not([hidden])", (t) => t.map((x) => x.dataset.col))));
await p.evaluate(() => document.getElementById("vp-tabla").scrollIntoView()); await p.screenshot({ path: OUT + "/vivo-vpn.jpg", type: "jpeg", quality: 85 });
for (const r of ["/", "/de/", "/us/", "/latam/"]) { await p.goto(B + r, { waitUntil: "load" }); await p.waitForTimeout(1200);
  console.log(r, "· pie:", await p.evaluate(() => { const t = document.getElementById("pie-act"), a = document.getElementById("pie-rss"), l = document.querySelector('link[type="application/rss+xml"]'); return JSON.stringify({ hora: t && t.textContent, rss: a && a.href, cabecera: l && l.href }); }),
    "· cookies:", await p.evaluate(() => [...document.querySelectorAll('a[href*="cookies"]')].map((a) => a.textContent.trim()).join(" | "))); }
await b.close();
