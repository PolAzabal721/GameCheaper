// Capturas de la web real (GitHub) y la de prueba (Cloudflare), en móvil y ordenador, y tiempos de carga
import { chromium, devices } from "playwright"; import { mkdirSync } from "node:fs";
const [REAL, PRUEBA, OUT] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const PAGS = [["portada", "/"], ["ficha", "/juego/elden-ring/"], ["chollos", "/chollos/"], ["alemania", "/de/"]];
const b = await chromium.launch();
for (const [nom, opc] of [["movil", { ...devices["Pixel 7"], locale: "es-ES" }], ["ordenador", { viewport: { width: 1280, height: 860 }, locale: "es-ES" }]]) {
  for (const [p, ruta] of PAGS) for (const [quien, base] of [["real", REAL], ["prueba", PRUEBA]]) {
    const c = await b.newContext({ ...opc, reducedMotion: "reduce" }); const pg = await c.newPage();
    // Sin la ventana de GTA VI, para ver la lista de juegos que hay detrás
    await c.addInitScript(() => { try { sessionStorage.setItem("pillao-gta", "1"); } catch (e) {} });
    const t0 = Date.now(); const r = await pg.goto(base + ruta, { waitUntil: "load", timeout: 90000 }); const tl = Date.now() - t0;
    let tr = "";
    if (p === "portada" || p === "alemania") { const t1 = Date.now(); await pg.waitForFunction(() => { const l = document.getElementById("lista"); return l && l.querySelectorAll("a[href]").length > 5; }, null, { timeout: 60000 }).catch(() => {}); tr = ` · juegos a la vista ${tl + Date.now() - t1} ms`; }
    await pg.waitForTimeout(2500);
    const nav = await pg.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; return { ttfb: Math.round(n.responseStart), dom: Math.round(n.domContentLoadedEventEnd) }; });
    await pg.screenshot({ path: `${OUT}/${p}-${nom}-${quien}.jpg`, type: "jpeg", quality: 70 });
    console.log(`${nom} ${p} ${quien}: estado ${r.status()} · primer byte ${nav.ttfb} ms · página lista ${nav.dom} ms · cargada ${tl} ms${tr}`);
    await c.close();
  }
}
await b.close();
