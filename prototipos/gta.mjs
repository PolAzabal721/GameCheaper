// Prototipos de la ventana de GTA VI (no toca la web): capturas en móvil y ordenador de
//   A) la ventana de siempre, que saldría al primer toque o desplazamiento en vez de sola al cargar
//   B) una tarjeta flotante pequeña abajo, que no tapa la página
import { chromium, devices } from "playwright";
const URL_ = process.argv[2] || "https://pillao-web.pillao-bb5842.workers.dev/", OUT = process.argv[3] || "capturas";
const CSS = `
.gtab { position: fixed; z-index: 80; right: 20px; bottom: 20px; width: 400px; display: grid; grid-template-columns: 150px 1fr; gap: 0;
  background: #0d0f1c; color: #f4f1ff; border-radius: 18px; overflow: hidden; border: 1px solid rgba(255,255,255,.09);
  box-shadow: 0 18px 48px rgba(6,8,18,.38), 0 2px 8px rgba(6,8,18,.2); font-family: var(--f-body, system-ui);
  transform: translateY(0); opacity: 1; transition: transform .28s cubic-bezier(.23,1,.32,1), opacity .28s cubic-bezier(.23,1,.32,1); }
@starting-style { .gtab { transform: translateY(16px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .gtab { transition: opacity .2s ease; transform: none; } }
.gtab-arte { position: relative; min-height: 100%; }
.gtab-arte img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 60% 30%; display: block; }
.gtab-arte::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent 55%, #0d0f1c); }
.gtab-cuerpo { padding: 14px 44px 14px 14px; display: grid; gap: 6px; align-content: center; }
.gtab-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: #ffb3cd; }
.gtab-chip i { width: 7px; height: 7px; border-radius: 50%; background: #ff4d8d; }
.gtab h2 { margin: 0; font: 800 19px/1.15 var(--f-display, system-ui); letter-spacing: -.01em; text-wrap: balance; }
.gtab p { margin: 0; color: #c9c6e2; font-size: 13.5px; line-height: 1.35; }
.gtab p b { color: #fff; font: 800 15px/1 var(--f-mono, monospace); font-variant-numeric: tabular-nums; }
.gtab a { justify-self: start; margin-top: 4px; min-height: 40px; padding: 0 16px; display: inline-flex; align-items: center; border-radius: 999px;
  background: #ff9f43; color: #160b00; font-weight: 800; font-size: 14px; text-decoration: none; }
.gtab a:focus-visible, .gtab button:focus-visible { outline: 2px solid #ffd23f; outline-offset: 2px; }
.gtab button { position: absolute; top: 8px; right: 8px; width: 32px; height: 32px; border-radius: 50%; border: 0; background: rgba(255,255,255,.08); color: #fff; font-size: 18px; line-height: 1; cursor: pointer; }
@media (max-width: 700px) { .gtab { left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); width: auto; grid-template-columns: 116px 1fr; }
  .gtab h2 { font-size: 17px; } }
`;
async function datosGTA(pg) {
  return pg.evaluate(() => {
    const a = [...document.querySelectorAll("#lista a[href*='grand-theft-auto-vi']")][0]; const card = a && (a.closest("article,li,.juego,.item") || a.parentElement.parentElement);
    const txt = card ? card.innerText : ""; const img = card && card.querySelector("img") ? card.querySelector("img").src : "";
    const pr = (txt.match(/(\d{1,3},\d{2})\s?€/) || [])[1] || "59,80"; const n = (txt.match(/(\d+)\s+ofertas/) || [])[1] || "29";
    const t = (txt.match(/(Aussui|Instant Gaming|Eneba|CDKeys|Kinguin|Game|Amazon|Xtralife|MediaMarkt|Carrefour|PlayStation|Xbox)[^\n]*/) || ["Aussui · PS5 · Digital"])[0];
    return { img: img.replace(/\?w=\d+/, "?w=600"), pr, n, t };
  });
}
const b = await chromium.launch();
for (const [disp, ctxo] of [["movil", { ...devices["Pixel 7"] }], ["ordenador", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }]]) {
  const c = await b.newContext({ ...ctxo, locale: "es-ES" });
  // A: la ventana de siempre
  let pg = await c.newPage(); await pg.goto(URL_, { waitUntil: "load" }); await pg.waitForTimeout(6000);
  await pg.evaluate(() => { const k = document.getElementById("cookies"); if (k) k.remove(); });
  await pg.screenshot({ path: `${OUT}/A-ventana-${disp}.jpg`, type: "jpeg", quality: 85 });
  // Los mismos datos que enseña la ventana (mejor oferta, número de ofertas, imagen)
  const dV = await pg.evaluate(() => { const g = document.querySelector(".gta"); if (!g) return null; const m = g.querySelector(".gta-mejor");
    return { img: g.querySelector(".gta-arte img").src.replace(/\?w=\d+/, "?w=640"), pr: m.querySelector(".pr").innerText.replace(/Mejor precio/i, "").replace("€", "").trim(), t: m.querySelector(".t").innerText.trim() + ", " + m.querySelector(".d").innerText.trim().replace(" · ", " "), n: (g.querySelector(".gta-acc a").innerText.match(/\d+/) || ["29"])[0] }; });
  await pg.close();
  // B: tarjeta flotante
  await c.addInitScript(() => { try { sessionStorage.setItem("pillao-gta", "1"); } catch (e) {} });
  pg = await c.newPage(); await pg.goto(URL_, { waitUntil: "load" }); await pg.waitForTimeout(5000);
  const d = dV || await datosGTA(pg);
  await pg.evaluate(({ CSS, d }) => {
    const k = document.getElementById("cookies"); if (k) k.remove();
    const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
    const el = document.createElement("aside"); el.className = "gtab"; el.setAttribute("aria-label", "GTA VI");
    el.innerHTML = `<div class="gtab-arte"><img src="${d.img}" alt="" width="640" height="360"></div><div class="gtab-cuerpo"><span class="gtab-chip"><i></i>Ya a la venta</span><h2>¿Aún no tienes GTA VI?</h2><p>Desde <b>${d.pr} €</b> en ${d.t}</p><a href="juego/grand-theft-auto-vi/">Ver las ${d.n} ofertas</a></div><button type="button" aria-label="Cerrar">×</button>`;
    document.body.appendChild(el);
  }, { CSS, d });
  await pg.waitForTimeout(1500);
  await pg.screenshot({ path: `${OUT}/B-tarjeta-${disp}.jpg`, type: "jpeg", quality: 85 });
  await pg.evaluate(() => scrollTo(0, 900)); await pg.waitForTimeout(800);
  await pg.screenshot({ path: `${OUT}/B-tarjeta-${disp}-bajando.jpg`, type: "jpeg", quality: 85 });
  await c.close();
}
await b.close(); console.log("Prototipos hechos");
