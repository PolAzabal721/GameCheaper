// Prototipo GEO de la portada (no toca la web): fecha de la última actualización y enlace al RSS de chollos en el pie
import { chromium, devices } from "playwright";
const B = process.argv[2] || "https://pillaojuegos.com", OUT = process.argv[3] || "capturas";
const b = await chromium.launch();
for (const [disp, ctxo] of [["movil", devices["iPhone 13"]], ["ordenador", { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }]]) {
  const c = await b.newContext({ ...ctxo, locale: "es-ES", timezoneId: "Europe/Madrid" }); const pg = await c.newPage();
  await pg.goto(B + "/", { waitUntil: "load" }); await pg.waitForTimeout(2500);
  await pg.evaluate(() => {
    document.querySelectorAll(".cookies,#cookies").forEach((x) => x.remove());
    const s = document.createElement("style"); s.textContent = ".marca-nuevo{outline:3px dashed #ff9f43;outline-offset:3px;border-radius:6px}"; document.head.appendChild(s);
    const h = new Date(); h.setMinutes(h.getMinutes() - 25);
    const hora = h.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
    const p = document.querySelector(".pie-izq p");
    p.innerHTML = p.innerHTML.replace("se actualizan varias veces al día:", 'se actualizan varias veces al día (<span class="marca-nuevo">última actualización: hoy a las ' + hora + "</span>):");
    const nav = document.querySelector(".pie-izq nav"); const a = document.createElement("a"); a.href = "chollos/feed.xml"; a.textContent = "RSS de chollos"; a.className = "marca-nuevo";
    nav.querySelector('a[href^="quienes"]').after(a);
    document.querySelector("footer.pie").scrollIntoView({ block: "end" });
  });
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/portada-pie-${disp}.jpg`, type: "jpeg", quality: 88 });
  await c.close();
}
await b.close();
