import { chromium, devices } from "playwright";
const b = await chromium.launch();
for (const u of ["https://pillaojuegos.com/us/", "https://pillaojuegos.com/", "https://pillaojuegos.com/chollos/"]) {
  const c = await b.newContext({ ...devices["Pixel 7"] }); const p = await c.newPage();
  await p.addInitScript(() => { window.__ls = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: Math.round(e.startTime), v: +e.value.toFixed(3), src: e.sources.map((s) => { const n = s.node; let d = n ? (n.id ? "#" + n.id : n.className?.toString?.() || n.nodeName) : "?"; const pr = n?.previousElementSibling; return d + " [" + Math.round(s.previousRect.y) + "→" + Math.round(s.currentRect.y) + " h" + Math.round(s.previousRect.height) + "→" + Math.round(s.currentRect.height) + "] prev:" + (pr ? (pr.id || pr.className) : "-"); }) }); }).observe({ type: "layout-shift", buffered: true }); });
  await p.goto(u, { waitUntil: "load" }); await p.waitForTimeout(6000);
  const r = await p.evaluate(() => ({ ls: window.__ls, sec: [...document.querySelectorAll(".layout section > *")].slice(0, 6).map((e) => (e.id || e.className) + " h" + Math.round(e.getBoundingClientRect().height)) }));
  console.log("==", u, "total", r.ls.reduce((a, e) => a + e.v, 0).toFixed(3)); console.log(r.sec.join(" | ")); for (const e of r.ls.slice(0, 25)) console.log(e.t, e.v, e.src.join(" ; "));
  const lcp = await p.evaluate(() => new Promise((ok) => new PerformanceObserver((l) => { const e = l.getEntries().pop(); ok(e ? Math.round(e.startTime) + " " + (e.element?.outerHTML || "").slice(0, 250) : "-"); }).observe({ type: "largest-contentful-paint", buffered: true })));
  console.log("LCP", lcp); await c.close();
}
await b.close();
