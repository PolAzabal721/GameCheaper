// Prototipos SEO/GEO (no tocan la web): capturas en móvil y ordenador de
//   1) ficha de juego con la respuesta directa («¿Dónde está más barato…?»), la hora de actualización y preguntas frecuentes
//   2) página «Quiénes somos»
import { chromium, devices } from "playwright";
const B = process.argv[2] || "https://pillaojuegos.com", OUT = process.argv[3] || "capturas";
const b = await chromium.launch();
const CSS = `.respuesta{margin:18px 0 6px;padding:16px 18px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
.respuesta h2{margin:0 0 6px;font-size:18px}
.respuesta p{margin:0;line-height:1.55}
.respuesta p b{font-variant-numeric:tabular-nums}
.marca-nuevo{outline:3px dashed #ff9f43;outline-offset:4px;border-radius:14px}`;
async function ficha(disp, ctxo) {
  const c = await b.newContext({ ...ctxo, locale: "es-ES" }); const pg = await c.newPage();
  await pg.goto(B + "/juego/grand-theft-auto-vi/", { waitUntil: "load" }); await pg.waitForTimeout(1500);
  await pg.evaluate((CSS) => {
    const k = document.getElementById("cookies"); if (k) k.remove(); document.querySelectorAll(".cookies,#cookies-ficha").forEach((x) => x.remove());
    const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
    const tit = document.querySelector(".poster h1").textContent.trim();
    const filas = [...document.querySelectorAll(".lista-of li")].map((li) => ({ t: li.querySelector(".n b").childNodes[0].textContent.trim(), d: li.querySelector(".n small").textContent, p: li.querySelector(".p").textContent.trim(), ago: li.classList.contains("ago") }));
    const vivas = filas.filter((f) => !f.ago), mejor = vivas[0], disco = vivas.find((f) => /En disco/.test(f.d)), usado = vivas.find((f) => /2ª mano/.test(f.d));
    const plat = (f) => f.d.split(" · ")[0];
    const res = document.querySelector(".poster .resumen").textContent;
    const nOf = (res.match(/(\d+) ofertas/) || [])[1], nT = (res.match(/(\d+) tiendas/) || [])[1], minimo = (res.match(/Mínimo histórico ([\d.,]+ €)/) || [])[1], normal = (res.match(/Precio normal ([\d.,]+ €)/) || [])[1];
    const hoy = new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", timeZone: "Europe/Madrid" });
    // 6) Hora de actualización
    const r = document.querySelector(".poster .resumen"); r.innerHTML = r.innerHTML.replace(/Actualizado el [^<]+/, '<span class="marca-nuevo">Precios actualizados hoy a las 07:04</span>');
    // 7) Respuesta directa, justo debajo de la lista de ofertas
    const porPlat = {}; vivas.forEach((f) => { if (!porPlat[plat(f)]) porPlat[plat(f)] = f; });
    const blq = document.createElement("section"); blq.className = "respuesta marca-nuevo";
    blq.innerHTML = `<h2>¿Dónde está más barato ${tit}?</h2><p>Hoy, ${hoy}, el precio más barato de ${tit} es <b>${mejor.p}</b> en ${mejor.t} (${mejor.d.split(" · ").slice(0, 2).join(", ").toLowerCase().replace(/^(\\w)/, (m) => m.toUpperCase())}). Lo hemos comparado en ${nOf} ofertas de ${nT} tiendas${normal ? `; su precio normal ronda los ${normal}` : ""}${minimo ? ` y el mínimo histórico es ${minimo}` : ""}.${disco ? ` En disco, desde ${disco.p} en ${disco.t}.` : ""}</p>`;
    document.querySelector(".lista-of").after(blq);
    // 8) Preguntas frecuentes con datos de la ficha
    const pq = Object.entries(porPlat).slice(0, 3).map(([pl, f]) => [`¿Cuánto cuesta ${tit} en ${pl}?`, `Desde ${f.p} en ${f.t} (${f.d.split(" · ")[1].toLowerCase()}).`]);
    pq.push([`¿Cuál ha sido el precio más bajo de ${tit}?`, `${minimo ? `El mínimo histórico que hemos visto es ${minimo}.` : ""} Puedes crear un aviso con la campana y te avisamos si baja.`]);
    pq.push([`¿Hay ${tit} de segunda mano?`, usado ? `Sí, desde ${usado.p} en ${usado.t}.` : "Ahora mismo no hay ofertas de segunda mano; se actualiza varias veces al día."]);
    const faq = document.createElement("section"); faq.className = "marca-nuevo";
    faq.innerHTML = `<h2>Preguntas frecuentes</h2><div class="faq">${pq.map(([q, r]) => `<details${q === pq[0][0] ? " open" : ""}><summary>${q}</summary><p>${r}</p></details>`).join("")}</div>`;
    (document.querySelector(".saga-l") || blq).after(faq);
  }, CSS);
  await pg.screenshot({ path: `${OUT}/ficha-arriba-${disp}.jpg`, type: "jpeg", quality: 85 });
  await pg.evaluate(() => document.querySelector(".respuesta").scrollIntoView({ block: "start" })); await pg.evaluate(() => scrollBy(0, -20)); await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${OUT}/ficha-respuesta-${disp}.jpg`, type: "jpeg", quality: 85 });
  await pg.evaluate(() => document.querySelectorAll(".marca-nuevo")[2].scrollIntoView({ block: "start" })); await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${OUT}/ficha-preguntas-${disp}.jpg`, type: "jpeg", quality: 85 });
  await c.close();
}
async function quienes(disp, ctxo) {
  const c = await b.newContext({ ...ctxo, locale: "es-ES" }); const pg = await c.newPage();
  await pg.goto(B + "/chollos/", { waitUntil: "load" }); await pg.waitForTimeout(1200);
  await pg.evaluate(() => {
    document.querySelectorAll(".cookies,#cookies,#cookies-ficha").forEach((x) => x.remove());
    document.title = "Quiénes somos | Pillao";
    document.querySelector("main.wrap").innerHTML = `<a class="volver" href="/">← Volver</a>
<h1>Quiénes somos</h1>
<p class="resumen">Pillao es un comparador independiente de precios de videojuegos: buscamos dónde está más barato cada juego, tarjeta regalo y programa, y te llevamos a la tienda.</p>
<h2>Cómo comparamos los precios</h2>
<p>Leemos los catálogos oficiales de más de 30 tiendas (Instant Gaming, Eneba, G2A, Kinguin, GOG, Game, MediaMarkt, PlayStation Store, Steam y más) varias veces al día. Hoy comparamos <b>165.608 productos</b> y <b>513.637 ofertas</b> en España, Europa, Estados Unidos y Latinoamérica. Cada ficha dice a qué hora se actualizó.</p>
<h2>Cómo ganamos dinero</h2>
<p>Algunos enlaces son de afiliado: si compras, la tienda nos paga una pequeña comisión. <b>A ti te cuesta lo mismo</b> y nunca cambia el orden: siempre sale primero el precio más barato, pague o no la tienda.</p>
<h2>Quién está detrás</h2>
<p>[Esto lo decides tú, Pol: por ejemplo «Pillao lo hace Pol Azabal desde Barcelona» o solo «un equipo pequeño desde España».]</p>
<h2>Contacto</h2>
<p>[Correo de contacto que quieras enseñar] · <a href="https://t.me/pillaoChollos">Telegram</a> · <a href="https://www.tiktok.com/@pillao_juegos">TikTok</a></p>`;
    document.querySelector("footer nav").insertAdjacentHTML("afterbegin", '<a href="/quienes-somos/" style="outline:3px dashed #ff9f43;outline-offset:3px">Quiénes somos</a>');
  });
  await pg.screenshot({ path: `${OUT}/quienes-somos-${disp}.jpg`, type: "jpeg", quality: 85, fullPage: true });
  await c.close();
}
for (const [disp, ctxo] of [["movil", { ...devices["Pixel 7"] }], ["ordenador", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }]]) { await ficha(disp, ctxo); await quienes(disp, ctxo); }
await b.close(); console.log("Prototipos SEO hechos");
