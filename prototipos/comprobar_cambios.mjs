// Comprueba en vivo los cambios de SEO y seguridad y hace capturas de la ficha de GTA VI y de «Quiénes somos»
import { chromium, devices } from "playwright";
const B = "https://pillaojuegos.com", OUT = process.argv[2] || "capturas";
const txt = async (u, h = {}) => { const r = await fetch(B + u, { headers: h, redirect: "manual" }); return { s: r.status, t: await r.text() }; };
const f = await txt("/juego/grand-theft-auto-vi/", { "sec-fetch-site": "none" });
console.log("Ficha GTA VI:", f.s, "· respuesta:", /¿Dónde está más barato/.test(f.t), "· preguntas:", /Preguntas frecuentes/.test(f.t), "· hora:", /Actualizado el [^<]+, \d\d:\d\d/.test(f.t), "· fecha en schema:", /"dateModified"/.test(f.t));
const de = await txt("/de/juego/grand-theft-auto-vi/");
console.log("Ficha alemana:", de.s, "· respuesta traducida:", /Wo ist .* am günstigsten/.test(de.t), "· preguntas:", /Häufige Fragen/.test(de.t));
const q = await txt("/quienes-somos/");
console.log("Quiénes somos:", q.s, "· Pol Azabal:", /Pol Azabal/.test(q.t), "· correo:", /contacto@pillaojuegos\.com/.test(q.t), "· en el pie de la portada:", /quienes-somos\//.test((await txt("/")).t));
const rss = await txt("/chollos/feed.xml");
console.log("Feed de chollos:", rss.s, "· artículos:", (rss.t.match(/<item>/g) || []).length);
const p = await txt("/");
console.log("Portada: buscador en el schema:", /SearchAction/.test(p.t), "· sin ventana de GTA:", !/ventanaGTA/.test(p.t));
for (const u of ["/precios.json", "/precios-resto.json", "/de/precios-resto.json", "/api/lista?r=es"]) console.log("Desde fuera", u, "→", (await txt(u)).s);
console.log("Desde la propia web /precios-srv.json →", (await txt("/precios-srv.json", { "sec-fetch-site": "same-origin" })).s);
const s = await fetch(B + "/sitemap-1.xml").then((r) => r.text()); console.log("Mapa del sitio con Quiénes somos:", s.includes("/quienes-somos/"));
const h = await fetch(B + "/juego/grand-theft-auto-vi/"); console.log("Cabeceras de seguridad:", ["x-content-type-options", "x-frame-options", "strict-transport-security"].map((k) => k + "=" + h.headers.get(k)).join(" · "));
const b = await chromium.launch();
for (const [disp, o] of [["movil", { ...devices["Pixel 7"] }], ["ordenador", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }]]) {
  const c = await b.newContext({ ...o, locale: "es-ES" }); const pg = await c.newPage();
  await pg.goto(B + "/juego/grand-theft-auto-vi/", { waitUntil: "load" }); await pg.waitForTimeout(1500);
  await pg.evaluate(() => document.querySelectorAll(".cookies,#cookies,#cookies-ficha").forEach((x) => x.remove()));
  await pg.screenshot({ path: `${OUT}/gta-arriba-${disp}.jpg`, type: "jpeg", quality: 85 });
  const r = await pg.$(".respuesta"); if (r) { await r.scrollIntoViewIfNeeded(); await pg.evaluate(() => { document.querySelector(".respuesta").scrollIntoView({ block: "start" }); scrollBy(0, -16); }); await pg.waitForTimeout(400); await pg.screenshot({ path: `${OUT}/gta-respuesta-${disp}.jpg`, type: "jpeg", quality: 85 }); }
  await pg.goto(B + "/quienes-somos/", { waitUntil: "load" }); await pg.waitForTimeout(800);
  await pg.evaluate(() => document.querySelectorAll(".cookies,#cookies,#cookies-ficha").forEach((x) => x.remove()));
  await pg.screenshot({ path: `${OUT}/quienes-${disp}.jpg`, type: "jpeg", quality: 85, fullPage: true });
  await c.close();
}
await b.close();
