// Saltos de diseño de una página en vivo (móvil, CPU 4 veces más lenta): cuándo pasa cada uno y qué elementos se mueven.
// Uso: node cloudflare/cls_vivo.mjs <dirección> [etiqueta]
import { chromium, devices } from "playwright";
const [URL_, ETQ = ""] = process.argv.slice(2);
const b = await chromium.launch(); const c = await b.newContext({ ...devices["Pixel 7"], locale: "es-ES" });
await c.addInitScript(() => {
  window.__LS = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__LS.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime), src: (e.sources || []).map((s) => { const n = s.node; const d = n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? "#" + n.id : "") + (typeof n.className === "string" && n.className ? "." + n.className.split(" ").join(".") : "") : n ? "texto" : "?"; return d + " " + JSON.stringify([Math.round(s.previousRect.y), Math.round(s.currentRect.y), Math.round(s.previousRect.height), Math.round(s.currentRect.height)]); }) }); }).observe({ type: "layout-shift", buffered: true });
  window.__EV = []; const t0 = performance.now(); const mo = new MutationObserver(() => { const l = document.getElementById("lista"), d = document.getElementById("destacados"); if (!l) return; const k = l.children.length + "/" + (d && !d.hidden ? d.offsetHeight : "oculto") + "/" + Math.round(l.getBoundingClientRect().top + scrollY); if (window.__EV.length && window.__EV[window.__EV.length - 1][1] === k) return; window.__EV.push([Math.round(performance.now() - t0), k]); });
  document.addEventListener("DOMContentLoaded", () => mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }));
});
const pg = await c.newPage(); const cdp = await c.newCDPSession(pg); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
pg.on("requestfinished", (q) => { if (/\/api\/|precios/.test(q.url())) console.log(`${ETQ} red ${q.url().replace(/^https?:\/\/[^/]+/, "").slice(0, 60)} acabó en ${Math.round(q.timing().responseEnd)} ms`); });
await pg.goto(URL_, { waitUntil: "load", timeout: 90000 }); await pg.waitForTimeout(12000);
const ls = await pg.evaluate(() => window.__LS), ev = await pg.evaluate(() => window.__EV); let tot = 0;
ev.forEach(([t, k]) => console.log(`${ETQ} ${t} ms lista hijos/destacados alto/posición: ${k}`));
ls.forEach((x) => { tot += x.v; console.log(`${ETQ} salto ${x.t} ms ${x.v}: ${x.src.join(" | ")}`); }); console.log(`${ETQ} CLS total ${tot.toFixed(3)}`);
await b.close();
