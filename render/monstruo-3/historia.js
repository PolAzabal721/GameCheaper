// La web de Leo · «El monstruo de debajo de la cama» · Parte 3: El trato
window.HISTORIA = {
  titulo: "El monstruo de debajo de la cama · 3/3", continua: "FIN…", siguiente: "¿O NO?", musica: "m-fantasia",
  musicaFin: (T) => T.final.t0 + .2,
  ESC: [
    { s: "habla", subY: 1560, f: "En la oscuridad total, el monstruo *habló*.", sfx: [[0, "latido", 1], [.8, "golpe", .5]] },
    { s: "pide", subY: 1600, f: "«Solo quería saber dónde está más barata… *una cama nueva*.»", sfx: [[0, "sobre", .4]] },
    { s: "busca", f: "Leo la buscó en su web y encontró *la más barata*.", sfx: [...Array(6)].map((_, i) => [.2 + i * .3, "tecla", .45]).concat([[-1, "ding", .7]]) },
    { s: "paga", f: "El monstruo pagó con monedas *de otro mundo*.", sfx: [[.1, "monedas", .8], [.9, "brillo", .6]] },
    { s: "escupe", f: "Escupió el servidor como nuevo… y se fue *saltando*.", sfx: [[.2, "golpe", .7], [.3, "brillo", .6], [-1.2, "whoosh", .6]] },
    { s: "vuelve", f: "Todo volvió a la normalidad. Hasta que, a las tres de la mañana…", sfx: [[0, "encender", .7]] },
    { s: "final", f: "…llegaron *dos millones* de visitas.", sfx: [[0, "golpe", 1], [.6, "latido", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const burbuja = (x, y, w, h, txt, a, tam = 54) => { const { P } = L(); return `<g transform="translate(${x},${y}) scale(${a})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="40" fill="#fff"/><path d="M-40 ${h / 2 - 2} l 30 70 l 40 -70Z" fill="#fff"/>
  ${txt.map((l, i) => `<text x="0" y="${-((txt.length - 1) * tam * .6) + i * tam * 1.2 + tam * .35}" text-anchor="middle" font-family="ID" font-size="${tam}" fill="#11183a">${l}</text>`).join("")}</g>`; };
S.habla = (k, D) => { const { eo, back, P, bicho, svg } = L();
  const pts = ".".repeat(1 + Math.floor((k * 3) % 3));
  return svg(`${bicho(540, 1150, 1.5, { k, boca: .25 + .2 * Math.abs(Math.sin(k * 8)), ojos: 1 })}${burbuja(540, 470, 520, 220, [pts], .5 + .5 * back(k / .35), 120)}`, "#020308"); };
S.pide = (k, D) => { const { back, P, bicho, svg, eo } = L();
  return svg(`${bicho(540, 1250, 1.3, { k, boca: .2 + .25 * Math.abs(Math.sin(k * 9)), ojos: 1, mira: Math.sin(k) })}
    ${burbuja(540, 520, 900, 380, ["¿Dónde está", "más barata…", "una cama nueva?"], back(k / .4), 78)}`, "#020308"); };
S.busca = (k, D) => { const { eo, back, cl, P, monitor, leo, glow, svg } = L();
  const camas = [["Cama Noche Total", 249], ["Cama Ultra Blanda", 189], ["Cama Básica", 99]], gana = k > D - 1.2;
  const lista = camas.map(([n, p], i) => `<g transform="translate(0,${-120 + i * 110}) scale(${back((k - .3 - i * .35) / .35)})"><rect x="-380" y="-42" width="760" height="84" rx="18" fill="${gana && i == 2 ? P.menta : "#13254f"}"/>
    <text x="-350" y="14" font-family="IB" font-size="38" fill="${gana && i == 2 ? "#06301f" : "#dfe6ff"}">${n}</text><text x="350" y="16" text-anchor="end" font-family="ID" font-size="44" fill="${gana && i == 2 ? "#06301f" : P.amar}">${p} €</text></g>`).join("");
  return svg(`${glow(540, 600, 700, P.cian, .2)}${monitor(540, 640, 920, 560, `<text x="-380" y="-220" font-family="ID" font-size="42" fill="${P.cian}">CAMAS · MÁS BARATO PRIMERO</text>${lista}`)}
    ${leo(540, 1450, 1.1, { k, cara: gana ? "sonrisa" : "normal", silla: false, brazos: "mesa" })}`); };
S.paga = (k, D) => { const { P, bicho, svg, rnd, glow } = L();
  const monedas = [...Array(26)].map((_, i) => { const t0 = rnd(i) * .9, q = Math.max(0, k - t0), y = 700 + q * q * 900 + q * 200, x = 540 + (rnd(i + 3) - .5) * 600 + Math.sin(q * 4 + i) * 30;
    return y > 1900 ? "" : `<g transform="translate(${x},${y}) scale(${Math.abs(Math.cos(q * 8 + i))},1)"><circle r="34" fill="${[P.menta, P.cian, "#c48bff"][i % 3]}"/><circle r="20" fill="#fff" opacity=".5"/>${glow(0, 0, 70, P.menta, .4)}</g>`; }).join("");
  return svg(`${bicho(540, 520, 1.1, { k, boca: .5, ojos: 1, feliz: 1 })}${monedas}`, "#060414"); };
S.escupe = (k, D) => { const { eo, lerp, back, P, bicho, torre, glow, svg, fx } = L();
  const sale = eo((k - .2) / .5), se = eo((k - (D - 1.3)) / 1);
  return svg(`${glow(540, 1200, 500, P.menta, .25 * sale)}${torre(540, lerp(900, 1500, sale), 1.1, { luz: P.menta })}
    <g transform="translate(${lerp(0, 900, se)},${-Math.abs(Math.sin(k * 7)) * 160 * se})">${bicho(540, 600, 1.1, { k, boca: .3, ojos: 1, feliz: 1 })}</g>`, "#060414") + fx("snowflake-burst", 540, 1350, 4, k - .25, .8); };
S.vuelve = (k, D) => { const { eo, lerp, P, cuarto, leo, cam, svg } = L();
  const z = lerp(1.2, 1.5, eo(k / D));
  return svg(`<g transform="${cam(420, 1050, z, 540, 860)}">${cuarto(k, { torre: { luz: P.menta } })}${leo(330, 1180, .9, { k, cara: k < D * .6 ? "sonrisa" : "asombro", mira: k < D * .6 ? 0 : 1 })}</g>`, P.suelo); };
S.final = (k, D) => { const { eo, fmtN, P, glow, texto, svg } = L();
  const n = 2e6 * eo(k / .6), ojo = eo((k - .8) / .35);
  return svg(`${texto(540, 420, fmtN(n), 165, P.amar, { borde: 12 })}${texto(540, 520, "VISITAS", 64, "#fff")}
    <rect x="0" y="1180" width="1080" height="110" fill="${P.cama}" opacity=".45"/>
    ${[[-330, 1400], [-130, 1400], [130, 1460], [330, 1460]].map(([x, y]) => `<g transform="translate(${540 + x},${y})">${glow(0, 0, 160, P.amar, .3 * ojo)}<ellipse rx="70" ry="${46 * ojo}" fill="${P.amar}"/><ellipse rx="12" ry="${40 * ojo}" fill="#120600"/></g>`).join("")}`, "#030510"); };
})();
