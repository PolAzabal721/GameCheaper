// Cómo se ven los arreglos de Lighthouse: aviso de cookies («Más sobre las cookies») y etiqueta «+N» de premios con más contraste
import { chromium, devices } from "playwright";
const B = process.argv[2] || "https://pillaojuegos.com", OUT = process.argv[3] || "capturas";
const b = await chromium.launch();
for (const [disp, ctxo] of [["movil", devices["iPhone 13"]], ["ordenador", { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }]]) {
  for (const modo of ["antes", "despues"]) {
    const c = await b.newContext({ ...ctxo, locale: "es-ES" }); const pg = await c.newPage();
    await pg.goto(B + "/", { waitUntil: "load" }); await pg.waitForTimeout(2500);
    await pg.evaluate((modo) => {
      if (modo === "despues") {
        document.querySelectorAll('a[href="legal.html#cookies"]').forEach((a) => { if (a.textContent.trim() === "Más información") a.textContent = "Más sobre las cookies"; });
        const s = document.createElement("style"); s.textContent = ".premio-tag.mas{color:#e4dcff!important;border-color:#5a4ca0!important}"; document.head.appendChild(s);
      }
      const m = document.querySelector(".premio-tag.mas"); if (m) m.closest("article").scrollIntoView({ block: "center" });
    }, modo);
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: `${OUT}/lighthouse-${modo}-${disp}.jpg`, type: "jpeg", quality: 88 });
    await c.close();
  }
}
await b.close();
