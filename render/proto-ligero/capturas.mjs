// Capturas (móvil y ordenador) de A y B, y el contador de resultados a lo largo de la carga en un 4G lento
import { chromium, devices } from "playwright"; import { writeFileSync } from "node:fs";
const S = process.env.SALIDA, b = await chromium.launch(); let txt = "";
for (const [v, port] of [["A", 8081], ["B", 8082]]) {
  // contador en 4G lento (1,6 Mbps, 150 ms)
  const c = await b.newContext({ ...devices["Pixel 7"] }); const p = await c.newPage();
  const cdp = await c.newCDPSession(p); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  const t0 = Date.now(); await p.goto(`http://127.0.0.1:${port}/`, { waitUntil: "commit" });
  let ult = "", primera = null;
  for (let i = 0; i < 120; i++) {
    const t = await p.evaluate(() => { const e = document.getElementById("titulo-res"); const n = document.querySelectorAll("#lista > *, .juego, .tarjeta").length; return (e ? e.textContent.trim() : "") + " | tarjetas: " + n; }).catch(() => "");
    if (t !== ult) { txt += `${v} ${((Date.now() - t0) / 1000).toFixed(1)} s: ${t}\n`; ult = t; }
    if (!primera && / [1-9]\d*$/.test(t)) primera = (Date.now() - t0) / 1000;
    if (i === 6) await p.screenshot({ path: `${S}/${v}-movil-4g-a-los-3s.jpg`, type: "jpeg", quality: 80 });
    await p.waitForTimeout(500);
  }
  txt += `${v}: primeras tarjetas a los ${primera} s\n`;
  await c.close();
  for (const [nom, opc] of [["movil", { ...devices["Pixel 7"] }], ["ordenador", { viewport: { width: 1280, height: 860 } }]]) {
    const c2 = await b.newContext(opc); const p2 = await c2.newPage(); await p2.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" }); await p2.waitForTimeout(2000);
    await p2.screenshot({ path: `${S}/${v}-${nom}.jpg`, type: "jpeg", quality: 80 }); await c2.close();
  }
}
writeFileSync(`${S}/contador.txt`, txt); await b.close();
