import { chromium, devices } from "playwright";
const b = await chromium.launch(); const UA = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
for (const [u, loc] of [["https://pillaojuegos.com/", "es-ES"], ["https://pillaojuegos.com/us/", "en-US"], ["https://pillaojuegos.com/de/", "de-DE"], ["https://pillaojuegos.com/latam/", "es-MX"]]) {
  const c = await b.newContext({ ...devices["Pixel 7"], userAgent: UA, locale: loc }); const p = await c.newPage(); let idi = false; const err = [];
  p.on("request", (r) => { if (/idiomas\.js/.test(r.url())) idi = true; }); p.on("pageerror", (e) => err.push(e.message));
  await p.addInitScript(() => { window.__c = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__c += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  await p.goto(u, { waitUntil: "load" }); await p.waitForTimeout(6000);
  const r = await p.evaluate(() => ({ cls: +window.__c.toFixed(3), faq: [...document.querySelectorAll(".faq-portada summary")].length, faq1: document.querySelector(".faq-portada summary")?.textContent, ld: [...document.querySelectorAll('script[type="application/ld+json"]')].some((s) => s.textContent.includes("FAQPage")), titulo: document.getElementById("titulo-res")?.textContent, lang: document.documentElement.lang, latam: document.body.className, li: document.documentElement.innerHTML.includes("linkedin.com/company/pillaojuegos") }));
  console.log(u, loc, JSON.stringify(r), "idiomas.js:", idi, err.slice(0, 2)); await c.close();
}
await b.close();
