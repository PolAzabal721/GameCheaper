import { chromium, devices } from "playwright";
const b = await chromium.launch();
const FIX = `.res-head{flex-wrap:nowrap}.res-head h1{min-width:0}.res-head .orden{flex:none}@media (max-width:700px){.res-head{flex-wrap:wrap}.res-head h1{flex-basis:100%;min-height:53px}}`;
for (const [u, disp, fix] of [["https://pillaojuegos.com/us/","movil",0],["https://pillaojuegos.com/us/","movil",1],["https://pillaojuegos.com/","movil",1],["https://pillaojuegos.com/us/","escritorio",0],["https://pillaojuegos.com/us/","escritorio",1],["https://pillaojuegos.com/","escritorio",1]]) {
  const c = await b.newContext(disp == "movil" ? { ...devices["Pixel 7"] } : { viewport: { width: 1350, height: 940 } }); const p = await c.newPage();
  if (fix) await p.addInitScript((css) => { document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); }); }, FIX);
  await p.addInitScript(() => { window.__ls = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: Math.round(e.startTime), v: +e.value.toFixed(3), src: e.sources.map((s) => { const n = s.node; let d = n ? (n.id ? "#" + n.id : n.className?.toString?.() || n.nodeName) : "?"; const pr = n?.previousElementSibling; return d + " [" + Math.round(s.previousRect.y) + "→" + Math.round(s.currentRect.y) + " h" + Math.round(s.previousRect.height) + "→" + Math.round(s.currentRect.height) + "] prev:" + (pr ? (pr.id || pr.className) : "-"); }) }); }).observe({ type: "layout-shift", buffered: true }); });
  await p.goto(u, { waitUntil: "load" }); await p.waitForTimeout(6000);
  const r = await p.evaluate(() => ({ ls: window.__ls, sec: [...document.querySelectorAll(".layout section > *")].slice(0, 6).map((e) => (e.id || e.className) + " h" + Math.round(e.getBoundingClientRect().height)) }));
  await p.screenshot({ path: `capturas/cls-${u.split("/")[3]||"es"}-${disp}-${fix?"arreglo":"ahora"}.png` });
  console.log("==", u, disp, fix ? "CON ARREGLO" : "AHORA", "total", r.ls.reduce((a, e) => a + e.v, 0).toFixed(3)); console.log(r.sec.join(" | ")); for (const e of r.ls.slice(0, 6)) console.log(e.t, e.v, e.src.join(" ; "));
  const lcp = await p.evaluate(() => new Promise((ok) => new PerformanceObserver((l) => { const e = l.getEntries().pop(); ok(e ? Math.round(e.startTime) + " " + (e.element?.outerHTML || "").slice(0, 250) : "-"); }).observe({ type: "largest-contentful-paint", buffered: true })));
  console.log("LCP", lcp); await c.close();
}
await b.close();
