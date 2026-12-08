// Prototipo del comparador de VPN con NordVPN y tabla de 3 columnas elegibles: sustituye el contenido de /vpn/ por el nuevo
import { chromium, devices } from "playwright";
import { readFileSync } from "fs";
const B = process.argv[2] || "https://pillaojuegos.com", OUT = process.argv[3] || "capturas";
const nuevo = readFileSync("prototipos/vpn-cuerpo.html", "utf8");
const b = await chromium.launch();
for (const [disp, ctxo] of [["movil", devices["iPhone 13"]], ["ordenador", { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }]]) {
  const c = await b.newContext({ ...ctxo, locale: "es-ES", bypassCSP: true }); const pg = await c.newPage();
  await pg.route(B + "/vpn/", async (r) => { const res = await r.fetch(); let h = await res.text();
    const i = h.indexOf("<main"), j = h.indexOf(">", i) + 1, k = h.indexOf("</main>"); h = h.slice(0, j) + nuevo + h.slice(k);
    h = h.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, ""); await r.fulfill({ response: res, body: h, headers: { ...res.headers(), "content-security-policy": "" } }); });
  await pg.goto(B + "/vpn/", { waitUntil: "load" }); await pg.waitForTimeout(1500);
  await pg.evaluate(() => document.querySelectorAll(".cookies,#cookies,#cookies-ficha").forEach((x) => x.remove()));
  await pg.evaluate(() => { const t = document.getElementById("vp-tabla"); t.scrollIntoView({ block: "start" }); scrollBy(0, -90); }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/vpn-tabla-${disp}.jpg`, type: "jpeg", quality: 88 });
  // Cambiar la segunda columna a NordVPN con su desplegable
  const sels = await pg.$$("#vp-tabla thead th:not([hidden]) select"); await sels[1].focus(); await pg.waitForTimeout(150);
  await pg.screenshot({ path: `${OUT}/vpn-foco-${disp}.jpg`, type: "jpeg", quality: 88 });
  await sels[1].selectOption("nordvpn"); await pg.waitForTimeout(600);
  await pg.screenshot({ path: `${OUT}/vpn-nord-${disp}.jpg`, type: "jpeg", quality: 88 });
  await pg.evaluate(() => document.querySelector('.vp-t[data-id="nordvpn"]').scrollIntoView({ block: "center" })); await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/vpn-tarjeta-${disp}.jpg`, type: "jpeg", quality: 88 });
  await c.close();
}
await b.close();
