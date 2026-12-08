import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage();
p.on("console", (m) => console.log("CONSOLA", m.type(), m.text().slice(0, 300)));
p.on("pageerror", (e) => console.log("ERROR", e.message.slice(0, 300)));
p.on("requestfailed", (r) => console.log("FALLA", r.url().slice(0, 150), r.failure()?.errorText));
p.on("response", (r) => { if (/api|precios/.test(r.url())) console.log("RESP", r.status(), r.url().slice(0, 160)); });
await p.goto("https://pillao-web.pillao-bb5842.workers.dev/", { waitUntil: "load" }); await p.waitForTimeout(8000);
console.log("TITULO", await p.evaluate(() => document.getElementById("titulo-res")?.textContent), "| ESTADO", await p.evaluate(() => document.getElementById("estado-txt")?.textContent));
await b.close();
